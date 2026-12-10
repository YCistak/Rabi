'use client'

/**
 * Çalışma Odası'nı React'e bağlayan ince dosya (`arkadas-kolu.ts` geleneği).
 * İş mantığı `lib/bulut/oda/` ve `OdaServisi` arkasında; burada yalnız durum,
 * düğme işlevleri ve yaşam döngüsü var. Firebase'i bilmez.
 *
 * Bağlantı yaşam döngüsü (Spark: 100 eşzamanlı RTDB bağlantısı): bağlantı
 * yalnız oda kurulurken ya da davete katılırken açılır. Kanca uygulama
 * kabuğunda yaşıyor (`components/birlikte/saglayici.tsx`): Pomodoro gibi oda da
 * başka ekrana geçince sürer. Ayrılınca `goOffline` yapılır; uygulama
 * `ARKA_PLAN_BEKLEME_MS`'den uzun arka planda kalırsa da kapatılır.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ArkadasKaydi } from './arayuzler/arkadas'
import type { OdaGorunumu, OdaServisi, SayacAsamasi } from './arayuzler/oda'
import { tamam, type Sonuc } from './hata'
import { arkadasServisiAl, odaServisiAl } from './kablolama'
import type { OdaKimligi } from './oda-davet-kolu'
import { sayacHesapla, type SayacGorunumu } from './oda/mantik'
import { seansKarari } from './oda/seans'
import { ARKA_PLAN_BEKLEME_MS, ODA_KAPASITESI } from './sozlesme/oda-yollar'
import { yeniId } from '../utils'
import type { PomodoroSeans } from '../types'

export type OdaFazi = 'kapali' | 'baglaniyor' | 'odada'
export type OdaBilgisi = { tur: 'bilgi' | 'hata'; metin: string }

export type OdaKolu = {
  faz: OdaFazi
  oda: OdaGorunumu | null
  /** Sunucu saatine göre ortak sayaç (her saniye tazelenir). */
  sayac: SayacGorunumu
  sahipMi: boolean
  /** Davet edilmiş ama henüz girmemiş arkadaşlar (uid → ad). */
  bekleyenler: Array<{ uid: string; kullaniciAdi: string }>
  /** Davet edilebilecek arkadaşlar (odada/davetli olmayanlar); oda doluysa boş. */
  davetEdilebilir: ArkadasKaydi[]
  arkadasYok: boolean
  mesgul: boolean
  bilgi: OdaBilgisi | null
  /** Odadaki hesap; oda dışında `null`. */
  uid: string | null
  /** Sayacın bu telefonun saatine göre bitişi; işlemiyorsa `null`. */
  bitisZamani: number | null
  /** Bağlanır, kendi odanı kurar ve girer. */
  odaKur: (kim: OdaKimligi) => Promise<void>
  /** Odadan ayrılır ve bağlantıyı kapatır. */
  kapat: () => Promise<void>
  /** Ekrandaki ileti okundu. */
  bilgiyiSil: () => void
  davetEt: (uid: string) => Promise<void>
  davetiGeriAl: (uid: string) => Promise<void>
  davetiKabulEt: (kim: OdaKimligi, odaKodu: string) => Promise<void>
  davetiReddet: (kim: OdaKimligi, odaKodu: string) => Promise<void>
  sayacBaslat: (asama: SayacAsamasi, dakika: number) => Promise<void>
  sayacDuraklat: () => Promise<void>
  sayacDevam: () => Promise<void>
}

const BOS_SAYAC = sayacHesapla(null, 0)

