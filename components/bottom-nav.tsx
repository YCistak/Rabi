'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { geriKaydirmayiKilitle } from '@/lib/geri-kaydirma'
import type { Sekme } from '@/lib/gezinme'
import {
  KALKMA_YAYI,
  KOYU_ESIGI,
  SEKME_YAYI,
  SURUKLEME_OLCEGI,
  SURUKLEME_YAYI,
  birakisHedefi,
  enineOlcek,
  mercekCizimi,
  mercekKonumu,
  parlaklik,
  parmakHizi,
  parmaktanSira,
  rengiCoz,
  yayAdimi,
  yayDinlendi,
  yayYorungesi,
  yorungedeDurum,
  type MercekKaresi,
  type ParmakOrnegi,
  type Ton,
  type YayAyari,
  type YayDurumu,
} from '@/lib/cam-menu'

/**
 * Alt menü simgeleri elle çiziliyor, hazır setten alınmıyor.
 *
 * Tasarımdaki simgelerin görsel ağırlığı birbirine eşit; lucide'ın
 * `Gamepad2`si diğerlerinin yanında basık duruyordu. Hepsi 24×24 kutuda,
 * aynı çizgi kalınlığında ve aynı optik yükseklikte. Harita simgesi katlanmış
 * bir harita — sonradan eklendi, aynı kurala göre çizildi.
 */
const SIMGELER: Record<Sekme, React.ReactNode> = {
  ana: (
    <>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5Z" />
      <path d="M9.5 20.5V14h5v6.5" />
    </>
  ),
  oyunlar: (
    <>
      <path d="M9.3 4.6h5.4a5.7 5.7 0 0 1 5.7 5.7v2a2.4 2.4 0 0 1-.1.8l-1.7 5a3.2 3.2 0 0 1-6-.3l-.5-1.7h-1.6l-.5 1.7a3.2 3.2 0 0 1-6 .3l-1.7-5a2.4 2.4 0 0 1-.1-.8v-2a5.7 5.7 0 0 1 5.7-5.7Z" />
      <path d="M8.4 9.4v3.2M6.8 11h3.2" />
      <path d="M15.4 9.9h.01M17.2 12.1h.01" />
    </>
  ),
  harita: (
    <>
      <path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5-5.5 2.5Z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </>
  ),
  daha: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ),
  ayarlar: (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.3a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7h-.3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1v-.3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 2.8 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.3a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4.9Z" />
    </>
  ),
}

const SEKME_ADI: Record<Sekme, string> = {
  ana: 'Ana Sayfa',
  daha: 'Araçlar',
  harita: 'Harita',
  oyunlar: 'Oyunlar',
  ayarlar: 'Ayarlar',
}

// Araçlar Oyunlar'dan önce (deneme girişi, sıralama, hedef gibi asıl
// işler orada), Harita ikisinin arasında, menünün ortasında.
const SEKME_SIRASI: readonly Sekme[] = ['ana', 'daha', 'harita', 'oyunlar', 'ayarlar']
const SEKMELER = SEKME_SIRASI.map((id) => ({ id, ad: SEKME_ADI[id] }))

/** Parmak bu kadar kaymadan sürükleme sayılmıyor; altı dokunuş. */
const SURUKLEME_ESIGI = 6

/** Cam yalnızca iOS'ta; işareti yerleşim betiği koyuyor (`layout.tsx`). */
function camMi(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.platform === 'ios'
}

/**
 * Tablette menü sağ kenarda dikey bir ray (`data-yerlesim="tablet"`, yerleşim
 * betiği koyuyor). Sürükleme ve mercek o zaman yatay değil dikey eksende.
 */
function rayMi(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.yerlesim === 'tablet'
}

/** Parmağın şerit boyunca konumu: telefonda yatay, rayda dikey eksen. */
function eksen(e: { clientX: number; clientY: number }): number {
  return rayMi() ? e.clientY : e.clientX
}

/**
 * Menünün arkasında duran ilk "dolu" zeminin tonu.
 *
 * Kapsülün üst kısmındaki noktada üst üste duran öğelere bakılıyor; menünün
 * kendisi atlanıyor, saydam kutular atlanıyor (`rengiCoz` null), ilk dolu
 * zemin camın tonu oluyor. Hiçbiri yoksa sayfanın zemini.
 */
function arkadakiTon(menu: HTMLElement): Ton | null {
  const kutu = menu.getBoundingClientRect()
  const x = kutu.left + kutu.width / 2
  const y = Math.max(0, kutu.top + kutu.height * 0.35)
  for (const el of document.elementsFromPoint(x, y)) {
    if (menu.contains(el)) continue
    const ton = rengiCoz(getComputedStyle(el).backgroundColor)
    if (ton) return ton
  }
  return rengiCoz(getComputedStyle(document.body).backgroundColor)
}

/** Bırakıştan sonra seçim bu sürede (ms) gelmezse mercek seçili sekmeye döner. */
const DOGRULAMA_GECIKMESI = 350

