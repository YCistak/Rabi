'use client'

/**
 * Çalışma Odası'nı React'e bağlayan ince dosya (`arkadas-kolu.ts` geleneği).
 * İş mantığı `lib/bulut/oda/` ve `OdaServisi` arkasında; burada yalnız durum,
 * düğme işlevleri ve yaşam döngüsü var. Firebase'i bilmez.
 *
 * Bağlantı yaşam döngüsü (Spark: 100 eşzamanlı RTDB bağlantısı): bağlantı
 * yalnız kullanıcı "Çalışma Odası"nı AÇINCA kurulur; kapatınca, ekrandan
 * çıkınca (bileşen sökülünce) odadan ayrılıp `goOffline` yapılır; uygulama
 * `ARKA_PLAN_BEKLEME_MS`'den uzun arka planda kalırsa da kapatılır.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ArkadasKaydi } from './arayuzler/arkadas'
import type { OdaDavetiKaydi, OdaGorunumu, OdaServisi, SayacAsamasi } from './arayuzler/oda'
import type { Sonuc } from './hata'
import { odaServisiAl } from './kablolama'
import { sayacHesapla, type SayacGorunumu } from './oda/mantik'
import { seansKarari } from './oda/seans'
import { ARKA_PLAN_BEKLEME_MS } from './sozlesme/oda-yollar'
import { yeniId } from '../utils'
import type { PomodoroSeans } from '../types'

export type OdaFazi = 'kapali' | 'baglaniyor' | 'hazir' | 'odada'
export type OdaBilgisi = { tur: 'bilgi' | 'hata'; metin: string }

export type OdaKolu = {
  faz: OdaFazi
  oda: OdaGorunumu | null
  /** Sunucu saatine göre ortak sayaç (her saniye tazelenir). */
  sayac: SayacGorunumu
  sahipMi: boolean
  davetler: OdaDavetiKaydi[]
  /** Davet edilmiş ama henüz girmemiş arkadaşlar (uid → ad). */
  bekleyenler: Array<{ uid: string; kullaniciAdi: string }>
  /** Davet edilebilecek arkadaşlar (odada/davetli olmayanlar). */
  davetEdilebilir: ArkadasKaydi[]
  mesgul: boolean
  bilgi: OdaBilgisi | null
  ac: () => Promise<void>
  kapat: () => Promise<void>
  odaKur: () => Promise<void>
  davetEt: (uid: string) => Promise<void>
  davetiGeriAl: (uid: string) => Promise<void>
  davetiKabulEt: (odaKodu: string) => Promise<void>
  davetiReddet: (odaKodu: string) => Promise<void>
  sayacBaslat: (asama: SayacAsamasi, dakika: number) => Promise<void>
  sayacDuraklat: () => Promise<void>
  sayacDevam: () => Promise<void>
  ayril: () => Promise<void>
}

type Girdi = {
  uid: string | null
  kullaniciAdi: string | null
  /** Arkadaş özellikleri açık mı (giriş + rıza + doğrulama + kullanıcı adı). */
  aktif: boolean
  arkadaslar: ArkadasKaydi[]
  /** Odada biten çalışma turu: yerel pomodoro geçmişine normal kayıt olarak eklenir. */
  onSeansBitti: (seans: PomodoroSeans) => void
}

const BOS_SAYAC = sayacHesapla(null, 0)

