'use client'

import { Minus, Plus } from 'lucide-react'
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { geriKaydirmayiKilitle } from '@/lib/geri-kaydirma'
import {
  DOKUNUS_HAREKET_ESIGI,
  DOKUNUS_SURE_ESIGI,
  noktalariSeyrelt,
  silgiDegiyorMu,
  yolParcasi,
  yumusakYol,
  type Murekkep,
  type SayfaCizgisi,
  type SayfaNoktasi,
  type YolKomutu,
} from '@/lib/cizim'
import {
  ATALET_EN_AZ_HIZ,
  ataletAdimi,
  ciftDokunmaGorunumu,
  GORUNUM_BASI,
  gorunumKaydir,
  gorunumOlcekle,
  gorunumSinirla,
  hizOlc,
  icerikNoktasi,
  kistirmaGorunumu,
  lastikPayi,
  OLCEK_EN_COK,
  sigdirmaOlcegi,
  tekerlekFarki,
  tekerlekOlcegi,
  yakinlikAdimi,
  yatayEksenMi,
  yatayGecis,
  type Gorunum,
  type GorusOlcusu,
  type Nokta,
  type ParmakCifti,
} from '@/lib/soru-bankasi/gorunum'

export type KaralamaAraci = 'kalem' | 'vurgu' | 'silgi' | 'el'
export type GirdiTuru = 'mouse' | 'pen' | 'touch'

/** Sayfanın dışarıdan (klavye, düğme) sürülmesi. */
export type KaralamaKolu = {
  /** Artı aşağı. */
  kaydir: (dy: number) => void
  sayfaKaydir: (yon: 1 | -1) => void
  /** − / + ile aynı: %25'lik adım. */
  yakinlikAdimi: (yon: 1 | -1) => void
  /** Geçerli yakınlık (1 = %100). */
  yakinlik: () => number
  /** Öğe görüş alanının altında kaldıysa, üstü görünür kalacak kadar yumuşakça kaydırır. */
  gorunurYap: (oge: Element) => void
  /** İçeriğin %100'deki yüksekliği (panelin ilk boyu buna göre). */
  icerikYuksekligi: () => number
}

/** Vurgulayıcının saydamlığı: canlıda tuvalin CSS opaklığı, bitmişte `globalAlpha`. */
const VURGU_SAYDAMLIK = 0.38
const UZUN_BASIS_MS = 450
const CIFT_DOKUNMA_MS = 300
const CIFT_DOKUNMA_UZAKLIK = 30
/** İkinci parmak bu kadar erken gelirse ilk parmağın başlattığı çizgi kıstırmanın parçasıydı: atılır. */
const KISTIRMA_PAYI_MS = 180
/** Seyreltme toleransı, ekran pikseli: gözle ayırt edilmeyecek kadar küçük. */
const SEYRELTME = 0.35
/** Şıkkı sola kaydırarak eleme: bu kadar (içerik pikseli) çekilince bırakmak eler. */
const SIK_ELEME_ESIGI = 52
const SIK_KAYMA_SINIRI = 96

type Isaretci = {
  tur: GirdiTuru
  bas: { x: number; y: number; zaman: number }
  son: Nokta
  hedef: Element | null
  rol: 'cizim' | 'silgi' | 'kaydir' | 'kistir' | 'bos'
  hareketli: boolean
  ornekler: { x: number; y: number; zaman: number }[]
  /** El ile kaydırmada ilk hareketin belirlediği eksen: yatay çekme soru değiştirir, şıkta sola çekme eler. */
  eksen?: 'yatay' | 'dikey' | 'sik'
  /** Elenebilir şık üstünde başlayan dokunuş. */
  sik?: HTMLElement
}

type Cizilen = { cizgi: SayfaCizgisi; cizilenSira: number; baslangic: number; degdi: boolean }

function etkilesimliMi(hedef: Element | null): boolean {
  return !!hedef?.closest('button, a, input, textarea, select, label, summary, [role="button"]')
}

function girdiTuru(olay: PointerEvent): GirdiTuru {
  return olay.pointerType === 'mouse' || olay.pointerType === 'pen' ? olay.pointerType : 'touch'
}

function yolKur(baglam: CanvasRenderingContext2D, komutlar: readonly YolKomutu[]) {
  for (const k of komutlar) {
    if (k.tur === 'tasi') baglam.moveTo(k.x, k.y)
    else if (k.tur === 'cizgi') baglam.lineTo(k.x, k.y)
    else baglam.quadraticCurveTo(k.kx, k.ky, k.x, k.y)
  }
}

const sinirlar = new WeakMap<SayfaCizgisi, [number, number, number, number]>()
function cizgiSiniri(cizgi: SayfaCizgisi): [number, number, number, number] {
  let kutu = sinirlar.get(cizgi)
  if (!kutu) {
    const xs = cizgi.noktalar.map((n) => n[0])
    const ys = cizgi.noktalar.map((n) => n[1])
    const pay = cizgi.kalinlik
    kutu = [Math.min(...xs) - pay, Math.min(...ys) - pay, Math.max(...xs) + pay, Math.max(...ys) + pay]
    sinirlar.set(cizgi, kutu)
  }
  return kutu
}

type Props = {
  sayfaAnahtari: string | number
  gecisYonu: 'ileri' | 'geri' | null
  /** Yalnız bu yüzeyin çizgileri, çizim sırasıyla. */
  cizgiler: SayfaCizgisi[]
  arac: KaralamaAraci
  /** Geçerli aracın mürekkebi (kalem ve vurgulayıcının ayrı rengi var). */
  renk: Murekkep | 'vurgu'
  /** Ekran pikseli (silgide çap). */
  kalinlik: number
  onCizgiEkle: (cizgi: SayfaCizgisi) => void
  /** Girdinin türü görülünce çağrılır; bu dokunuşta geçerli aracı döndürür. */
  onGirdi: (tur: GirdiTuru) => KaralamaAraci
  /** Uzun basış ya da sağ tık (`data-uzun-bas`); işlendiyse true. */
  onUzunBas?: (hedef: Element) => boolean
  /** Şık sola kaydırılıp bırakıldı (`data-sik-kaydir`): ele. */
  onSikKaydir?: (hedef: Element) => void
  /** O yönde soru var mı (yatay çekme sınırda lastik gibi direnir). */
  gecilebilir?: (yon: 1 | -1) => boolean
  /** El aracında %100'de yatay çekme: 1 sonraki soru, -1 önceki. */
  onYatayGecis?: (yon: 1 | -1) => void
  /** En küçük yakınlık (varsayılan %100). */
  enAzOlcek?: number
  /**
   * Doluyken içerik görüş alanına sığdırılır (bu değer en küçük ölçek);
   * daha uzunsa bu ölçekte kalır, alt kenarda "devamı var" gölgesi çıkar.
   */
  sigdir?: number | null
  /** Şıkların altında bir ekran boyu boş karalama alanı. */
  bosluk?: boolean
  /** Zemin kareli kâğıt; kareler yakınlıkla birlikte büyür. */
  kareli?: boolean
  /** − %100 + göstergesi: bölmenin sağ üstünde ya da sağ altında, hep görünür. */
  yakinlikGostergesi?: 'ust' | 'alt'
  children: React.ReactNode
}

