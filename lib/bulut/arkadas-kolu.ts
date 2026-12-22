'use client'

/**
 * Arkadaş katmanını React'e bağlayan ince dosya (`kimlik-kolu.ts`,
 * `yedek-kolu.ts` geleneği). İş mantığı `lib/bulut/arkadas/` altında ve
 * `ArkadasServisi` arkasında; burada yalnız durum ve düğme işlevleri var.
 * Firebase'i bilmez. Yalnız Çevrimiçi ekranında, giriş + rıza + (e-posta
 * hesabında) doğrulama varken bağlanır; bayrak kapalıyken ekrana girilemez.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ArkadasKaydi, EngelKaydi, GelenIstek, HaftalikOzet, Profil, ProfilKarti } from './arayuzler/arkadas'
import type { Sonuc } from './hata'
import type { KimlikKolu } from './kimlik-kolu'
import { arkadasServisiAl, arkadaslariDinle, ozetleriDinle } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { haftaKodu, haftalikOzetHesapla, oncekiHafta, siralamaKur, type Metrik, type SiraSatiri } from './arkadas/ozet-hesap'
import { kendiSatirimiKoy, ozetHaritasiniGuncelle, uidAnahtari } from './arkadas/canli'
import { ozeteGirerMi } from './arkadas/yayin-plani'
import { depoDegisiminiIzle } from './senkron/olay'
import { canliIstekleriIzle } from './arkadas/istek-bildirimi'
import type { ArkadasOnbellegi } from './arkadas/onbellek'
import { ozetiYayinla } from './arkadas/yayinci'
import { yerelOzetVerisiniOku } from './arkadas/yerel-veri'
import type { SikayetSebebi } from './sozlesme/arkadas-yollar'
import { adSecildiIsaretle, moderasyonuAl, useModerasyon } from './moderasyon'
import { yerelProfilIpucu } from './yerel-profil'
import { bugun } from '../utils'
import { resimleriIsle } from '../profil-resmi-onbellek'
import { arkadasSayisiniYaz } from '../sosyal-sayac'

export type HaftaSecimi = 'bu' | 'gecen'
export type ArkadasBilgisi = { tur: 'bilgi' | 'hata'; metin: string }

export type ArkadasKolu = {
  /** Servis hazır mı (doğrulanmamış hesapta hiç kurulmaz). */
  kullanilabilir: boolean
  /** `undefined`: okunuyor, `null`: kullanıcı adı henüz seçilmemiş. */
  profil: Profil | null | undefined
  arkadaslar: ArkadasKaydi[]
  istekler: GelenIstek[]
  engellenenler: EngelKaydi[]
  /** Kendin dahil, seçili hafta ve metriğe göre sıralı. */
  siralama: SiraSatiri[]
  /** Seçili haftanın özeti olmayan arkadaşlar (yalnız listede görünür). */
  ozetsiz: ArkadasKaydi[]
  /** uid → o haftanın özeti (kart için). */
  ozetler: Map<string, HaftalikOzet>
  /** uid → profil kartı (rozet vitrini); arkadaşlar ve istek gönderenler. */
  kartlar: Map<string, ProfilKarti>
  hafta: HaftaSecimi
  metrik: Metrik
  yukleniyor: boolean
  mesgul: boolean
  bilgi: ArkadasBilgisi | null
  haftayiSec: (h: HaftaSecimi) => void
  metrigiSec: (m: Metrik) => void
  yenile: () => Promise<void>
  /** Hata varsa Türkçe metin, tamamsa `null`. */
  adKoy: (ad: string) => Promise<string | null>
  kodlaEkle: (kod: string) => Promise<string | null>
  yanitla: (uid: string, kabul: boolean) => Promise<void>
  cikar: (uid: string) => Promise<void>
  engelle: (uid: string, ad: string) => Promise<void>
  /** Engellenenler listesi ilk açılışta okunur (Spark okuma bütçesi: ekran açılınca değil). */
  engelleriYukle: () => Promise<void>
  engeliKaldir: (uid: string) => Promise<void>
  sikayetEt: (uid: string, sebep: SikayetSebebi) => Promise<void>
  /** Çalışmamı (haftalık özet) bu arkadaşımdan gizle / yeniden göster. */
  calismamiGizle: (uid: string, gizli: boolean) => Promise<void>
}

