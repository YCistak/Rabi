'use client'

import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flag,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Square,
  Star,
  Timer,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BildirimSayfasi, type BildirimKolu } from '@/components/hata-bildir'
import { Rabi } from '@/components/maskot/rabi'
import { Anahtar, GeriDugmesi } from '@/components/ui'
import {
  BOS_GECMIS,
  gecmiseYaz,
  gecmisGeriAl,
  gecmisIleriAl,
  type KaralamaGecmisi,
  type SayfaCizgisi,
} from '@/lib/cizim'
import { useGeriKatmani } from '@/lib/geri'
import { molaSuresi, sureMetni, sureSayiBirim } from '@/lib/soru-bankasi/bicim'
import { testCizimleriniOku, testCizimleriniSil, testCizimleriniYaz } from '@/lib/soru-bankasi/cizim-depo'
import type { TestCizimleri } from '@/lib/soru-bankasi/cizim-kaydi'
import { cizimOturumunuHazirla, cizimYazimiKur } from '@/lib/soru-bankasi/cizim-yazimi'
import type { BankaDersi } from '@/lib/soru-bankasi/ders'
import type { BankaKonusu } from '@/lib/soru-bankasi/dizin'
import { cevapKaydet } from '@/lib/soru-bankasi/mantik'
import { oncekiDurumlar, testDegerlendir, type OncekiDurumlar } from '@/lib/soru-bankasi/oturum'
import { oturumAnahtari, oturumUyarla, type OturumKaydi } from '@/lib/soru-bankasi/oturum-kaydi'
import {
  anlikSoruSureleri,
  sayacDuraklat,
  sayacGeriYukle,
  sayacKur,
  sayacSoruDegistir,
  sayacSurdur,
  toplamSure,
  type SureSayaci,
} from '@/lib/soru-bankasi/sure'
import { testSonucunuKaydet } from '@/lib/soru-bankasi/testler'
import type { SoruBankasiKaydi, SoruBankasiTestleri, TestSorusu } from '@/lib/soru-bankasi/tip'
import { yildizDegistir, yildizliMi, type SoruBankasiYildizlari } from '@/lib/soru-bankasi/yildiz'
import { cn } from '@/lib/utils'
import { AltOnay } from './alt-sayfa'
import { AracAyarPaneli, AracCubugu, KALINLIKLAR, type CizimAyari } from './cizim-araclari'
import { IncelemeEkrani } from './incele'
import { KaralamaKatmani, type GirdiTuru, type KaralamaAraci, type KaralamaKolu } from './karalama-katmani'
import { OptikKagit, SayfaGorunumu } from './optik'
import { dersStili, TABLET_SORU_SUTUNU, UstEtiket } from './ortak'
import { CozumKarti, SoruKagidi, type CevapBandi } from './soru-kagidi'
import { TestSonu } from './test-sonu'

type KayitYaz = (guncelle: (onceki: SoruBankasiKaydi) => SoruBankasiKaydi) => void
type TestlerYaz = (guncelle: (onceki: SoruBankasiTestleri) => SoruBankasiTestleri) => boolean
type YildizYaz = (guncelle: (onceki: SoruBankasiYildizlari) => SoruBankasiYildizlari) => void

/** Konu testi kaydedilir (yarım kalır, sonucu yazılır); serbest test (karışık, liste, tekrar) kaydedilmez. */
export type TestTanimi = { tur: 'konu'; konu: BankaKonusu; test: number } | { tur: 'serbest' }

type Gorunum = 'soru' | 'sayfa' | 'sonuc' | 'incele'

const simdi = () => performance.now()
/** Bundan kısa bakılıp hiçbir şey yapılmadan çıkılan test "yarım" sayılmaz. */
const YARIM_SAYILAN_SURE = 15000

/** Dokunmatik telefonda öğrenci önce okur (El); fare ya da kalem varsa Kalem. */
function ilkArac(): KaralamaAraci {
  if (typeof window === 'undefined') return 'el'
  return window.matchMedia('(pointer: fine)').matches ? 'kalem' : 'el'
}

function titret(desen: number | number[]) {
  try {
    const etkin = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
    if (navigator.vibrate && (!etkin || etkin.hasBeenActive)) navigator.vibrate(desen)
  } catch {
    // titreşim yoksa sessiz
  }
}

function kumeDegistir(kume: ReadonlySet<number>, sira: number, ekle: boolean): Set<number> {
  const yeni = new Set(kume)
  if (ekle) yeni.add(sira)
  else yeni.delete(sira)
  return yeni
}

/** Üst çubuktaki süre hapı: yalnız kendisi saniyede birkaç kez yenilenir. */
function SureHapi({ sureAl, goster, durdu, onBas }: { sureAl: () => number; goster: boolean; durdu: boolean; onBas: () => void }) {
  const [, yenile] = useState(0)
  useEffect(() => {
    if (!goster || durdu) return
    const zamanlayici = window.setInterval(() => yenile((n) => n + 1), 250)
    return () => window.clearInterval(zamanlayici)
  }, [goster, durdu])
  const sn = sureAl() / 1000
  const { sayi, birim } = sureSayiBirim(sn)
  return (
    <button
      type="button"
      onClick={onBas}
      aria-label={durdu ? 'Süreyi sürdür' : `Süre ${sureMetni(sn)}, mola vermek için dokun`}
      className={cn(
        'flex h-[38px] shrink-0 items-center gap-2 rounded-full bg-card text-[15px] font-black shadow-[inset_0_0_0_1.5px_var(--border),0_2px_8px_-4px_rgba(60,35,20,0.18)] active:scale-[0.96]',
        goster ? 'pr-1 pl-3' : 'px-1',
      )}
    >
      {goster && (
        <>
          <span aria-hidden className={cn('size-[7px] shrink-0 rounded-full bg-primary-parlak max-[379px]:hidden', !durdu && 'animate-pulse')} />
          <span className="rakam min-w-[52px] whitespace-nowrap">
            {sayi}
            <small className="ml-0.5 text-[11px] font-extrabold text-muted-foreground">{birim}</small>
          </span>
        </>
      )}
      <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-muted">
        {durdu ? <Play size={13} className="fill-current" aria-hidden /> : <Pause size={12} className="fill-current" aria-hidden />}
      </span>
    </button>
  )
}