/**
 * Şeridin ölçüsü, **yerleşim** pikselinde. Tablette `<body>` `zoom`lu
 * (`--olcek`, iPad'de ~1,3): `getBoundingClientRect` ve `clientX` ekranda
 * görünen (büyütülmüş) pikseli veriyor, merceğe yazılan `translate` ise
 * büyütülmüş kutunun içinde yeniden büyüyor. Ölçü bölünmeden yazılınca mercek
 * parmaktan `zoom` kat ileri gidiyordu ve en sağa çekilince kapsülün dışına
 * taşıyordu; telefonda `zoom` 1 olduğu için hiç görünmedi. Oran ölçülüyor
 * (`offsetWidth` büyütülmemiş genişlik), `--olcek` okunmuyor: tarayıcının
 * `zoom`u nasıl uyguladığına güvenmek gerekmiyor.
 *
 * Yalnızca parmak inince ve şerit yeniden boyutlanınca ölçülüyor; her karede
 * yerleşim okumak (`offsetWidth`, `getBoundingClientRect`) tarayıcıyı
 * yerleşimi yeniden hesaplamaya zorlardı.
 */
type Olcu = {
  /** Şeridin iç başlangıcı, ekran pikselinde (parmağın `clientX/Y`siyle karşılaştırılıyor). */
  sol: number
  /** Ekran pikseli / yerleşim pikseli. */
  oran: number
  /** Şeridin iç uzunluğu (yerleşim pikseli); mercek bunun beşte biri. */
  genislik: number
  /** Kalkmış merceğin enine ölçeği (`enineOlcek`). */
  enine: number
  /** Tablet rayı: mercek dikey eksende kayıyor. */
  dikey: boolean
}

/**
 * Merceğin hareket motoru (iOS). İki yay var — konum (`x`, merceğin sol
 * kenarı) ve kalkma (`kalk`, 0 dinlenen hap, 1 kapsülden taşan damla) — ve
 * iki oynatıcı:
 *
 * - **Parmak bağlıyken (basılı/sürükleme) rAF:** hedef her `pointermove`da
 *   değişiyor; döngü yayı ilerletip `style.transform`a doğrudan yazıyor.
 *   Sürüklemede React yeniden çizimi yok.
 * - **Parmak bağlı değilken (bırakış sonrası oturma, kısa dokunuşun inişi,
 *   dışarıdan sekme değişimi) Web Animations API:** yörünge önceden
 *   hesaplanıp (`yayYorungesi`) yalnız `transform` animasyonu olarak
 *   kompozitöre veriliyor. Sekme değişince yeni ekran çizilirken ana iş
 *   parçacığı ~300 ms meşgul kalıyor, rAF karesi gelmiyor ve mercek havada
 *   donuyordu; kompozitördeki animasyon bundan etkilenmiyor.
 *
 * Parmak yeniden inerse süren animasyonun o anki karesi yörüngeden okunuyor
 * (`yorungedeDurum`), satır içi stile yazılıp animasyon iptal ediliyor: mercek
 * zıplamadan, hızıyla rAF'e devrediliyor.
 */