/** Rules `dogrulanmis()` ile aynı koşul. */
export function arkadasVerilebilirMi(kimlik: Pick<KimlikKolu, 'kullanici' | 'epostaDogrulandi'>): boolean {
  return cevrimiciKullanilabilirMi(kimlik.kullanici, kimlik.epostaDogrulandi)
}

/** Kullanıcı adını yazar ve yerel profil ipucunu günceller. */
async function adiKaydet(s: ArkadasOnbellegi, uid: string, ad: string): Promise<Sonuc<Profil>> {
  const r = await s.kullaniciAdiKoy(ad, moderasyonuAl().adDegistirmeZorunlu)
  if (r.tamam) {
    yerelProfilIpucu.yaz(uid, r.deger.kullaniciAdi)
    // Zorunlu ad değişimi biter: çevrimiçi özellikler yeniden açılır.
    adSecildiIsaretle(r.deger.adDegisim)
  }
  return r
}

/**
 * Özetten öğrenilen resimler. Resimsiz özet bilinen resmi SİLMEZ: resmin
 * kaldırıldığını profil kartı söyler, özet resimsiz yazılmış olabilir.
 */
function ozetResimleri(ozetler: readonly HaftalikOzet[], uid: string) {
  return ozetler.filter((o) => o.uid !== uid && o.resim !== undefined).map((o) => [o.uid, o.resim] as const)
}

export type KullaniciAdiKolu = {
  /** `undefined`: okunuyor, `null`: henüz seçilmemiş. */
  profil: Profil | null | undefined
  mesgul: boolean
  /** Hata varsa Türkçe metin, tamamsa `null`. */
  adKoy: (ad: string) => Promise<string | null>
}

/**
 * Kurulumdaki kullanıcı adı adımı için hafif kanca: yalnız profili okur ve
 * adı yazar. `useArkadas` profil gelince arkadaş listesini ve sıralamayı da
 * okurdu (Spark okuma bütçesi; kurulumda gerekmiyor).
 */
export function useKullaniciAdi(kimlik: KimlikKolu): KullaniciAdiKolu {
  const uid = kimlik.kullanici?.uid ?? null
  const aktif = Boolean(uid && arkadasVerilebilirMi(kimlik))
  const servis = useRef<ArkadasOnbellegi | null>(null)
  const [profil, setProfil] = useState<Profil | null | undefined>(undefined)
  const [mesgul, setMesgul] = useState(false)

  useEffect(() => {
    if (!aktif || !uid) {
      servis.current = null
      setProfil(undefined)
      return
    }
    let iptal = false
    void arkadasServisiAl(uid, () => true).then(async (s) => {
      if (!s || iptal) return
      servis.current = s
      const p = await s.profilOku()
      if (iptal) return
      // Okunamazsa ad sorulur; ad zaten varsa yazım benzersizlik hatasıyla döner.
      setProfil(p.tamam ? p.deger : null)
      if (p.tamam && p.deger) yerelProfilIpucu.yaz(uid, p.deger.kullaniciAdi)
    })
    return () => {
      iptal = true
    }
  }, [aktif, uid])

  const adKoy = useCallback(
    async (ad: string): Promise<string | null> => {
      const s = servis.current
      if (!s || !uid) return 'Çevrimiçi servis hazır değil.'
      setMesgul(true)
      try {
        const r = await adiKaydet(s, uid, ad)
        if (!r.tamam) return r.hata.message
        setProfil(r.deger)
        return null
      } finally {
        setMesgul(false)
      }
    },
    [uid],
  )

  return { profil, mesgul, adKoy }
}