/** `onSeansBitti`: odada biten çalışma turu, yerel pomodoro geçmişine normal kayıt olarak eklenir. */
export function useOda(onSeansBitti: (seans: PomodoroSeans) => void): OdaKolu {
  const servis = useRef<OdaServisi | null>(null)
  const dinlemeyiBirak = useRef<(() => void) | null>(null)
  const [faz, setFaz] = useState<OdaFazi>('kapali')
  const [oda, setOda] = useState<OdaGorunumu | null>(null)
  const [uid, setUid] = useState<string | null>(null)
  const [arkadaslar, setArkadaslar] = useState<ArkadasKaydi[]>([])
  /** Bağlantıyı açıp kapatan işler sırayla: biri kapatırken öteki açmasın (bağlantı tek ve ortak). */
  const sira = useRef<Promise<unknown>>(Promise.resolve())
  /** Her kapanışta artar: bağlanırken vazgeçilirse sonradan odaya girilmesin. */
  const niyet = useRef(0)
  const [simdi, setSimdi] = useState(0)
  const [mesgul, setMesgul] = useState(false)
  const [bilgi, setBilgi] = useState<OdaBilgisi | null>(null)
  const izlenen = useRef(new Map<string, number>())
  const kaydedilen = useRef(new Set<string>())
  const seansIsleyici = useRef(onSeansBitti)
  seansIsleyici.current = onSeansBitti

  const hataBildir = useCallback(<T,>(s: Sonuc<T>): s is Extract<Sonuc<T>, { tamam: false }> => {
    if (s.tamam) return false
    setBilgi({ tur: 'hata', metin: s.hata.message })
    return true
  }, [])

  const dinlemeyiDurdur = useCallback(() => {
    dinlemeyiBirak.current?.()
    dinlemeyiBirak.current = null
  }, [])

  const siraya = useCallback(<T,>(is: () => Promise<T>): Promise<T> => {
    const s = sira.current.then(is, is)
    sira.current = s.catch(() => undefined)
    return s
  }, [])

  /** Odadan ve bağlantıdan tamamen çık (Ayrıl, arka plan, hesap değişimi). */
  const kapat = useCallback(async (neden?: string) => {
    niyet.current++
    dinlemeyiDurdur()
    const s = servis.current
    servis.current = null
    setOda(null)
    setUid(null)
    setFaz('kapali')
    // Sebep hemen yazılır: ekran onu görmezse kapanan odanın yerine kendiliğinden yenisini kurar.
    setBilgi(neden ? { tur: 'bilgi', metin: neden } : null)
    if (s) await siraya(() => s.kapat())
  }, [dinlemeyiDurdur, siraya])

  const dinle = useCallback(
    (kod: string) => {
      const s = servis.current
      if (!s) return
      dinlemeyiDurdur()
      dinlemeyiBirak.current = s.odayiDinle(kod, (g) => {
        if (g) {
          setOda(g)
          setFaz('odada')
        } else {
          // Oda silindi ya da iznimiz kalktı.
          void kapat('Oda kapandı.')
        }
      })
      // İlk bildirim "oda yok" olduysa abonelik kapanıştan sonra atandı.
      if (!servis.current) dinlemeyiDurdur()
    },
    [dinlemeyiDurdur, kapat],
  )

  /** Bağlantıyı açar; zaten açıksa (aynı hesap) olduğu gibi kullanır. */
  const ac = useCallback(async (kim: OdaKimligi): Promise<boolean> => {
    if (servis.current) return true
    const s = await odaServisiAl(kim.uid, kim.kullaniciAdi, () => true)
    if (!s) {
      setFaz('kapali')
      setBilgi({ tur: 'hata', metin: 'Birlikte çalışma bu sürümde kapalı.' })
      return false
    }
    servis.current = s
    setUid(kim.uid)
    s.baglan()
    return true
  }, [])

  /** Bir işlem: meşgul işareti, hata ise ileti. */
  const islem = useCallback(
    async <T,>(is: (s: OdaServisi) => Promise<Sonuc<T>>): Promise<Sonuc<T> | null> => {
      const s = servis.current
      if (!s) return null
      setMesgul(true)
      setBilgi(null)
      try {
        const r = await is(s)
        hataBildir(r)
        return r
      } finally {
        setMesgul(false)
      }
    },
    [hataBildir],
  )

  /** Bağlan, odaya gir. `kodAl` sahibinde odayı kurar, davetlide davetin kodunu verir. */
  const gir = useCallback(
    (kim: OdaKimligi, kodAl: (s: OdaServisi) => Promise<Sonuc<string>>) => {
      // Hemen: ekran bu arada ikinci bir oda kurmaya kalkmasın.
      setFaz('baglaniyor')
      setBilgi(null)
      const benim = niyet.current
      return siraya(async () => {
        if (benim !== niyet.current) return
        if (!(await ac(kim))) return
        if (benim !== niyet.current) {
          const s = servis.current
          servis.current = null
          setUid(null)
          await s?.kapat()
          return
        }
        const k = await islem(kodAl)
        const r = k?.tamam ? await islem((s) => s.katil(k.deger, 'calisiyor')) : null
        const s = servis.current
        if (!s) return // bu sırada vazgeçildi
        setSimdi(s.sunucuSimdi())
        if (k?.tamam && r?.tamam) {
          dinle(k.deger)
          return
        }
        // Girilemedi: bağlantı boşuna açık kalmasın, hata ekranda dursun.
        servis.current = null
        setUid(null)
        setFaz('kapali')
        await s.kapat()
      })
    },
    [siraya, ac, islem, dinle],
  )

  const kod = oda?.kod ?? null

  // Sunucu saatine göre saniyelik tazeleme (yalnız odadayken).
  useEffect(() => {
    if (faz !== 'odada') return
    const t = setInterval(() => {
      if (servis.current) setSimdi(servis.current.sunucuSimdi())
    }, 1000)
    return () => clearInterval(t)
  }, [faz])

  const sayac = oda ? sayacHesapla(oda.sayac, simdi) : BOS_SAYAC
  const saatFarki = servis.current ? servis.current.sunucuSimdi() - Date.now() : 0

  // Tamamlanan çalışma turu → yerel pomodoro geçmişi (yerel depo tek doğru kaynak).
  useEffect(() => {
    if (!oda || !kod || simdi === 0) return
    const s = seansKarari(oda.sayac, simdi, kod, izlenen.current, kaydedilen.current)
    if (s) seansIsleyici.current({ id: yeniId(), baslangic: s.baslangic, dakika: s.dakika })
  }, [oda, kod, simdi])

  // Üyenin durumu (çalışıyor/molada) ortak sayacın aşamasından türer.
  const hedefDurum = sayac.durum === 'bekliyor' ? null : sayac.asama === 'mola' ? 'mola' : 'calisiyor'
  const benimDurumum = oda?.uyeler.find((u) => u.uid === uid)?.durum
  useEffect(() => {
    if (faz !== 'odada' || !hedefDurum || !benimDurumum || benimDurumum === hedefDurum) return
    void servis.current?.durumGuncelle(hedefDurum)
  }, [faz, hedefDurum, benimDurumum])

  // Uzun süre arka planda kalırsa bağlantıyı kapat (100 bağlantı sınırı).
  useEffect(() => {
    if (faz === 'kapali') return
    let sayacId: ReturnType<typeof setTimeout> | null = null
    const degisti = () => {
      if (document.visibilityState === 'hidden') {
        sayacId ??= setTimeout(() => {
          void kapat('Uzun süre arka planda kaldığın için odadan çıkıldı.')
        }, ARKA_PLAN_BEKLEME_MS)
      } else if (sayacId) {
        clearTimeout(sayacId)
        sayacId = null
      }
    }
    document.addEventListener('visibilitychange', degisti)
    return () => {
      document.removeEventListener('visibilitychange', degisti)
      if (sayacId) clearTimeout(sayacId)
    }
  }, [faz, kapat])

  // Kabuk sökülürse (pratikte uygulama kapanırken): odadan ayrıl ve bağlantıyı kapat.
  useEffect(() => {
    return () => {
      dinlemeyiBirak.current?.()
      dinlemeyiBirak.current = null
      const s = servis.current
      servis.current = null
      if (s) void s.kapat()
    }
  }, [])

  const sahipMi = Boolean(oda && uid && oda.sahip === uid)

  // Davet listesi yalnız sahibe gerekiyor (sahiplik devralınınca da); okuma önbellekli.
  useEffect(() => {
    if (!sahipMi || !uid) return
    let iptal = false
    void arkadasServisiAl(uid, () => true)
      .then((s) => s?.arkadaslar())
      .then((l) => {
        if (!iptal && l && !hataBildir(l)) setArkadaslar(l.deger)
      })
    return () => {
      iptal = true
    }
  }, [sahipMi, uid, hataBildir])

  const izinli = new Set(oda?.izinli ?? [])
  const bekleyenler = (oda?.izinli ?? [])
    .filter((u) => u !== oda?.sahip && !oda?.uyeler.some((m) => m.uid === u))
    .map((u) => ({ uid: u, kullaniciAdi: arkadaslar.find((a) => a.uid === u)?.kullaniciAdi ?? 'davetli' }))

  return {
    faz,
    oda,
    sayac,
    sahipMi,
    bekleyenler,
    davetEdilebilir: izinli.size >= ODA_KAPASITESI ? [] : arkadaslar.filter((a) => !izinli.has(a.uid)),
    arkadasYok: arkadaslar.length === 0,
    mesgul,
    bilgi,
    uid,
    bitisZamani: sayac.durum === 'calisiyor' && oda?.sayac ? oda.sayac.baslangic + oda.sayac.kalanSn * 1000 - saatFarki : null,
    odaKur: (kim) =>
      gir(kim, async (s) => {
        // Yeni oda kurmadan önce bayat kendi odan silinir.
        await s.bayatTemizle()
        return s.odaOlustur()
      }),
    kapat: () => kapat(),
    bilgiyiSil: () => setBilgi(null),
    davetEt: async (hedef) => {
      if (!kod) return
      await islem((s) => s.davetEt(kod, hedef))
    },
    davetiGeriAl: async (hedef) => {
      if (!kod) return
      await islem((s) => s.davetiGeriAl(kod, hedef))
    },
    davetiKabulEt: (kim, odaKodu) => gir(kim, async () => tamam(odaKodu)),
    // Davet odada değilken geliyor: odadaki yeri boşaltmak için bağlantı kısa süre açılır.
    davetiReddet: (kim, odaKodu) =>
      siraya(async () => {
        if (servis.current) return void (await servis.current.davetiReddet(odaKodu))
        const s = await odaServisiAl(kim.uid, kim.kullaniciAdi, () => true)
        if (!s) return
        s.baglan()
        await s.davetiReddet(odaKodu)
        await s.kapat()
      }),
    sayacBaslat: async (asama, dakika) => {
      if (!kod) return
      await islem((s) => s.sayacIstegiYap(kod, { tur: 'baslat', asama, toplamSn: dakika * 60 }))
    },
    sayacDuraklat: async () => {
      if (!kod) return
      await islem((s) => s.sayacIstegiYap(kod, { tur: 'duraklat' }))
    },
    sayacDevam: async () => {
      if (!kod) return
      await islem((s) => s.sayacIstegiYap(kod, { tur: 'devam' }))
    },
  }
}