function mercekMotoru(
  el: {
    menu: React.RefObject<HTMLElement | null>
    serit: React.RefObject<HTMLUListElement | null>
    mercek: React.RefObject<HTMLSpanElement | null>
    icerikler: React.RefObject<(HTMLSpanElement | null)[]>
  },
  ilkSira: number,
) {
  const adet = SEKMELER.length
  let olcu: Olcu | null = null
  let x: YayDurumu = { konum: 0, hiz: 0 }
  let hedefX = 0
  let yay: YayAyari = SEKME_YAYI
  let kalk: YayDurumu = { konum: 0, hiz: 0 }
  let hedefKalk = 0
  /** Merceğin oturacağı sekme; parmak basılıyken -1 (bırakınca karar). */
  let hedefSira = ilkSira
  let kare = 0
  let sonZaman: number | null = null
  let azHareket = false
  // Sorgu bir kez kuruluyor; `matches` her hareketin başında okunuyor.
  let azHareketSorgusu: MediaQueryList | null = null
  /** Kompozitörde süren oturma animasyonu (WAAPI) ve yörüngesi. */
  let oynayan: { kareler: MercekKaresi[]; mercek: Animation; icerikler: Animation[] } | null = null
  // Son yazılan satır içi değerler: değişmedikçe stile dokunulmuyor.
  let yazilan = ''
  const yazilanIcerik: string[] = []

  const sutun = () => (olcu ? olcu.genislik / adet : 0)

  const olc = (): Olcu | null => {
    const serit = el.serit.current
    const menu = el.menu.current
    const mercek = el.mercek.current
    if (!serit || !menu || !mercek) return null
    const dikey = rayMi()
    const kutu = serit.getBoundingClientRect()
    const stil = getComputedStyle(serit)
    // Rayda aynı hesap dikey eksende: "sol" üst kenar, "genişlik" yükseklik.
    let yeni: Olcu
    if (dikey) {
      const oran = serit.offsetHeight > 0 ? kutu.height / serit.offsetHeight : 1
      yeni = {
        sol: kutu.top + parseFloat(stil.paddingTop) * oran,
        oran,
        genislik: serit.offsetHeight - parseFloat(stil.paddingTop) - parseFloat(stil.paddingBottom),
        // Rayda enine eksen yatay: kalınlık genişlikten.
        enine: enineOlcek(menu.offsetWidth, mercek.offsetWidth),
        dikey,
      }
    } else {
      const oran = serit.offsetWidth > 0 ? kutu.width / serit.offsetWidth : 1
      yeni = {
        sol: kutu.left + parseFloat(stil.paddingLeft) * oran,
        oran,
        genislik: serit.offsetWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight),
        enine: enineOlcek(menu.offsetHeight, mercek.offsetHeight),
        dikey,
      }
    }
    const ilk = olcu === null
    olcu = yeni
    // İlk ölçümde mercek CSS'in koyduğu yerde (seçili sekme); yay oradan başlasın.
    if (ilk) {
      hedefX = Math.max(0, hedefSira) * sutun()
      x = { konum: hedefX, hiz: 0 }
    }
    return yeni
  }

  /** Parmağın ekran konumu → şerit boyunca yerleşim pikseli. */
  const seritKonumu = (ekran: number): number | null =>
    olcu ? (ekran - olcu.sol) / olcu.oran : null

  const cizimOlcusu = () =>
    olcu ? { genislik: olcu.genislik, adet, enine: olcu.enine, dikey: olcu.dikey } : null

  /** O anki yay durumunu satır içi stile yazıyor (rAF ve devir anı). */
  const ciz = () => {
    const mercek = el.mercek.current
    const o = cizimOlcusu()
    if (!o || !mercek) return
    const c = mercekCizimi({ x: x.konum, xHiz: x.hiz, kalk: kalk.konum }, o, !azHareket)
    if (c.transform !== yazilan) {
      mercek.style.transform = c.transform
      yazilan = c.transform
    }
    const icerikler = el.icerikler.current
    for (let i = 0; i < adet; i++) {
      const icerik = icerikler[i]
      if (!icerik) continue
      const yazi = c.buyutecler[i] === 1 ? '' : `scale(${c.buyutecler[i]})`
      if (yazi !== yazilanIcerik[i]) {
        icerik.style.transform = yazi
        yazilanIcerik[i] = yazi
      }
    }
  }

  const azHareketMi = () => {
    azHareketSorgusu ??= window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
    return azHareketSorgusu?.matches ?? false
  }

  /**
   * Süren WAAPI animasyonunu kesiyor: o anki kare yörüngeden okunup yay
   * durumuna ve satır içi stile yazılıyor, sonra animasyon iptal ediliyor
   * (önce yazılıyor ki iptal anında eski satır içi değer bir kare görünmesin).
   */
  const animasyonuKes = () => {
    if (!oynayan) return
    const { kareler, mercek, icerikler } = oynayan
    oynayan = null
    const gecen = Number(mercek.currentTime ?? 0) / 1000
    const d = yorungedeDurum(kareler, gecen)
    if (d) {
      x = { konum: d.x, hiz: d.xHiz }
      kalk = { konum: d.kalk, hiz: d.kalkHiz }
    }
    ciz()
    mercek.cancel()
    for (const a of icerikler) a.cancel()
  }

  const rafDurdur = () => {
    cancelAnimationFrame(kare)
    kare = 0
    sonZaman = null
  }

  const kareAt = (zaman: number) => {
    kare = 0
    // İlk karede önceki zaman yok; bir kare say. Uzun aralıkları (arka
    // plandan dönüş) `yayAdimi` kendisi kırpıyor.
    const dt = sonZaman === null ? 1 / 60 : (zaman - sonZaman) / 1000
    sonZaman = zaman
    if (azHareket) {
      x = { konum: hedefX, hiz: 0 }
      kalk = { konum: hedefKalk, hiz: 0 }
    } else {
      x = yayAdimi(x.konum, x.hiz, hedefX, yay.sertlik, yay.sonumleme, dt)
      kalk = yayAdimi(kalk.konum, kalk.hiz, hedefKalk, KALKMA_YAYI.sertlik, KALKMA_YAYI.sonumleme, dt)
    }
    const dinlendi =
      yayDinlendi(x.konum, x.hiz, hedefX) && yayDinlendi(kalk.konum, kalk.hiz, hedefKalk, 0.001, 0.01)
    if (dinlendi) {
      x = { konum: hedefX, hiz: 0 }
      kalk = { konum: hedefKalk, hiz: 0 }
    }
    ciz()
    if (dinlendi) {
      sonZaman = null
      return
    }
    kare = requestAnimationFrame(kareAt)
  }

  /** Parmak bağlı: rAF döngüsü (çalışıyorsa sürüyor). */
  const rafBaslat = () => {
    if (!olcu && !olc()) return
    animasyonuKes()
    azHareket = azHareketMi()
    if (kare) return
    sonZaman = null
    kare = requestAnimationFrame(kareAt)
  }

  /**
   * Parmak bağlı değil: o anki durumdan hedefe yörüngeyi hesaplayıp WAAPI ile
   * kompozitörde oynatıyor. Yalnız `transform` animasyonlanıyor (kompozitörde
   * koşabilen tek özellik bu ve opaklık); büyüteç simgeleri de aynı
   * yörüngeden, kalkma 0'a inerken normale dönüyor.
   */
  const oynat = () => {
    if (!olcu && !olc()) return
    animasyonuKes()
    rafDurdur()
    azHareket = azHareketMi()
    const mercek = el.mercek.current
    const o = cizimOlcusu()
    if (!mercek || !o) return
    const kareler = azHareket
      ? [{ t: 0, x: hedefX, xHiz: 0, kalk: hedefKalk, kalkHiz: 0 }]
      : yayYorungesi({ x, kalk }, { x: hedefX, kalk: hedefKalk }, yay, KALKMA_YAYI)
    const son = kareler[kareler.length - 1]
    const bitir = () => {
      x = { konum: son.x, hiz: 0 }
      kalk = { konum: son.kalk, hiz: 0 }
      ciz()
    }
    const sure = son.t * 1000
    if (kareler.length < 2 || sure <= 0 || typeof mercek.animate !== 'function') {
      bitir()
      return
    }
    const cizimler = kareler.map((k) => mercekCizimi(k, o, true))
    const ayar: KeyframeAnimationOptions = { duration: sure, easing: 'linear', fill: 'forwards' }
    const mercekAnim = mercek.animate(
      cizimler.map((c, i) => ({ transform: c.transform, offset: kareler[i].t / son.t })),
      ayar,
    )
    const icerikAnim: Animation[] = []
    const icerikler = el.icerikler.current
    for (let i = 0; i < adet; i++) {
      const icerik = icerikler[i]
      // Yörüngede hiç büyümeyen simgeye animasyon kurulmuyor.
      if (!icerik || cizimler.every((c) => c.buyutecler[i] === 1)) continue
      icerikAnim.push(
        icerik.animate(
          cizimler.map((c, j) => ({ transform: `scale(${c.buyutecler[i]})`, offset: kareler[j].t / son.t })),
          ayar,
        ),
      )
    }
    const bu = { kareler, mercek: mercekAnim, icerikler: icerikAnim }
    oynayan = bu
    mercekAnim.onfinish = () => {
      if (oynayan !== bu) return
      oynayan = null
      // Önce son kare satır içi stile, sonra iptal: `fill` biriken
      // animasyon bırakmıyor, görüntü de kıpırdamıyor.
      bitir()
      mercekAnim.cancel()
      for (const a of icerikAnim) a.cancel()
    }
  }

  return {
    olc,
    seritKonumu,
    olcu: () => olcu,
    hedefSira: () => hedefSira,
    /** Animasyonsuz yerleştir: ilk çizim, yeniden boyutlanma. */
    yerlestir(sira: number) {
      hedefSira = sira
      if (!olcu) return
      // Kesip yerine koy: süren animasyon eski ölçüyle hesaplanmıştı.
      animasyonuKes()
      rafDurdur()
      hedefX = sira * sutun()
      x = { konum: hedefX, hiz: 0 }
      hedefKalk = 0
      kalk = { konum: 0, hiz: 0 }
      ciz()
    },
    /** Seçili sekme değişti (dokunuş ya da başka ekrandan yönlendirme). */
    sekmeyeGit(sira: number) {
      hedefSira = sira
      yay = SEKME_YAYI
      hedefKalk = 0
      if (!olcu && !olc()) return
      hedefX = sira * sutun()
      oynat()
    },
    /** Parmak indi: mercek parmağın altına yaylanarak gidip kalkıyor (rAF). */
    parmakIndi(konum: number) {
      if (!olcu) return
      hedefSira = -1
      yay = SEKME_YAYI
      hedefX = mercekKonumu(konum, olcu.genislik, adet, SURUKLEME_OLCEGI)
      hedefKalk = 1
      rafBaslat()
    },
    /** Sürükleme: çok sıkı yayla parmağı izliyor (rAF). */
    parmakKaydi(konum: number) {
      if (!olcu) return
      yay = SURUKLEME_YAYI
      hedefX = mercekKonumu(konum, olcu.genislik, adet, SURUKLEME_OLCEGI)
      rafBaslat()
    },
    /**
     * Bırakış: mercek sekmeye oturup iniyor (WAAPI). `hiz` verilirse
     * (sürükleme) parmağın son hızı yaya aktarılıyor — mercek fırlayıp oturuyor.
     */
    birak(sira: number, hiz: number | null) {
      hedefSira = sira
      yay = SEKME_YAYI
      hedefKalk = 0
      if (!olcu) return
      // rAF'in son durumu (hız dahil) yörüngenin başlangıcı.
      rafDurdur()
      hedefX = sira * sutun()
      /*
        Uçtaki sekmeye dışarı doğru fırlatışta parmağın hızı aktarılmıyor:
        mercek kapsülün kenarına dayalı (`mercekKenari`), aktarılsaydı yay
        sınırın ötesine gidip dönerken mercek kenarda yapışık beklerdi.
      */
      const disari = (sira === 0 && (hiz ?? 0) < 0) || (sira === adet - 1 && (hiz ?? 0) > 0)
      if (hiz !== null && Number.isFinite(hiz) && !disari) x = { konum: x.konum, hiz }
      oynat()
    },
    durdur() {
      rafDurdur()
      if (oynayan) {
        oynayan.mercek.cancel()
        for (const a of oynayan.icerikler) a.cancel()
        oynayan = null
      }
    },
  }
}