export function useArkadas(kimlik: KimlikKolu): ArkadasKolu {
  const uid = kimlik.kullanici?.uid ?? null
  const dogrulandi = arkadasVerilebilirMi(kimlik)
  // Askıdaki ya da yeni ad seçmesi istenen hesapta arkadaş katmanı hiç kurulmaz
  // (okuma yok, özet yayını yok); Rules ayrıca engeller.
  const moderasyon = useModerasyon()
  const aktif = Boolean(uid && dogrulandi && !moderasyon.cevrimiciEngelli)

  const servis = useRef<ArkadasOnbellegi | null>(null)
  const [kullanilabilir, setKullanilabilir] = useState(false)
  const [profil, setProfil] = useState<Profil | null | undefined>(undefined)
  const [arkadaslar, setArkadaslar] = useState<ArkadasKaydi[]>([])
  const [istekler, setIstekler] = useState<GelenIstek[]>([])
  const [engellenenler, setEngellenenler] = useState<EngelKaydi[]>([])
  const [ozetListesi, setOzetListesi] = useState<HaftalikOzet[]>([])
  const [kartlar, setKartlar] = useState<Map<string, ProfilKarti>>(new Map())
  const [hafta, setHafta] = useState<HaftaSecimi>('bu')
  const [metrik, setMetrik] = useState<Metrik>('soru')
  const [yukleniyor, setYukleniyor] = useState(false)
  const [mesgul, setMesgul] = useState(false)
  const [bilgi, setBilgi] = useState<ArkadasBilgisi | null>(null)
  /**
   * Liste ve özetler canlı dinleniyor mu. Dinleyici kurulamazsa ya da hata
   * verirse `false` olur ve eski tek seferlik okuma (önbellekli) devreye girer.
   */
  const canli = useRef(false)
  const ozetHaritasi = useRef(new Map<string, HaftalikOzet>())
  /** İlk yüklemesi yapılan `uid:ad` (aynı profil için bir kez). */
  const ilkYukleme = useRef<string | null>(null)
  /** Özete giren yerel kayıt değişince artar: kendi satırım yeniden hesaplansın. */
  const [yerelSurum, setYerelSurum] = useState(0)

  /** Hata ise iletiyi gösterir ve `true` döner (tip daraltır: devamında `deger` güvenli). */
  const hata = useCallback(<T,>(s: Sonuc<T>): s is Extract<Sonuc<T>, { tamam: false }> => {
    if (s.tamam) return false
    setBilgi({ tur: 'hata', metin: s.hata.message })
    return true
  }, [])

  const haftaKodunuAl = useCallback((h: HaftaSecimi) => (h === 'bu' ? haftaKodu(bugun()) : oncekiHafta(haftaKodu(bugun()))), [])

  /** Arkadaş listesi + sıralama (önbellekli); `zorla` önbelleği atlar. */
  const siralamayiYukle = useCallback(
    async (h: HaftaSecimi, zorla = false) => {
      const s = servis.current
      if (!s || !uid) return
      const l = await s.arkadaslar(zorla)
      if (hata(l)) return
      setArkadaslar(l.deger)
      arkadasSayisiniYaz(l.deger.length)
      const o = await s.siralamaOku(haftaKodunuAl(h), [uid, ...l.deger.map((a) => a.uid)], zorla)
      if (hata(o)) return
      ozetHaritasi.current = new Map(o.deger.map((x) => [x.uid, x]))
      setOzetListesi(o.deger)
      // Arkadaşların resimleri: bildirim kartı, oda halkası gibi özeti
      // okumayan yerler de bilsin. Geçen haftanın özeti eski resmi taşıyabilir.
      if (h === 'bu') resimleriIsle(ozetResimleri(o.deger, uid))
    },
    [uid, hata, haftaKodunuAl],
  )

  // Profil kartları (resim, vitrin): liste ya da istekler değişince eksikler okunur.
  const kartUidleri = uidAnahtari([...arkadaslar, ...istekler].map((x) => x.uid))
  const kartlariYukle = async (zorla = false) => {
    const s = servis.current
    if (!s || !kartUidleri) return
    const r = await s.kartlariOku(kartUidleri.split(','), zorla)
    if (!r.tamam || servis.current !== s) return // Kart süs: hata gösterilmez, bilinen kalır.
    setKartlar(r.deger)
    resimleriIsle([...r.deger].map(([u, k]) => [u, k.resim] as const))
  }
  const kartlariYukleRef = useRef(kartlariYukle)
  kartlariYukleRef.current = kartlariYukle
  useEffect(() => {
    if (kullanilabilir && profil) void kartlariYukleRef.current()
  }, [kullanilabilir, profil, kartUidleri])

  const siralamayiYukleRef = useRef(siralamayiYukle)
  siralamayiYukleRef.current = siralamayiYukle
  const haftaRef = useRef(hafta)
  haftaRef.current = hafta
  /** İşlemden sonra tazeleme: canlıyken dinleyici zaten getirir (ek okuma yok). */
  const tazele = useCallback((h: HaftaSecimi, zorla = false) => (canli.current ? Promise.resolve() : siralamayiYukle(h, zorla)), [siralamayiYukle])

  const yukle = useCallback(
    async (zorla = false) => {
      const s = servis.current
      if (!s || !uid) return
      setYukleniyor(true)
      setBilgi(null)
      try {
        // Kendi özetimiz güncel olsun (içerik değişmediyse ya da yakın zamanda yazıldıysa yazılmaz).
        if (profil !== null) await ozetiYayinla({ servis: s, uid, veriOku: yerelOzetVerisiniOku, zorla })
        // Canlıyken liste ve özetler dinleyiciden gelir; "Yenile" (zorla) yine de okur
        // (dinleyici takıldıysa kurtarsın).
        if (!canli.current || zorla) await siralamayiYukle(hafta, zorla)
        const g = await s.gelenIstekler()
        if (!hata(g)) setIstekler(g.deger)
        if (zorla) await kartlariYukleRef.current(true)
      } finally {
        setYukleniyor(false)
      }
    },
    [uid, profil, hafta, siralamayiYukle, hata],
  )

  // Servisi kur, profili oku.
  useEffect(() => {
    if (!aktif || !uid) {
      servis.current = null
      setKullanilabilir(false)
      setProfil(undefined)
      // Ekran açıkken askıya alınırsa (ya da çıkışta) eski liste ve istek rozeti
      // kalmasın; engel kalkınca her şey yeniden yüklensin.
      setArkadaslar([])
      setIstekler([])
      setOzetListesi([])
      setKartlar(new Map())
      ozetHaritasi.current = new Map()
      ilkYukleme.current = null
      return
    }
    let iptal = false
    void arkadasServisiAl(uid, () => true).then(async (s) => {
      if (!s || iptal) return
      servis.current = s
      setKullanilabilir(true)
      const p = await s.profilOku()
      if (iptal) return
      if (!p.tamam) {
        setBilgi({ tur: 'hata', metin: p.hata.message })
        setProfil(null)
        return
      }
      setProfil(p.deger)
      if (p.deger) yerelProfilIpucu.yaz(uid, p.deger.kullaniciAdi)
    })
    return () => {
      iptal = true
    }
  }, [aktif, uid])

  // Arkadaş listesi canlı: kabul edilen istek, çıkarma ve engelleme öbür cihazda
  // elle yenilemeden düşer. Bu etki yükleme etkisinden ÖNCE tanımlı: `canli`
  // işareti ilk yüklemede tek seferlik okumayı atlatır.
  const [canliListe, setCanliListe] = useState<string | null>(null)
  useEffect(() => {
    if (!kullanilabilir || !profil || !uid) return
    canli.current = true
    let iptal = false
    let birak: (() => void) | null = null
    void arkadaslariDinle(uid, (l) => {
      if (iptal) return
      if (!l) {
        // Dinlenemedi: tek seferlik okumaya dön.
        canli.current = false
        setCanliListe(null)
        void siralamayiYukleRef.current(haftaRef.current)
        return
      }
      servis.current?.listeyiYaz(l)
      setArkadaslar(l)
      // Arkadaş başarımları (AppShell) çevrimdışıyken de son bilineni görsün.
      arkadasSayisiniYaz(l.length)
      setCanliListe(uidAnahtari(l.map((a) => a.uid)))
    })
      .then((b) => {
        if (!b) throw new Error('dinleyici yok')
        if (iptal) b()
        else birak = b
      })
      .catch(() => {
        // Parça yüklenemedi ya da bayrak kapalı: tek seferlik okumaya dön.
        if (iptal) return
        canli.current = false
        void siralamayiYukleRef.current(haftaRef.current)
      })
    return () => {
      iptal = true
      canli.current = false
      birak?.()
      setCanliListe(null)
    }
  }, [kullanilabilir, profil, uid])

  // Seçili haftanın özetleri canlı: arkadaşın yeni sayısı ve resmi yayından
  // saniyeler sonra düşer. Liste değişince yeniden abone olunur.
  useEffect(() => {
    if (canliListe === null || !uid) return
    const uidler = [uid, ...canliListe.split(',').filter(Boolean)]
    const gecerli = new Set(uidler)
    const kod = haftaKodunuAl(hafta)
    ozetHaritasi.current = new Map([...ozetHaritasi.current].filter(([u, o]) => gecerli.has(u) && o.haftaKodu === kod))
    setOzetListesi([...ozetHaritasi.current.values()])
    let iptal = false
    let birak: (() => void) | null = null
    void ozetleriDinle(kod, uidler, (u, o) => {
      if (iptal) return
      ozetHaritasi.current = ozetHaritasiniGuncelle(ozetHaritasi.current, u, o, gecerli)
      setOzetListesi([...ozetHaritasi.current.values()])
      // Özeti olmayan arkadaşın bilinen resmi silinmesin (eski davranış).
      if (hafta === 'bu' && o) resimleriIsle(ozetResimleri([o], uid))
    })
      .then((b) => {
        if (!b) return
        if (iptal) b()
        else birak = b
      })
      .catch(() => undefined)
    return () => {
      iptal = true
      birak?.()
    }
  }, [canliListe, uid, hafta, haftaKodunuAl])

  // Kendi satırım yerelden: özete giren kayıt değişince yeniden hesaplanır.
  useEffect(() => {
    if (!kullanilabilir || !uid) return
    return depoDegisiminiIzle((a) => {
      if (ozeteGirerMi(a)) setYerelSurum((n) => n + 1)
    })
  }, [kullanilabilir, uid])

  // Profil hazır olunca (ve hafta değişince) verileri yükle.
  useEffect(() => {
    if (!kullanilabilir || !profil || !uid) return
    if (ilkYukleme.current === `${uid}:${profil.kullaniciAdi}`) return
    ilkYukleme.current = `${uid}:${profil.kullaniciAdi}`
    void yukle()
  }, [kullanilabilir, profil, uid, yukle])

  // Kabuktaki canlı istek listesi (`useGelenIstekler`). Biten istek karttan kabul
  // edilmiş olabilir: arkadaş listesi de tazelenir (değişmediyse önbellekten).
  const istekSayisi = useRef(0)
  istekSayisi.current = istekler.length
  useEffect(() => {
    if (!kullanilabilir || !profil || !uid) return
    return canliIstekleriIzle((c) => {
      if (c.uid !== uid || !c.tam) return
      const azaldi = c.istekler.length < istekSayisi.current
      setIstekler(c.istekler)
      if (azaldi) void tazele(hafta)
    })
  }, [kullanilabilir, profil, uid, hafta, tazele])

  const haftayiSec = useCallback(
    (h: HaftaSecimi) => {
      setHafta(h)
      // Canlıyken özet dinleyicisi yeni haftaya kendisi geçer.
      if (canli.current) return
      void (async () => {
        setYukleniyor(true)
        try {
          await siralamayiYukle(h)
        } finally {
          setYukleniyor(false)
        }
      })()
    },
    [siralamayiYukle],
  )

  /** Bir işlem: meşgul işareti, sonuç hata ise ileti; başarıda `sonra` çalışır. */
  const islem = useCallback(
    async (is: (s: ArkadasOnbellegi) => Promise<Sonuc<unknown>>, basari?: string, sonra?: () => Promise<void>): Promise<boolean> => {
      const s = servis.current
      if (!s) return false
      setMesgul(true)
      setBilgi(null)
      try {
        const r = await is(s)
        if (hata(r)) return false
        if (basari) setBilgi({ tur: 'bilgi', metin: basari })
        if (sonra) await sonra()
        return true
      } finally {
        setMesgul(false)
      }
    },
    [hata],
  )

  const adKoy = useCallback(
    async (ad: string): Promise<string | null> => {
      const s = servis.current
      if (!s || !uid) return 'Çevrimiçi servis hazır değil.'
      setMesgul(true)
      try {
        const r = await adiKaydet(s, uid, ad)
        if (!r.tamam) return r.hata.message
        setProfil(r.deger)
        return null
      } finally {
        setMesgul(false)
      }
    },
    [uid],
  )

  const kodlaEkle = useCallback(
    async (kod: string): Promise<string | null> => {
      const s = servis.current
      if (!s) return 'Çevrimiçi servis hazır değil.'
      setMesgul(true)
      try {
        const r = await s.kodlaIstekGonder(kod)
        return r.tamam ? null : r.hata.message
      } finally {
        setMesgul(false)
      }
    },
    [],
  )

  const yenidenYukle = useCallback(() => yukle(true), [yukle])

  /** Kararlı kimlik: ekran bunu `useEffect` bağımlılığı olarak kullanır. */
  const engelleriYukle = useCallback(async () => {
    const e = await servis.current?.engellenenler()
    if (e && !hata(e)) setEngellenenler(e.deger)
  }, [hata])

  // Bu hafta kendi satırım yerelden (bulutla max): kendi girdiğim sayı yayını beklemez.
  const gorunenOzetler = useMemo(() => {
    if (!uid || !profil || hafta !== 'bu') return ozetListesi
    const yerel = haftalikOzetHesapla(yerelOzetVerisiniOku(), bugun(), uid)
    return kendiSatirimiKoy(ozetListesi, uid, yerel, profil.kullaniciAdi)
    // `yerelSurum`: yerel kayıt değişince yeniden hesapla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ozetListesi, uid, profil, hafta, yerelSurum])
  const siralama = uid ? siralamaKur(gorunenOzetler, metrik, uid) : []
  const ozetler = new Map(gorunenOzetler.map((o) => [o.uid, o]))
  const ozetsiz = arkadaslar.filter((a) => !ozetler.has(a.uid))

  return {
    kullanilabilir,
    profil,
    arkadaslar,
    istekler,
    engellenenler,
    siralama,
    ozetsiz,
    ozetler,
    kartlar,
    hafta,
    metrik,
    yukleniyor,
    mesgul,
    bilgi,
    haftayiSec,
    metrigiSec: setMetrik,
    yenile: yenidenYukle,
    adKoy,
    kodlaEkle,
    yanitla: async (u, kabul) => {
      await islem(
        (s) => s.istegiYanitla(u, kabul),
        kabul ? 'Arkadaş eklendi.' : 'İstek reddedildi.',
        async () => {
          const g = await servis.current?.gelenIstekler()
          if (g && !hata(g)) setIstekler(g.deger)
          if (kabul) await tazele(hafta, true)
        },
      )
    },
    cikar: async (u) => {
      await islem((s) => s.arkadasiCikar(u), 'Arkadaşlıktan çıkarıldı.', () => tazele(hafta, true))
    },
    engelle: async (u, ad) => {
      await islem(
        (s) => s.engelle(u, ad),
        'Engellendi. Bu kişi sana istek gönderemez ve seni göremez.',
        async () => {
          await tazele(hafta, true)
          const g = await servis.current?.gelenIstekler()
          if (g && !hata(g)) setIstekler(g.deger)
          const e = await servis.current?.engellenenler()
          if (e && !hata(e)) setEngellenenler(e.deger)
        },
      )
    },
    engelleriYukle,
    engeliKaldir: async (u) => {
      await islem(
        (s) => s.engeliKaldir(u),
        'Engel kaldırıldı.',
        async () => {
          const e = await servis.current?.engellenenler()
          if (e && !hata(e)) setEngellenenler(e.deger)
        },
      )
    },
    sikayetEt: async (u, sebep) => {
      await islem((s) => s.sikayetEt(u, sebep), 'Şikâyetin alındı. Teşekkürler.')
    },
    calismamiGizle: async (u, gizli) => {
      await islem(
        (s) => s.calismamiGizle(u, gizli),
        undefined,
        // Canlıyken liste dinleyiciden düşer; değilken anahtar yine de hemen dönsün.
        async () => setArkadaslar((l) => l.map((a) => (a.uid === u ? { ...a, gizli } : a))),
      )
    },
  }
}
