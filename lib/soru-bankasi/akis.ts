import type { AkisGorseli } from '@/lib/konu/tip'
import { metinGenisligi, SEKIL_GENISLIGI } from './sekil'

/*
  Soru Bankası akış şemasının yerleşimi (çizim `soru-sekli.tsx`te).

  Eskiden kutular sabit genişlikteydi, uzun ad "…" ile kesiliyor (sorunun
  verisi ekrandan düşüyordu) ve üç kutulu yatay şema 496 birim genişliğe
  çıkıp telefonda yana kaydırılıyordu. Şimdi şekil her zaman
  `SEKIL_GENISLIGI` genişliğinde: yazı satırlara bölünür, yatay sıra ancak
  kutular sığarsa kullanılır, yoksa adımlar alt alta dizilir.
*/

export type AkisKutuSekli = 'uc' | 'islem' | 'karar'
export type AkisSatiri = { metin: string; x: number; y: number; boy: number; kalin: boolean }
/** `x`, `y` kutunun merkezi. */
export type AkisKutusu = {
  x: number
  y: number
  gen: number
  yuk: number
  sekil: AkisKutuSekli
  vurgulu: boolean
  satirlar: AkisSatiri[]
  /** Yazının sığması gereken genişlik (eşkenar dörtgende iç dikdörtgen). */
  yaziGen: number
}
export type AkisSahnesi = { gen: number; yuk: number; dikey: boolean; kutular: AkisKutusu[]; oklar: string[]; dongu?: string }

const KENAR = 8
/** Karar eşkenar dörtgeninde yazının kullandığı genişlik payı. */
const KARAR_YAZI_ORANI = 0.58
/** Ok ucunun boyu: çizgi ucun gerisinde biter. */
export const AKIS_OK = 7

/**
 * Tahmini yazı genişliği. Tablo Nunito yarı kalın için; kalın biraz daha geniş,
 * üstüne küçük bir pay: tahmin taşırsa yazı kutudan çıkar, darda kalırsa
 * yalnız bir satır fazla olur.
 */
export function akisYaziGenisligi(metin: string, boy: number, kalin: boolean): number {
  return metinGenisligi(metin, boy) * (kalin ? 1.08 : 1.03)
}

/** Kelimeleri satırlara böler; tek başına sığmayan kelime harf harf bölünür. */
export function satirlaraBol(metin: string, boy: number, kalin: boolean, genislik: number): string[] {
  const satirlar: string[] = []
  let satir = ''
  const sigar = (s: string) => akisYaziGenisligi(s, boy, kalin) <= genislik
  for (const kelime of metin.trim().split(/\s+/).filter(Boolean)) {
    const aday = satir ? `${satir} ${kelime}` : kelime
    if (sigar(aday)) {
      satir = aday
      continue
    }
    if (satir) satirlar.push(satir)
    satir = ''
    if (sigar(kelime)) {
      satir = kelime
      continue
    }
    // Çok uzun kelime (formül, birleşik ad): sığdığı yerden bölünür.
    let parca = ''
    for (const harf of kelime) {
      if (parca && !sigar(parca + harf)) {
        satirlar.push(parca)
        parca = ''
      }
      parca += harf
    }
    satir = parca
  }
  if (satir) satirlar.push(satir)
  return satirlar.length ? satirlar : ['']
}

/** Karar adımı: "Karar" adlı ya da "… mi?" diye biten soru. Tek başına "?" eksik basamaktır, karar değil. */
export function kararMi(adim: { ad: string; alt?: string }): boolean {
  if (/karar/i.test(adim.ad)) return true
  return [adim.ad, adim.alt ?? ''].some((m) => /\bm[iıuü]\s*\?\s*$/i.test(m.trim()))
}

type Olcu = { ad: number; alt: number; adSatir: number; altSatir: number; ara: number }
const DIKEY: Olcu = { ad: 14, alt: 12.5, adSatir: 18, altSatir: 16, ara: 3 }
const YATAY: Olcu = { ad: 13.5, alt: 12, adSatir: 17, altSatir: 15, ara: 2 }

function yaziBlogu(adim: { ad: string; alt?: string }, o: Olcu, genislik: number) {
  const ad = satirlaraBol(adim.ad, o.ad, true, genislik)
  const alt = adim.alt ? satirlaraBol(adim.alt, o.alt, false, genislik) : []
  const yuk = ad.length * o.adSatir + (alt.length ? o.ara + alt.length * o.altSatir : 0)
  return { ad, alt, yuk }
}

/** Satırları kutunun ortasına dizer (taban çizgisi satır ortasının biraz altında). */
function satirlariYerlestir(blok: ReturnType<typeof yaziBlogu>, o: Olcu, x: number, y: number): AkisSatiri[] {
  const satirlar: AkisSatiri[] = []
  let ust = y - blok.yuk / 2
  for (const metin of blok.ad) {
    satirlar.push({ metin, x, y: ust + o.adSatir / 2 + o.ad * 0.35, boy: o.ad, kalin: true })
    ust += o.adSatir
  }
  if (blok.alt.length) ust += o.ara
  for (const metin of blok.alt) {
    satirlar.push({ metin, x, y: ust + o.altSatir / 2 + o.alt * 0.35, boy: o.alt, kalin: false })
    ust += o.altSatir
  }
  return satirlar
}

const yuvarla = (s: number) => Math.round(s * 10) / 10

export function akisSahnesi(g: AkisGorseli): AkisSahnesi {
  return (!g.dikey && yatayDuzen(g)) || dikeyDuzen(g)
}