/**
 * Soru Bankası'nda kayan, yakınlaşan ve üstüne çizilen yüzey (soru bölmesi
 * ve karalama paneli aynı bileşen).
 *
 * İçerik tek bir CSS dönüşümüyle kayar ve büyür; çizgiler görüş alanı
 * boyundaki tuvallerde, `devicePixelRatio` ile ekran çözünürlüğünde çizilir —
 * yakınlaşınca bulanıklaşmaz, görünüm her değişince yeniden çizilir (çizgi
 * sayısı küçük, görünmeyen çizgi atlanır). Vurgulayıcı ayrı tuvalde, mürekkebin
 * altında; silgi çizgisi iki tuvalde de `destination-out` ile geçtiği yeri
 * siler. Çizilmekte olan çizgi ayrı tuvalde, yalnız yeni parçası eklenerek
 * çizilir; çizim sırasında React state'i değişmez, bırakınca bir kez
 * `onCizgiEkle`.
 *
 * Düğmeler (şıklar, eleme gözü) tuvalin altında kendi tıklamalarını alır:
 * tuvaller dokunuş almaz, işaretçi olayları kabarcıkla bu yüzeye gelir. Kısa
 * ve hareketsiz dokunuş düğmeye gider; sürükleme başlayınca işaretçi yüzeye
 * yakalanır ve ardından gelen tıklama yutulur (şık üstünde başlayan çizgi şık
 * seçmez).
 */