export function useOda({ uid, kullaniciAdi, aktif, arkadaslar, onSeansBitti }: Girdi): OdaKolu {
  const servis = useRef<OdaServisi | null>(null)
  const dinlemeyiBirak = useRef<(() => void) | null>(null)
  const [faz, setFaz] = useState<OdaFazi>('kapali')
  const [oda, setOda] = useState<OdaGorunumu | null>(null)
  const [davetler, setDavetler] = useState<OdaDavetiKaydi[]>([])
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

  /** Odadan ve bağlantıdan tamamen çık (ekran kapanışı, arka plan, kullanıcı). */
  const kapat = useCallback(async () => {
    dinlemeyiDurdur()
    const s = servis.current
    servis.current = null
    setOda(null)
    setFaz('kapali')
    if (s) await s.kapat()
  }, [dinlemeyiDurdur])

  const davetleriYenile = useCallback(async () => {
    const s = servis.current
    if (!s) return
    const d = await s.gelenDavetler()
    if (!hataBildir(d)) setDavetler(d.deger)
  }, [hataBildir])

  const dinle = useCallback(
    (kod: string) => {
      const s = servis.current
      if (!s) return
      dinlemeyiDurdur()
      let goruldu = false
      dinlemeyiBirak.current = s.odayiDinle(kod, (g) => {
        if (g) {
          goruldu = true
          setOda(g)
          setFaz('odada')
        } else if (goruldu) {
          // Oda silindi ya da iznimiz kalktı.
          setOda(null)
          setFaz('hazir')
          setBilgi({ tur: 'bilgi', metin: 'Oda kapandı.' })
          dinlemeyiDurdur()
        }
      })
    },
    [dinlemeyiDurdur],
  )

  const ac = useCallback(async () => {
    if (!aktif || !uid || !kullaniciAdi || servis.current) return
    setFaz('baglaniyor')
    setBilgi(null)
    const s = await odaServisiAl(uid, kullaniciAdi, () => true)
    if (!s) {
      setFaz('kapali')
      setBilgi({ tur: 'hata', metin: 'Çalışma Odası bu sürümde kapalı.' })
      return
    }
    servis.current = s
    s.baglan()
    // Ekran açılışı temizliği: bayat/boş kendi odan silinir; sonra davetler okunur.
    await s.bayatTemizle()
    setSimdi(s.sunucuSimdi())
    setFaz('hazir')
    await davetleriYenile()
  }, [aktif, uid, kullaniciAdi, davetleriYenile])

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

  const girOda = useCallback(
    async (kod: string) => {
      const r = await islem((s) => s.katil(kod, 'calisiyor'))
      if (r?.tamam) dinle(kod)
      else await davetleriYenile()
    },
    [islem, dinle, davetleriYenile],
  )

  const odaKur = useCallback(async () => {
    const r = await islem((s) => s.odaOlustur())
    if (r?.tamam) await girOda(r.deger)
  }, [islem, girOda])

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
          void kapat().then(() => setBilgi({ tur: 'bilgi', metin: 'Uzun süre arka planda kaldığın için odadan çıkıldı.' }))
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

  // Ekrandan çıkınca: odadan ayrıl ve bağlantıyı kapat.
  useEffect(() => {
    return () => {
      dinlemeyiBirak.current?.()
      dinlemeyiBirak.current = null
      const s = servis.current
      servis.current = null
      if (s) void s.kapat()
    }
  }, [])

  const izinli = new Set(oda?.izinli ?? [])
  const bekleyenler = (oda?.izinli ?? [])
    .filter((u) => u !== oda?.sahip && !oda?.uyeler.some((m) => m.uid === u))
    .map((u) => ({ uid: u, kullaniciAdi: arkadaslar.find((a) => a.uid === u)?.kullaniciAdi ?? 'davetli' }))
  const sahipMi = Boolean(oda && uid && oda.sahip === uid)

  return {
    faz,
    oda,
    sayac,
    sahipMi,
    davetler,
    bekleyenler,
    davetEdilebilir: arkadaslar.filter((a) => !izinli.has(a.uid)),
    mesgul,
    bilgi,
    ac,
    kapat,
    odaKur,
    davetEt: async (hedef) => {
      if (!kod) return
      const r = await islem((s) => s.davetEt(kod, hedef))
      if (r?.tamam) setBilgi({ tur: 'bilgi', metin: 'Davet gönderildi.' })
    },
    davetiGeriAl: async (hedef) => {
      if (!kod) return
      await islem((s) => s.davetiGeriAl(kod, hedef))
    },
    davetiKabulEt: girOda,
    davetiReddet: async (odaKodu) => {
      await islem((s) => s.davetiReddet(odaKodu))
      await davetleriYenile()
    },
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
    ayril: async () => {
      dinlemeyiDurdur()
      setOda(null)
      setFaz('hazir')
      await islem((s) => s.ayril())
      await davetleriYenile()
    },
  }
}
