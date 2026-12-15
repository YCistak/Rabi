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
 * `ARKA_PLAN_BEKLEME_MS`'den uzun arka planda kalırsa `arkaPlanKarari` uygulanır
 * (işleyen turda oda sürer). Öne dönünce bağlantı tazelenir ve odaya yeniden
 * girilir. Süren tur cihaza da yazılır (`oda/tur-kaydi.ts`): uygulama öldürülse de
 * yerli sayaç ve bildirim sürer, açılınca `bekleyenleriCoz` odaya döner ya da
 * biten turu yazar.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Haptics, NotificationType } from '@capacitor/haptics'
import type { ArkadasKaydi } from './arayuzler/arkadas'
import { OdadanCikarilma, type OdaGorunumu, type OdaServisi, type SayacAsamasi, type SureOnerisi } from './arayuzler/oda'
import { tamam, type Sonuc } from './hata'
import { anlikServisiAl, arkadasServisiAl, odaServisiAl } from './kablolama'
import { etkinlikJetonuGecerli, odaBildirimAdresi } from './oda/anlik'
import type { OdaKimligi } from './oda-davet-kolu'
import { kapanisGorevleri, vaktiGelenler } from './oda/kapanis-gorevi'
import { cikarilacaklar, kopukUyeler, sayacHesapla, type SayacGorunumu } from './oda/mantik'
import { sureOnerisiGuncelMi } from './oda/sure-onerisi'
import { TurBildirimi, arkaPlanKarari, zilCalsinMi } from './oda/tur-bildirimi'
import { TurGosterimi, kiminleYaz, turdakiler, type OdaKomutu } from './oda/tur-gosterimi'
import { kayitKarari, odaSeansKimligi, turKayitlari, type TurKaydi } from './oda/tur-kaydi'
import { TurTakibi, turBitisi, type SeansTaslagi } from './oda/tur-takibi'
import { ARKA_PLAN_BEKLEME_MS, ODA_KAPASITESI } from './sozlesme/oda-yollar'
import { izinVarMi, pomodoroIptal, pomodoroPlanla } from '../bildirim'
import { useUygulamaGorunur } from '../gorunurluk'
import { odaSayaciniGoster, odakKilidiniBitir } from '../odak-kilidi'
import { canliSayacJetonuGelince } from '../canli-sayac'
import { androidMu, iosMu } from '../platform'
import { SesCalar } from '../ses'
import type { PomodoroSeans } from '../types'
import { profilResmiGecerli } from '../profil-resmi'
import { BEN, resimBul, resimleriIsle, useProfilResmi } from '../profil-resmi-onbellek'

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
  /**
   * Bağlantısı kopmuş üyeler (uygulama kapandı, ağ gitti, telefon kilitli);
   * `KOPUK_BEKLEME_MS` içinde dönmezse odadan çıkarılırlar.
   */
  kopuklar: Array<{ uid: string; kullaniciAdi: string }>
  /** Davet edilebilecek arkadaşlar (odada/davetli olmayanlar); oda doluysa boş. */
  davetEdilebilir: ArkadasKaydi[]
  arkadasYok: boolean
  mesgul: boolean
  bilgi: OdaBilgisi | null
  cikarilmaBildirimi: string | null
  cikarilmaBildiriminiKapat: () => void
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
  sureOnerileri: SureOnerisi[]
  sureOner: (dakika: number) => Promise<boolean>
  sureOnerisiniYanitla: (oneri: SureOnerisi, kabul: boolean) => Promise<void>
  uyeCikar: (uid: string) => Promise<void>
  /** Sayacı odadaki başka birine bırakır. */
  sahipligiDevret: (uid: string) => Promise<void>
  /** Kilit ekranındaki düğme (`odaKomutuCoz`): uygulama açılınca odada uygulanır. */
  komutUygula: (k: OdaKomutu) => Promise<void>
  /** Saklanmış turlar: süren tura dönülür, biten yazılır. Kayıt yoksa bağlantı açılmaz. */
  bekleyenleriCoz: (kim: OdaKimligi) => Promise<void>
}

const BOS_SAYAC = sayacHesapla(null, 0)