export const KaralamaKatmani = forwardRef<KaralamaKolu, Props>(function KaralamaKatmani(props, kolRef) {
  const alanRef = useRef<HTMLDivElement>(null)
  const kayanRef = useRef<HTMLDivElement>(null)
  const icerikRef = useRef<HTMLDivElement>(null)
  const vurguRef = useRef<HTMLCanvasElement>(null)
  const kaliciRef = useRef<HTMLCanvasElement>(null)
  const canliRef = useRef<HTMLCanvasElement>(null)
  const cubukRef = useRef<HTMLDivElement>(null)
  const yuzdeRef = useRef<HTMLSpanElement>(null)
  const eksiRef = useRef<HTMLButtonElement>(null)
  const artiRef = useRef<HTMLButtonElement>(null)

  // Olay dinleyicileri bir kez kuruluyor; güncel prop'lar ref'ten okunur.
  const propsRef = useRef(props)
  propsRef.current = props

  const gorunum = useRef<Gorunum>(GORUNUM_BASI)
  const olcu = useRef<GorusOlcusu>({
    genislik: 1,
    yukseklik: 1,
    icerikYukseklik: 1,
    enAzOlcek: props.enAzOlcek ?? 1,
  })

  // Olay ve çizim işlevleri efektin içinde kuruluyor; dışarıdan (kol, prop
  // değişimi) çağrılanlar bu ref'te duruyor.
  const islevler = useRef<{
    uygula: (g: Gorunum) => void
    ciz: () => void
    sifirla: () => void
    sigdir: (anim: boolean) => void
    git: (g: Gorunum, anim: boolean) => void
    adim: (yon: 1 | -1) => void
    gorunurYap: (oge: Element) => void
  } | null>(null)

  const kayanSifirla = () => {
    const kayan = kayanRef.current
    if (!kayan) return
    kayan.style.transition = ''
    kayan.style.transform = ''
  }

  useImperativeHandle(kolRef, () => ({
    kaydir: (dy) => islevler.current?.uygula(gorunumKaydir(gorunum.current, 0, -dy, olcu.current)),
    sayfaKaydir: (yon) =>
      islevler.current?.uygula(gorunumKaydir(gorunum.current, 0, -yon * olcu.current.yukseklik * 0.85, olcu.current)),
    yakinlikAdimi: (yon) => islevler.current?.adim(yon),
    yakinlik: () => gorunum.current.olcek,
    gorunurYap: (oge) => islevler.current?.gorunurYap(oge),
    icerikYuksekligi: () => icerikRef.current?.offsetHeight ?? 0,
  }))

  useEffect(() => {
    const alan = alanRef.current!
    const icerik = icerikRef.current!
    const vurguTuval = vurguRef.current!
    const kalici = kaliciRef.current!
    const canli = canliRef.current!
    const vurguBaglam = vurguTuval.getContext('2d')!
    const kaliciBaglam = kalici.getContext('2d')!
    const canliBaglam = canli.getContext('2d')!

    const isaretciler = new Map<number, Isaretci>()
    let cizilen: Cizilen | null = null
    let silgiHalkasi: Nokta | null = null
    let kistirmaOnceki: ParmakCifti | null = null
    let kalemGoruldu = false
    let kilitBirak: (() => void) | null = null
    let tiklamaYutZamani = -Infinity
    let sonDokunma: { x: number; y: number; zaman: number } | null = null
    let uzunBasZamanlayici: number | undefined
    let sonUzunBas = -Infinity
    let ataletKimligi = 0
    let cizimIstendi = 0
    let kaliciKirli = false
    let canliTam = false
    let cubukZamanlayici: number | undefined
    let kutu = { left: 0, top: 0, oran: 1 }
    let sonOlcek = -1
    let oran = window.devicePixelRatio || 1

    const kutuGuncelle = () => {
      const dikdortgen = alan.getBoundingClientRect()
      // Tablette `body` `zoom`lu: ekran pikselini yerleşim pikseline çevir.
      kutu = {
        left: dikdortgen.left,
        top: dikdortgen.top,
        oran: dikdortgen.width / Math.max(1, alan.offsetWidth) || 1,
      }
    }
    const nokta = (olay: { clientX: number; clientY: number }): Nokta => [
      (olay.clientX - kutu.left) / kutu.oran,
      (olay.clientY - kutu.top) / kutu.oran,
    ]

    // ── Çizim ──────────────────────────────────────────────────────────────
    let renkler: Record<string, string> = {}
    const renkleriOku = () => {
      const stil = getComputedStyle(alan)
      renkler = Object.fromEntries(
        ['kursun', 'kirmizi', 'mavi', 'yesil', 'vurgu'].map((ad) => [ad, stil.getPropertyValue(`--murekkep-${ad}`).trim()]),
      )
    }
    renkleriOku()

    const donusum = (baglam: CanvasRenderingContext2D) => {
      const g = gorunum.current
      baglam.setTransform(oran * g.olcek, 0, 0, oran * g.olcek, oran * g.x, oran * g.y)
    }

    const cizgiCiz = (baglam: CanvasRenderingContext2D, cizgi: SayfaCizgisi) => {
      const silgi = cizgi.arac === 'silgi'
      const renk = silgi ? 'black' : renkler[cizgi.renk] || 'gray'
      baglam.globalCompositeOperation = silgi ? 'destination-out' : 'source-over'
      baglam.globalAlpha = cizgi.arac === 'vurgu' ? VURGU_SAYDAMLIK : 1
      baglam.lineWidth = cizgi.kalinlik
      baglam.strokeStyle = renk
      baglam.fillStyle = renk
      baglam.beginPath()
      if (cizgi.noktalar.length === 1) {
        const [x, y] = cizgi.noktalar[0]
        baglam.arc(x, y, cizgi.kalinlik / 2, 0, Math.PI * 2)
        baglam.fill()
        return
      }
      yolKur(baglam, yumusakYol(cizgi.noktalar))
      baglam.stroke()
    }

    /** Bitmiş çizgiler (ve sürmekte olan silgi) çizim sırasıyla: silgi yalnız kendinden öncekini siler. */
    const kaliciCiz = () => {
      const g = gorunum.current
      for (const baglam of [vurguBaglam, kaliciBaglam]) {
        baglam.setTransform(1, 0, 0, 1, 0, 0)
        baglam.globalCompositeOperation = 'source-over'
        baglam.clearRect(0, 0, kalici.width, kalici.height)
        donusum(baglam)
        baglam.lineCap = 'round'
        baglam.lineJoin = 'round'
      }
      const sol = -g.x / g.olcek
      const ust = -g.y / g.olcek
      const sag = (olcu.current.genislik - g.x) / g.olcek
      const alt = (olcu.current.yukseklik - g.y) / g.olcek
      const liste = cizilen?.cizgi.arac === 'silgi' ? [...propsRef.current.cizgiler, cizilen.cizgi] : propsRef.current.cizgiler
      for (const cizgi of liste) {
        const [x1, y1, x2, y2] = cizgiSiniri(cizgi)
        if (x2 < sol || x1 > sag || y2 < ust || y1 > alt) continue
        if (cizgi.arac === 'silgi') {
          cizgiCiz(vurguBaglam, cizgi)
          cizgiCiz(kaliciBaglam, cizgi)
        } else cizgiCiz(cizgi.arac === 'vurgu' ? vurguBaglam : kaliciBaglam, cizgi)
      }
      for (const baglam of [vurguBaglam, kaliciBaglam]) {
        baglam.globalAlpha = 1
        baglam.globalCompositeOperation = 'source-over'
      }
    }

    /** Canlı çizginin yeni parçaları; `tam` ise baştan (görünüm değişti). */
    const canliCiz = (tam: boolean) => {
      if (tam) {
        canliBaglam.setTransform(1, 0, 0, 1, 0, 0)
        canliBaglam.clearRect(0, 0, canli.width, canli.height)
      }
      if (cizilen && cizilen.cizgi.arac !== 'silgi') {
        donusum(canliBaglam)
        const { cizgi } = cizilen
        const renk = renkler[cizgi.renk] || 'gray'
        canliBaglam.globalAlpha = 1
        canliBaglam.lineCap = 'round'
        canliBaglam.lineJoin = 'round'
        canliBaglam.lineWidth = cizgi.kalinlik
        canliBaglam.strokeStyle = renk
        canliBaglam.fillStyle = renk
        if (tam || cizilen.cizilenSira < 0) {
          const [x, y] = cizgi.noktalar[0]
          canliBaglam.beginPath()
          canliBaglam.arc(x, y, cizgi.kalinlik / 2, 0, Math.PI * 2)
          canliBaglam.fill()
          cizilen.cizilenSira = 0
        }
        const bas = tam ? 1 : cizilen.cizilenSira + 1
        for (let sira = bas; sira < cizgi.noktalar.length; sira++) {
          canliBaglam.beginPath()
          yolKur(canliBaglam, yolParcasi(cizgi.noktalar, sira))
          canliBaglam.stroke()
        }
        cizilen.cizilenSira = cizgi.noktalar.length - 1
      }
      if (silgiHalkasi) {
        // Halka ekran pikselinde: silginin ekrandaki çapı.
        canliBaglam.setTransform(oran, 0, 0, oran, 0, 0)
        canliBaglam.globalAlpha = 1
        canliBaglam.lineWidth = 1.5
        canliBaglam.strokeStyle = renkler.kursun || 'gray'
        canliBaglam.beginPath()
        canliBaglam.arc(silgiHalkasi[0], silgiHalkasi[1], propsRef.current.kalinlik / 2, 0, Math.PI * 2)
        canliBaglam.stroke()
      }
    }

    const cizimIste = (kaliciDa: boolean, canliyiTam: boolean) => {
      kaliciKirli ||= kaliciDa
      canliTam ||= canliyiTam
      if (cizimIstendi) return
      cizimIstendi = requestAnimationFrame(() => {
        cizimIstendi = 0
        if (kaliciKirli) kaliciCiz()
        const tam = canliTam
        kaliciKirli = false
        canliTam = false
        canliCiz(tam)
      })
    }

    const tuvalleriBoyutla = () => {
      oran = window.devicePixelRatio || 1
      const { genislik, yukseklik } = olcu.current
      for (const tuval of [vurguTuval, kalici, canli]) {
        tuval.width = Math.max(1, Math.round(genislik * oran))
        tuval.height = Math.max(1, Math.round(yukseklik * oran))
        tuval.style.width = `${genislik}px`
        tuval.style.height = `${yukseklik}px`
      }
      cizimIste(true, true)
    }

    // ── Görünüm ────────────────────────────────────────────────────────────
    const cubuguGoster = () => {
      const cubuk = cubukRef.current
      if (!cubuk) return
      const { yukseklik, icerikYukseklik } = olcu.current
      const g = gorunum.current
      const toplam = icerikYukseklik * g.olcek
      if (toplam <= yukseklik + 1) {
        cubuk.style.opacity = '0'
        return
      }
      const boy = Math.max(32, (yukseklik / toplam) * yukseklik)
      const ust = (-g.y / (toplam - yukseklik)) * (yukseklik - boy)
      cubuk.style.height = `${boy}px`
      cubuk.style.transform = `translateY(${ust}px)`
      cubuk.style.opacity = '1'
      window.clearTimeout(cubukZamanlayici)
      cubukZamanlayici = window.setTimeout(() => {
        if (cubukRef.current) cubukRef.current.style.opacity = '0'
      }, 900)
    }

    const gostergeYenile = (olcek: number) => {
      const yuzde = Math.round(olcek * 100)
      if (yuzdeRef.current) yuzdeRef.current.textContent = `%${yuzde}`
      if (eksiRef.current) eksiRef.current.disabled = yuzde <= Math.round((olcu.current.enAzOlcek ?? 1) * 100)
      if (artiRef.current) artiRef.current.disabled = yuzde >= OLCEK_EN_COK * 100
    }

    const uygula = (yeni: Gorunum) => {
      const onceki = gorunum.current
      const g = gorunumSinirla(yeni, olcu.current)
      gorunum.current = g
      icerik.style.transform = `translate(${g.x}px, ${g.y}px) scale(${g.olcek})`
      if (propsRef.current.kareli) {
        alan.style.backgroundSize = `${22 * g.olcek}px ${22 * g.olcek}px`
        alan.style.backgroundPosition = `${g.x}px ${g.y}px`
      }
      if (g.x !== onceki.x || g.y !== onceki.y || g.olcek !== onceki.olcek) {
        cubuguGoster()
        cizimIste(true, true)
      }
      const yuvarlak = Math.round(g.olcek * 100) / 100
      if (yuvarlak !== sonOlcek) {
        sonOlcek = yuvarlak
        gostergeYenile(g.olcek)
      }
    }

    const ataletiDurdur = () => {
      if (ataletKimligi) cancelAnimationFrame(ataletKimligi)
      ataletKimligi = 0
    }

    /** Görünümü kısa bir geçişle hedefe götürür (azaltılmış harekette anında). */
    const hedefeGit = (hedef: Gorunum, anim: boolean) => {
      ataletiDurdur()
      const son = gorunumSinirla(hedef, olcu.current)
      if (!anim || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        uygula(son)
        return
      }
      const bas = gorunum.current
      const baslangic = performance.now()
      const adim = (zaman: number) => {
        const ilerleme = Math.min(1, (zaman - baslangic) / 240)
        const e = 1 - (1 - ilerleme) ** 3
        uygula({
          olcek: bas.olcek + (son.olcek - bas.olcek) * e,
          x: bas.x + (son.x - bas.x) * e,
          y: bas.y + (son.y - bas.y) * e,
        })
        ataletKimligi = ilerleme < 1 ? requestAnimationFrame(adim) : 0
      }
      ataletKimligi = requestAnimationFrame(adim)
    }

    /**
     * Sığdırma: üst bölmede soru (kök + bütün şıklar) tamamen görünsün. Küçük
     * ölçekte başlık satırı yakınlık göstergesinin boyunu korur (`--olcek`),
     * bu yüzden boy ölçeğe bağlı ve iki kez ölçülür.
     */
    const sigdir = (anim: boolean) => {
      const enAz = propsRef.current.sigdir
      if (enAz === null || enAz === undefined) {
        icerik.style.removeProperty('--olcek')
        icerik.removeAttribute('data-kucuk')
        alan.removeAttribute('data-tasiyor')
        return
      }
      let s = 1
      for (let i = 0; i < 2; i++) {
        icerik.style.setProperty('--olcek', String(s))
        icerik.toggleAttribute('data-kucuk', s < 0.85)
        s = sigdirmaOlcegi(olcu.current.yukseklik, icerik.offsetHeight, enAz)
      }
      icerik.style.setProperty('--olcek', String(s))
      icerik.toggleAttribute('data-kucuk', s < 0.85)
      olcu.current = { ...olcu.current, icerikYukseklik: icerik.offsetHeight }
      alan.toggleAttribute('data-tasiyor', olcu.current.icerikYukseklik * s > olcu.current.yukseklik - 2)
      hedefeGit({ olcek: s, x: 0, y: 0 }, anim)
    }

    // ── Yatay çekme (soru geçişi) ─────────────────────────────────────────
    const kayan = kayanRef.current!
    const yatayCek = (dx: number) => {
      const yon = dx < 0 ? 1 : -1
      const gecilebilir = propsRef.current.gecilebilir?.(yon) ?? false
      kayan.style.transition = ''
      kayan.style.transform = `translateX(${lastikPayi(dx, gecilebilir)}px)`
    }
    const yatayBirak = (isaretci: Isaretci, zaman: number, iptal: boolean) => {
      const dx = isaretci.son[0] - isaretci.bas.x
      const hiz = hizOlc(isaretci.ornekler, zaman)[0]
      const yon = iptal ? 0 : yatayGecis(dx, hiz, olcu.current.genislik)
      if (yon !== 0 && propsRef.current.gecilebilir?.(yon)) {
        // Yeni soru kayan kutuyu sıfırlayıp kendi geçişiyle gelir.
        propsRef.current.onYatayGecis?.(yon)
        return
      }
      kayan.style.transition = 'transform 180ms cubic-bezier(0.2, 0.7, 0.3, 1)'
      kayan.style.transform = 'translateX(0px)'
      window.setTimeout(() => {
        if (kayan.style.transform === 'translateX(0px)') kayanSifirla()
      }, 200)
    }

    // ── Şıkkı kaydırarak eleme ────────────────────────────────────────────
    const sikCek = (isaretci: Isaretci, dx: number) => {
      const sik = isaretci.sik
      if (!sik) return
      const kayma = Math.max(-SIK_KAYMA_SINIRI, Math.min(0, dx / gorunum.current.olcek))
      sik.style.transition = ''
      sik.style.transform = `translateX(${kayma}px)`
      sik.toggleAttribute('data-elenecek', kayma < -SIK_ELEME_ESIGI)
    }
    const sikBirak = (isaretci: Isaretci, iptal: boolean) => {
      const sik = isaretci.sik
      if (!sik) return
      const gecti = !iptal && sik.hasAttribute('data-elenecek')
      sik.removeAttribute('data-elenecek')
      sik.style.transition = 'transform 180ms ease'
      sik.style.transform = ''
      window.setTimeout(() => {
        sik.style.transition = ''
      }, 200)
      if (gecti) propsRef.current.onSikKaydir?.(sik)
    }

    const ataletBaslat = (hiz: Nokta) => {
      ataletiDurdur()
      if (Math.hypot(hiz[0], hiz[1]) < 0.15) return
      let anlik = hiz
      let son = performance.now()
      const adim = (zaman: number) => {
        const dt = Math.min(48, zaman - son)
        son = zaman
        const { hiz: yeni, kayma } = ataletAdimi(anlik, dt)
        anlik = yeni
        const onceki = gorunum.current
        uygula(gorunumKaydir(onceki, kayma[0], kayma[1], olcu.current))
        const durdu = gorunum.current.x === onceki.x && gorunum.current.y === onceki.y
        ataletKimligi = durdu || Math.hypot(yeni[0], yeni[1]) < ATALET_EN_AZ_HIZ ? 0 : requestAnimationFrame(adim)
      }
      ataletKimligi = requestAnimationFrame(adim)
    }

    // ── Çizgi ve silgi ─────────────────────────────────────────────────────
    const kilitAl = () => {
      if (!kilitBirak) kilitBirak = geriKaydirmayiKilitle()
    }
    const kilidiBirak = () => {
      kilitBirak?.()
      kilitBirak = null
    }

    const canliyiTemizle = () => {
      canliBaglam.setTransform(1, 0, 0, 1, 0, 0)
      canliBaglam.clearRect(0, 0, canli.width, canli.height)
    }

    const silgiDegdiMi = (a: SayfaNoktasi, b: SayfaNoktasi, yaricap: number) =>
      propsRef.current.cizgiler.some((c) => c.arac !== 'silgi' && silgiDegiyorMu(c, a, b, yaricap))

    const cizimiBaslat = (ekran: Nokta, zaman: number, arac: 'kalem' | 'vurgu' | 'silgi') => {
      const g = gorunum.current
      const p = propsRef.current
      const ilk = icerikNoktasi(g, ekran)
      const kalinlik = p.kalinlik / g.olcek
      cizilen = {
        cizgi: {
          arac,
          renk: arac === 'silgi' ? 'kursun' : p.renk,
          kalinlik,
          noktalar: [ilk],
        },
        cizilenSira: -1,
        baslangic: zaman,
        degdi: arac === 'silgi' && silgiDegdiMi(ilk, ilk, kalinlik / 2),
      }
      canli.style.opacity = arac === 'vurgu' ? String(VURGU_SAYDAMLIK) : '1'
      if (arac === 'silgi') {
        silgiHalkasi = ekran
        cizimIste(true, true)
      } else cizimIste(false, false)
    }

    const cizimeEkle = (ekran: Nokta) => {
      if (!cizilen) return
      const p = icerikNoktasi(gorunum.current, ekran)
      const noktalar = cizilen.cizgi.noktalar
      const son = noktalar[noktalar.length - 1]
      if (Math.abs(p[0] - son[0]) + Math.abs(p[1] - son[1]) < 0.15 / gorunum.current.olcek) return
      if (cizilen.cizgi.arac === 'silgi' && !cizilen.degdi) cizilen.degdi = silgiDegdiMi(son, p, cizilen.cizgi.kalinlik / 2)
      noktalar.push(p)
    }

    const cizimiBitir = (kaydet: boolean) => {
      const bitti = cizilen
      cizilen = null
      if (cizimIstendi) {
        cancelAnimationFrame(cizimIstendi)
        cizimIstendi = 0
        kaliciKirli = false
        canliTam = false
      }
      canliyiTemizle()
      // Hiçbir şeye değmeyen silgi kayda geçmez (boş geri al adımı olmasın).
      const yaz = kaydet && bitti && (bitti.cizgi.arac !== 'silgi' || bitti.degdi)
      if (yaz) {
        const cizgi: SayfaCizgisi = {
          ...bitti.cizgi,
          noktalar: noktalariSeyrelt(bitti.cizgi.noktalar, SEYRELTME / gorunum.current.olcek),
        }
        // Kalıcı tuvale hemen eklenir; canlı tuval aynı karede silindiği için
        // çizgi bir an bile kaybolmaz. Prop gelince sıralı yeniden çizim yapılır.
        propsRef.current.onCizgiEkle(cizgi)
        if (cizgi.arac !== 'silgi') {
          const baglam = cizgi.arac === 'vurgu' ? vurguBaglam : kaliciBaglam
          donusum(baglam)
          baglam.lineCap = 'round'
          baglam.lineJoin = 'round'
          cizgiCiz(baglam, cizgi)
          baglam.globalAlpha = 1
          baglam.globalCompositeOperation = 'source-over'
        }
      }
      cizimIste(true, true)
    }

    // ── İşaretçi ───────────────────────────────────────────────────────────
    const tiklamayiYut = () => {
      tiklamaYutZamani = performance.now()
    }
    const uzunBasiIptal = () => {
      window.clearTimeout(uzunBasZamanlayici)
      uzunBasZamanlayici = undefined
    }
    const dokunmalar = () => [...isaretciler.values()].filter((i) => i.tur === 'touch' && i.rol !== 'bos')
    const parmakCifti = (): ParmakCifti | null => {
      const [ilk, ikinci] = [...isaretciler.values()].filter((i) => i.rol === 'kistir')
      return ilk && ikinci ? { ilk: ilk.son, ikinci: ikinci.son } : null
    }

    const asagi = (olay: PointerEvent) => {
      if (olay.target instanceof Element && olay.target.closest('[data-yuzey-disi]')) return
      const tur = girdiTuru(olay)
      if (tur === 'mouse' && olay.button !== 0 && olay.button !== 1) return
      ataletiDurdur()
      kutuGuncelle()
      if (tur === 'pen') kalemGoruldu = true
      const arac = propsRef.current.onGirdi(tur)
      const ekran = nokta(olay)
      const isaretci: Isaretci = {
        tur,
        bas: { x: ekran[0], y: ekran[1], zaman: olay.timeStamp },
        son: ekran,
        hedef: olay.target instanceof Element ? olay.target : null,
        rol: 'bos',
        hareketli: false,
        ornekler: [{ x: ekran[0], y: ekran[1], zaman: olay.timeStamp }],
      }

      if (tur === 'touch') {
        const oncekiler = dokunmalar()
        if (oncekiler.length === 1) {
          // İkinci parmak: kıstırma. İlk parmağın yeni başlamış çizgisi atılır,
          // olgunlaşmış çizgi (bilerek çizilen) korunur.
          const ilk = oncekiler[0]
          if ((ilk.rol === 'cizim' || ilk.rol === 'silgi') && cizilen) {
            cizimiBitir(olay.timeStamp - cizilen.baslangic > KISTIRMA_PAYI_MS && ilk.hareketli)
          }
          if (ilk.eksen === 'sik') sikBirak(ilk, true)
          ilk.rol = 'kistir'
          ilk.hareketli = true
          isaretci.rol = 'kistir'
          isaretci.hareketli = true
          isaretciler.set(olay.pointerId, isaretci)
          uzunBasiIptal()
          kilidiBirak()
          silgiHalkasi = null
          kistirmaOnceki = parmakCifti()
          tiklamayiYut()
          for (const id of isaretciler.keys()) {
            try {
              alan.setPointerCapture(id)
            } catch {
              // kalkmış işaretçi yakalanamaz
            }
          }
          return
        }
        if (oncekiler.length >= 2) {
          isaretciler.set(olay.pointerId, isaretci)
          return
        }
      }
      if (cizilen || (tur !== 'touch' && isaretciler.size > 0)) {
        // Kalem çizerken gelen dokunuş (avuç içi) ya da ikinci işaretçi yok sayılır.
        isaretciler.set(olay.pointerId, isaretci)
        return
      }

      isaretciler.set(olay.pointerId, isaretci)
      // Elenebilir şık: parmak ve fare önce kaydırır (sola çekmek eler), kalem
      // seçiliyken de. Kalem ucu her zaman çizer.
      const sik = tur !== 'pen' ? isaretci.hedef?.closest<HTMLElement>('[data-sik-kaydir]') : null
      if (sik) isaretci.sik = sik
      if (tur === 'mouse' && olay.button === 1) isaretci.rol = 'kaydir'
      else if (sik) isaretci.rol = 'kaydir'
      else if (tur === 'touch' && kalemGoruldu) isaretci.rol = 'kaydir'
      else if (arac === 'el') isaretci.rol = 'kaydir'
      else isaretci.rol = arac === 'silgi' ? 'silgi' : 'cizim'

      if (isaretci.rol === 'cizim' || isaretci.rol === 'silgi') {
        kilitAl()
        cizimiBaslat(ekran, olay.timeStamp, arac === 'vurgu' ? 'vurgu' : arac === 'silgi' ? 'silgi' : 'kalem')
      }

      const uzunHedef = isaretci.hedef?.closest('[data-uzun-bas]')
      if (uzunHedef && propsRef.current.onUzunBas) {
        uzunBasZamanlayici = window.setTimeout(() => {
          uzunBasZamanlayici = undefined
          if (isaretciler.get(olay.pointerId) !== isaretci || isaretci.hareketli) return
          if (!propsRef.current.onUzunBas?.(uzunHedef)) return
          sonUzunBas = performance.now()
          if (isaretci.rol === 'cizim' || isaretci.rol === 'silgi') cizimiBitir(false)
          isaretci.rol = 'bos'
          tiklamayiYut()
        }, UZUN_BASIS_MS)
      }
    }

    const hareket = (olay: PointerEvent) => {
      const isaretci = isaretciler.get(olay.pointerId)
      if (!isaretci) {
        // Fareyle silgi: halka imleci izler.
        if (olay.pointerType === 'mouse' && propsRef.current.arac === 'silgi') {
          kutuGuncelle()
          silgiHalkasi = nokta(olay)
          cizimIste(false, true)
        }
        return
      }
      const birlesik = olay.getCoalescedEvents?.()
      const olaylar = birlesik && birlesik.length > 0 ? birlesik : [olay]
      const son = nokta(olaylar[olaylar.length - 1])

      if (!isaretci.hareketli && Math.hypot(son[0] - isaretci.bas.x, son[1] - isaretci.bas.y) > DOKUNUS_HAREKET_ESIGI) {
        isaretci.hareketli = true
        uzunBasiIptal()
        // Sürükleme artık yüzeyin: alttaki düğmeye tıklama gitmesin.
        try {
          alan.setPointerCapture(olay.pointerId)
        } catch {
          // işaretçi çoktan kalktıysa yakalanamaz; sorun değil
        }
      }

      switch (isaretci.rol) {
        case 'cizim':
          for (const tekil of olaylar) cizimeEkle(nokta(tekil))
          cizimIste(false, false)
          break
        case 'silgi':
          for (const tekil of olaylar) cizimeEkle(nokta(tekil))
          silgiHalkasi = son
          cizimIste(true, true)
          break
        case 'kaydir': {
          const dx = son[0] - isaretci.bas.x
          const dy = son[1] - isaretci.bas.y
          if (isaretci.hareketli && !isaretci.eksen) {
            // Eksen bir kez seçilir: şıkta sola çekmek eler, %100'de yana
            // çekmek soru değiştirir, yakınken yana kaydırmak sayfayı gezdirir.
            if (isaretci.sik && dx < 0 && Math.abs(dx) > Math.abs(dy)) isaretci.eksen = 'sik'
            else {
              const yatay =
                !!propsRef.current.onYatayGecis && gorunum.current.olcek <= 1.01 && yatayEksenMi(dx, dy)
              isaretci.eksen = yatay ? 'yatay' : 'dikey'
            }
          }
          if (isaretci.eksen === 'sik') sikCek(isaretci, dx)
          else if (isaretci.eksen === 'yatay') yatayCek(dx)
          else uygula(gorunumKaydir(gorunum.current, son[0] - isaretci.son[0], son[1] - isaretci.son[1], olcu.current))
          isaretci.ornekler.push({ x: son[0], y: son[1], zaman: olay.timeStamp })
          if (isaretci.ornekler.length > 8) isaretci.ornekler.shift()
          break
        }
        case 'kistir': {
          isaretci.son = son
          const cift = parmakCifti()
          if (cift && kistirmaOnceki) uygula(kistirmaGorunumu(gorunum.current, kistirmaOnceki, cift, olcu.current))
          kistirmaOnceki = cift
          break
        }
      }
      isaretci.son = son
    }

    const yukari = (olay: PointerEvent, iptal: boolean) => {
      const isaretci = isaretciler.get(olay.pointerId)
      if (!isaretci) return
      isaretciler.delete(olay.pointerId)
      uzunBasiIptal()
      const tik = !iptal && !isaretci.hareketli && olay.timeStamp - isaretci.bas.zaman <= DOKUNUS_SURE_ESIGI
      const etkilesimli = etkilesimliMi(isaretci.hedef)

      switch (isaretci.rol) {
        case 'kistir':
          // Kalan parmak kalkana dek bir şey yapmasın (kıstırmanın sonu çizgi olmasın).
          for (const kalan of isaretciler.values()) if (kalan.rol === 'kistir') kalan.rol = 'bos'
          kistirmaOnceki = null
          break
        case 'cizim':
        case 'silgi':
          // Düğmeye yapılan hareketsiz dokunuş tıklamadır, nokta bırakmaz.
          // Farede çift tık iki nokta bırakmasın; çizgi ancak gerçekten
          // sürüklenmişse kayda geçer.
          if (isaretci.rol === 'silgi' && olay.pointerType !== 'mouse') silgiHalkasi = null
          cizimiBitir(isaretci.hareketli && !iptal && !etkilesimli)
          break
        case 'kaydir':
          if (isaretci.eksen === 'sik') {
            sikBirak(isaretci, iptal)
            break
          }
          if (isaretci.eksen === 'yatay') {
            yatayBirak(isaretci, olay.timeStamp, iptal)
            break
          }
          if (isaretci.hareketli && !iptal && isaretci.tur !== 'mouse') ataletBaslat(hizOlc(isaretci.ornekler, olay.timeStamp))
          if (tik && !etkilesimli) {
            const [x, y] = isaretci.son
            const ikinci =
              sonDokunma &&
              olay.timeStamp - sonDokunma.zaman < CIFT_DOKUNMA_MS &&
              Math.hypot(x - sonDokunma.x, y - sonDokunma.y) < CIFT_DOKUNMA_UZAKLIK
            if (ikinci) {
              hedefeGit(ciftDokunmaGorunumu(gorunum.current, [x, y], olcu.current), true)
              sonDokunma = null
            } else sonDokunma = { x, y, zaman: olay.timeStamp }
          }
          break
      }
      if (isaretci.hareketli) tiklamayiYut()
      if (![...isaretciler.values()].some((i) => i.rol === 'cizim' || i.rol === 'silgi')) kilidiBirak()
    }

    const tekerlek = (olay: WheelEvent) => {
      olay.preventDefault()
      ataletiDurdur()
      kutuGuncelle()
      const g = gorunum.current
      const { dx, dy } = tekerlekFarki(olay, olcu.current.yukseklik)
      if (olay.ctrlKey || olay.metaKey) {
        uygula(gorunumOlcekle(g, tekerlekOlcegi(g.olcek, dy, olcu.current.enAzOlcek), nokta(olay), olcu.current))
      } else uygula(gorunumKaydir(g, -dx, -dy, olcu.current))
    }

    const tiklama = (olay: MouseEvent) => {
      if (performance.now() - tiklamaYutZamani < 500) {
        olay.stopPropagation()
        olay.preventDefault()
        tiklamaYutZamani = -Infinity
      }
    }

    const sagTik = (olay: MouseEvent) => {
      // Yüzeyde tarayıcı menüsü yok: çizgi yarıda kalmasın. Şıkta sağ tık elemedir.
      olay.preventDefault()
      if (performance.now() - sonUzunBas < 1000) return
      const hedef = olay.target instanceof Element ? olay.target.closest('[data-uzun-bas]') : null
      if (hedef && !cizilen) propsRef.current.onUzunBas?.(hedef)
    }

    const ayrildi = (olay: PointerEvent) => {
      if (olay.pointerType === 'mouse' && silgiHalkasi && isaretciler.size === 0) {
        silgiHalkasi = null
        cizimIste(false, true)
      }
    }

    // `pointerrawupdate` kalemin her örneğini `pointermove`un kare beklemesi
    // olmadan getiriyor (güvenli bağlamda, Chromium); yoksa `pointermove`.
    const hareketOlayi = 'onpointerrawupdate' in window ? 'pointerrawupdate' : 'pointermove'
    const yukariDinle = (olay: PointerEvent) => yukari(olay, false)
    const iptalDinle = (olay: PointerEvent) => yukari(olay, true)
    alan.addEventListener('pointerdown', asagi)
    alan.addEventListener(hareketOlayi, hareket as EventListener)
    alan.addEventListener('pointerup', yukariDinle)
    alan.addEventListener('pointercancel', iptalDinle)
    alan.addEventListener('pointerleave', ayrildi)
    alan.addEventListener('wheel', tekerlek, { passive: false })
    alan.addEventListener('click', tiklama, true)
    alan.addEventListener('contextmenu', sagTik)
    // Yüzey yerli kaydırmayla kaymaz, ama `overflow: hidden` kutu programla
    // kayabiliyor: odaklanan düğmeyi tarayıcı görünür yapmak için kutuyu
    // kaydırıyor, kayma dönüşümle üst üste binip sonraki soruya da taşınıyordu.
    // Her yerli kayma anında sıfırlanır.
    const yerliKayma = () => {
      if (alan.scrollTop !== 0 || alan.scrollLeft !== 0) {
        alan.scrollTop = 0
        alan.scrollLeft = 0
      }
    }
    alan.addEventListener('scroll', yerliKayma)

    // ── Ölçü, tema ─────────────────────────────────────────────────────────
    // Ölçüm bir sonraki karede: sığdırma içeriğin boyunu değiştiriyor, gözlemcinin
    // içinde yapılırsa tarayıcı "ResizeObserver loop" hatası veriyor.
    let olcumIstendi = 0
    const olcGozlemcisi = new ResizeObserver(() => {
      if (!olcumIstendi) olcumIstendi = requestAnimationFrame(olcuyuGuncelle)
    })
    const olcuyuGuncelle = () => {
      olcumIstendi = 0
      const genislik = alan.clientWidth
      const yukseklik = alan.clientHeight
      const boyutDegisti = genislik !== olcu.current.genislik || yukseklik !== olcu.current.yukseklik
      olcu.current = {
        genislik,
        yukseklik,
        icerikYukseklik: icerik.offsetHeight,
        enAzOlcek: propsRef.current.enAzOlcek ?? 1,
      }
      alan.style.setProperty('--gorus-yuksekligi', `${yukseklik}px`)
      if (boyutDegisti || oran !== window.devicePixelRatio) tuvalleriBoyutla()
      // Sığdırılan soru, bölme ya da içerik boyu değişince (panel açıldı,
      // cevap bandı geldi, şekil yüklendi) yeniden sığar.
      if (propsRef.current.sigdir != null && !ataletKimligi && isaretciler.size === 0) sigdir(false)
      else uygula(gorunum.current)
    }
    olcGozlemcisi.observe(alan)
    olcGozlemcisi.observe(icerik)

    const temaGozlemcisi = new MutationObserver(() => {
      renkleriOku()
      cizimIste(true, true)
    })
    temaGozlemcisi.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-tema'],
    })

    const yumusakKaydir = (dy: number) => {
      const bas = gorunum.current
      hedefeGit(gorunumKaydir(bas, 0, -dy, olcu.current), true)
    }
    const gorunurYap = (oge: Element) => {
      kutuGuncelle()
      const dikdortgen = oge.getBoundingClientRect()
      const ust = (dikdortgen.top - kutu.top) / kutu.oran
      const alt = (dikdortgen.bottom - kutu.top) / kutu.oran
      const yukseklik = olcu.current.yukseklik
      if (alt <= yukseklik - 12) return
      const gereken = alt - yukseklik + 16
      const kok = icerik.querySelector('[data-soru-koku]')
      const kokUst = kok ? (kok.getBoundingClientRect().top - kutu.top) / kutu.oran : Infinity
      // Görünür yaparken soru kökünün ilk satırını üst kenarın dışına sürükleme.
      const kokSiniri = Math.max(0, kokUst - 8)
      const dy = Math.min(gereken, ust - 12, kokSiniri)
      if (dy > 4) yumusakKaydir(dy)
    }

    islevler.current = {
      uygula,
      gorunurYap,
      sigdir,
      git: hedefeGit,
      adim: (yon) => {
        const g = gorunum.current
        const odak: Nokta = [olcu.current.genislik / 2, Math.min(olcu.current.yukseklik / 3, 160)]
        hedefeGit(gorunumOlcekle(g, yakinlikAdimi(g.olcek, yon, olcu.current.enAzOlcek), odak, olcu.current), true)
      },
      ciz: () => cizimIste(true, false),
      sifirla: () => {
        ataletiDurdur()
        cizimiBitir(false)
        isaretciler.clear()
        kistirmaOnceki = null
        kilidiBirak()
        kayanSifirla()
        olcu.current = { ...olcu.current, icerikYukseklik: icerik.offsetHeight }
        if (propsRef.current.sigdir != null) sigdir(false)
        else uygula(GORUNUM_BASI)
        cizimIste(true, true)
      },
    }

    return () => {
      alan.removeEventListener('pointerdown', asagi)
      alan.removeEventListener(hareketOlayi, hareket as EventListener)
      alan.removeEventListener('pointerup', yukariDinle)
      alan.removeEventListener('pointercancel', iptalDinle)
      alan.removeEventListener('pointerleave', ayrildi)
      alan.removeEventListener('wheel', tekerlek)
      alan.removeEventListener('click', tiklama, true)
      alan.removeEventListener('contextmenu', sagTik)
      alan.removeEventListener('scroll', yerliKayma)
      olcGozlemcisi.disconnect()
      if (olcumIstendi) cancelAnimationFrame(olcumIstendi)
      temaGozlemcisi.disconnect()
      ataletiDurdur()
      uzunBasiIptal()
      window.clearTimeout(cubukZamanlayici)
      if (cizimIstendi) cancelAnimationFrame(cizimIstendi)
      kilidiBirak()
      islevler.current = null
    }
  }, [])

  // Çizgiler değişti (ekleme, geri al): kalıcı tuval yeniden.
  useEffect(() => {
    islevler.current?.ciz()
  }, [props.cizgiler])

  // Sığdırma açıldı/kapandı: kapanınca soru %100'e kısa bir geçişle döner.
  const sigdirVar = props.sigdir != null
  const ilkSigdir = useRef(true)
  useEffect(() => {
    if (ilkSigdir.current) {
      ilkSigdir.current = false
      return
    }
    const islev = islevler.current
    if (!islev) return
    // Açılırken bölme küçülüyor; gözlemci her karede yeniden sığdırır.
    islev.sigdir(false)
    if (!sigdirVar) islev.git(GORUNUM_BASI, true)
  }, [sigdirVar])

  // Soru değişti: en üstten, %100 (ya da sığmış); kısa kayma geçişi.
  useLayoutEffect(() => {
    islevler.current?.sifirla()
    const kayan = kayanRef.current
    if (!kayan || !props.gecisYonu) return
    kayan.classList.remove('soru-gecis-ileri', 'soru-gecis-geri')
    void kayan.offsetWidth
    kayan.classList.add(props.gecisYonu === 'ileri' ? 'soru-gecis-ileri' : 'soru-gecis-geri')
    // Geçiş yönü yalnız anahtarla birlikte okunur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.sayfaAnahtari])

  const gosterge = props.yakinlikGostergesi
  return (
    <div
      ref={alanRef}
      className={`relative h-full min-h-0 w-full overflow-hidden overscroll-none ${props.kareli ? 'kareli-kagit' : ''}`}
      style={{
        touchAction: 'none',
        cursor: props.arac === 'el' ? 'grab' : 'crosshair',
      }}
    >
      <div ref={kayanRef} className="absolute inset-0">
        <div ref={icerikRef} className="absolute top-0 left-0 w-full origin-top-left">
          {props.children}
          {/* Karalama boşluğu: şıkların altında en az bir ekran boyu ızgarasız alan. */}
          {props.bosluk !== false && <div aria-hidden style={{ height: 'var(--gorus-yuksekligi, 100dvh)' }} />}
        </div>
        <canvas ref={vurguRef} aria-hidden className="pointer-events-none absolute top-0 left-0" />
        <canvas ref={kaliciRef} aria-hidden className="pointer-events-none absolute top-0 left-0" />
        <canvas ref={canliRef} aria-hidden className="pointer-events-none absolute top-0 left-0" />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[26px] opacity-0 transition-opacity [[data-tasiyor]>&]:opacity-100"
        style={{ background: 'linear-gradient(transparent, color-mix(in srgb, var(--foreground) 10%, transparent))' }}
      />
      <div
        ref={cubukRef}
        aria-hidden
        className="pointer-events-none absolute top-0 right-0.5 w-1 rounded-full bg-muted-foreground/45 opacity-0 transition-opacity duration-300"
      />
      {gosterge && (
        <div
          data-yuzey-disi
          className={`absolute right-2 z-10 flex items-center gap-0.5 rounded-[14px] border border-border bg-card p-[3px] shadow-[0_6px_18px_rgba(0,0,0,0.14)] ${gosterge === 'ust' ? 'top-1.5' : 'bottom-2'}`}
          style={{ cursor: 'default' }}
        >
          <button
            ref={eksiRef}
            type="button"
            onClick={() => islevler.current?.adim(-1)}
            aria-label="Küçült"
            className="grid size-10 place-items-center rounded-[11px] active:bg-muted disabled:opacity-30"
          >
            <Minus size={18} />
          </button>
          <span ref={yuzdeRef} className="rakam min-w-[46px] text-center text-[13.5px] font-extrabold" aria-live="off">
            %100
          </span>
          <button
            ref={artiRef}
            type="button"
            onClick={() => islevler.current?.adim(1)}
            aria-label="Büyüt"
            className="grid size-10 place-items-center rounded-[11px] active:bg-muted disabled:opacity-30"
          >
            <Plus size={18} />
          </button>
        </div>
      )}
    </div>
  )
})