/** Yatay sıra: en çok üç adım, karar yok, her yazı kutusuna birkaç satırda sığıyor. */
function yatayDuzen(g: AkisGorseli): AkisSahnesi | null {
  const n = g.adimlar.length
  if (n < 2 || n > 3) return null
  const adimSekli = g.adimlar.map((a, i) => (i === 0 || i === n - 1 ? 'uc' : kararMi(a) ? 'karar' : 'islem'))
  if (adimSekli.includes('karar')) return null
  const W = SEKIL_GENISLIGI
  const bosluk = 26
  const gen = (W - 2 * KENAR - (n - 1) * bosluk) / n
  const icPay = 9
  const yaziGen = gen - 2 * icPay
  const sigmaz = (m: string, boy: number, kalin: boolean) =>
    m.split(/\s+/).some((k) => akisYaziGenisligi(k, boy, kalin) > yaziGen)
  if (g.adimlar.some((a) => sigmaz(a.ad, YATAY.ad, true) || (a.alt && sigmaz(a.alt, YATAY.alt, false)))) return null
  const bloklar = g.adimlar.map((a) => yaziBlogu(a, YATAY, yaziGen))
  if (bloklar.some((b) => b.ad.length > 3 || b.alt.length > 4)) return null
  const yuk = Math.max(46, ...bloklar.map((b) => b.yuk + 22))
  const cy = KENAR + yuk / 2
  const kutular: AkisKutusu[] = bloklar.map((b, i) => {
    const x = KENAR + gen / 2 + i * (gen + bosluk)
    return { x, y: cy, gen, yuk, sekil: adimSekli[i] as AkisKutuSekli, vurgulu: g.adimlar[i].renk === 'ikincil', satirlar: satirlariYerlestir(b, YATAY, x, cy), yaziGen }
  })
  const oklar = kutular.slice(0, -1).map((k, i) => `M ${yuvarla(k.x + gen / 2)} ${cy} H ${yuvarla(kutular[i + 1].x - gen / 2 - AKIS_OK)}`)
  let toplamYuk = yuk + 2 * KENAR
  let dongu: string | undefined
  if (g.donguSel) {
    const alt = cy + yuk / 2
    const hat = alt + 16
    dongu = `M ${yuvarla(kutular[n - 1].x)} ${alt} V ${hat} H ${yuvarla(kutular[0].x)} V ${alt + AKIS_OK}`
    toplamYuk = hat + KENAR + 2
  }
  return { gen: W, yuk: yuvarla(toplamYuk), dikey: false, kutular, oklar, dongu }
}

/** Alt alta: ortak genişlikte kutular, döngü oku sağ kenardan döner. */
function dikeyDuzen(g: AkisGorseli): AkisSahnesi {
  const n = g.adimlar.length
  const W = SEKIL_GENISLIGI
  const donguPayi = g.donguSel ? 26 : 0
  const enCok = W - 2 * KENAR - donguPayi
  const icPay = 14
  const adimSekli: AkisKutuSekli[] = g.adimlar.map((a, i) => (kararMi(a) ? 'karar' : i === 0 || i === n - 1 ? 'uc' : 'islem'))
  // Kutular ortak genişlikte; kısa adlı şemada ekran boyu şeritler olmasın diye yazıya göre daralır.
  const isteyen = g.adimlar.map((a, i) => {
    const tek = Math.max(akisYaziGenisligi(a.ad, DIKEY.ad, true), a.alt ? akisYaziGenisligi(a.alt, DIKEY.alt, false) : 0)
    return adimSekli[i] === 'karar' ? tek / KARAR_YAZI_ORANI + 2 * icPay : tek + 2 * icPay
  })
  const gen = Math.min(enCok, Math.max(170, ...isteyen))
  const ortaX = (W - donguPayi) / 2
  let y = KENAR
  const kutular: AkisKutusu[] = g.adimlar.map((a, i) => {
    const karar = adimSekli[i] === 'karar'
    // Eşkenar dörtgenin içine sığan dikdörtgen (g/G + y/Y ≤ 1): yazı genişliğin
    // %58'ini alır, yükseklik ona göre artar.
    const yaziGen = karar ? gen * KARAR_YAZI_ORANI : gen - 2 * icPay
    const blok = yaziBlogu(a, DIKEY, yaziGen)
    const yuk = karar ? Math.max(64, blok.yuk / (1 - KARAR_YAZI_ORANI - 0.04) + 6) : Math.max(44, blok.yuk + 22)
    const cy = y + yuk / 2
    y += yuk + 28
    return { x: ortaX, y: yuvarla(cy), gen, yuk, sekil: adimSekli[i], vurgulu: a.renk === 'ikincil', satirlar: satirlariYerlestir(blok, DIKEY, ortaX, cy), yaziGen }
  })
  const oklar = kutular.slice(0, -1).map((k, i) => `M ${ortaX} ${yuvarla(k.y + k.yuk / 2)} V ${yuvarla(kutular[i + 1].y - kutular[i + 1].yuk / 2 - AKIS_OK)}`)
  let dongu: string | undefined
  if (g.donguSel && n > 1) {
    const sag = ortaX + gen / 2
    const hat = sag + 16
    dongu = `M ${yuvarla(sag)} ${kutular[n - 1].y} H ${yuvarla(hat)} V ${kutular[0].y} H ${yuvarla(sag + AKIS_OK)}`
  }
  return { gen: W, yuk: yuvarla(y - 28 + KENAR), dikey: true, kutular, oklar, dongu }
}