/** Derlemede gömülü; boşsa anlık bildirim kapalı (`oda/anlik.ts`). */
const anlikAdres = odaBildirimAdresi()

/** Sayaç değişti: kilitli/uyuyan telefonlar için Worker'a haber (açıksa). Beklenmez. */
function haberVer(kod: string, r: Sonuc<unknown> | null): void {
  if (!anlikAdres || !r?.tamam) return
  void anlikServisiAl().then((a) => a?.odaDegistiBildir(kod))
}

/**
 * Yazılan turun kaydı, seans geçmişe ulaştıktan sonra silinir: arada öldürülen
 * uygulama turu kaybetmesin. Arada kalırsa ikinci yazımı seansın kimliği önler.
 */
const KAYIT_SILME_MS = 1000
const yazilaniSil = (uid: string, kod: string, surum: number) =>
  void setTimeout(() => turKayitlari.sil(uid, kod, surum), KAYIT_SILME_MS)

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
  /** Her odaya girişte artar: saklanmış tura dönüş kullanıcının seçtiği odayı ezmesin. */
  const girisNo = useRef(0)
  const [simdi, setSimdi] = useState(0)
  const [mesgul, setMesgul] = useState(false)
  const [bilgi, setBilgi] = useState<OdaBilgisi | null>(null)
  const [cikarilmaBildirimi, setCikarilmaBildirimi] = useState<string | null>(null)
  const [oneriler, setOneriler] = useState<{ kod: string; deger: SureOnerisi[] } | null>(null)
  const seansIsleyici = useRef(onSeansBitti)
  seansIsleyici.current = onSeansBitti

  const gorunur = useUygulamaGorunur()
  const gorunurRef = useRef(gorunur)
  /** Uygulamanın en son öne geldiği an (telefon saati). */
  const sonGorunme = useRef(0)
  const calar = useRef<SesCalar | null>(null)

  /** Geçmişe yazılan son tur (`kod:surum`). */
  const yazilan = useRef('')
  /** Son görülen oda: biten turun kaç kişiyle bittiğini (Birlikte odak başarımı) bilmek için. */
  const sonOda = useRef<OdaGorunumu | null>(null)
  sonOda.current = oda
  const seansYaz = useCallback((kod: string, surum: number, seans: SeansTaslagi) => {
    yazilan.current = `${kod}:${surum}`
    const o = sonOda.current
    // Uygulama öldürülüp açılınca oda henüz okunmamış olabilir: kişi sayısı bilinmez, alan yazılmaz.
    const kisi = o && o.kod === kod ? o.uyeler.length : undefined
    seansIsleyici.current({ id: odaSeansKimligi(kod, surum), ...seans, ...(kisi ? { kisi } : {}) })
  }, [])

  const sureDoldu = async (t: { mola: boolean; bitis: number }) => {
    const bitis = t.bitis - saatFarki.current
    const izinVar = await izinVarMi()
    if (!zilCalsinMi({ bitis, gorunur: gorunurRef.current, sonGorunme: sonGorunme.current, izinVar })) return
    calar.current ??= new SesCalar()
    calar.current.zilCal(!t.mola)
    void Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  }
  const sureDolduRef = useRef(sureDoldu)
  sureDolduRef.current = sureDoldu

  /** Sunucu saati - telefon saati; oda kapanırken de bilinsin diye burada tutulur. */
  const saatFarki = useRef(0)
  /** Odadaki hesap; kayıt çıkarken de bu hesaba yazılır. */
  const odaUid = useRef<string | null>(null)
  /** Odada görülenler (uid → ad): telefonu kilitlenen arkadaş listeden düşse de turdadır. */
  const gorulen = useRef(new Map<string, string>())
  const [takip] = useState(
    () =>
      new TurTakibi({
        simdi: () => Date.now() + saatFarki.current,
        tazele: async () => (await servis.current?.tazele())?.tamam === true,
        haber: (t) => void sureDolduRef.current(t),
        yaz: seansYaz,
        sakla: (kod, t) => {
          const uid = odaUid.current
          if (!uid) return
          if (t) return turKayitlari.koy({ uid, kod, saatFarki: saatFarki.current, ...t })
          const k = turKayitlari.oku(uid).find((o) => o.kod === kod)
          if (k && yazilan.current === `${kod}:${k.sayac.surum}`) yazilaniSil(uid, kod, k.sayac.surum)
          else if (k) turKayitlari.sil(uid, kod)
        },
      }),
  )
  const [bildirim] = useState(
    () =>
      new TurBildirimi({
        planla: (bitis, mola, izinIstensin) => void pomodoroPlanla(bitis, mola, izinIstensin),
        iptal: () => void pomodoroIptal(),
        simdi: () => Date.now(),
      }),
  )
  const [gosterim] = useState(
    () =>
      new TurGosterimi({
        goster: (g) => void odaSayaciniGoster(g),
        bitir: () => void odakKilidiniBitir(),
        simdi: () => Date.now(),
      }),
  )
  /** Sunucu saatini okur ve farkı saklar. */
  const saatiOku = useCallback((s: OdaServisi) => {
    const t = s.sunucuSimdi()
    saatFarki.current = t - Date.now()
    return t
  }, [])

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

  /** Kayıtlara sunucudaki son duruma göre karar verir; bitenleri yazar ve odalarını bırakır. */
  const kayitlariCoz = useCallback(
    async (s: OdaServisi, benUid: string, liste: TurKaydi[]): Promise<{ don: TurKaydi | null; bekleyen: boolean }> => {
      const sonuc: { don: TurKaydi | null; bekleyen: boolean } = { don: null, bekleyen: false }
      for (const k of liste) {
        const r = await s.odaOku(k.kod)
        if (!r.tamam && r.hata instanceof OdadanCikarilma) {
          turKayitlari.sil(benUid, k.kod)
          if (!k.ayrildi) setCikarilmaBildirimi(r.hata.message)
          continue
        }
        const karar = kayitKarari(k, r.tamam ? r.deger : undefined, r.tamam ? s.sunucuSimdi() : Date.now() + k.saatFarki)
        if (karar.tur === 'bekle') {
          sonuc.bekleyen ||= !k.ayrildi
          continue
        }
        if (karar.seans) seansYaz(k.kod, k.sayac.surum, karar.seans)
        if (karar.tur === 'don' && !sonuc.don) {
          sonuc.don = k
          continue
        }
        if (karar.seans) yazilaniSil(benUid, k.kod, k.sayac.surum)
        else turKayitlari.sil(benUid, k.kod)
        if (r.tamam && r.deger) await s.birak(k.kod)
      }
      return sonuc
    },
    [seansYaz],
  )

  /** Odadan ve bağlantıdan tamamen çık (Ayrıl, arka plan, hesap değişimi). */
  const kapat = useCallback(async (neden?: string, odaYok = false) => {
    niyet.current++
    dinlemeyiDurdur()
    const s = servis.current
    if (s) saatiOku(s)
    if (odaYok) takip.odaYok()
    else takip.ayril()
    gorulen.current.clear()
    servis.current = null
    setOda(null)
    setUid(null)
    setFaz('kapali')
    // Sebep hemen yazılır: ekran onu görmezse kapanan odanın yerine kendiliğinden yenisini kurar.
    setBilgi(neden ? { tur: 'bilgi', metin: neden } : null)
    const benUid = odaUid.current
    if (!s) return
    await siraya(async () => {
      // Dolmuş ama doğrulanmamış tur: izin bırakılınca oda okunamaz, önce son durum.
      if (benUid) await kayitlariCoz(s, benUid, turKayitlari.oku(benUid).filter((k) => k.ayrildi))
      await s.kapat()
    })
  }, [dinlemeyiDurdur, siraya, saatiOku, takip, kayitlariCoz])

  const dinle = useCallback(
    (kod: string) => {
      const s = servis.current
      if (!s) return
      dinlemeyiDurdur()
      dinlemeyiBirak.current = s.odayiDinle(kod, (g, neden) => {
        if (g) {
          setSimdi(saatiOku(s))
          for (const u of g.uyeler) gorulen.current.set(u.uid, u.kullaniciAdi)
          // Arkadaşım olmayan üyenin resmi de halkada görünsün (önbellek tek kaynak).
          resimleriIsle(Object.entries(g.resimler).filter(([u]) => u !== odaUid.current))
          takip.gorunum(kod, g.sayac)
          setOda(g)
          setFaz('odada')
        } else if (neden) {
          // Atılan katılımcının hâlâ cihazında duran turu sonradan yazılmasın.
          takip.gorunum(kod, null)
          if (odaUid.current) turKayitlari.sil(odaUid.current, kod)
          setCikarilmaBildirimi(neden.message)
          void kapat(neden.message)
        } else {
          // Oda silindi ya da iznimiz kalktı.
          void kapat('Oda kapandı.', true)
        }
      })
      // İlk bildirim "oda yok" olduysa abonelik kapanıştan sonra atandı.
      if (!servis.current) dinlemeyiDurdur()
    },
    [dinlemeyiDurdur, kapat, saatiOku, takip],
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
    odaUid.current = kim.uid
    setUid(kim.uid)
    s.resmimiBildir(resimBul(BEN))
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
      girisNo.current++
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
        if (r && !r.tamam && r.hata instanceof OdadanCikarilma) setCikarilmaBildirimi(r.hata.message)
        const s = servis.current
        if (!s) return // bu sırada vazgeçildi
        setSimdi(saatiOku(s))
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
    [siraya, ac, islem, dinle, saatiOku],
  )

  /** Kopuklar için bırakılmış boş odaların vakti gelen temizliği (bağlantı kısa süre açılır). */
  const kapanislariCoz = useCallback(
    async (kim: OdaKimligi) => {
      const { sor, birak } = vaktiGelenler(kapanisGorevleri.oku(kim.uid), Date.now())
      for (const g of birak) kapanisGorevleri.sil(kim.uid, g.kod)
      if (sor.length === 0) return
      await siraya(async () => {
        const s = await odaServisiAl(kim.uid, kim.kullaniciAdi, () => true)
        if (!s) return
        s.baglan()
        for (const g of sor) {
          const r = await s.kapanisTemizle(g.kod)
          if (r.tamam) kapanisGorevleri.sil(kim.uid, g.kod)
        }
        await s.kapat()
      })
    },
    [siraya],
  )

  const bekleyenleriCoz = useCallback(
    async (kim: OdaKimligi) => {
      if (!servis.current) await kapanislariCoz(kim)
      if (servis.current || turKayitlari.oku(kim.uid).length === 0) return
      const giris = girisNo.current
      const donulecek = await siraya(async () => {
        const liste = turKayitlari.oku(kim.uid)
        if (servis.current || giris !== girisNo.current || liste.length === 0) return null
        const s = await odaServisiAl(kim.uid, kim.kullaniciAdi, () => true)
        if (!s) return null
        s.baglan()
        const { don, bekleyen } = await kayitlariCoz(s, kim.uid, liste)
        await s.kapat()
        // Dönülecek tur kalmadı: öldürülmeden önce kurulan yerli sayaç ve bildirim kalkar.
        if (!don && !bekleyen && giris === girisNo.current && liste.some((k) => !k.ayrildi)) {
          void pomodoroIptal()
          void odakKilidiniBitir()
        }
        return don
      })
      if (!donulecek || servis.current || giris !== girisNo.current) return
      odaUid.current = kim.uid
      saatFarki.current = donulecek.saatFarki
      takip.yukle(donulecek.kod, donulecek)
      await gir(kim, async () => tamam(donulecek.kod))
    },
    [siraya, gir, kayitlariCoz, takip, kapanislariCoz],
  )

  // Resmimi değiştirirsem odadakiler de görsün.
  const resmim = useProfilResmi(BEN)
  useEffect(() => {
    servis.current?.resmimiBildir(resmim)
  }, [resmim, faz])

  const kod = oda?.kod ?? null
  const sahipMi = Boolean(oda && uid && oda.sahip === uid)

  useEffect(() => {
    setOneriler(null)
    if (!sahipMi || !kod) return
    return servis.current?.sureOnerileriniDinle(kod, (deger) => setOneriler({ kod, deger }))
  }, [kod, sahipMi])

  const gecerliOneriler = (sahipMi && oneriler?.kod === kod ? oneriler?.deger ?? [] : []).filter((oneri) =>
    oda && oneri.uid !== uid && oda.izinli.includes(oneri.uid) && sureOnerisiGuncelMi(oneri, oda.sayac, simdi),
  )
  const temizlenenOneriler = useRef(new Set<string>())
  useEffect(() => {
    temizlenenOneriler.current.clear()
  }, [kod, sahipMi])
  useEffect(() => {
    const s = servis.current
    if (!sahipMi || !kod || !oda || !s || !gorunur || oneriler?.kod !== kod) return
    for (const oneri of oneriler.deger) {
      if (oneri.uid !== uid && oda.izinli.includes(oneri.uid) && sureOnerisiGuncelMi(oneri, oda.sayac, simdi)) continue
      if (temizlenenOneriler.current.has(oneri.kimlik)) continue
      temizlenenOneriler.current.add(oneri.kimlik)
      void s.sureOnerisiniYanitla(kod, oneri, false).then((sonuc) => {
        if (!sonuc.tamam && sonuc.hata.kod === 'cevrimdisi') temizlenenOneriler.current.delete(oneri.kimlik)
      })
    }
  }, [sahipMi, kod, oda, gorunur, oneriler, uid, simdi])

  // Sunucu saatine göre saniyelik tazeleme (yalnız odadayken).
  useEffect(() => {
    if (faz !== 'odada') return
    const t = setInterval(() => {
      if (!servis.current) return
      setSimdi(saatiOku(servis.current))
      takip.tik()
    }, 1000)
    return () => clearInterval(t)
  }, [faz, saatiOku, takip])

  // Süresi dolan kopukları bağlı olan herkes çıkarmayı dener; kural birini geçirir.
  const cikarilacak = faz === 'odada' && oda && uid ? cikarilacaklar(oda, uid, simdi).join(' ') : ''
  const cikariliyor = useRef(false)
  useEffect(() => {
    const s = servis.current
    if (!cikarilacak || !kod || !s || cikariliyor.current) return
    cikariliyor.current = true
    void s.kopuklariCikar(kod, cikarilacak.split(' ')).finally(() => (cikariliyor.current = false))
  }, [cikarilacak, kod])

  const sayac = oda ? sayacHesapla(oda.sayac, simdi) : BOS_SAYAC
  const bitisZamani = sayac.durum === 'calisiyor' && oda?.sayac ? turBitisi(oda.sayac) - saatFarki.current : null

  // Bitiş bildirimi işleyen turla birlikte kurulur ve kalkar; zil sesi önceden çözülür.
  const mola = sayac.asama === 'mola'
  // Öndeyken son saniyede bildirim kalkar: haberi zil verir, ikisi üst üste binmez.
  const turAnahtari = kod && bitisZamani !== null && !(gorunur && sayac.kalanSn <= 1) ? `${kod}:${sayac.surum}` : null
  useEffect(() => {
    bildirim.guncelle(turAnahtari && bitisZamani !== null ? { anahtar: turAnahtari, bitis: bitisZamani, mola } : null, gorunur)
  }, [bildirim, turAnahtari, bitisZamani, mola, gorunur])
  // Kilit ekranındaki ortak sayaç; kişiler değiştikçe tazelenir. Son saniyede
  // bildirimle birlikte kalkmasın diye anahtarı ayrı.
  const suren = kod && uid && oda && (sayac.durum === 'calisiyor' || sayac.durum === 'duraklatildi')
  const kisiler = suren ? turdakiler(oda, uid, gorulen.current) : []
  const adlar = kisiler.map((k) => k.ad).join(' ')
  // Resim: önce benim seçimim, sonra üyenin odaya yazdığı, sonra arkadaş özetinden
  // gelen; bu sürümün tanımadığı kimlik boş kalır, yerli taraf harfi çizer.
  const resimler = kisiler
    .map((k) => {
      if (k.uid === uid) return resimBul(BEN) ?? ''
      const r = oda?.resimler[k.uid]
      return (profilResmiGecerli(r) ? r : resimBul(k.uid)) ?? ''
    })
    .join(' ')
  const donukKalan = sayac.durum === 'duraklatildi' ? sayac.kalanSn : 0
  useEffect(() => {
    const ad = adlar ? adlar.split(' ') : []
    gosterim.guncelle(
      suren
        ? {
            anahtar: `${kod}:${sayac.surum}`,
            bitisZamani,
            kalanSaniye: donukKalan,
            toplamSaniye: sayac.toplamSn,
            mola,
            sahip: sahipMi,
            kisi: ad.length,
            harfler: ad.map((a) => a.charAt(0).toUpperCase()),
            resimler: resimler.split(' '),
            kiminle: kiminleYaz(ad.slice(1)),
            anlik: anlikAdres !== null,
          }
        : null,
      gorunur,
    )
  }, [gosterim, suren, kod, sayac.surum, sayac.toplamSn, bitisZamani, donukKalan, mola, sahipMi, adlar, resimler, gorunur])
  // Anlık bildirim (Worker adresi varsa): bu cihazın jetonları odaya yazılır.
  const [etkinlikJetonu, setEtkinlikJetonu] = useState<string | null>(null)
  useEffect(() => {
    if (!anlikAdres) return
    let kaldir: (() => void) | null = null
    let bitti = false
    void canliSayacJetonuGelince((j) => setEtkinlikJetonu(j)).then((f) => (bitti ? f() : (kaldir = f)))
    return () => {
      bitti = true
      kaldir?.()
    }
  }, [])
  useEffect(() => {
    const platform = iosMu() ? 'ios' : androidMu() ? 'android' : null
    if (!anlikAdres || faz !== 'odada' || !kod || !platform) return
    let iptal = false
    void (async () => {
      const a = await anlikServisiAl()
      const fcm = await a?.fcmJetonuAl()
      if (!fcm || iptal) return
      const etkinlik = platform === 'ios' && etkinlikJetonuGecerli(etkinlikJetonu) ? etkinlikJetonu : undefined
      await servis.current?.jetonYaz(kod, { platform, fcm, ...(etkinlik ? { etkinlik } : {}) })
    })()
    return () => {
      iptal = true
    }
  }, [faz, kod, etkinlikJetonu])

  useEffect(() => {
    if (!turAnahtari) return
    calar.current ??= new SesCalar()
    calar.current.hazirla()
  }, [turAnahtari])

  // Üyenin durumu (çalışıyor/molada) ortak sayacın aşamasından türer.
  const hedefDurum = sayac.durum === 'bekliyor' ? null : sayac.asama === 'mola' ? 'mola' : 'calisiyor'
  const benimDurumum = oda?.uyeler.find((u) => u.uid === uid)?.durum
  useEffect(() => {
    if (faz !== 'odada' || !hedefDurum || !benimDurumum || benimDurumum === hedefDurum) return
    void servis.current?.durumGuncelle(hedefDurum)
  }, [faz, hedefDurum, benimDurumum])

  // Öne dönünce: kilitliyken soket ölmüş olabilir, bağlantı doğrulanır ve odaya yeniden girilir.
  useEffect(() => {
    gorunurRef.current = gorunur
    if (!gorunur) return
    sonGorunme.current = Date.now()
    const s = servis.current
    if (s && dinlemeyiBirak.current) void s.tazele()
  }, [gorunur])

  // Uzun süre arka planda kalınca (100 bağlantı sınırı).
  const arkaPlan = faz === 'kapali' ? 'surdur' : arkaPlanKarari(sayac.durum)
  useEffect(() => {
    if (gorunur || arkaPlan === 'surdur') return
    let t: ReturnType<typeof setTimeout>
    const kur = () => {
      const beklenen = Date.now() + ARKA_PLAN_BEKLEME_MS
      t = setTimeout(() => {
        // Telefon uyumuş, zamanlayıcı geç geldi: kullanıcı tam şimdi dönüyor olabilir.
        if (Date.now() - beklenen > 5000) return kur()
        if (arkaPlan === 'askiyaAl') servis.current?.askiyaAl()
        else void kapat('Uzun süre arka planda kaldığın için odadan çıkıldı.')
      }, ARKA_PLAN_BEKLEME_MS)
    }
    kur()
    return () => clearTimeout(t)
  }, [gorunur, arkaPlan, kapat])

  // Kabuk sökülürse (pratikte uygulama kapanırken): odadan ayrıl ve bağlantıyı kapat.
  useEffect(() => {
    return () => {
      dinlemeyiBirak.current?.()
      dinlemeyiBirak.current = null
      const s = servis.current
      servis.current = null
      calar.current?.kapat()
      calar.current = null
      if (s) void s.kapat()
    }
  }, [])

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
  const kopukSet = new Set(oda ? kopukUyeler(oda) : [])
  const kopuklar = [...kopukSet].map((u) => ({
    uid: u,
    kullaniciAdi: gorulen.current.get(u) ?? arkadaslar.find((a) => a.uid === u)?.kullaniciAdi ?? 'arkadaşın',
  }))
  const bekleyenler = (oda?.izinli ?? [])
    .filter((u) => u !== oda?.sahip && !kopukSet.has(u) && !oda?.uyeler.some((m) => m.uid === u))
    .map((u) => ({ uid: u, kullaniciAdi: arkadaslar.find((a) => a.uid === u)?.kullaniciAdi ?? 'davetli' }))

  return {
    faz,
    oda,
    sayac,
    sahipMi,
    bekleyenler,
    kopuklar,
    davetEdilebilir: izinli.size >= ODA_KAPASITESI ? [] : arkadaslar.filter((a) => !izinli.has(a.uid) && !oda?.atilanlar.includes(a.uid)),
    arkadasYok: arkadaslar.length === 0,
    mesgul,
    bilgi,
    cikarilmaBildirimi,
    cikarilmaBildiriminiKapat: () => setCikarilmaBildirimi(null),
    uid,
    bitisZamani,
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
      haberVer(kod, await islem((s) => s.sayacIstegiYap(kod, { tur: 'baslat', asama, toplamSn: dakika * 60 })))
    },
    sayacDuraklat: async () => {
      if (!kod) return
      haberVer(kod, await islem((s) => s.sayacIstegiYap(kod, { tur: 'duraklat' })))
    },
    sayacDevam: async () => {
      if (!kod) return
      haberVer(kod, await islem((s) => s.sayacIstegiYap(kod, { tur: 'devam' })))
    },
    sureOnerileri: gecerliOneriler,
    sureOner: async (dakika) => {
      if (!kod) return false
      const sonuc = await islem((s) => s.sureOner(kod, sayac.surum, dakika * 60))
      if (sonuc?.tamam) setBilgi({ tur: 'bilgi', metin: 'Süre önerin gönderildi.' })
      return sonuc?.tamam ?? false
    },
    sureOnerisiniYanitla: async (oneri, kabul) => {
      if (!kod) return
      const sonuc = await islem((s) => s.sureOnerisiniYanitla(kod, oneri, kabul))
      if (kabul) haberVer(kod, sonuc)
    },
    uyeCikar: async (hedef) => {
      if (!kod) return
      await islem((s) => s.uyeCikar(kod, hedef))
    },
    sahipligiDevret: async (hedef) => {
      if (!kod) return
      await islem((s) => s.sahipligiDevret(kod, hedef))
    },
    komutUygula: async (k) => {
      // Eski bir karttan gelen komut başka turu etkilemesin.
      if (!kod || k.tur !== `${kod}:${sayac.surum}`) return
      // İletisi olmazsa açık duran oda ekranı hemen yeni oda kurar.
      if (k.komut === 'ayril') return kapat('Odadan ayrıldın.')
      const istek = k.komut
      // Telefon kilitliyken bağlantı ölmüş olabilir: önce doğrula.
      const r = await islem((s) => s.tazele())
      if (r?.tamam) haberVer(kod, await islem((s) => s.sayacIstegiYap(kod, { tur: istek })))
    },
    bekleyenleriCoz,
  }
}