export function BottomNav({
  sekme,
  onDegis,
}: {
  sekme: Sekme
  onDegis: (sekme: Sekme) => void
}) {
  const menuRef = useRef<HTMLElement>(null)
  const seritRef = useRef<HTMLUListElement>(null)
  const mercekRef = useRef<HTMLSpanElement>(null)
  const icerikRef = useRef<(HTMLSpanElement | null)[]>([])
  const sira = SEKMELER.findIndex((s) => s.id === sekme)
  const siraRef = useRef(sira)

  // Motor bir kez kuruluyor; yalnız ref'leri okuyor, render'a bağlı değil.
  const [motor] = useState(() =>
    mercekMotoru({ menu: menuRef, serit: seritRef, mercek: mercekRef, icerikler: icerikRef }, sira),
  )

  /*
    Sürükleme (iOS). App Store'un çubuğu gibi: parmak kapsülün üstünde
    kayınca mercek parmağı izliyor, bırakılan sekme açılıyor.

    Parmak eşiği geçmeden işaretçi yakalanmıyor: yakalansaydı bırakma olayı
    şeride gider, düğmenin `click`i hiç gelmez ve kısa dokunuş çalışmazdı.
    Eşik geçilince yakalanıyor ki parmak kapsülden taşsa da izlensin.

    Parmak iner inmez mercek "kalkıyor" (Liquid Glass): parmağın altına
    yaylanarak gidip damla boyuna büyüyor, kapsülden taşıyor (`basili`).
    Eşik geçilince çok sıkı bir yayla parmağı izliyor (`suruklendi`). Kısa
    dokunuşta seçimi yine düğmenin `click`i yapıyor; bırakınca mercek
    parmağın hızını devralıp yayla oturuyor (`mercekMotoru`).

    Hareket React durumu değil: her `pointermove` yalnızca motorun hedefini
    güncelliyor, çizimi rAF yapıyor. Durum yalnızca seyrek değişenler için —
    basılı mı, sürükleniyor mu, parmağın altındaki sekme (vurgu).
  */
  const [basili, setBasili] = useState(false)
  const [suruklendi, setSuruklendi] = useState(false)
  const [parmakSira, setParmakSira] = useState<number | null>(null)
  const parmak = useRef<{
    id: number
    baslangic: number
    suruklendi: boolean
    /** Parmağın altındaki sekme; değişince vurgu yeniden çiziliyor. */
    sira: number
    /** Hız ölçümü için son konumlar (şerit pikseli, ms). */
    ornekler: ParmakOrnegi[]
  } | null>(null)
  const dokunusuYut = useRef(false)
  const dogrulama = useRef(0)
  /*
    Seçimin React'e geçişi (`onDegis`) bir kare erteleniyor. Yeni ekranın
    çizimi ana iş parçacığını ~300 ms tutuyor; aynı görevde yapılsaydı
    oturma animasyonu kompozitöre ancak çizim bitince ulaşırdı. Önce
    animasyon başlıyor, bir boyama geçiyor, sonra seçim bildiriliyor. Vurgu
    beklemiyor: `bekleyenSira` hemen çiziliyor (yalnız bu menü, ucuz).
  */
  const [bekleyenSira, setBekleyenSira] = useState<number | null>(null)
  const bekleyen = useRef<{ kare: number; zaman: number } | null>(null)
  const onDegisRef = useRef(onDegis)
  useLayoutEffect(() => {
    onDegisRef.current = onDegis
  })
  const secimiBildir = (id: Sekme) => {
    if (bekleyen.current) {
      cancelAnimationFrame(bekleyen.current.kare)
      window.clearTimeout(bekleyen.current.zaman)
    }
    setBekleyenSira(SEKMELER.findIndex((s) => s.id === id))
    const b = { kare: 0, zaman: 0 }
    bekleyen.current = b
    // rAF bir sonraki boyamadan hemen önce; içindeki zamanlayıcı boyamadan
    // sonra çalışıyor — animasyon o boyamayla kompozitöre geçmiş oluyor.
    b.kare = requestAnimationFrame(() => {
      b.zaman = window.setTimeout(() => {
        if (bekleyen.current === b) bekleyen.current = null
        setBekleyenSira(null)
        onDegisRef.current(id)
      }, 0)
    })
  }

  /*
    Parmak menüdeyken kenardan geri kaydırma kilitli. Sol kenardan başlayan
    bir menü sürüklemesini iOS'un kenar hareketi de tanıyordu: sayfa parmakla
    birlikte kayıyor, bırakınca hem geri gidiliyor hem sekme seçiliyordu.
    Parmak inince kilitleniyor (kenar hareketi parmak biraz yol alınca
    tanınıyor, yani kilit ondan önce konmuş oluyor), kalkınca açılıyor.
  */
  const kilidiAc = useRef<(() => void) | null>(null)
  const kilitBirak = () => {
    kilidiAc.current?.()
    kilidiAc.current = null
  }
  useEffect(
    () => () => {
      kilitBirak()
      motor.durdur()
      window.clearTimeout(dogrulama.current)
      if (bekleyen.current) {
        cancelAnimationFrame(bekleyen.current.kare)
        window.clearTimeout(bekleyen.current.zaman)
      }
    },
    [motor],
  )

  /*
    İlk çizim ve yeniden boyutlanma: mercek seçili sekmede, animasyonsuz.
    Ölçü (yerleşim okuması) burada ve parmak inince alınıyor, karelerde değil.
    Telefon ↔ tablet geçişi (`data-yerlesim`) şeridin boyunu değiştirdiği için
    o da buradan yakalanıyor. Parmak basılıyken dokunulmuyor.
  */
  useEffect(() => {
    if (!camMi()) return
    const yerlestir = () => {
      if (parmak.current || !motor.olc()) return
      motor.yerlestir(motor.hedefSira() < 0 ? siraRef.current : motor.hedefSira())
    }
    motor.yerlestir(siraRef.current)
    yerlestir()
    const serit = seritRef.current
    const gozlemci =
      typeof ResizeObserver !== 'undefined' && serit ? new ResizeObserver(yerlestir) : null
    if (gozlemci && serit) gozlemci.observe(serit)
    window.addEventListener('resize', yerlestir)
    return () => {
      gozlemci?.disconnect()
      window.removeEventListener('resize', yerlestir)
    }
  }, [motor])

  /*
    Seçili sekme değişince mercek yayla gidiyor — dokunuş da, başka ekrandan
    yönlendirme de buradan. Seçili ikonun vurgusu React'te, hemen: merceğin
    varmasını beklemiyor. Bırakışta motor hedefi zaten bu sekmeye kurduysa
    yeniden başlatılmıyor (hız korunuyor).
  */
  // Çizimle aynı anda (`useLayoutEffect`): `dogrula` zamanlayıcısı
  // gecikmeli etkiden önce çalışıp eski sekmeyi okumasın.
  useLayoutEffect(() => {
    siraRef.current = sira
  }, [sira])
  useEffect(() => {
    if (!camMi() || parmak.current || motor.hedefSira() === sira) return
    motor.sekmeyeGit(sira)
  }, [sira, motor])

  /**
   * Bırakıştan sonra seçim gelmeyebilir (tanıtım turu sekme değiştirmiyor,
   * `click` düğmenin dışında kalkan parmağa gelmiyor). Mercek o zaman seçili
   * sekmede değil, boşta kalırdı; kısa bir süre sonra seçili sekmeye döner.
   */
  const dogrula = () => {
    window.clearTimeout(dogrulama.current)
    dogrulama.current = window.setTimeout(() => {
      // Bildirim hâlâ bekliyorsa (ekran çiziliyor) karar sonraya.
      if (bekleyen.current) return dogrula()
      if (!parmak.current && motor.hedefSira() !== siraRef.current) motor.sekmeyeGit(siraRef.current)
    }, DOGRULAMA_GECIKMESI)
  }

  const parmakIndi = (e: React.PointerEvent<HTMLUListElement>) => {
    if (!camMi() || !e.isPrimary) return
    // Ölçüler dönüşümsüz yerleşimden; mercek o an yaylanarak küçülüyor olsa
    // da doğru çıkıyor.
    const olcu = motor.olc()
    const konum = motor.seritKonumu(eksen(e))
    if (!olcu || konum === null) return
    kilitBirak()
    kilidiAc.current = geriKaydirmayiKilitle()
    window.clearTimeout(dogrulama.current)
    const altindaki = parmaktanSira(konum, olcu.genislik, SEKMELER.length)
    parmak.current = {
      id: e.pointerId,
      baslangic: eksen(e),
      suruklendi: false,
      sira: altindaki,
      ornekler: [{ t: e.timeStamp, x: konum }],
    }
    // Basılı tutunca mercek kalkıyor (kaydırmadan da).
    motor.parmakIndi(konum)
    setBasili(true)
    setParmakSira(altindaki)
  }

  const parmakKaydi = (e: React.PointerEvent<HTMLUListElement>) => {
    const p = parmak.current
    if (!p || p.id !== e.pointerId) return
    const olcu = motor.olcu()
    const konum = motor.seritKonumu(eksen(e))
    if (!olcu || konum === null) return
    p.ornekler.push({ t: e.timeStamp, x: konum })
    if (p.ornekler.length > 12) p.ornekler.shift()
    if (!p.suruklendi) {
      if (Math.abs(eksen(e) - p.baslangic) < SURUKLEME_ESIGI) return
      p.suruklendi = true
      // İşaretçi o arada bırakılmışsa yakalama hata fırlatıyor; yakalanamasa
      // da sürükleme şeridin içinde çalışmaya devam ediyor.
      try {
        seritRef.current?.setPointerCapture(e.pointerId)
      } catch {}
      setSuruklendi(true)
    }
    motor.parmakKaydi(konum)
    // Vurgu parmağın altındaki sekmeye geçiyor; seçim ancak bırakınca.
    const altindaki = parmaktanSira(konum, olcu.genislik, SEKMELER.length)
    if (altindaki !== p.sira) {
      p.sira = altindaki
      setParmakSira(altindaki)
    }
  }

  const parmakKalkti = (e: React.PointerEvent<HTMLUListElement>) => {
    const p = parmak.current
    if (!p || p.id !== e.pointerId) return
    parmak.current = null
    kilitBirak()
    setBasili(false)
    setSuruklendi(false)
    setParmakSira(null)
    const olcu = motor.olcu()
    const konum = motor.seritKonumu(eksen(e))
    if (!p.suruklendi) {
      // Kısa dokunuş: seçimi düğmenin `click`i yapıyor (aynı sekme); mercek
      // o sekmeye inip oturuyor, seçim gelmezse `dogrula` geri çağırıyor.
      motor.birak(p.sira, null)
      dogrula()
      return
    }
    // Yakalama bitince tarayıcı bir `click` daha yollayabiliyor; sürüklemenin
    // sonucu zaten seçildi, o tıklama ikinci kez seçmesin.
    dokunusuYut.current = true
    window.setTimeout(() => {
      dokunusuYut.current = false
    }, 0)
    if (konum !== null) p.ornekler.push({ t: e.timeStamp, x: konum })
    const hiz = parmakHizi(p.ornekler)
    const secilen =
      olcu && konum !== null ? birakisHedefi(konum, hiz, olcu.genislik, SEKMELER.length) : p.sira
    motor.birak(secilen, hiz)
    dogrula()
    // Animasyon başladı; seçim bir boyama sonra (`secimiBildir`).
    const id = SEKMELER[secilen].id
    if (id !== sekme) secimiBildir(id)
  }

  const parmakIptal = () => {
    kilitBirak()
    parmak.current = null
    setBasili(false)
    setSuruklendi(false)
    setParmakSira(null)
    if (camMi()) motor.sekmeyeGit(siraRef.current)
  }

  /*
    Renk uyumu (iOS). Cam arkasındaki zeminin tonunu alıyor: sayfa kaydıkça,
    ekran değiştikçe renkli bir kartın üstüne gelen kapsül o renge bürünüyor,
    koyu bir yüzeyin üstünde yazılar açığa dönüyor.

    Örnek kaydırmada kare başına bir kez alınıyor; ekran değişimi kaydırma
    olmadan da arkayı değiştirdiği için seyrek bir zamanlayıcı da var. Değer
    değişmedikçe stile dokunulmuyor — her karede yazmak her karede yeniden
    stil hesabı demek.
  */
  useEffect(() => {
    const menu = menuRef.current
    if (!menu || !camMi()) return
    let kare = 0
    let son = ''
    const ornekle = () => {
      kare = 0
      const ton = arkadakiTon(menu)
      if (!ton) return
      const deger = `${ton.r} ${ton.g} ${ton.b}`
      if (deger === son) return
      son = deger
      menu.style.setProperty('--cam-ton', deger)
      menu.dataset.koyu = String(parlaklik(ton) < KOYU_ESIGI)
    }
    const istek = () => {
      if (!kare) kare = requestAnimationFrame(ornekle)
    }
    ornekle()
    window.addEventListener('scroll', istek, { passive: true })
    window.addEventListener('resize', istek)
    const aralik = window.setInterval(istek, 700)
    return () => {
      cancelAnimationFrame(kare)
      window.removeEventListener('scroll', istek)
      window.removeEventListener('resize', istek)
      window.clearInterval(aralik)
    }
  }, [])

  const gorunenSira = parmakSira ?? bekleyenSira ?? sira

  return (
    /*
      Menü zeminden ayrılan, üst köşeleri yuvarlatılmış bir yüzey — tasarımda
      ekranın devamı değil, üstüne oturmuş ayrı bir parça. Yanlarda boşluk yok:
      telefonun alt kenarına yapışık duruyor, yalnızca köşeleri kırılıyor.

      Zemin **donuk** ve `backdrop-blur` yok. Bir süre yarı saydam ve bulanıktı;
      görsel katkısı yoktu (zemin zaten %95 donuktu) ama bedeli büyüktü: menü
      sayfanın üstünde duruyor ve altındaki içerik her kıpırdadığında —
      kaydırmada, ekran geçişinde — WebView arkayı yeniden bulanıklaştırmak
      zorunda kalıyor. Ekran geçişi bu yüzden takılıyordu.

      **iOS'ta cam** (`alt-menu` sınıfı, `globals.css` → "Camdan alt menü").
      Yukarıdaki bedel Android WebView'ın; WKWebView arkayı GPU'da
      bulanıklaştırıyor ve camdan çubuk iOS 26'nın kendi dili. Android bu
      yüzden donuk kalıyor — kararı geri almadan önce Android'de ekran
      geçişini telefonda dene.
    */
    <nav
      data-yuzen
      ref={menuRef}
      data-basili={basili ? '' : undefined}
      data-surukleniyor={suruklendi ? '' : undefined}
      /*
        Tablette (`tablet:`) aynı menü sağ kenarda dikey bir ray: ekranın
        yüksekliği boyunca uzanan, sol köşeleri kırık bir yüzey. Neden sağ ve
        neden `zoom`lu ölçüde: `globals.css` → "Tablet yerleşimi". iOS'ta
        kapsül yine cam, bu kez dikey (aynı dosya, "Camdan ray").
      */
      className={cn(
        'alt-menu guvenli-alt fixed inset-x-0 bottom-0 z-40 rounded-t-[26px] border-t border-border bg-card shadow-[0_-6px_22px_rgba(27,26,25,0.12)]',
        'tablet:inset-x-auto tablet:top-0 tablet:right-0 tablet:flex tablet:w-[calc(var(--ray)+var(--guvenli-sag))] tablet:items-center',
        'tablet:rounded-t-none tablet:rounded-l-[26px] tablet:border-t-0 tablet:border-l tablet:pt-[var(--guvenli-ust)] tablet:pr-[var(--guvenli-sag)]',
        'tablet:shadow-[-6px_0_22px_rgba(27,26,25,0.10)]',
      )}
      /*
        `--sekme-sira` merceğin JS'ten önceki (ilk boyama) yeri; motor ilk
        karede kendi `transform`unu yazıp onu geçersiz kılıyor.
      */
      style={{ '--sekme-sira': sira } as React.CSSProperties}
    >
      <ul
        ref={seritRef}
        className="relative mx-auto flex max-w-md px-2 pt-2.5 pb-1 tablet:w-full tablet:flex-col tablet:px-2 tablet:py-2"
        onPointerDown={parmakIndi}
        onPointerMove={parmakKaydi}
        onPointerUp={parmakKalkti}
        onPointerCancel={parmakIptal}
      >
        {/*
          Seçili sekmenin arkasındaki cam mercek; yalnızca iOS'ta görünüyor.
          Her düğmede ayrı bir zemin olsaydı sekme değişince biri söner öteki
          yanardı; tek mercek sekmeden sekmeye kayıyor. Konumu ve ölçeği
          React'in değil motorun (`mercekMotoru`): `style` prop'u yok ki
          yeniden çizim motorun yazdığını ezmesin.
        */}
        <span ref={mercekRef} className="alt-menu-mercek" aria-hidden />
        {SEKMELER.map(({ id, ad }, i) => {
          const aktif = sekme === id
          // Sürüklerken renk parmağın altındaki sekmeye geçiyor; seçim ancak
          // bırakınca değişiyor.
          const vurgulu = i === gorunenSira
          return (
            <li key={id} className="flex-1 tablet:h-[68px] tablet:flex-none">
              <button
                type="button"
                data-tanitim={id === 'oyunlar' ? 'oyunlar-ac' : id === 'daha' ? 'araclar-ac' : id === 'harita' ? 'harita-ac' : undefined}
                onClick={() => {
                  if (dokunusuYut.current) return
                  // iOS'ta merceğin inişi `pointerup`ta başladı; seçim ondan
                  // bir boyama sonra. Donuk menüde (Android) hemen.
                  if (camMi()) secimiBildir(id)
                  else onDegis(id)
                }}
                aria-current={aktif ? 'page' : undefined}
                className={cn(
                  'flex w-full justify-center rounded-xl py-1.5 text-[11px] font-bold transition',
                  'tablet:h-full tablet:items-center',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                  vurgulu ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {/* Büyüteç ölçeğini motor yazıyor (`mercekMotoru` → `ciz`). */}
                <span
                  ref={(el) => {
                    icerikRef.current[i] = el
                  }}
                  className="alt-menu-icerik flex flex-col items-center gap-1"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width={24}
                    height={24}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={vurgulu ? 2.3 : 2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    {SIMGELER[id]}
                  </svg>
                  {ad}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