/**
 * Bir test oturumu: defter sayfasında tek soru (ya da sayfa görünümü),
 * sonunda sonuç ve çözümleri inceleme.
 *
 * Defter sayfası: soru ve sıkışık şık listesi üstte, altında boş kareli
 * kâğıt; kalemle her yere yazılır. Cevap listedeki şıkka dokunarak verilir
 * (her araçta), eleme şıkkın yanındaki göz düğmesiyle; çözüm sayfanın
 * içinde, şıkların altında kart olarak açılır. Araç çubuğu ekranın altında,
 * gezinmenin üstünde; üstte yalnız ince başlık çubuğu.
 *
 * Her cevap anında doğru/yanlış gösterir ve kalıcı kayda yazılır (ilk cevap
 * kalıcı; tekrarda doğru cevap yanlışı düzeltir). Yarım konu testi (seçimler,
 * elemeler, yıldız/pas, soru başına süre, son bakılan yer) `onOturumYaz` ile
 * küçük bir kayda, çizimler IndexedDB'ye yazılır; çıkıp dönen öğrenci kaldığı
 * yerden sürer. Serbest testler (karışık, liste, tekrar) yarım kaydedilmez.
 */
export function TestOturumu({
  tanim,
  ad,
  altBaslik,
  ders,
  ogeler,
  tekrar,
  devam,
  oncekiSure,
  kayitliOturum,
  sureGoster: ilkSureGoster,
  setKayit,
  kayit,
  setTestler,
  yildizlar,
  setYildizlar,
  hataBildirimi,
  onSureGoster,
  onOturumYaz,
  onOturumSil,
  onYarimSureSil,
  onCik,
  onAnaSayfa,
  onSonraki,
  onTekrar,
  onBastan,
}: {
  tanim: TestTanimi
  /** "Test 4", "Karışık test", "Yanlışlarım". */
  ad: string
  /** Sonuç ve inceleme başlığının ikinci satırı. */
  altBaslik: string
  ders: BankaDersi
  ogeler: TestSorusu[]
  tekrar: boolean
  /** Eski sürümden kalan yarım test: önceki cevaplar sayılır, ilk boş sorudan başlar. */
  devam: boolean
  /** Eski sürümün yarım testten sakladığı toplam süre (sn). */
  oncekiSure: number
  kayitliOturum: OturumKaydi | null
  sureGoster: boolean
  kayit: SoruBankasiKaydi
  setKayit: KayitYaz
  setTestler: TestlerYaz
  yildizlar: SoruBankasiYildizlari
  setYildizlar: YildizYaz
  hataBildirimi: BildirimKolu
  onSureGoster: (goster: boolean) => void
  onOturumYaz: (kayit: OturumKaydi) => void
  onOturumSil: () => void
  onYarimSureSil: () => void
  onCik: () => void
  onAnaSayfa: () => void
  /** Sıradaki test yoksa null. */
  onSonraki: (() => void) | null
  onTekrar: (ogeler: TestSorusu[]) => void
  onBastan: () => void
}) {
  const kalici = tanim.tur === 'konu' && !tekrar
  const cizimAnahtari = tanim.tur === 'konu' && kalici ? oturumAnahtari(tanim.konu.id, tanim.test) : null
  const n = ogeler.length

  // ── Başlangıç durumu (kayıttan ya da sıfırdan) ──────────────────────────
  const [baslangic] = useState(() => (kalici && kayitliOturum ? oturumUyarla(kayitliOturum, n) : null))
  const [onceki] = useState<OncekiDurumlar>(() =>
    !baslangic && devam && tanim.tur === 'konu' ? oncekiDurumlar(kayit, tanim.konu.id, ogeler.map((o) => o.sira)) : {},
  )
  const [sira, setSira] = useState(() => {
    if (baslangic) return baslangic.sira
    if (!devam) return 0
    const ilkBos = ogeler.findIndex((_, i) => onceki[i] === undefined)
    return ilkBos === -1 ? 0 : ilkBos
  })
  // Test (yeni ya da "Kaldığın yerden devam et") her zaman tek soruyla açılır; kullanıcı istedi
  // (2026-12): sayfa görünümüyle açılınca sorular alt alta dizili geliyordu. Kayıttaki `gorunum`
  // eski kayıtlar bozulmasın diye yazılmaya devam eder ama açılışta okunmaz.
  const [gorunum, setGorunum] = useState<Gorunum>('soru')
  const [gecisYonu, setGecisYonu] = useState<'ileri' | 'geri' | null>(null)
  const [secimler, setSecimler] = useState<Record<number, number>>(() => baslangic?.secimler ?? {})
  const [elenenler, setElenenler] = useState<Record<number, number[]>>(() => baslangic?.elenenler ?? {})
  const [paslar, setPaslar] = useState<ReadonlySet<number>>(() => new Set(baslangic?.paslar ?? []))
  const [bantlar, setBantlar] = useState<Record<number, CevapBandi>>({})
  const [seri, setSeri] = useState(0)
  const [animasyon, setAnimasyon] = useState<{ sira: number; sik: number; tur: 'pop' | 'salla' } | null>(null)
  const [cizimler, setCizimler] = useState<Record<number, KaralamaGecmisi>>({})
  /** Çözüm kartı açık sorular (soruya dönünce aynı hâlde). */
  const [cozumAcik, setCozumAcik] = useState<Record<number, boolean>>({})
  const [ayar, setAyar] = useState<CizimAyari>(() => ({
    arac: ilkArac(),
    renk: { kalem: 'kursun', vurgu: 'vurgu' },
    kademe: { kalem: 1, vurgu: 1, silgi: 1 },
  }))
  const [ayarPaneli, setAyarPaneli] = useState(false)
  const [menuAcik, setMenuAcik] = useState(false)
  const [kagitAcik, setKagitAcik] = useState(false)
  const [bitirOnayi, setBitirOnayi] = useState(false)
  const [bitirisHatasi, setBitirisHatasi] = useState(false)
  const [bastanOnayi, setBastanOnayi] = useState(false)
  const [temizleOnayi, setTemizleOnayi] = useState(false)
  const [bildirimAcik, setBildirimAcik] = useState(false)
  const [kisaBildirim, setKisaBildirim] = useState<string | null>(null)
  const [duraklatildi, setDuraklatildi] = useState(false)
  const [sureGoster, setSureGoster] = useState(ilkSureGoster)
  const [bitti, setBitti] = useState(false)
  const [soruSureleri, setSoruSureleri] = useState<number[]>([])
  const [incelemeBasi, setIncelemeBasi] = useState<number | undefined>(undefined)

  const sayac = useRef<SureSayaci>(null!)
  if (!sayac.current) {
    sayac.current = baslangic
      ? sayacGeriYukle(baslangic.sureler, n, simdi(), baslangic.sira)
      : sayacKur(n, simdi(), sira, Math.max(0, oncekiSure) * 1000)
  }
  const soruKolu = useRef<KaralamaKolu>(null)

  const oge = ogeler[sira]
  const secim = secimler[sira]
  const degerlendirme = useMemo(() => testDegerlendir(ogeler.map((o) => o.soru), secimler, onceki), [ogeler, secimler, onceki])
  const yildizli = useCallback((i: number) => !!ogeler[i] && yildizliMi(yildizlar, ogeler[i].konu, ogeler[i].sira), [yildizlar, ogeler])
  const gecmis = cizimler[sira] ?? BOS_GECMIS

  // Eski sürümün "Sonra bak" işaretleri yıldıza dönüşür (aynı anlamı taşıyor).
  useEffect(() => {
    const eskiler = baslangic?.supheliler ?? []
    if (eskiler.length === 0) return
    setYildizlar((eski) => eskiler.reduce((k, i) => (ogeler[i] ? yildizDegistir(k, ogeler[i].konu, ogeler[i].sira, true) : k), eski))
    // Yalnız açılışta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const bildir = (metin: string) => setKisaBildirim(metin)
  useEffect(() => {
    if (!kisaBildirim) return
    const z = window.setTimeout(() => setKisaBildirim(null), 2200)
    return () => window.clearTimeout(z)
  }, [kisaBildirim])

  // ── Süre ────────────────────────────────────────────────────────────────
  useEffect(() => {
    sayac.current = sayacSoruDegistir(sayac.current, sira, simdi())
  }, [sira])
  const sureAl = useCallback(() => toplamSure(sayac.current, simdi()), [])
  const molaVer = (durdur: boolean) => {
    if (bitti) return
    sayac.current = durdur ? sayacDuraklat(sayac.current, simdi()) : sayacSurdur(sayac.current, simdi())
    setDuraklatildi(durdur)
    if (durdur) setMenuAcik(false)
  }

  // ── Kayıt: yarım test ve çizimler ───────────────────────────────────────
  /** Kayıt artık yazılmasın (bitti ya da baştan başlatılıyor). */
  const kayitKapali = useRef(!kalici)
  const cizimlerRef = useRef(cizimler)
  const [cizimDurumu, setCizimDurumu] = useState<'yukleniyor' | 'hazir' | 'hata'>(() => (cizimAnahtari ? 'yukleniyor' : 'hazir'))
  const [cizimDenemesi, setCizimDenemesi] = useState(0)
  const cizimHazir = cizimDurumu === 'hazir'
  const cizimYazimi = useMemo(() => cizimYazimiKur(() => !kayitKapali.current), [])
  const yildizliSiralar = ogeler.flatMap((_, i) => (yildizli(i) ? [i] : []))
  const kaydetRef = useRef<() => void>(() => {})
  kaydetRef.current = () => {
    if (kayitKapali.current) return
    const sureler = anlikSoruSureleri(sayac.current, simdi()).map(Math.round)
    const isVar =
      Object.keys(secimler).length > 0 ||
      Object.keys(elenenler).length > 0 ||
      paslar.size > 0 ||
      Object.values(cizimlerRef.current).some((g) => g.cizgiler.length > 0) ||
      sureler.reduce((a, b) => a + b, 0) >= YARIM_SAYILAN_SURE
    if (!isVar && !baslangic) return
    onOturumYaz({
      // Mod seçimi kalktı (her test anında gösterir); kayıt biçimi geriye uyumlu kalsın diye yazılıyor.
      mod: 'alistirma',
      sira,
      gorunum: gorunum === 'sayfa' ? 'sayfa' : 'soru',
      secimler,
      elenenler,
      supheliler: yildizliSiralar,
      paslar: [...paslar].sort((a, b) => a - b),
      sureler,
      zaman: Date.now(),
    })
  }
  const cizimVar = Object.values(cizimler).some((g) => g.cizgiler.length > 0)
  const yildizAnahtari = yildizliSiralar.join(',')
  useEffect(() => {
    kaydetRef.current()
  }, [secimler, elenenler, paslar, sira, gorunum, cizimVar, yildizAnahtari])
  useEffect(
    () => () => {
      cizimYazimi.yaz()
      kaydetRef.current()
    },
    [cizimYazimi],
  )
  useEffect(() => {
    if (bitti) return
    const gorunurluk = () => {
      if (document.hidden) {
        sayac.current = sayacDuraklat(sayac.current, simdi())
        cizimYazimi.yaz()
        kaydetRef.current()
      } else if (!duraklatildi) sayac.current = sayacSurdur(sayac.current, simdi())
    }
    document.addEventListener('visibilitychange', gorunurluk)
    return () => document.removeEventListener('visibilitychange', gorunurluk)
  }, [bitti, duraklatildi, cizimYazimi])

  // Eski çizimleri görmeden düzenlemeye izin verme; eksik bir kayıtla üzerine yazılmasın.
  const kaldigiYerden = baslangic != null
  useEffect(() => {
    if (!cizimAnahtari) return
    return cizimOturumunuHazirla<TestCizimleri>(
      () => (kaldigiYerden ? testCizimleriniOku(cizimAnahtari) : testCizimleriniSil(cizimAnahtari).then(() => ({}))),
      (okunan) => {
        if (kayitKapali.current) return
        const yeni: Record<number, KaralamaGecmisi> = {}
        for (const [s, cizgiler] of Object.entries(okunan)) yeni[Number(s)] = { ...BOS_GECMIS, cizgiler }
        cizimlerRef.current = yeni
        setCizimler(yeni)
        setCizimDurumu('hazir')
      },
      () => {
        if (!kayitKapali.current) setCizimDurumu('hata')
      },
    )
  }, [cizimAnahtari, kaldigiYerden, cizimDenemesi])

  // ── Gezinme ─────────────────────────────────────────────────────────────
  // Yeni soru en üstten açılır; çizimler ve çözüm kartının hâli o soruda kalır.
  const git = (hedef: number, gecis = true) => {
    if (hedef < 0 || hedef >= n || hedef === sira) return
    setGecisYonu(gecis ? (hedef > sira ? 'ileri' : 'geri') : null)
    setSira(hedef)
    setAyarPaneli(false)
    setAnimasyon(null)
  }

  const bitir = () => {
    if (bitti) return
    setBitirOnayi(false)
    // Başarısız yazımda sayaç ve oturum olduğu gibi kalmalı.
    const bitisAni = simdi()
    const bitisSayaci = sayacDuraklat(sayac.current, bitisAni)
    const sureler = anlikSoruSureleri(bitisSayaci, bitisAni).map((ms) => ms / 1000)
    const tamamla = () => {
      sayac.current = bitisSayaci
      setDuraklatildi(false)
      setSoruSureleri(sureler)
      setBitirisHatasi(false)
      kayitKapali.current = true
      cizimYazimi.iptal()
      if (kalici) {
        onOturumSil()
        if (cizimAnahtari) void testCizimleriniSil(cizimAnahtari).catch(() => {})
      }
      onYarimSureSil()
      setBitti(true)
      setMenuAcik(false)
      setGorunum('sonuc')
    }
    if (tanim.tur === 'konu' && kalici) {
      const { dogru, yanlis, bos } = degerlendirme
      const toplam = sureler.reduce((a, b) => a + b, 0)
      const kaydedildi = testSonucunuKaydet(
        setTestler,
        tanim.konu.id,
        tanim.test,
        { sure: Math.round(toplam), dogru, yanlis, bos, tarih: new Date().toISOString() },
        tamamla,
      )
      if (!kaydedildi) setBitirisHatasi(true)
      return
    }
    tamamla()
  }
  const bitirIste = () => {
    if (degerlendirme.bos > 0) setBitirOnayi(true)
    else bitir()
  }

  const testtenCik = () => {
    cizimYazimi.yaz()
    kaydetRef.current()
    onCik()
  }
  const geri = () => {
    if (menuAcik) setMenuAcik(false)
    else if (ayarPaneli) setAyarPaneli(false)
    else if (gorunum === 'sonuc') onCik()
    else testtenCik()
  }
  useGeriKatmani(gorunum !== 'incele', geri)

  // ── Cevap, eleme, yıldız ────────────────────────────────────────────────
  /** Açılan çözüm kartına kaydırılsın (soru kökü görünür kalarak). */
  const kartaKaydir = useRef(false)
  const cozumuAc = (hedef: number, acik: boolean) => {
    setCozumAcik((eski) => ({ ...eski, [hedef]: acik }))
    if (acik && hedef === sira) kartaKaydir.current = true
  }
  useEffect(() => {
    if (!kartaKaydir.current) return
    kartaKaydir.current = false
    const kart = document.querySelector('[data-cozum-karti]')
    if (kart) soruKolu.current?.gorunurYap(kart)
  }, [cozumAcik, sira])
  const sec = (hedef: number, sik: number) => {
    if (bitti || secimler[hedef] !== undefined || !ogeler[hedef]) return
    const dogru = sik === ogeler[hedef].soru.dogru
    const yeniSeri = dogru ? seri + 1 : 0
    setSeri(yeniSeri)
    setSecimler((eski) => ({ ...eski, [hedef]: sik }))
    if (paslar.has(hedef)) setPaslar((eski) => kumeDegistir(eski, hedef, false))
    if ((elenenler[hedef] ?? []).includes(sik)) {
      setElenenler((eski) => ({ ...eski, [hedef]: (eski[hedef] ?? []).filter((s) => s !== sik) }))
    }
    setBantlar((eski) => ({
      ...eski,
      [hedef]: { dogru, sure: anlikSoruSureleri(sayac.current, simdi())[hedef] / 1000, seri: yeniSeri },
    }))
    setKayit((eski) => cevapKaydet(eski, ogeler[hedef].konu, ogeler[hedef].sira, dogru ? 'd' : 'y', tekrar))
    if (hedef === sira && gorunum === 'soru') {
      setAnimasyon({ sira: hedef, sik, tur: dogru ? 'pop' : 'salla' })
      // Yanlışta çözüm şıkların altında açılır, sayfa ona kayar.
      if (!dogru) cozumuAc(hedef, true)
    }
    titret(dogru ? 18 : [24, 50, 24])
  }
  const ele = (hedef: number, sik: number) => {
    if (bitti || secimler[hedef] !== undefined) return
    setElenenler((eski) => {
      const mevcut = eski[hedef] ?? []
      const guncel = mevcut.includes(sik) ? mevcut.filter((s) => s !== sik) : [...mevcut, sik]
      const yeni = { ...eski }
      if (guncel.length === 0) delete yeni[hedef]
      else yeni[hedef] = guncel
      return yeni
    })
    titret(12)
  }
  const yildizDegis = () => {
    const ekle = !yildizli(sira)
    setYildizlar((eski) => yildizDegistir(eski, oge.konu, oge.sira, ekle))
    bildir(ekle ? 'Yıldızlı sorulara eklendi' : 'Yıldız kaldırıldı')
  }
  const anaDugme = () => {
    if (sira === n - 1) return bitirIste()
    if (secim === undefined && onceki[sira] === undefined) setPaslar((eski) => kumeDegistir(eski, sira, true))
    git(sira + 1)
  }

  // ── Karalama ────────────────────────────────────────────────────────────
  const gecmisiDegistir = (degistir: (g: KaralamaGecmisi) => KaralamaGecmisi) => {
    if (!cizimHazir) return
    const eski = cizimlerRef.current
    const yeni = { ...eski, [sira]: degistir(eski[sira] ?? BOS_GECMIS) }
    cizimlerRef.current = yeni
    setCizimler(yeni)
    if (cizimAnahtari && !kayitKapali.current) {
      cizimYazimi.planla(() => {
        const yazilacak = Object.fromEntries(Object.entries(yeni).map(([s, g]) => [s, g.cizgiler]))
        void testCizimleriniYaz(cizimAnahtari, yazilacak).catch(() => {})
      })
    }
  }
  const geriAl = () => gecmisiDegistir(gecmisGeriAl)
  const ileriAl = () => gecmisiDegistir(gecmisIleriAl)
  const temizle = () => gecmisiDegistir((g) => (g.cizgiler.length === 0 ? g : gecmiseYaz(g, [])))
  // Çizginin bölgesini (soru ya da kâğıt) yüzey belirler.
  const cizgiEkle = (cizgi: SayfaCizgisi) => gecmisiDegistir((g) => gecmiseYaz(g, [...g.cizgiler, cizgi]))

  const aracSecildi = useRef(false)
  const aracSec = (yeni: KaralamaAraci) => {
    aracSecildi.current = true
    setAyar((eski) => ({ ...eski, arac: yeni }))
    // El'de ayar düğmesi pasif; açık kart kalmasın.
    if (yeni === 'el') setAyarPaneli(false)
  }
  const girdiGeldi = (tur: GirdiTuru): KaralamaAraci => {
    if (!cizimHazir) return 'el'
    // Kalem ya da fare görülünce, öğrenci araç seçmediyse El'den Kalem'e geç.
    if (!aracSecildi.current && tur !== 'touch' && ayar.arac === 'el') {
      setAyar((eski) => ({ ...eski, arac: 'kalem' }))
      return 'kalem'
    }
    return ayar.arac
  }
  const arac = cizimHazir ? ayar.arac : 'el'
  const kalinlik = arac === 'el' ? 3 : KALINLIKLAR[arac][ayar.kademe[arac]]
  const renk = arac === 'vurgu' ? ayar.renk.vurgu : ayar.renk.kalem

  // ── Klavye (masaüstü) ───────────────────────────────────────────────────
  const tusRef = useRef<(olay: KeyboardEvent) => void>(() => {})
  tusRef.current = (olay: KeyboardEvent) => {
    if (gorunum !== 'soru' || duraklatildi) return
    const hedef = olay.target as HTMLElement | null
    if (hedef?.closest('input, textarea, [contenteditable="true"], [role="slider"]')) return
    if (document.querySelector('[role="dialog"]:not([data-arac-paneli]), [role="alertdialog"]')) return
    const ctrl = olay.ctrlKey || olay.metaKey
    const tus = olay.key.toLocaleLowerCase('tr-TR')
    if (ctrl && tus === 'z') {
      olay.preventDefault()
      if (olay.shiftKey) ileriAl()
      else geriAl()
      return
    }
    if (ctrl && tus === 'y') {
      olay.preventDefault()
      ileriAl()
      return
    }
    if (ctrl || olay.altKey) return
    const rakamSik = '12345'.indexOf(tus)
    const sik = rakamSik !== -1 ? rakamSik : 'abcde'.indexOf(tus)
    if (sik !== -1 && tus.length === 1) {
      olay.preventDefault()
      sec(sira, sik)
      return
    }
    const islem: Record<string, () => void> = {
      arrowright: () => git(sira + 1),
      arrowleft: () => git(sira - 1),
      arrowdown: () => soruKolu.current?.kaydir(80),
      arrowup: () => soruKolu.current?.kaydir(-80),
      pagedown: () => soruKolu.current?.sayfaKaydir(1),
      pageup: () => soruKolu.current?.sayfaKaydir(-1),
    }
    if (islem[tus]) {
      olay.preventDefault()
      islem[tus]()
    }
  }
  useEffect(() => {
    const dinle = (olay: KeyboardEvent) => tusRef.current(olay)
    window.addEventListener('keydown', dinle)
    return () => window.removeEventListener('keydown', dinle)
  }, [])

  // ── Sonuç ve inceleme ───────────────────────────────────────────────────
  const tumCizimler = useMemo(
    () => Object.fromEntries(Object.entries(cizimler).map(([s, g]) => [s, g.cizgiler])) as Record<number, SayfaCizgisi[]>,
    [cizimler],
  )
  if (gorunum === 'sonuc' || gorunum === 'incele') {
    return (
      <>
        <TestSonu
          baslik={ad}
          alt={altBaslik}
          ders={ders}
          degerlendirme={degerlendirme}
          sureler={soruSureleri}
          sonrakiVar={onSonraki !== null}
          onKapat={onCik}
          onIncele={(i) => {
            setIncelemeBasi(i)
            setGorunum('incele')
          }}
          onYanlislariTekrar={() => onTekrar(ogeler.filter((_, i) => degerlendirme.sonuclar[i] !== 'd'))}
          onAnaSayfa={onAnaSayfa}
          onSonraki={() => onSonraki?.()}
        />
        {gorunum === 'incele' && (
          <IncelemeEkrani
            baslik="Çözümü incele"
            alt={`${ad} · ${altBaslik}`}
            ders={ders}
            ogeler={ogeler}
            secimler={secimler}
            sureler={soruSureleri}
            yildizli={yildizli}
            cizimler={tumCizimler}
            suzgecli
            baslangic={incelemeBasi}
            onGeri={() => setGorunum('sonuc')}
          />
        )}
      </>
    )
  }

  // ── Soru çözme ekranı ───────────────────────────────────────────────────
  const sonSoru = sira === n - 1
  const cevapli = secim !== undefined || onceki[sira] !== undefined
  const bildirimKimligi = oge ? `${oge.konu}#${oge.sira}` : ''
  const aracAyari: CizimAyari = { ...ayar, arac }
  const tekSoru = gorunum === 'soru'
  const kartAcik = secim !== undefined && !!cozumAcik[sira]

  return (
    <div className="tam-ekran-katman fixed inset-0 z-50 bg-background" style={dersStili(ders)}>
      {/* Tablette ekranın tamamı: soru solda okunur genişlikte, sağı kâğıt. */}
      <main className="relative mx-auto flex h-full max-w-md flex-col pt-[var(--guvenli-ust)] tablet:max-w-none">
        <div className="relative z-[12] flex h-[52px] shrink-0 items-center gap-1 bg-background px-1.5">
          <GeriDugmesi onClick={testtenCik} etiket={kalici ? 'Testten çık (kaldığın yer kaydedilir)' : 'Testten çık'} />
          <button
            type="button"
            onClick={() => setKagitAcik(true)}
            aria-label="Cevap kâğıdını aç"
            className="rakam ml-0.5 flex h-[38px] items-center gap-1.5 rounded-xl bg-muted pr-2 pl-2.5 text-[15px] font-black whitespace-nowrap active:scale-[0.96]"
          >
            <b>{sira + 1}</b>
            <span className="font-extrabold text-muted-foreground">/ {n}</span>
            <ChevronDown size={15} aria-hidden />
          </button>
          <span className="flex-1" />
          <SureHapi sureAl={sureAl} goster={sureGoster} durdu={duraklatildi} onBas={() => molaVer(!duraklatildi)} />
          <button
            type="button"
            onClick={yildizDegis}
            aria-pressed={yildizli(sira)}
            aria-label={yildizli(sira) ? 'Yıldızı kaldır' : 'Yıldızla'}
            className={cn('grid size-11 shrink-0 place-items-center rounded-[14px] active:scale-[0.94] active:bg-muted', yildizli(sira) && 'text-warning')}
          >
            <Star size={21} className={cn(yildizli(sira) && 'fill-current')} />
          </button>
          <button
            type="button"
            onClick={() => setMenuAcik((m) => !m)}
            aria-label="Diğer"
            aria-expanded={menuAcik}
            className="grid size-11 shrink-0 place-items-center rounded-[14px] active:scale-[0.94] active:bg-muted"
          >
            <MoreVertical size={22} />
          </button>
        </div>
        <div className="relative z-[12] flex h-[3px] shrink-0 gap-0.5 bg-background px-3.5" aria-hidden>
          {degerlendirme.sonuclar.map((d, i) => (
            <i
              key={i}
              className={cn(
                'flex-1 rounded-sm transition-colors',
                d === 'd' ? 'bg-success-dolu' : d === 'y' ? 'bg-danger-dolu' : i === sira ? 'bg-foreground/55' : 'bg-border',
              )}
            />
          ))}
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className={cn('relative min-h-0 flex-1', !tekSoru && 'mt-1.5')}>
            {gorunum === 'sayfa' ? (
              <SayfaGorunumu
                baslik={ad}
                ustYazi={altBaslik}
                ogeler={ogeler}
                secimler={secimler}
                elenenler={elenenler}
                sira={sira}
                onSec={(i, sik) => {
                  setSira(i)
                  sec(i, sik)
                }}
                onCoz={(i) => {
                  setGorunum('soru')
                  setGecisYonu(null)
                  setSira(i)
                }}
              />
            ) : (
              <KaralamaKatmani
                ref={soruKolu}
                sayfaAnahtari={sira}
                gecisYonu={gecisYonu}
                cizgiler={gecmis.cizgiler}
                arac={arac}
                renk={renk}
                kalinlik={kalinlik}
                onCizgiEkle={cizgiEkle}
                onGirdi={girdiGeldi}
                gecilebilir={(yon) => sira + yon >= 0 && sira + yon < n}
                onYatayGecis={(yon) => git(sira + yon)}
                enAzOlcek={0.5}
                kareli
                yakinlikGostergesi="ust"
                kagitUstu={
                  arac === 'el' &&
                  cizimHazir &&
                  gecmis.cizgiler.length === 0 && (
                    <div className="flex justify-center pt-5">
                      <button
                        type="button"
                        onClick={() => aracSec('kalem')}
                        className="flex h-11 items-center gap-2 rounded-full bg-[color-mix(in_srgb,var(--card)_80%,transparent)] px-4 text-[14px] font-extrabold text-muted-foreground shadow-[inset_0_0_0_1.5px_var(--border)] active:scale-[0.97]"
                      >
                        <Pencil size={16} aria-hidden /> Kalemi seç, buraya yaz
                      </button>
                    </div>
                  )
                }
              >
                <div data-defter-sutunu className={TABLET_SORU_SUTUNU}>
                <SoruKagidi
                  soru={oge.soru}
                  numara={sira + 1}
                  baslik={`${ad} · ${altBaslik}`}
                  kip="coz"
                  secim={secim}
                  elenenler={elenenler[sira]}
                  bant={
                    // Kaldığı yerden dönülen testte bant kayıtta yok; seçimden yeniden kurulur.
                    bantlar[sira] ??
                    (secim !== undefined
                      ? { dogru: secim === oge.soru.dogru, sure: anlikSoruSureleri(sayac.current, simdi())[sira] / 1000, seri: 0 }
                      : undefined)
                  }
                  animasyon={animasyon?.sira === sira ? animasyon : null}
                  cozumAcik={kartAcik}
                  onSec={(sik) => sec(sira, sik)}
                  onEle={(sik) => ele(sira, sik)}
                  onCozum={() => cozumuAc(sira, !kartAcik)}
                />
                {kartAcik && <CozumKarti soru={oge.soru} secim={secim} kip="coz" onKapat={() => cozumuAc(sira, false)} />}
                </div>
              </KaralamaKatmani>
            )}

            {tekSoru && cizimDurumu !== 'hazir' && (
              <div
                role="status"
                className="absolute top-[60px] left-1/2 z-10 -translate-x-1/2 rounded-full bg-card px-3.5 py-2 text-[13px] font-bold whitespace-nowrap text-muted-foreground shadow-[0_0_0_1px_var(--border),0_6px_16px_-8px_rgba(0,0,0,0.3)]"
              >
                {cizimDurumu === 'yukleniyor' ? (
                  'Çizimler hazırlanıyor…'
                ) : (
                  <>
                    Çizimler açılamadı.
                    <button
                      type="button"
                      className="ml-2 font-black underline"
                      onClick={() => {
                        setCizimDurumu('yukleniyor')
                        setCizimDenemesi((d) => d + 1)
                      }}
                    >
                      Tekrar dene
                    </button>
                  </>
                )}
              </div>
            )}

            {kisaBildirim && (
              <div
                role="status"
                className="pointer-events-none absolute bottom-3 left-1/2 z-30 w-max max-w-[320px] -translate-x-1/2 rounded-[14px] bg-ters px-4 py-[11px] text-center text-[14px] leading-snug font-extrabold text-ters-yazi shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)]"
              >
                {kisaBildirim}
              </div>
            )}
          </div>

          <div className="relative z-[12] shrink-0 border-t border-border bg-background px-2.5 pt-1 pb-[calc(var(--guvenli-alt)+8px)]">
            {/* Tablette araç çubuğu ve gezinme altta ortada, telefondaki eninde. */}
            <div className="tablet:mx-auto tablet:max-w-[30rem]">
            {tekSoru && (
              <div className="mb-1">
                <AracCubugu
                  ayar={aracAyari}
                  geriAlinabilir={gecmis.geri.length > 0}
                  ayarAcik={ayarPaneli && arac !== 'el'}
                  kilitli={!cizimHazir}
                  onSec={aracSec}
                  onGeriAl={geriAl}
                  onAyar={() => setAyarPaneli((a) => !a)}
                />
                {ayarPaneli && arac !== 'el' && (
                  <AracAyarPaneli
                    ayar={aracAyari}
                    ileriAlinabilir={gecmis.ileri.length > 0}
                    cizgiVar={gecmis.cizgiler.length > 0}
                    onRenk={(r) => setAyar((eski) => ({ ...eski, renk: { ...eski.renk, [eski.arac === 'vurgu' ? 'vurgu' : 'kalem']: r } }))}
                    onKademe={(k) =>
                      setAyar((eski) => ({
                        ...eski,
                        kademe: { ...eski.kademe, [eski.arac === 'silgi' ? 'silgi' : eski.arac === 'vurgu' ? 'vurgu' : 'kalem']: k },
                      }))
                    }
                    onIleriAl={ileriAl}
                    onTemizle={() => {
                      setAyarPaneli(false)
                      setTemizleOnayi(true)
                    }}
                  />
                )}
              </div>
            )}
            {bitirisHatasi && (
              <p role="alert" className="mb-2 text-center text-sm font-bold text-danger">
                Test sonucu kaydedilemedi. Cevapların ve karalamaların duruyor; tekrar Bitir'e basabilirsin.
              </p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => git(sira - 1)}
                disabled={sira === 0}
                aria-label="Önceki soru"
                className="grid size-12 shrink-0 place-items-center rounded-full bg-muted active:scale-[0.93] disabled:opacity-30"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                onClick={anaDugme}
                className={cn(
                  'flex h-12 flex-1 items-center justify-center gap-2 rounded-[16px] text-[16.5px] font-black transition active:scale-[0.97]',
                  sonSoru ? 'bg-success-dolu text-white' : cevapli ? 'bg-primary-parlak text-white' : 'bg-muted text-foreground',
                )}
              >
                {sonSoru ? (
                  <>
                    <Check size={20} strokeWidth={3} aria-hidden /> Bitir
                  </>
                ) : cevapli ? (
                  <>
                    Sonraki <ArrowRight size={19} aria-hidden />
                  </>
                ) : (
                  'Boş geç'
                )}
              </button>
              <button
                type="button"
                onClick={() => git(sira + 1)}
                disabled={sonSoru}
                aria-label="Sonraki soru"
                className="grid size-12 shrink-0 place-items-center rounded-full bg-muted active:scale-[0.93] disabled:opacity-30"
              >
                <ChevronRight size={24} />
              </button>
            </div>
            </div>
          </div>

          {duraklatildi && (
            <div
              role="dialog"
              aria-label="Mola"
              className="katman-zemin absolute inset-0 z-[13] flex items-center justify-center bg-[color-mix(in_srgb,var(--background)_52%,transparent)] p-6 backdrop-blur-md backdrop-saturate-[0.9]"
            >
              <div className="alt-pencere-girisi w-full max-w-[280px] rounded-[26px] bg-card px-[18px] pt-2 pb-[18px] text-center shadow-[0_24px_50px_-18px_rgba(60,35,20,0.45),0_0_0_1px_var(--border)]">
                <div className="mola-nefes mx-auto -mb-0.5 w-fit">
                  <Rabi poz="bagdas" boyut={92} etiket="bağdaş kurmuş bekliyor" />
                </div>
                <UstEtiket>Süre durdu</UstEtiket>
                <div className="rakam mt-1 text-[40px] leading-[1.15] font-black tracking-tight">{molaSuresi(sureAl() / 1000)}</div>
                <p className="mt-1 mb-4 text-[13px] font-bold text-muted-foreground">
                  {ad} · {sira + 1}. soru
                </p>
                <button
                  type="button"
                  onClick={() => molaVer(false)}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary-parlak text-[16px] font-black text-white active:scale-[0.98]"
                >
                  <Play size={18} className="fill-current" aria-hidden /> Devam et
                </button>
              </div>
            </div>
          )}
        </div>

        {menuAcik && (
          <>
            <button type="button" aria-label="Menüyü kapat" className="absolute inset-0 z-[39] cursor-default" onClick={() => setMenuAcik(false)} />
            <div
              role="menu"
              className="menu-girisi absolute top-[calc(var(--guvenli-ust)+56px)] right-2.5 z-40 w-[258px] rounded-[18px] bg-card p-1.5 shadow-[0_18px_40px_-10px_rgba(40,25,15,0.35),0_0_0_1px_var(--border)]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuAcik(false)
                  setGorunum((g) => (g === 'sayfa' ? 'soru' : 'sayfa'))
                }}
                className="flex min-h-12 w-full items-center gap-[11px] rounded-xl px-2.5 text-left text-[15px] font-extrabold active:bg-muted"
              >
                {gorunum === 'sayfa' ? <Square size={19} aria-hidden /> : <BookOpen size={19} aria-hidden />}
                {gorunum === 'sayfa' ? 'Tek soru görünümü' : 'Sayfa görünümü'}
              </button>
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={sureGoster}
                onClick={() => {
                  setSureGoster(!sureGoster)
                  onSureGoster(!sureGoster)
                }}
                className="flex min-h-12 w-full items-center gap-[11px] rounded-xl px-2.5 text-left text-[15px] font-extrabold active:bg-muted"
              >
                <Timer size={19} aria-hidden /> Süreyi göster
                <span className="flex-1" />
                <Anahtar acik={sureGoster} />
              </button>
              <div className="mx-2 my-1 h-px bg-border" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuAcik(false)
                  const bildirildi = hataBildirimi.bildirimler.some((b) => b.kimlik === bildirimKimligi)
                  if (!bildirildi && hataBildirimi.sinirda) bildir('Günlük bildirim sınırına ulaştın.')
                  else setBildirimAcik(true)
                }}
                className="flex min-h-12 w-full items-center gap-[11px] rounded-xl px-2.5 text-left text-[15px] font-extrabold active:bg-muted"
              >
                <Flag size={19} aria-hidden /> Bu soruda hata bildir
              </button>
              {kalici && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuAcik(false)
                    setBastanOnayi(true)
                  }}
                  className="flex min-h-12 w-full items-center gap-[11px] rounded-xl px-2.5 text-left text-[15px] font-extrabold text-danger active:bg-muted"
                >
                  <RotateCcw size={19} aria-hidden /> Testi baştan başlat
                </button>
              )}
            </div>
          </>
        )}
      </main>

      {kagitAcik && (
        <OptikKagit
          ad={ad}
          ogeler={ogeler}
          secimler={secimler}
          elenenler={elenenler}
          yildizli={yildizli}
          paslar={paslar}
          sira={sira}
          sayfaGorunumu={gorunum === 'sayfa'}
          onGit={(i) => (gorunum === 'sayfa' ? setSira(i) : git(i))}
          onSec={sec}
          onGorunum={() => setGorunum((g) => (g === 'sayfa' ? 'soru' : 'sayfa'))}
          onBitir={bitirIste}
          onKapat={() => setKagitAcik(false)}
        />
      )}
      {bitirOnayi && (
        <AltOnay
          baslik="Testi bitirelim mi?"
          aciklama={
            <>
              <b className="rakam text-foreground">{degerlendirme.bos}</b> soru boş. Boşlar sonuçta “boş” sayılır; istersen önce onlara dön.
            </>
          }
          iptalMetni="Boşlara dön"
          onayMetni="Yine de bitir"
          ek={(kapat) => (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {degerlendirme.sonuclar.flatMap((d, i) =>
                d === '-'
                  ? [
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          kapat(() => {
                            setGorunum('soru')
                            git(i)
                          })
                        }
                        className="rakam size-11 rounded-xl bg-muted font-black"
                      >
                        {i + 1}
                      </button>,
                    ]
                  : [],
              )}
            </div>
          )}
          onOnayla={bitir}
          onKapat={() => setBitirOnayi(false)}
        />
      )}
      {bastanOnayi && (
        <AltOnay
          baslik="Test baştan başlasın mı?"
          aciklama="Bu testteki işaretlerin, süren ve karalamaların silinir. Kayda geçen cevapların kalır."
          onayMetni="Baştan başlat"
          tehlikeli
          onOnayla={() => {
            kayitKapali.current = true
            cizimYazimi.iptal()
            onBastan()
          }}
          onKapat={() => setBastanOnayi(false)}
        />
      )}
      {temizleOnayi && (
        <AltOnay
          baslik="Bu sorudaki çizimler silinsin mi?"
          aciklama="Bu sorunun sayfasındaki her şey gider. İstersen “Geri al” ile geri getirirsin."
          onayMetni="Temizle"
          tehlikeli
          onOnayla={temizle}
          onKapat={() => setTemizleOnayi(false)}
        />
      )}
      {bildirimAcik && oge && (
        <BildirimSayfasi
          soru={{ kimlik: bildirimKimligi, oyun: 'soru-bankasi', soruMetni: oge.soru.soru, cevapMetni: oge.soru.siklar[oge.soru.dogru] }}
          kol={hataBildirimi}
          kayit={hataBildirimi.bildirimler.find((b) => b.kimlik === bildirimKimligi)}
          onKapat={() => setBildirimAcik(false)}
        />
      )}
    </div>
  )
}
