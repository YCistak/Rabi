/**
 * Öğrencinin gününü sesli anlattığı metni Soru Takibi ve Deneme verilerine
 * ayırır — saf mantık, cihaz ya da arayüz bağımlılığı yok.
 *
 * Belirsiz veya kural dışı hiçbir parça tahminle tamamlanmaz; düşürülüp ham
 * hâliyle `anlasilmayan` listesine konur ki kullanıcı ekranda görüp düzeltsin.
 */

import { type OkunanDers, sozSiniriMi } from './deneme-okuma'
import { CALISMA_DERSLERI } from './dersler'
import { sadelestir } from './metin'
import {
  KISA_SESLI_ADLAR,
  NUMARALI_SESLI_ADLAR,
  SESLI_AD_TABLOSU,
  SESLI_IPUCU_ADLARI,
  SESLI_KONU_ADLARI,
  SESLI_SORU_ADLARI,
  edebiyataYakinMi,
  type SesliAd,
} from './sesli-adlar'
import { sesliOnisle, tuzakSayiAraliklari } from './sesli-onisleme'
import { HAZIR_SABLONLAR } from './sablonlar'
import { dersinGrubu } from './toplu-grup'
import type { Sablon, SablonDers, SablonTuru, TopluGrup as TopluGrupTemeli } from './types'

export type { OkunanDers }
export type SesliSoru = { ders: string; toplam: number; dogru: number; yanlis: number }
export type TopluGrup = TopluGrupTemeli
export type SesliTopluSonuc = { grup: TopluGrup; dogru: number; yanlis: number }
export type SesliDeneme = { sablonId: string; dersler: OkunanDers[]; toplu?: SesliTopluSonuc[]; toplamNet: number | null }
export type SesliKip = 'soru' | 'deneme'
export type SesliCozum = {
  sorular: SesliSoru[]
  deneme: SesliDeneme | null
  anlasilmayan: string[]
  yanlisYer?: 'deneme' | 'soru'
  denemedeYok?: string[]
  fazlaSoru?: { ad: string; soruSayisi: number }[]
}

const EN_COK_SORU = 500

/**
 * Toplu sonuç alanı yeni bir ayrıntıdır; boşken eski çözücü çıktı biçimi
 * korunur. Böylece kayıtlı eski deneme sonuçlarıyla uyumluluk sürer.
 */
function denemeOlustur(
  sablonId: string,
  dersler: OkunanDers[],
  toplu: SesliTopluSonuc[],
  toplamNet: number | null,
): SesliDeneme {
  return toplu.length > 0 ? { sablonId, dersler, toplu, toplamNet } : { sablonId, dersler, toplamNet }
}

/** Yerli konuşma tanıyıcıya bağlam ipucu olarak verilen sözcükler. */
export const TANIMA_IPUCLARI: string[] = [
  'TYT',
  'AYT',
  'YDT',
  'Rabi',
  'net',
  'doğru',
  'yanlış',
  'boş',
  'deneme',
  ...CALISMA_DERSLERI,
  'Geometri',
  'Paragraf',
  'Edebiyat',
  ...SESLI_IPUCU_ADLARI,
]

// --- Telefonun yanlış duyduğu özel sözcükleri düzeltme ---

const TURKCE_HARF_RAKAM = /[a-zA-ZçğıöşüÇĞİÖŞÜâÂ0-9\u0307]/
const RABI_ADLARI = new Set(['rabi', 'rabbi', 'arabi', 'rabia', 'ravi', 'rabiye'])
const SINAV_BITISIK_EKLERI = new Set([
  'de', 'da', 'te', 'ta', 'den', 'dan', 'ten', 'tan',
  'ye', 'ya', 'yi', 'yı', 'nin', 'nın', 'nde', 'nda', 'nden', 'ndan', 'yle', 'yla',
])
const SINAV_COKLU_BITISIK_EKLERI = new Set(['de', 'da', 'den', 'dan'])

type SinavDuzeltmeKurali = {
  parcalar: readonly string[]
  hedef: 'TYT' | 'AYT' | 'YDT'
  buyukHarfZorunlu?: boolean
  ardindanDenemeZorunlu?: boolean
}

const SINAV_DUZELTME_KURALLARI: readonly SinavDuzeltmeKurali[] = [
  { parcalar: ['te', 'ye', 'te'], hedef: 'TYT' },
  { parcalar: ['t', 'y', 't'], hedef: 'TYT' },
  { parcalar: ['te', 'te'], hedef: 'TYT' },
  { parcalar: ['ti', 'ti'], hedef: 'TYT' },
  { parcalar: ['t', 't'], hedef: 'TYT' },
  { parcalar: ['teyete'], hedef: 'TYT' },
  { parcalar: ['teyte'], hedef: 'TYT' },
  { parcalar: ['tiyti'], hedef: 'TYT' },
  { parcalar: ['tete'], hedef: 'TYT' },
  { parcalar: ['titi'], hedef: 'TYT' },
  { parcalar: ['ttt'], hedef: 'TYT' },
  { parcalar: ['tyt'], hedef: 'TYT' },
  { parcalar: ['tt'], hedef: 'TYT' },
  { parcalar: ['tit'], hedef: 'TYT', ardindanDenemeZorunlu: true },
  { parcalar: ['a', 'ye', 'te'], hedef: 'AYT' },
  { parcalar: ['a', 'y', 't'], hedef: 'AYT' },
  { parcalar: ['ay', 'te'], hedef: 'AYT' },
  { parcalar: ['a', 'te'], hedef: 'AYT' },
  { parcalar: ['ayyte'], hedef: 'AYT' },
  { parcalar: ['ayte'], hedef: 'AYT' },
  { parcalar: ['eyte'], hedef: 'AYT' },
  { parcalar: ['ayt'], hedef: 'AYT' },
  { parcalar: ['AT'], hedef: 'AYT', buyukHarfZorunlu: true },
  { parcalar: ['ye', 'de', 'te'], hedef: 'YDT' },
  { parcalar: ['yde', 'te'], hedef: 'YDT' },
  { parcalar: ['y', 'd', 't'], hedef: 'YDT' },
  { parcalar: ['yedete'], hedef: 'YDT' },
  { parcalar: ['ydt'], hedef: 'YDT' },
]

/** `sozSiniriMi`nin Türkçe büyük/küçük harfleri de kapsayan karşılığı. */
function turkceSozSiniriMi(metin: string, bas: number, uzunluk: number): boolean {
  const onceki = metin[bas - 1]
  const sonraki = metin[bas + uzunluk]
  if (onceki !== undefined && TURKCE_HARF_RAKAM.test(onceki)) return false
  if (sonraki !== undefined && TURKCE_HARF_RAKAM.test(sonraki)) return false
  return true
}

/** Cümle başındaki ya da virgül/ünlemle ayrılmış "Rabi" hitaplarını siler. */
function rabiHitabiniSil(metin: string): string {
  const silinecekler: { bas: number; son: number }[] = []
  for (const es of metin.matchAll(/[a-zA-ZçğıöşüÇĞİÖŞÜâÂ0-9\u0307]+/g)) {
    const bas = es.index ?? 0
    const ham = es[0]
    const son = bas + ham.length
    if (!turkceSozSiniriMi(metin, bas, ham.length)) continue
    const kucuk = ham.toLocaleLowerCase('tr-TR').replace(/\u0307/g, '')
    if (!RABI_ADLARI.has(kucuk)) continue
    if (bas >= 2 && /['’`]/.test(metin[bas - 1]!) && TURKCE_HARF_RAKAM.test(metin[bas - 2]!)) continue
    if (/^['’`]/.test(metin.slice(son))) continue

    const sol = metin.slice(0, bas)
    const sag = metin.slice(son)
    const metinBasiMi = /^[\s,!]*$/.test(sol)
    const cumleBasiMi = metinBasiMi || /[.!?\n]\s*$/.test(sol)
    const soldaVirgulUnlem = /[,!]+\s*$/.exec(sol)
    const sagdaVirgulUnlem = /^\s*[,!]+/.exec(sag)
    if (!cumleBasiMi && !soldaVirgulUnlem && !sagdaVirgulUnlem) continue

    let silBas = bas
    let silSon = son
    if (metinBasiMi) {
      silBas = 0
      const sagEk = /^\s*[,!]*\s*/.exec(sag)
      if (sagEk) silSon = son + sagEk[0].length
    } else if (cumleBasiMi) {
      const sagEk = /^\s*[,!]*\s*/.exec(sag)
      if (sagEk) silSon = son + sagEk[0].length
    } else if (soldaVirgulUnlem && sagdaVirgulUnlem) {
      const sagKalan = sag.slice(sagdaVirgulUnlem[0].length)
      if (/^\s*$/.test(sagKalan) || /^\s*[.!?\n]/.test(sagKalan)) {
        const solTam = /\s*[,!]+\s*$/.exec(sol)!
        silBas = bas - solTam[0].length
        silSon = son + sagdaVirgulUnlem[0].length
      } else {
        const solBosluk = /[ \t]*$/.exec(sol)!
        silBas = bas - solBosluk[0].length
        silSon = son + sagdaVirgulUnlem[0].length
      }
    } else if (soldaVirgulUnlem) {
      const solTam = /\s*[,!]+\s*$/.exec(sol)!
      silBas = bas - solTam[0].length
    } else if (sagdaVirgulUnlem) {
      const solBosluk = /[ \t]*$/.exec(sol)!
      silBas = bas - solBosluk[0].length
      silSon = son + sagdaVirgulUnlem[0].length
    }
    silinecekler.push({ bas: silBas, son: silSon })
  }
  if (silinecekler.length === 0) return metin

  let sonuc = ''
  let imlec = 0
  for (const a of silinecekler) {
    const b = Math.max(imlec, a.bas)
    if (b > imlec) sonuc += metin.slice(imlec, b)
    imlec = Math.max(imlec, a.son)
  }
  if (imlec < metin.length) sonuc += metin.slice(imlec)
  return sonuc.replace(/[ \t]{2,}/g, ' ').trim()
}

/**
 * Konuşma tanımanın TYT/AYT/YDT ve Rabi için sık ürettiği yanlış duyma
 * biçimlerini çekim eklerini koruyarak düzeltir.
 */
export function duyulaniDuzelt(metin: string): string {
  const temiz = rabiHitabiniSil(metin.normalize('NFC'))
  if (!temiz) return ''

  const kelimeler = [...temiz.matchAll(/[a-zA-ZçğıöşüÇĞİÖŞÜâÂ0-9]+/g)].map((es) => {
    const bas = es.index ?? 0
    const ham = es[0]
    return { ham, kucuk: ham.toLocaleLowerCase('tr-TR'), bas, son: bas + ham.length }
  })
  if (kelimeler.length === 0) return temiz

  const aradakiBoslukMu = (solSon: number, sagBas: number) => /^[ \t]+$/.test(temiz.slice(solSon, sagBas))
  const degisimler: { bas: number; son: number; yeni: string }[] = []

  for (let i = 0; i < kelimeler.length; i++) {
    const ilk = kelimeler[i]!
    if (!turkceSozSiniriMi(temiz, ilk.bas, ilk.ham.length)) continue
    if (ilk.bas >= 2 && /['’`]/.test(temiz[ilk.bas - 1]!) && TURKCE_HARF_RAKAM.test(temiz[ilk.bas - 2]!)) continue

    for (const kural of SINAV_DUZELTME_KURALLARI) {
      const n = kural.parcalar.length
      if (i + n > kelimeler.length) continue

      let uydu = true
      for (let j = 0; j < n - 1; j++) {
        const k = kelimeler[i + j]!
        const s = kelimeler[i + j + 1]!
        if (k.kucuk !== kural.parcalar[j] || !aradakiBoslukMu(k.son, s.bas)) {
          uydu = false
          break
        }
      }
      if (!uydu) continue

      const sonKelime = kelimeler[i + n - 1]!
      if (!turkceSozSiniriMi(temiz, sonKelime.bas, sonKelime.ham.length)) continue
      const sonBeklenen = kural.parcalar[n - 1]!

      let yeniMetin: string | null = null
      if (kural.buyukHarfZorunlu) {
        if (sonKelime.ham === sonBeklenen) yeniMetin = kural.hedef
      } else if (sonKelime.kucuk === sonBeklenen) {
        if (kural.ardindanDenemeZorunlu) {
          const sonraki = kelimeler[i + n]
          if (sonraki && aradakiBoslukMu(sonKelime.son, sonraki.bas) && /^deneme/.test(sadelestir(sonraki.ham))) {
            yeniMetin = kural.hedef
          }
        } else {
          yeniMetin = kural.hedef
        }
      } else if (!kural.ardindanDenemeZorunlu && sonKelime.kucuk.startsWith(sonBeklenen)) {
        const ekKucuk = sonKelime.kucuk.slice(sonBeklenen.length)
        const ekIzni = n === 1 ? SINAV_BITISIK_EKLERI : SINAV_COKLU_BITISIK_EKLERI
        if (ekIzni.has(ekKucuk)) {
          const ekHam = sonKelime.ham.slice(sonBeklenen.length)
          yeniMetin = `${kural.hedef}'${ekHam}`
        }
      }

      if (yeniMetin !== null) {
        degisimler.push({ bas: ilk.bas, son: sonKelime.son, yeni: yeniMetin })
        i += n - 1
        break
      }
    }
  }

  if (degisimler.length === 0) return temiz
  let sonuc = ''
  let imlec = 0
  for (const d of degisimler) {
    sonuc += temiz.slice(imlec, d.bas) + d.yeni
    imlec = d.son
  }
  return sonuc + temiz.slice(imlec)
}

// --- Yazıyla söylenen sayıları rakama çevirme ---

/** "ön hazırlık"taki "ön" sadeleşince "on" (10) sanılmasın diye Türkçe ünlüleri korur. */
function turkceKucult(kelime: string): string {
  return kelime.toLocaleLowerCase('tr-TR').replace(/â/g, 'a').replace(/\u0307/g, '')
}

const BIRLER: Record<string, number> = {
  bir: 1, iki: 2, üç: 3, uc: 3, dört: 4, dort: 4, beş: 5, bes: 5, altı: 6, alti: 6, yedi: 7, sekiz: 8, dokuz: 9,
}
const ONLAR: Record<string, number> = {
  on: 10, yirmi: 20, otuz: 30, kırk: 40, kirk: 40, elli: 50,
  altmış: 60, altmis: 60, yetmiş: 70, yetmis: 70, seksen: 80, doksan: 90,
}
const SON_EKLI_SAYILAR: Record<string, readonly [number, string]> = {
  birer: [1, "'er"], ikişer: [2, "'şer"], ikiser: [2, "'şer"], üçer: [3, "'er"], ucer: [3, "'er"],
  dörder: [4, "'er"], dorder: [4, "'er"], beşer: [5, "'er"], beser: [5, "'er"],
  altışar: [6, "'şar"], altisar: [6, "'şar"], yedişer: [7, "'şer"], yediser: [7, "'şer"],
  sekizer: [8, "'er"], dokuzar: [9, "'ar"], onar: [10, "'ar"],
  yirmişer: [20, "'şer"], yirmiser: [20, "'şer"], otuzar: [30, "'ar"],
  kırkar: [40, "'ar"], kirkar: [40, "'ar"], ellişer: [50, "'şer"], elliser: [50, "'şer"],
  altmışar: [60, "'ar"], altmisar: [60, "'ar"], yetmişer: [70, "'er"], yetmiser: [70, "'er"],
  seksener: [80, "'er"], doksanar: [90, "'ar"], yüzer: [100, "'er"], yuzer: [100, "'er"],
  biri: [1, "'i"], ikisi: [2, "'si"], üçü: [3, "'ü"], dördü: [4, "'ü"], beşi: [5, "'i"],
  altısı: [6, "'sı"], yedisi: [7, "'si"], sekizi: [8, "'i"], dokuzu: [9, "'u"],
  yirmisi: [20, "'si"], otuzu: [30, "'u"], kırkı: [40, "'ı"], kirki: [40, "'ı"],
  ellisi: [50, "'si"], altmışı: [60, "'ı"], altmisi: [60, "'ı"], yetmişi: [70, "'i"], yetmisi: [70, "'i"],
  sekseni: [80, "'i"], doksanı: [90, "'ı"], doksani: [90, "'ı"], yüzü: [100, "'ü"], yuzu: [100, "'ü"],
  birini: [1, "'ini"], ikisini: [2, "'sini"], üçünü: [3, "'ünü"], ucunu: [3, "'ünü"],
  dördünü: [4, "'ünü"], dordunu: [4, "'ünü"], beşini: [5, "'ini"], besini: [5, "'ini"],
  altısını: [6, "'sını"], altisini: [6, "'sını"], yedisini: [7, "'sini"], sekizini: [8, "'ini"],
  dokuzunu: [9, "'unu"], onunu: [10, "'unu"], yirmisini: [20, "'sini"], otuzunu: [30, "'unu"],
  kırkını: [40, "'ını"], kirkini: [40, "'ını"], ellisini: [50, "'sini"],
  altmışını: [60, "'ını"], altmisini: [60, "'ını"], yetmişini: [70, "'ini"], yetmisini: [70, "'ini"],
  seksenini: [80, "'ini"], doksanını: [90, "'ını"], doksanini: [90, "'ını"], yüzünü: [100, "'ünü"], yuzunu: [100, "'ünü"],
}
const BELIRSIZ_BIR_SONRASI = new Set([
  'de', 'da', 'daha', 'çok', 'cok', 'az', 'kaç', 'kac', 'şey', 'sey', 'sürü', 'suru', 'kısım', 'kisim',
  'türlü', 'turlu', 'ara', 'arada', 'kere', 'kez', 'defa', 'tyt', 'ayt', 'ydt', 'seviye', 'okul', 'sınav', 'sinav',
])

type Kelime = { ham: string; kucuk: string; bas: number; son: number }

/** Basamak sırasını (bin → yüz → onlar → birler) koruyarak "otuz beş üç"ü 38 yapmadan okur. */
function yaziliSayiOku(kelimeler: Kelime[], basIndeks: number, metin: string): { metin: string; sonIndeks: number } | null {
  const ilk = kelimeler[basIndeks]
  if (!ilk) return null
  if (ilk.kucuk === 'sıfır' || ilk.kucuk === 'sifir') return { metin: '0', sonIndeks: basIndeks }

  let imlec = basIndeks
  let toplam = 0
  let sonEk = ''

  const yuzMu = (s: string) => s === 'yüz' || s === 'yuz'
  const yanYana = (a: Kelime, b?: Kelime): b is Kelime => b !== undefined && /^[ \t]+$/.test(metin.slice(a.son, b.bas))
  const acik = () => sonEk === '' && imlec < kelimeler.length && (imlec === basIndeks || yanYana(kelimeler[imlec - 1]!, kelimeler[imlec]))
  const ardindanSonucEtiketiVarMi = (indeks: number): boolean => {
    const s1 = kelimeler[indeks + 1]
    if (!s1 || !yanYana(kelimeler[indeks]!, s1)) return false
    const hedef = (s1.kucuk === 'de' || s1.kucuk === 'da') && yanYana(s1, kelimeler[indeks + 2]) ? kelimeler[indeks + 2]! : s1
    return /^(?:dogru|yanlis|bos)/.test(sadelestir(hedef.ham))
  }
  const ekliOku = (alt: number, ust: number) => {
    const k = kelimeler[imlec]!.kucuk
    const ekli = SON_EKLI_SAYILAR[k]
    if (
      !ekli ||
      ekli[0] < alt ||
      ekli[0] > ust ||
      ((k === 'biri' || k === 'birini' || k === 'ikisi') && imlec === basIndeks && !ardindanSonucEtiketiVarMi(imlec))
    ) {
      return
    }
    toplam += ekli[0]
    sonEk = ekli[1]
    imlec += 1
  }
  const carpanOku = (eslesir: (s: string) => boolean, deger: number, ekliIzni: boolean) => {
    const k = kelimeler[imlec]!
    const c = BIRLER[k.kucuk]
    const s = kelimeler[imlec + 1]
    const ekli = ekliIzni && s ? SON_EKLI_SAYILAR[s.kucuk] : undefined
    if (c && yanYana(k, s) && (eslesir(s.kucuk) || ekli?.[0] === deger)) {
      toplam += c * deger
      if (ekli?.[0] === deger) sonEk = ekli[1]
      imlec += 2
    } else if (eslesir(k.kucuk)) {
      toplam += deger
      imlec += 1
    } else if (ekliIzni) ekliOku(deger, deger)
  }
  const basamakOku = (tablo: Record<string, number>, alt: number, ust: number) => {
    const deger = tablo[kelimeler[imlec]!.kucuk]
    if (deger !== undefined) {
      toplam += deger
      imlec += 1
    } else ekliOku(alt, ust)
  }

  if (acik()) carpanOku((s) => s === 'bin', 1000, false)
  if (acik()) carpanOku(yuzMu, 100, true)
  if (acik()) basamakOku(ONLAR, 10, 90)
  if (acik()) {
    const k = kelimeler[imlec]!
    const s = kelimeler[imlec + 1]
    const yeniCarpan = imlec > basIndeks && yanYana(k, s) && (yuzMu(s.kucuk) || s.kucuk === 'bin' || SON_EKLI_SAYILAR[s.kucuk]?.[0] === 100)
    if (!yeniCarpan) basamakOku(BIRLER, 1, 9)
  }

  if (imlec === basIndeks) return null
  const s = kelimeler[basIndeks + 1]
  if (imlec === basIndeks + 1 && ilk.kucuk === 'bir' && yanYana(ilk, s) && (BELIRSIZ_BIR_SONRASI.has(s.kucuk) || /^deneme/.test(sadelestir(s.ham)))) {
    return null
  }
  return { metin: `${toplam}${sonEk}`, sonIndeks: imlec - 1 }
}

type DonusumParcasi = { cikti: string; hamBas: number; hamSon: number; degisti: boolean }

/** Sayıları çevirirken ham metin aralıklarını saklar ki `anlasilmayan` ham dilimi gösterebilsin. */
function rakamaCevirParcali(metin: string): { metin: string; parcalar: DonusumParcasi[] } {
  const kelimeler = [...metin.matchAll(/[a-zA-ZçğıöşüÇĞİÖŞÜâÂ0-9]+/g)].map((es) => {
    const bas = es.index ?? 0
    return { ham: es[0], kucuk: turkceKucult(es[0]), bas, son: bas + es[0].length }
  })
  const parcalar: DonusumParcasi[] = []
  let imlec = 0
  for (let i = 0; i < kelimeler.length; i++) {
    const okunan = yaziliSayiOku(kelimeler, i, metin)
    if (!okunan) continue
    const { bas } = kelimeler[i]!
    const { son } = kelimeler[okunan.sonIndeks]!
    if (bas > imlec) parcalar.push({ cikti: metin.slice(imlec, bas), hamBas: imlec, hamSon: bas, degisti: false })
    parcalar.push({ cikti: okunan.metin, hamBas: bas, hamSon: son, degisti: true })
    imlec = son
    i = okunan.sonIndeks
  }
  if (imlec < metin.length) parcalar.push({ cikti: metin.slice(imlec), hamBas: imlec, hamSon: metin.length, degisti: false })
  return { metin: parcalar.map((p) => p.cikti).join(''), parcalar }
}

/** Yazıyla söylenmiş Türkçe sayıları rakama çevirir; geri kalan metne dokunmaz. */
export function sayilariRakamaCevir(metin: string): string {
  return rakamaCevirParcali(metin).metin
}

// --- Ham metin konumlarını koruyan sadeleştirme ---

type HazirMetin = { norm: string; hamKesit: (bas: number, son: number) => string }

/** Sadeleştirilmiş metindeki her karakteri ham metindeki konumuna bağlar. */
function metniHazirla(hamMetin: string): HazirMetin {
  const izler: { harf: string; bas: number; son: number }[] = []
  const ekle = (ch: string, bas: number, son: number) => {
    if (ch === ' ') {
      const sonIz = izler[izler.length - 1]
      if (!sonIz) return
      if (sonIz.harf === ' ') {
        sonIz.son = son
        return
      }
    }
    for (const harf of ch) izler.push({ harf, bas, son })
  }

  for (const p of rakamaCevirParcali(hamMetin).parcalar) {
    for (let i = 0; i < p.cikti.length; i++) {
      const bas = p.degisti ? p.hamBas : p.hamBas + i
      const son = p.degisti ? p.hamSon : p.hamBas + i + 1
      const c = p.cikti[i]!
      if (c === '\u0307') continue
      const sade = /\s/.test(c) ? ' ' : c === '’' || c === '‘' || c === '`' ? "'" : sadelestir(c).replace(/\u0307/g, '')
      if (sade) ekle(sade, bas, son)
    }
  }
  while (izler[izler.length - 1]?.harf === ' ') izler.pop()

  const norm = izler.map((x) => x.harf).join('')
  const hamKesit = (bas: number, son: number): string => {
    if (!norm || bas >= son) return ''
    let sol = Math.max(0, Math.min(bas, norm.length - 1))
    let sag = Math.max(sol, Math.min(son - 1, norm.length - 1))
    while (sol < sag && norm[sol] === ' ') sol += 1
    while (sag > sol && norm[sag] === ' ') sag -= 1
    return hamMetin.slice(izler[sol]!.bas, izler[sag]!.son).replace(/^[\s,;.!?:–—-]+|[\s,;.!?:–—-]+$/g, '').trim()
  }
  return { norm, hamKesit }
}

// --- Türkçe çekim ekleriyle ders ve grup adı eşleme ---

const CEKIM_EKLERI = new Set([
  'den', 'dan', 'ten', 'tan', 'nden', 'ndan', 'de', 'da', 'te', 'ta', 'nde', 'nda',
  'e', 'a', 'ye', 'ya', 'ne', 'na', 'i', 'u', 'yi', 'yu', 'si', 'su', 'ni', 'nu',
  'in', 'un', 'nin', 'nun', 'le', 'la', 'yle', 'yla', 'ile', 'm', 'im', 'um',
  // İyelik + bulunma/ayrılma: "türkçemde", "fiziğimden".
  'mde', 'mda', 'mden', 'mdan', 'imde', 'umda', 'imden', 'umdan',
])
/**
 * Uzun köklerde (kısaltma olmayan, en az dört harf) ek yığınları da gelir:
 * iyelik + hâl ("türkçemde", "matematiğimde", "tarihinden") ve "-ki"
 * ("matematikteki"). Kısa kök ve kısaltmalara verilmez: "kimler", "dinler"
 * gibi gerçek sözcükler ders olmasın.
 */
const UZUN_KOK_EKLERI = new Set([
  'mde', 'mda', 'mden', 'mdan', 'me', 'ma', 'mi', 'min', 'mle', 'mla',
  'imde', 'imda', 'imden', 'imdan', 'ime', 'ima', 'imi', 'imin', 'umda', 'umdan', 'uma', 'umu',
  'inde', 'inda', 'inden', 'indan', 'ine', 'ina', 'ini', 'inin', 'unda', 'undan', 'una', 'unu',
  'sinde', 'sinda', 'sinden', 'sindan', 'sine', 'sina', 'sini', 'sinin',
  'deki', 'daki', 'teki', 'taki', 'ndeki', 'ndaki',
  'mdeki', 'mdaki', 'imdeki', 'imdaki', 'umdaki', 'indeki', 'indaki', 'sindeki', 'sindaki',
])
/**
 * Çoğul ("problemlerden 25 soru", "paragraflar 40") yalnız günlük soru
 * anlatımında ders adıdır. Deneme anlatımında çoğul ad hemen her zaman yorumdur
 * ("paragraflarda zorlandım", "problemler kötüydü"); ders sayılırsa sonucu
 * bölüp anlaşılmayana düşer. Bu yüzden deneme anahtarları çoğul almaz.
 */
const COGUL_EKLERI = new Set([
  'ler', 'lar', 'leri', 'lari', 'lerde', 'larda', 'lerden', 'lardan', 'lere', 'lara', 'lerin', 'larin',
  'lerim', 'larim', 'lerimde', 'larimda', 'lerimden', 'larimdan', 'lerle', 'larla', 'lerdeki', 'lardaki',
])
/** Yumuşamış kök ("matematiğ", "fiziğ") yalnız ünlüyle başlayan ek alır. */
const YUMUSAMA_EKLERI = new Set([
  'e', 'a', 'i', 'u', 'in', 'un', 'im', 'um',
  'imde', 'imda', 'imden', 'imdan', 'ime', 'ima', 'imi', 'imin', 'umda', 'umdan',
  'inde', 'inda', 'inden', 'indan', 'ine', 'ina', 'ini', 'inin',
  'imdeki', 'imdaki', 'umdaki', 'indeki', 'indaki',
])
const KISA_KOKLER = new Set(['din', 'dil', 'fen', 'mol'])
const KISA_INCE_EKLER = new Set(['den', 'de', 'e', 'i', 'in'])
const KISALTMALAR = new Set([
  'turk', 'mat', 'mat1', 'mat2', 'edb', 'edeb', 'tdb', 'tde', 'trh', 'tar', 'cog', 'fel', 'fels',
  'dkab', 'fzk', 'fiz', 'kmy', 'kim', 'byl', 'biy', 'ing', 'yds', 'ydt', 'geo', 'sos', 'psi', 'psik',
])
// "Geodan" ve "coğdan" gibi ek alan yerleşik kısaltmalar, sözcük sınırı
// korunduğu için başka kelimelerin içinde ders diye okunmaz.
const EK_ALABILEN_KISALTMALAR = new Set(KISALTMALAR)
/**
 * Kısaltma + ek gerçek bir Türkçe sözcük oluşturuyorsa ("kime", "kimden",
 * "tarla") ders sayılmaz; kesme işaretiyle yazılan biçim ("kim'den") tanınır.
 */
const KISALTMA_GIBI_SOZCUKLER = new Set([
  'kime', 'kimi', 'kimin', 'kimde', 'kimden', 'kimle', 'kimsi', 'tara', 'tarla', 'tari', 'tarda', 'fele', 'felin', 'sosu', 'mati',
])

type AnahtarTanimi = { metin: string; yumusamis: boolean; ekAlabilir: boolean; cogulAlabilir: boolean }
type DersHedefi<T> = { hedef: T; kimlik: string; anahtarlar: readonly AnahtarTanimi[] }
type DersBulgu<T> = { hedef: T | null; bas: number; son: number }

/** "fizik" → "fizig": ünlü + k ile biten kökün ünlüyle başlayan ekte aldığı yumuşamış biçim. */
function yumusamisKok(metin: string): string | null {
  return metin.length >= 5 && /[aeiou]k$/.test(metin) ? `${metin.slice(0, -1)}g` : null
}

/** Kök adlara ek alma izni ve ünsüz yumuşaması biçimlerini ekleyerek arama anahtarları üretir. */
function anahtarlariGenislet(metinler: Iterable<string>, cogulAlabilir = false): AnahtarTanimi[] {
  const kur = (metin: string, yumusamis: boolean): AnahtarTanimi => ({
    metin,
    yumusamis,
    cogulAlabilir,
    ekAlabilir: yumusamis || (EK_ALABILEN_KISALTMALAR.has(metin) || (!KISALTMALAR.has(metin) && (metin.length >= 4 || KISA_KOKLER.has(metin)))),
  })
  const sonuc: AnahtarTanimi[] = []
  for (const metin of metinler) {
    if (metin.length < 3 && !KISA_SESLI_ADLAR.has(metin)) continue
    sonuc.push(kur(metin, false))
    const yumusamis = yumusamisKok(metin)
    if (yumusamis) sonuc.push(kur(yumusamis, true))
  }
  return sonuc
}

/**
 * Ad eşleşse bile çevresi ad olmasına izin veriyor mu: numaralı adın ("tarih
 * 1") ardından sonuç etiketi gelirse numara sonuç sayısıdır ("tarih 1 yanlış",
 * "tarih 1 de 3 ye"); iki harfli ad ("tr") yalnız sayı ya da ders/test/soru
 * sözcüğü önünde ders adıdır.
 */
function adBaglamiUygunMu(satir: string, son: number, anahtar: AnahtarTanimi): boolean {
  const ardi = satir.slice(son)
  if (KISA_SESLI_ADLAR.has(anahtar.metin)) {
    return /^\s*(?:[:,-]\s*)?(?:\d|(?:ders|test|soru)[a-z]*)/.test(ardi)
  }
  if (NUMARALI_SESLI_ADLAR.has(anahtar.metin)) {
    if (!/\d/.test(ardi)) return false
    if (/^\s*(?:dogru|dogr|dog|dg|yanlis|yanis|yan|yn|bos|net|tane|soru|d|y|b)(?![a-z])/.test(ardi)) return false
    if (/^\s*d[ea]\s+\d+\s*y[ea]?(?![a-z])/.test(ardi)) return false
  }
  return true
}

/** Eşleşen ders kelimesinin çekim eki dahil bitiş dizinini döner; geçersizse -1. */
function dersEslesmeSonu(satir: string, bas: number, anahtar: AnahtarTanimi): number {
  const son = dersKokuEslesmeSonu(satir, bas, anahtar)
  return son !== -1 && adBaglamiUygunMu(satir, son, anahtar) ? son : -1
}

function dersKokuEslesmeSonu(satir: string, bas: number, anahtar: AnahtarTanimi): number {
  const kokSon = bas + anahtar.metin.length
  if (!anahtar.yumusamis && sozSiniriMi(satir, bas, anahtar.metin.length)) {
    if (satir[kokSon] === "'") {
      let ekSon = kokSon + 1
      while (ekSon < satir.length && /[a-z0-9]/.test(satir[ekSon]!)) ekSon += 1
      if (CEKIM_EKLERI.has(satir.slice(kokSon + 1, ekSon)) && sozSiniriMi(satir, bas, ekSon - bas)) return ekSon
    }
    return kokSon
  }
  if (!anahtar.ekAlabilir) return -1
  let kelimeSon = kokSon
  while (kelimeSon < satir.length && /[a-z0-9]/.test(satir[kelimeSon]!)) kelimeSon += 1
  if (kelimeSon === kokSon || !sozSiniriMi(satir, bas, kelimeSon - bas)) return -1

  const ek = satir.slice(kokSon, kelimeSon)
  if (anahtar.yumusamis) return YUMUSAMA_EKLERI.has(ek) ? kelimeSon : -1
  if (KISALTMALAR.has(anahtar.metin)) return CEKIM_EKLERI.has(ek) && !KISALTMA_GIBI_SOZCUKLER.has(anahtar.metin + ek) ? kelimeSon : -1
  if (KISA_KOKLER.has(anahtar.metin)) return KISA_INCE_EKLER.has(ek) ? kelimeSon : -1
  return CEKIM_EKLERI.has(ek) || UZUN_KOK_EKLERI.has(ek) || (anahtar.cogulAlabilir && COGUL_EKLERI.has(ek)) ? kelimeSon : -1
}

/** "yabancı dil denemesi" ya da "ydt denemesi"ndeki sınav adı ders kaydı sanılmasın. */
function denemeAdiOnuMu(metin: string, son: number): boolean {
  return /^\s+(?:dil\s+)?deneme(?:si|sinde|sinden|de|den|ye|yi|nin|ler)?(?![a-z0-9])/.test(metin.slice(son))
}

const SORU_HEDEFLERI: DersHedefi<string>[] = CALISMA_DERSLERI.map((ders) => ({
  hedef: ders,
  kimlik: ders,
  anahtarlar: anahtarlariGenislet(SESLI_SORU_ADLARI.filter((ad) => ad.soruDersi === ders).map((ad) => ad.ad), true),
}))
// Deneme içindeki sınır adlarına konu adları katılmaz: denemede "limitte
// zorlandım" sözü ders sonucu sanılıp anlaşılmayana düşmesin.
const KONU_ADI_KUMESI = new Set(SESLI_KONU_ADLARI.map((ad) => ad.ad))
const SORU_TUM_ANAHTARLAR: AnahtarTanimi[] = SORU_HEDEFLERI.flatMap((h) =>
  h.anahtarlar
    .filter((anahtar) => !KONU_ADI_KUMESI.has(anahtar.metin) && !KONU_ADI_KUMESI.has(`${anahtar.metin.slice(0, -1)}k`))
    .map((anahtar) => ({ ...anahtar, cogulAlabilir: false })),
)
const GRUP_HEDEFLERI: DersHedefi<TopluGrup>[] = (['sosyal', 'fen'] as const).map((grup) => ({
  hedef: grup,
  kimlik: grup,
  anahtarlar: anahtarlariGenislet(SESLI_AD_TABLOSU.filter((ad) => ad.grup === grup).map((ad) => ad.ad)),
}))
const GRUP_ANAHTARLARI: AnahtarTanimi[] = GRUP_HEDEFLERI.flatMap((hedef) => hedef.anahtarlar)
/** Deneme şablonundaki ilgili derslerden grup sonuçlarının soru üst sınırını bulur. */
function topluGrupDersleri(sablonDersleri: readonly SablonDers[], grup: TopluGrup): SablonDers[] {
  return sablonDersleri.filter((ders) => dersinGrubu(ders.id) === grup)
}

/** Uzun eşleşmenin kısayı ezdiği, çakışan veya şablon/liste dışı dersleri `hedef: null` bırakan ortak tarayıcı. */
function dersleriTara<T>(
  metin: string,
  hedefler: readonly DersHedefi<T>[],
  yedekAnahtarlar: readonly AnahtarTanimi[] = [],
  denemeOnuHaric = true,
): DersBulgu<T>[] {
  type Aday = DersBulgu<T> & { kimlik: string | null; oncelik: number; uzunluk: number }
  const adaylar: Aday[] = []
  const ekle = (hedef: T | null, kimlik: string | null, oncelik: number, liste: readonly AnahtarTanimi[]) => {
    for (const anahtar of liste) {
      for (let yer = metin.indexOf(anahtar.metin); yer !== -1; yer = metin.indexOf(anahtar.metin, yer + 1)) {
        const son = dersEslesmeSonu(metin, yer, anahtar)
        if (son !== -1 && (!denemeOnuHaric || !denemeAdiOnuMu(metin, son))) {
          adaylar.push({ hedef, kimlik, oncelik, bas: yer, son, uzunluk: son - yer })
        }
      }
    }
  }
  for (const h of hedefler) ekle(h.hedef, h.kimlik, 0, h.anahtarlar)
  if (yedekAnahtarlar.length > 0) ekle(null, null, 1, yedekAnahtarlar)

  adaylar.sort((a, b) => a.oncelik - b.oncelik || b.uzunluk - a.uzunluk || a.bas - b.bas)
  const bulgular: Aday[] = []
  for (const aday of adaylar) {
    const cakisan = bulgular.find((b) => aday.bas < b.son && b.bas < aday.son)
    if (!cakisan) bulgular.push({ ...aday })
    else if (aday.oncelik === 0 && cakisan.kimlik !== null && cakisan.bas === aday.bas && cakisan.uzunluk === aday.uzunluk && cakisan.kimlik !== aday.kimlik) {
      cakisan.hedef = null
      cakisan.kimlik = null
    }
  }
  return bulgular.sort((a, b) => a.bas - b.bas).map(({ hedef, bas, son }) => ({ hedef, bas, son }))
}

// --- Ortak sayı/etiket okuma ve maskeleme ---

const NET_DESENI =
  /(?<![a-z0-9])(\d+)(?:(?:[.,]|\s*(?:virgul|nokta)\s*)(\d+)|\s+(bucuk))?\s*net[a-z0-9]*(?![a-z0-9])/g
// "ayrıca" bağlacındaki "ay", süre birimi değildir; aksi hâlde önceki
// dersin soru sayısı da bağlaçla birlikte maskelenir.
const SURE_DESENI = /(?<![a-z0-9])\d+(?:[.,]\d+)?(?:\s+bucuk)?\s+(?:saat|dakika|dk|saniye|sn|gun|hafta|ay(?!rica)|yil)\w*(?![a-z0-9])/g
const SIRA_DESENI = /(?<![a-z0-9])\d+\s*(?:\.\s*|(?:inci|nci|uncu|ncu)\s+)(?:sinif|unite|adim|deneme|konu|bolum)\w*(?![a-z0-9])/g
const TEST_SIRA_DESENI = /(?<![a-z0-9])\d+\s*(?:\.\s*|(?:inci|nci|uncu|ncu)\s+)test\w*(?![a-z0-9])/g
const TEST_DESENI = /(?<![a-z0-9])\d+\s+test\w*(?![a-z0-9])/g
// "3 sayfa paragraf": sayfa adedi de test adedi gibi soru sayısı değildir.
const SAYFA_ADEDI_DESENI = /(?<![a-z0-9])\d+\s+sayfa\w*(?![a-z0-9])/g
const SINIF_DESENI = /(?<![a-z0-9])(?:9|10|11|12)\s+sinif\w*(?![a-z0-9])/g
const REDDEDILEN_TOPLAM_DESENI = /(?<![a-z0-9])toplam\s+\d+\s+degil(?![a-z0-9])/g
const YANLIS_YOK_DESENI = /(?<![a-z0-9])(?:hic\s+yanlis\w*\s+yok|yanlis\w*\s+yok|yanlissiz)(?![a-z0-9])/
const HEPSI_DOGRU_DESENI =
  /(?<![a-z0-9])(?:(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)(?:\s+d[ea])?\s+dogru\w*|full(?:e\w*)?(?:\s+dogru\w*)?|ful(?:\s+dogru\w*)?)(?![a-z0-9])/
const ON_SAYI_DESENI = /(\d+(?:\s*'?\s*(?:ser|sar|er|ar))?)\s*(?:d[ea]\s+)?$/

/** Eşleşen ilgisiz ifadeleri aynı uzunlukta boşlukla siler ki ham metin dizinleri kaymasın. */
function bosluklaMaskele(metin: string, desen: RegExp, onEslesme?: (es: RegExpExecArray) => void): string {
  let temiz = metin
  for (const es of metin.matchAll(new RegExp(desen.source, 'g'))) {
    onEslesme?.(es as unknown as RegExpExecArray)
    const yer = es.index ?? 0
    temiz = temiz.slice(0, yer) + ' '.repeat(es[0].length) + temiz.slice(yer + es[0].length)
  }
  return temiz
}

/** Net ifadelerini ayıklar ve ders doğru/yanlış sayılarına karışmaması için maskeler. */
function netAyiklaVeMaskele(metin: string): { temizMetin: string; net: number | null } {
  let net: number | null = null
  const temizMetin = bosluklaMaskele(metin, NET_DESENI, (es) => {
    const deger = es[2] !== undefined ? Number(`${es[1]}.${es[2]}`) : es[3] ? Number(es[1]) + 0.5 : Number(es[1])
    if (net === null && Number.isFinite(deger) && deger >= 0 && deger <= EN_COK_SORU) net = deger
  })
  return { temizMetin, net }
}

type SayiMaskeTuru = 'net' | 'sure' | 'sira' | 'test' | 'sinif' | 'reddedilen-toplam'
type SayiMaskesi = { tur: SayiMaskeTuru; bas: number; son: number; anlasilmayanMi: boolean }

/** Soru sayısı olmayan sayıların neden gizlendiğini, sonradan kullanıcıya açıklanacakları ayırmak için saklar. */
function soruDisiSayilariAyir(kesit: string): { temizMetin: string; maskeler: SayiMaskesi[] } {
  const maskeler: SayiMaskesi[] = []
  const maskele = (metin: string, desen: RegExp, tur: SayiMaskeTuru, anlasilmayanMi: boolean) =>
    bosluklaMaskele(metin, desen, (es) => {
      const bas = es.index ?? 0
      maskeler.push({ tur, bas, son: bas + es[0].length, anlasilmayanMi })
    })

  let temizMetin = maskele(kesit, NET_DESENI, 'net', false)
  temizMetin = maskele(temizMetin, SURE_DESENI, 'sure', true)
  temizMetin = maskele(temizMetin, SIRA_DESENI, 'sira', false)
  temizMetin = maskele(temizMetin, TEST_SIRA_DESENI, 'test', true)
  temizMetin = maskele(temizMetin, TEST_DESENI, 'test', true)
  temizMetin = maskele(temizMetin, SAYFA_ADEDI_DESENI, 'test', true)
  temizMetin = maskele(temizMetin, SINIF_DESENI, 'sinif', false)
  // Öğrenci "toplam 40 değil, ayrı ayrı 20" dediğinde reddettiği toplamı
  // kayda geçirmek yerine, açıkça söylediği dağıtımı kullanıyoruz.
  temizMetin = maskele(temizMetin, REDDEDILEN_TOPLAM_DESENI, 'reddedilen-toplam', false)
  return { temizMetin, maskeler }
}

/** Sayı dışı bağlamı yalnızca çözümleme yapan çağrılar için maskeler. */
function soruDisiSayilariMaskele(kesit: string): string {
  return soruDisiSayilariAyir(kesit).temizMetin
}

type SonucEtiketi = 'dogru' | 'yanlis' | 'bos'
type SayiOgesi = {
  tur:
    | 'toplam' | 'ulestirme' | 'dogru' | 'yanlis' | 'bos' | 'hepsi-dogru' | 'kalan-dogru' | 'kalan-yanlis' | 'kalan-bos'
    // Yalnız Soru Takibi üretir: "yarısı yanlış", "%80 doğru" (oran) ve
    // "çoğu doğru" gibi sayıya dökülemeyen sonuç (belirsiz).
    | 'oran' | 'belirsiz'
  deger: number
  bas: number
  son: number
  toplamEtiketli: boolean
  sonuc?: SonucEtiketi
}

const IYELIK_EK_DESENI = "(?:\\s*'?\\s*(?:sini|sunu|sını|sünü|sinda|sinde|sunda|sunde|sında|sünde|ini|unu|ını|ünü|inda|inde|unda|unde|ında|ünde|si|su|sı|sü|i|u|ı|ü))"
const TANE_EK_DESENI = '(?:\\s+tane(?:si(?:ni|nde|nden)?|de|den)?)'
const SAYI_ARA_EK_DESENI = `(?:${IYELIK_EK_DESENI}|${TANE_EK_DESENI}|\\s*'?\\s*(?:ser|sar|er|ar)(?=\\s+(?:dogru|yanlis|bos)))`
// Konuşmada "10 tanesi ise boş"taki "ise" sonuç etiketinden önce girer.
// Bu bağlaç sayı ile sonucu değiştirmez; etiketi ayırmak için yok sayılır.
const SONUC_BAGLACI_DESENI = '(?:\\s+ise)?'
const KALAN_SONUC_DESENI = /(?<![a-z0-9])(?:geri\s+)?kalan(?:i|lari)?\s+(?:ise\s+)?(dogru|yanlis|bos)\w*(?![a-z0-9])/g
const SAYI_SON_ETIKETLERI: readonly { tur: SayiOgesi['tur']; desen: RegExp }[] = [
  { tur: 'dogru', desen: new RegExp(`^${SAYI_ARA_EK_DESENI}?${SONUC_BAGLACI_DESENI}(?:\\s+d[ea])?\\s*dogru\\w*|^${IYELIK_EK_DESENI}?\\s*d(?![a-z0-9])`) },
  { tur: 'yanlis', desen: new RegExp(`^${SAYI_ARA_EK_DESENI}?${SONUC_BAGLACI_DESENI}(?:\\s+d[ea])?\\s*yanlis\\w*|^${IYELIK_EK_DESENI}?\\s*y(?![a-z0-9])`) },
  { tur: 'bos', desen: new RegExp(`^${SAYI_ARA_EK_DESENI}?${SONUC_BAGLACI_DESENI}(?:\\s+d[ea])?\\s*bos\\w*|^${IYELIK_EK_DESENI}?\\s*b(?![a-z0-9])`) },
  // Sonuçtan sonra denenir: "2'şer yanlış" her derse 2 yanlıştır, üleştirilen toplam değil.
  { tur: 'ulestirme', desen: /^\s*'?\s*(?:ser|sar|er|ar)(?![a-z0-9])/ },
]

/** Verilen aralıktaki sayıları, doğru/yanlış/boş etiketlerini ve "hepsi doğru" ifadelerini çıkarır. */
function araliktakiSayilar(kesit: string, aralikBas: number, aralikSon: number): SayiOgesi[] {
  const aralik = kesit.slice(aralikBas, aralikSon)
  const ogeler: SayiOgesi[] = []
  const ekle = (tur: SayiOgesi['tur'], deger: number, bas: number, son: number, toplamEtiketli = false) =>
    ogeler.push({ tur, deger, bas: aralikBas + bas, son: aralikBas + son, toplamEtiketli })

  for (const es of aralik.matchAll(/\d+/g)) {
    const nBas = es.index ?? 0
    const nSon = nBas + es[0].length
    const deger = Number(es[0])
    const sag = aralik.slice(nSon)
    const etiket = SAYI_SON_ETIKETLERI.map((e) => ({ tur: e.tur, es: e.desen.exec(sag) })).find((x) => x.es)
    if (etiket?.es) {
      ekle(etiket.tur, deger, nBas, nSon + etiket.es[0].length)
      continue
    }
    const sol = aralik.slice(0, nBas)
    const soruEki = /^\s+(?:tane(?:\s+d[ea])?|soru\w*)/.exec(sag)
    const tur = /(?:her\s+birinden|ikisi\s+de|ayri\s+ayri)\s+$/.test(sol) ? 'ulestirme' : 'toplam'
    ekle(tur, deger, nBas, nSon + (soruEki ? soruEki[0].length : 0), /(?:^|[^a-z0-9])toplam(?:da)?\s+$/.test(sol))
  }

  for (const es of aralik.matchAll(new RegExp(HEPSI_DOGRU_DESENI.source, 'g'))) {
    const yer = es.index ?? 0
    ekle('hepsi-dogru', 0, yer, yer + es[0].length)
  }
  const yanlisYokEs = YANLIS_YOK_DESENI.exec(aralik)
  if (yanlisYokEs?.index !== undefined && !ogeler.some((o) => o.tur === 'yanlis')) {
    ekle('yanlis', 0, yanlisYokEs.index, yanlisYokEs.index + yanlisYokEs[0].length)
  }
  for (const es of aralik.matchAll(KALAN_SONUC_DESENI)) {
    const yer = es.index ?? 0
    const sonuc = es[1] as 'dogru' | 'yanlis' | 'bos'
    ekle(`kalan-${sonuc}`, 0, yer, yer + es[0].length)
  }
  return ogeler.sort((a, b) => a.bas - b.bas)
}

/** Tekrarlı doğru/yanlış/boş etiketlerini eler; Deneme ve Soru Takibi aynı doğrulamayı paylaşır. */
function etiketleriAyir(ogeler: SayiOgesi[]) {
  const say = (tur: SayiOgesi['tur']) => ogeler.filter((o) => o.tur === tur)
  const [dogrular, yanlislar, boslar, hepsi] = [say('dogru'), say('yanlis'), say('bos'), say('hepsi-dogru')]
  const kalanlar = [say('kalan-dogru'), say('kalan-yanlis'), say('kalan-bos')].flat()
  if (dogrular.length > 1 || yanlislar.length > 1 || boslar.length > 1 || hepsi.length > 1 || kalanlar.length > 1) return null
  const d = dogrular[0]?.deger ?? null
  const y = yanlislar[0]?.deger ?? null
  const b = boslar[0]?.deger ?? null
  const kalan = kalanlar[0]?.tur.replace('kalan-', '') as 'dogru' | 'yanlis' | 'bos' | undefined
  if (hepsi.length === 1 && ((y ?? 0) !== 0 || (b ?? 0) !== 0 || kalan !== undefined)) return null
  return { d, y, b, kalan, hepsiDogru: hepsi.length === 1, toplamlar: ogeler.filter((o) => o.tur === 'toplam' || o.tur === 'ulestirme') }
}

// --- Bağlam ayırma (Deneme ↔ Soru Takibi) ---

type Bolum = { tur: 'deneme' | 'soru'; bas: number; son: number }
type DersGrubu = { dersler: (string | null)[]; bas: number; son: number }

const DENEME_KELIMESI_DESENI =
  /(?<![a-z0-9])(?:deneme(?:si(?:nde|nden|ni|ne|yle)?|de|den|ye|yi|nin|yle|m(?:de|den|i|e)?|miz(?:de|den|i|e)?|ler(?:i|de|den)?)?|seviye\s+tespit(?:te|ten|i|e)?(?:\s+sinav\w*)?(?!\s+deneme))(?![a-z0-9])/g
const ACIK_SORU_GECISI_DESENI =
  /(?<![a-z0-9])(?:(?:onun|bunun|deneme|denemenin)\s+(?:disinda|haricinde)|disinda|haricinde|ayrica|bir\s+de|(?:buna\s+)?ek\s+olarak|ustune)(?![a-z0-9])/
const SORU_BELIRTECI_DESENI =
  /(?<![a-z0-9])(?:tane(?![a-z0-9])(?!\s+[a-z0-9]+\s+(?:d[ea]\s+)?(?:dogru|yanlis|bos|net))|soru(?:su|da|dan|lar|lari)?(?![a-z0-9]))/
const SINAV_KISA_ADLARI_DESENI = /(?<![a-z0-9])(?:tyt|ayt|ydt)(?:'?([a-z]+))?(?![a-z0-9])/g

/** Arada sayı veya yüklem olmadan "ve / ile / veya" ile bağlanan dersleri tek grup yapar. */
function dersGruplariniKur(bulgular: DersBulgu<string>[], kesit: string): DersGrubu[] {
  const gruplar: DersGrubu[] = []
  for (const b of bulgular) {
    const onceki = gruplar[gruplar.length - 1]
    if (onceki && /^[\s,]*(?:(?:ve|ile|veya|arti)\s+)?$/.test(kesit.slice(onceki.son, b.bas))) {
      onceki.dersler.push(b.hedef)
      onceki.son = b.son
    } else gruplar.push({ dersler: [b.hedef], bas: b.bas, son: b.son })
  }
  return gruplar
}

/** "deneme" kelimesinden önceki sınav türü ("TYT") ve adet ("3 deneme") ifadelerini bölgeye katar. */
function denemeBaslangici(norm: string, denemeBas: number): number {
  let bas = denemeBas
  const niteleyici =
    /(?:^|\s)((?:(?:(?:tyt|ayt|ydt)(?:'?[a-z]+)?|sayisal|sozel|esit|agirlik|yabanci|dil|seviye|tespit|okul)\s+)+)$/.exec(norm.slice(0, bas))
  if (niteleyici?.[1]) bas -= niteleyici[1].length

  const adet = /(?:^|\s)((?:bir|\d+(?:\s+tane)?)\s+)$/.exec(norm.slice(0, bas))?.[1]
  if (adet) {
    const oncesi = norm.slice(0, bas - adet.length)
    const acikAdet = /^bir\s|\stane\s/.test(adet)
    const oncekiEtiket = /(?:\d|dogru\w*|yanlis\w*|bos\w*|net\w*|[dyb])\s*$/.test(oncesi)
    const oncekiDers = dersleriTara(oncesi, SORU_HEDEFLERI, GRUP_ANAHTARLARI).some((d) => /^\s*$/.test(oncesi.slice(d.son)))
    if (acikAdet || (!oncekiEtiket && !oncekiDers)) bas -= adet.length
  }
  return bas
}

/** Bir aralığın deneme dersi sonucu taşıyıp taşımadığını ("35 3" ya da etiketli D/Y/B) denetler. */
function denemeSonucuVarMi(aralik: string): boolean {
  return HEPSI_DOGRU_DESENI.test(aralik) || YANLIS_YOK_DESENI.test(aralik) || /\d+\s*(?:d(?:ogru)?|y(?:anlis)?|b(?:os)?)(?![a-z0-9])/.test(aralik) || [...aralik.matchAll(/\d+/g)].length >= 2
}

/** Deneme kelimesinden sonraki kuyrukta Soru Takibi ifadesinin ilk başladığı dizini bulur. */
function denemeKuyrugundaSoruGecisi(kuyruk: string): { denemeUzunluk: number; soruBaslangic: number } {
  const acikGecis = ACIK_SORU_GECISI_DESENI.exec(kuyruk)
  const acikYer = acikGecis?.index ?? Number.POSITIVE_INFINITY
  const temiz = netAyiklaVeMaskele(kuyruk).temizMetin
  const dersler = dersleriTara(temiz, SORU_HEDEFLERI, GRUP_ANAHTARLARI)

  let belirtecYer = Number.POSITIVE_INFINITY
  const belirtec = SORU_BELIRTECI_DESENI.exec(kuyruk)
  if (belirtec?.index !== undefined) {
    const bYer = belirtec.index
    const oncesi = temiz.slice(0, bYer)
    const gruplar = dersGruplariniKur(dersler.filter((d) => d.son <= bYer), oncesi)
    const son = gruplar[gruplar.length - 1]
    if (son && /^\s*$/.test(oncesi.slice(son.son))) {
      const sayiEs = ON_SAYI_DESENI.exec(oncesi.slice(0, son.bas))
      const onceki = gruplar[gruplar.length - 2]
      belirtecYer = sayiEs?.index !== undefined && (!onceki || denemeSonucuVarMi(oncesi.slice(onceki.son, sayiEs.index))) ? sayiEs.index : son.bas
    } else {
      const sonSayi = ON_SAYI_DESENI.exec(oncesi)
      belirtecYer = sonSayi?.index !== undefined ? (son && /^\s*$/.test(oncesi.slice(son.son, sonSayi.index)) ? son.bas : sonSayi.index) : bYer
    }
  }

  let onSayiYer = Number.POSITIVE_INFINITY
  for (let i = 0; i < dersler.length; i++) {
    const ders = dersler[i]!
    const oncekiSon = i === 0 ? 0 : dersler[i - 1]!.son
    const solDilim = temiz.slice(oncekiSon, ders.bas)
    const onSayi = ON_SAYI_DESENI.exec(solDilim)
    if (!onSayi || onSayi.index === undefined) continue
    if (i > 0 && !denemeSonucuVarMi(solDilim.slice(0, onSayi.index))) continue
    if (denemeSonucuVarMi(temiz.slice(ders.son, dersler[i + 1]?.bas ?? temiz.length))) continue
    onSayiYer = oncekiSon + onSayi.index
    break
  }

  const ilk = Math.min(acikYer, belirtecYer, onSayiYer)
  if (!Number.isFinite(ilk)) return { denemeUzunluk: kuyruk.length, soruBaslangic: kuyruk.length }
  return { denemeUzunluk: ilk, soruBaslangic: acikGecis && acikYer === ilk ? ilk + acikGecis[0].length : ilk }
}

/**
 * "deneme" sözcüğü geçmese bile TYT/AYT/YDT adından sonra ders + doğru/yanlış
 * geliyorsa ("TYT Türkçe 32 doğru 6 yanlış") bunun deneme başlangıcı olduğunu
 * saptar; "50 TYT matematik sorusu çözdüm" gibi soru çözümlerini dışarıda tutar.
 */
function sinavDenemeCapasiMi(norm: string, sBas: number, sSon: number, ustSinir: number): boolean {
  const sol = norm.slice(0, sBas)
  const onSayi = /(?:^|\s)(\d+(?:\s*'?\s*(?:ser|sar|er|ar)|\s+tane)?)\s*$/.exec(sol)
  if (onSayi) {
    const sayiOncesi = sol.slice(0, onSayi.index)
    const oncekiDersVar = dersleriTara(sayiOncesi, SORU_HEDEFLERI, GRUP_ANAHTARLARI).some((d) => /^\s*$/.test(sayiOncesi.slice(d.son)))
    const oncekiEtiketVar = /(?:\d|dogru\w*|yanlis\w*|bos\w*|net\w*|[dyb])\s*$/.test(sayiOncesi)
    if (!oncekiDersVar && !oncekiEtiketVar) return false
  }

  const sag = norm.slice(sSon, ustSinir)
  // "TYT'den 90 net yaptım" ders sonuçları vermese de açıkça bir deneme
  // sonucudur; toplam neti derslere dağıtmadan deneme kartına taşır.
  if (/^\s*(?:'?\s*[a-z]+)?\s+\d+(?:[.,]\d+)?\s+net\w*(?![a-z0-9])/.test(sag)) return true
  const gecis = denemeKuyrugundaSoruGecisi(sag)
  const adayDilim = sag.slice(0, gecis.denemeUzunluk)
  if (!adayDilim.trim()) return false

  const temizDilim = soruDisiSayilariMaskele(adayDilim)
  const dersler = dersleriTara(temizDilim, SORU_HEDEFLERI, GRUP_ANAHTARLARI, false)
  const ilkDers = dersler[0]
  if (!ilkDers) return false

  const ara = temizDilim.slice(0, ilkDers.bas)
  if (/\d/.test(ara) || SORU_BELIRTECI_DESENI.test(ara) || ACIK_SORU_GECISI_DESENI.test(ara)) return false
  const araKelimeler = ara.match(/[a-z0-9]+/g) ?? []
  if (
    !araKelimeler.every((k) =>
      /^(?:sayisal\w*|esit|agirlik\w*|sozel\w*|yabanci|dil\w*|coz\w*|yap\w*|gir\w*|ol\w*|toplam\w*|bugun|dun|sabah|aksam|gece|okulda|dershanede|kurs\w*|d[ea])$/.test(k),
    )
  ) {
    return false
  }

  const ilkParca = temizDilim.slice(ilkDers.son, dersler[1]?.bas ?? temizDilim.length)
  if (SORU_BELIRTECI_DESENI.test(ilkParca)) return false
  const ayrilan = etiketleriAyir(araliktakiSayilar(ilkParca, 0, ilkParca.length))
  if (!ayrilan || ayrilan.toplamlar.length > 0) return false
  return ayrilan.d !== null || ayrilan.y !== null || ayrilan.hepsiDogru
}

/** Metni deneme ve soru takibi bölgelerine ayırır; ardışık aynı tür bölgeleri birleştirir. */
function bolumlereAyir(norm: string): Bolum[] {
  const acikCapalar = [...norm.matchAll(DENEME_KELIMESI_DESENI)].map((es) => {
    const kBas = es.index ?? 0
    return { bas: denemeBaslangici(norm, kBas), kelimeSon: kBas + es[0].length }
  })

  const ekCapalar: { bas: number; kelimeSon: number }[] = []
  for (const es of norm.matchAll(SINAV_KISA_ADLARI_DESENI)) {
    const sBas = es.index ?? 0
    const sSon = sBas + es[0].length
    const ek = es[1]
    if (ek !== undefined && !CEKIM_EKLERI.has(ek) && !SINAV_BITISIK_EKLERI.has(ek)) continue
    if (acikCapalar.some((a) => sBas >= a.bas && sSon <= a.kelimeSon)) continue
    const sonrakiAcikBas = acikCapalar.find((a) => a.bas >= sSon)?.bas ?? norm.length
    if (sinavDenemeCapasiMi(norm, sBas, sSon, sonrakiAcikBas)) {
      ekCapalar.push({ bas: denemeBaslangici(norm, sBas), kelimeSon: sSon })
    }
  }

  const siraliCapalar = [...acikCapalar, ...ekCapalar].sort((a, b) => a.bas - b.bas || b.kelimeSon - a.kelimeSon)
  const denemeKelimeleri: { bas: number; kelimeSon: number }[] = []
  for (const c of siraliCapalar) {
    const onceki = denemeKelimeleri[denemeKelimeleri.length - 1]
    if (onceki && c.kelimeSon <= onceki.kelimeSon) continue
    denemeKelimeleri.push(c)
  }
  if (denemeKelimeleri.length === 0) return norm ? [{ tur: 'soru', bas: 0, son: norm.length }] : []

  const ham: Bolum[] = []
  let imlec = 0
  for (let i = 0; i < denemeKelimeleri.length; i++) {
    const dk = denemeKelimeleri[i]!
    const bas = Math.max(imlec, dk.bas)
    if (bas > imlec) ham.push({ tur: 'soru', bas: imlec, son: bas })

    const ustSinir = denemeKelimeleri[i + 1]?.bas ?? norm.length
    const gecis = denemeKuyrugundaSoruGecisi(norm.slice(dk.kelimeSon, ustSinir))
    ham.push({ tur: 'deneme', bas, son: dk.kelimeSon + gecis.denemeUzunluk })
    if (dk.kelimeSon + gecis.soruBaslangic < ustSinir) ham.push({ tur: 'soru', bas: dk.kelimeSon + gecis.soruBaslangic, son: ustSinir })
    imlec = ustSinir
  }
  if (imlec < norm.length) ham.push({ tur: 'soru', bas: imlec, son: norm.length })

  const birlesik: Bolum[] = []
  for (const b of ham) {
    if (b.son <= b.bas) continue
    const onceki = birlesik[birlesik.length - 1]
    if (onceki && onceki.tur === b.tur && onceki.son === b.bas) onceki.son = b.son
    else birlesik.push({ ...b })
  }
  return birlesik
}

// --- Deneme çözümleme ---

/** Konuşulan sınav türünü şablon listesiyle eşler; aynı türdeyse kullanıcının varsayılanını korur. */
function sablonSec(denemeMetni: string, tumMetin: string, sablonlar: Sablon[], varsayilanId: string): Sablon | null {
  const varsayilan = sablonlar.find((s) => s.id === varsayilanId) ?? sablonlar[0] ?? null
  if (!varsayilan) return null

  const turBul = (m: string): SablonTuru | null => {
    if (/(?<![a-z0-9])tyt(?:'?[a-z]+)?(?![a-z0-9])/.test(m)) return 'tyt'
    if (/(?<![a-z0-9])ayt(?:'?[a-z]+)?(?![a-z0-9])/.test(m)) return 'ayt'
    if (/(?<![a-z0-9])ydt(?:'?[a-z]+)?(?![a-z0-9])|(?<![a-z0-9])(?:yabanci\s+)?dil\s+deneme/.test(m)) return 'ydt'
    if (/(?<![a-z0-9])(?:seviye\s+tespit(?:te|ten|i|e)?(?![a-z0-9])|okul\s+deneme)/.test(m)) return 'okul'
    return null
  }
  const istenenTur = turBul(denemeMetni) ?? turBul(tumMetin)
  if (istenenTur === null) return varsayilan
  if (istenenTur === 'ayt') {
    const alan = /(?<![a-z0-9])(sayisal|esit\s+agirlik|sozel)(?![a-z0-9])/.exec(denemeMetni)?.[1]
    const uygun = alan ? sablonlar.find((s) => s.tur === 'ayt' && sadelestir(s.ad).includes(alan.replace(/\s+/g, ' '))) : undefined
    if (uygun) return uygun
  }
  return varsayilan.tur === istenenTur ? varsayilan : sablonlar.find((s) => s.tur === istenenTur) ?? varsayilan
}

/** Şablon dersinin arama anahtarlarını üretir; şablonda "Sosyal"/"Fen" adlı tek ders varsa eşler. */
function sablonDersHedefleri(sablonDersleri: SablonDers[]): DersHedefi<SablonDers>[] {
  const turkceVar = sablonDersleri.some((d) => d.id === 'turkce')
  const edebiyatVar = sablonDersleri.some((d) => d.id === 'edebiyat')
  const ikisiBirden = turkceVar && edebiyatVar

  return sablonDersleri.map((ders) => {
    const sadeAd = sadelestir(ders.ad)
    const grup = sadeAd === 'sosyal' || sadeAd === 'fen' ? sadeAd : null
    const adlar = SESLI_AD_TABLOSU.filter((ad) => {
      if (grup !== null && ad.grup === grup) return true
      if (!ad.dersKimlikleri.includes(ders.id)) return false
      // Emre'nin kuralı: ikisi birden olan şablon varsa söylenen ada en yakın olan:
      // 'edebiyat'/'tde' → edebiyat, 'türkçe'/'paragraf' → turkce
      if (ikisiBirden && (ders.id === 'turkce' || ders.id === 'edebiyat')) {
        const edebiyataYakin = edebiyataYakinMi(ad.ad)
        return ders.id === 'edebiyat' ? edebiyataYakin : !edebiyataYakin
      }
      return true
    }).map((ad) => ad.ad)
    return { hedef: ders, kimlik: ders.id, anahtarlar: anahtarlariGenislet(adlar) }
  })
}

/** Uzunluğu koruyarak değiştirir ki ham metin dizinleri kaymasın. */
function yerindeDegistir(metin: string, bas: number, eskiUzunluk: number, yeni: string): string {
  return metin.slice(0, bas) + yeni.padEnd(eskiUzunluk) + metin.slice(bas + eskiUzunluk)
}

const ETIKET_ONCE_DESENI = /(?<![a-z0-9])(dogru|yanlis|bos)[a-z]*(?:\s+sayi[a-z]*)?\s*:?\s+(\d+)(?![a-z0-9])/g
const ETIKET_ONCE_BASLANGIC_DESENI = /^[^\d]*?(?<![a-z0-9])(?:dogru|yanlis|bos)[a-z]*(?:\s+sayi[a-z]*)?\s*:?\s+\d/
const YANLIS_YAPMADIM_DESENI = /(?<![a-z0-9])((?:hic\s+)?yanlis[a-z]*)\s+(?:yapmadim|yapmadik|yapmamisim|cikmadi|olmadi)(?![a-z0-9])/g

/**
 * Deneme parçasındaki konuşma dili sonuçlarını sayı + etiket biçimine getirir:
 * "doğrum 30 yanlışım 6", "doğru sayısı 31" ve "hiç yanlış yapmadım".
 * Etiketin sayıdan önce geldiği düzen parça başında görülürse parçanın tamamı
 * o düzende sayılır; yoksa "30 doğru 5 yanlış"taki "doğru 5" yanlış eşleşirdi.
 */
function denemeParcasiniDuzenle(parca: string): string {
  let sonuc = parca
  for (const es of parca.matchAll(YANLIS_YAPMADIM_DESENI)) {
    sonuc = yerindeDegistir(sonuc, es.index ?? 0, es[0].length, `${es[1]} yok`)
  }
  if (!ETIKET_ONCE_BASLANGIC_DESENI.test(sonuc)) return sonuc
  let cevrilen = sonuc
  for (const es of [...sonuc.matchAll(ETIKET_ONCE_DESENI)]) {
    cevrilen = yerindeDegistir(cevrilen, es.index ?? 0, es[0].length, `${es[2]} ${es[1]}`)
  }
  // Çevirince sayısız etiket kalıyorsa ("doğru 3 yanlış") düzen karışıktır; uydurmayız.
  const sahipsizEtiket = [...cevrilen.matchAll(/(?<![a-z0-9])(?:dogru|yanlis|bos)[a-z]*(?!\s+yok)/g)].some(
    (es) => !/\d+\s*$/.test(cevrilen.slice(0, es.index ?? 0)),
  )
  return sahipsizEtiket ? sonuc : cevrilen
}

/** Etiketli sonuç ya da iki çıplak sayı taşıyan parça: bir derse bağlanmadıysa kullanıcıya sorulur. */
function sonucIzVarMi(metin: string): boolean {
  if (!/\d/.test(metin)) return false
  return (
    /\d+\s*(?:'?\s*[a-z]+\s+)?(?:d[ea]\s+)?(?:dogru|yanlis|bos)|\d+\s*[dyb](?![a-z0-9])/.test(metin) ||
    /(?:dogru|yanlis|bos)[a-z]*(?:\s+sayi[a-z]*)?\s*:?\s*\d/.test(metin) ||
    (metin.match(/\d+/g)?.length ?? 0) >= 2
  )
}

const DUZELTME_SOZU_DESENI = /(?<![a-z0-9])(?:yok|pardon|degil|hayir|aslinda|yani|dur|bekle|sey|karistirdim|yanlis\s+soyledim)(?![a-z0-9])/
// Dersin tamamen boş bırakıldığını kesin söyleyen sözler. "hiç" olmadan
// "yapmadım" ya da "vaktim yetmedi" yalnız kayıt dışı bırakılır, 0/0 uydurulmaz.
const BOS_TEST_DESENI =
  /(?<![a-z0-9])(?:hic\s+(?:yap|coz|bak|dokun|gir|isaretle)[a-z]*?(?:a|e)?m[ae][a-z]*|(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?|tamamen|komple)\s+bos\w*)(?![a-z0-9])/

/**
 * Bir ders parçasında ikinci bir doğru/yanlış takımı varsa ilkini derse,
 * ikincisini ayrı (dersi söylenmemiş) sonuç olarak ayırır. Parçada düzeltme
 * sözü varsa hangi takımın geçerli olduğu bilinmediği için ayırmaz.
 */
function ikinciSonucuAyir(parca: string): number | null {
  if (DUZELTME_SOZU_DESENI.test(parca)) return null
  const ogeler = araliktakiSayilar(parca, 0, parca.length)
  const gorulen = new Set<string>()
  for (const oge of ogeler) {
    if (oge.tur !== 'dogru' && oge.tur !== 'yanlis' && oge.tur !== 'bos') continue
    if (gorulen.has(oge.tur)) return oge.bas
    gorulen.add(oge.tur)
  }
  return null
}

// Matematik/Türkçe testinin alt bölümleri: ayrı söylenen iki bölüm aynı derse toplanır.
const ALT_BOLUM_DESENI = /^(?:geometri|geo|problem|paragraf|dil\s*bilgi)/

/** Deneme ders parçasından doğru/yanlış çıkarır; tek ve belirsiz sayılarda uydurmayıp `null` döner. */
function denemeSayilariCoz(hamParca: string, soruSayisi: number): { dogru: number; yanlis: number } | null {
  const parca = denemeParcasiniDuzenle(hamParca)
  const ogeler = araliktakiSayilar(parca, 0, parca.length)
  if (ogeler.some((o) => o.tur === 'ulestirme')) return null
  const ayrilan = etiketleriAyir(ogeler)
  if (!ayrilan) return null

  let { d, y, b } = ayrilan
  const { kalan, hepsiDogru, toplamlar: yalinar } = ayrilan
  if (kalan !== undefined) {
    if ((kalan === 'dogru' && d !== null) || (kalan === 'yanlis' && y !== null) || (kalan === 'bos' && b !== null)) return null
    const kalanSayi = soruSayisi - (d ?? 0) - (y ?? 0) - (b ?? 0)
    if (kalanSayi < 0) return null
    if (kalan === 'dogru') d = kalanSayi
    if (kalan === 'yanlis') y = kalanSayi
    if (kalan === 'bos') b = kalanSayi
  }
  if (hepsiDogru) {
    if ((d !== null && d !== soruSayisi) || yalinar.some((o) => o.deger !== soruSayisi && o.deger !== 0)) return null
    return { dogru: soruSayisi, yanlis: 0 }
  }

  if (d !== null && y !== null) return b !== null && d + y + b !== soruSayisi ? null : { dogru: d, yanlis: y }
  if (d !== null && b !== null) return soruSayisi - d - b < 0 ? null : { dogru: d, yanlis: soruSayisi - d - b }
  if (y !== null && b !== null) return soruSayisi - y - b < 0 ? null : { dogru: soruSayisi - y - b, yanlis: y }
  // Denemede yalnız doğru söylendiyse yanlış, yalnız yanlış söylendiyse doğru
  // sıfırdır; yanına çıplak sayı eklenmişse hangisi olduğu belirsiz kalır.
  if (yalinar.length === 0 && b === null && d !== null && y === null) return { dogru: d, yanlis: 0 }
  if (yalinar.length === 0 && b === null && y !== null && d === null) return { dogru: 0, yanlis: y }
  if (d === soruSayisi) return { dogru: d, yanlis: 0 }
  if (y === soruSayisi) return { dogru: 0, yanlis: y }
  if (d !== null || y !== null || b !== null) return null

  if (yalinar.length === 2) return { dogru: yalinar[0]!.deger, yanlis: yalinar[1]!.deger }
  if (yalinar.length === 3 && yalinar[0]!.deger + yalinar[1]!.deger + yalinar[2]!.deger === soruSayisi) {
    return { dogru: yalinar[0]!.deger, yanlis: yalinar[1]!.deger }
  }
  return null
}

/** Sonuçların ders isminden önce söylendiği "20 doğru Türkçe yaptım" kalıbını ayırt eder. */
function sonucDersinOnundeMi(metin: string): boolean {
  return /^\s*(?:yap|coz|bitir)\w*/.test(metin)
}

/** "10 tane Türkçe doğrusu yaptım" sonucunun ders adını ortada taşıdığını ayırt eder. */
function dersArasindaSonucMu(metin: string): boolean {
  return /^\s*(?:dogru|yanlis|bos)\w*\s+(?:yap|coz|bitir)\w*/.test(metin)
}

/** Toplu grupta yalnız doğru veya yanlış söylense de öteki değer sıfırdır; net asla sonuç sayılmaz. */
function topluSonuclariCoz(parca: string, soruSayisi: number): { dogru: number; yanlis: number } | null {
  const tam = denemeSayilariCoz(parca, soruSayisi)
  if (tam) return tam
  const ayrilan = etiketleriAyir(araliktakiSayilar(parca, 0, parca.length))
  if (!ayrilan || ayrilan.toplamlar.length > 0 || ayrilan.b !== null || ayrilan.kalan !== undefined || ayrilan.hepsiDogru) return null
  if (ayrilan.d !== null && ayrilan.y === null && ayrilan.d <= soruSayisi) return { dogru: ayrilan.d, yanlis: 0 }
  if (ayrilan.y !== null && ayrilan.d === null && ayrilan.y <= soruSayisi) return { dogru: 0, yanlis: ayrilan.y }
  return null
}

/** Bir grubun adını, yalın veya çekimli biçimiyle deneme metninde arar. */
function topluGrupBulgulari(metin: string): { grup: TopluGrup; bas: number; son: number }[] {
  // `dersleriTara` aynı başlangıçta en uzun adı seçer; örneğin "fen bilimleri"
  // önce tek grup olur, "fen" diye kesilip kalan sözcük kaybolmaz.
  return dersleriTara(metin, GRUP_HEDEFLERI).flatMap((bulgu) =>
    bulgu.hedef === null ? [] : [{ grup: bulgu.hedef, bas: bulgu.bas, son: bulgu.son }],
  )
}

/** `anlasilmayan` dilimine ders sonrasındaki alakasız yüklemleri katmamak için anlamlı sonu bulur. */
function parcaAnlamliSonu(parca: string): number {
  const desen = new RegExp(
    `\\d+${SAYI_ARA_EK_DESENI}?(?:\\s+d[ea])?(?:\\s+(?:dogru|yanlis|bos)\\w*)?(?:\\s+var)?|(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?|full|ful)(?:\\s+d[ea])?(?:\\s+(?:dogru|yanlis|bos)\\w*)?|fulle\\w*|yanlis\\w*\\s+yok|yanlissiz`,
    'g',
  )
  const son = [...parca.matchAll(desen)].pop()
  return son?.index !== undefined ? son.index + son[0].length : parca.length
}

/** Çözülemeyen ders parçalarını yalıtarak denemeyi çözer; tamamen boş denemeleri `anlasilmayan`a atar. */
function denemeBolumleriniCoz(
  bolumler: Bolum[],
  hazir: HazirMetin,
  secenek: { sablonlar: Sablon[]; varsayilanSablonId: string; sabitSablonMu?: boolean },
): { deneme: SesliDeneme | null; anlasilmayan: string[]; denemedeYok: string[]; fazlaSoru: { ad: string; soruSayisi: number }[] } {
  const denemeBolumleri = bolumler.filter((b) => b.tur === 'deneme')
  if (denemeBolumleri.length === 0) return { deneme: null, anlasilmayan: [], denemedeYok: [], fazlaSoru: [] }

  const birlesik = denemeBolumleri.map((b) => hazir.norm.slice(b.bas, b.son)).join(' ')
  const sablon = secenek.sabitSablonMu
    ? secenek.sablonlar.find((aday) => aday.id === secenek.varsayilanSablonId) ?? null
    : sablonSec(birlesik, hazir.norm, secenek.sablonlar, secenek.varsayilanSablonId)
  if (!sablon) return { deneme: null, anlasilmayan: [], denemedeYok: [], fazlaSoru: [] }

  const hedefler = sablonDersHedefleri(sablon.dersler)
  const yedekSinirlar = [...GRUP_ANAHTARLARI, ...SORU_TUM_ANAHTARLAR]
  const bulunanlar = new Map<string, { kayit: OkunanDers; hamParca: string }>()
  const cakisanlar = new Set<string>()
  const anlasilmayan = new Set<string>()
  const toplu = new Map<TopluGrup, SesliTopluSonuc>()
  const kipliDeneme = secenek.sabitSablonMu === true
  const denemedeYok = new Set<string>()
  const fazlaSoru = new Map<string, number>()
  let toplamNet: number | null = null
  // Sayısız söylenen adlar başka veri varken kayıt dışı kalır; mesajda hiç veri
  // yoksa ("kimya") kullanıcıya ne demek istediği sorulur.
  const sessizAtlananlar = new Set<string>()

  const altBolumAnahtari = (etiket: string) => {
    const es = ALT_BOLUM_DESENI.exec(etiket)
    return es ? es[0].replace(/\s+/g, '').replace(/^geometri$/, 'geo') : 'ana'
  }
  const bulunanEtiketleri = new Map<string, Set<string>>()

  const kayitEkle = (hedef: SablonDers | null, sayilar: { dogru: number; yanlis: number } | null, hamParca: string, etiket = '') => {
    const sinir = sablon.tur === 'okul' ? EN_COK_SORU : Math.min(hedef?.soruSayisi ?? EN_COK_SORU, EN_COK_SORU)
    if (!hedef || !sayilar || sayilar.dogru < 0 || sayilar.yanlis < 0 || sayilar.dogru + sayilar.yanlis > sinir) {
      if (kipliDeneme && hedef && sayilar && sayilar.dogru + sayilar.yanlis > sinir && sablon.tur !== 'okul') {
        fazlaSoru.set(hedef.ad, hedef.soruSayisi)
        return
      }
      if (hamParca) anlasilmayan.add(hamParca)
      return
    }
    const anahtar = altBolumAnahtari(etiket)
    const onceki = bulunanlar.get(hedef.id)
    const oncekiEtiketler = bulunanEtiketleri.get(hedef.id)
    if (!onceki) {
      bulunanlar.set(hedef.id, { kayit: { dersId: hedef.id, ...sayilar }, hamParca })
      bulunanEtiketleri.set(hedef.id, new Set([anahtar]))
      return
    }
    // "Geometri 8 doğru … matematik 20 doğru" aynı testin iki bölümüdür;
    // aynı adın iki kez söylenmesi ise çelişkidir ve kullanıcıya sorulur.
    const altBolumMu = !cakisanlar.has(hedef.id) && oncekiEtiketler !== undefined && !oncekiEtiketler.has(anahtar) && (anahtar !== 'ana' || [...oncekiEtiketler].some((e) => e !== 'ana'))
    if (altBolumMu) {
      const dogru = onceki.kayit.dogru + sayilar.dogru
      const yanlis = onceki.kayit.yanlis + sayilar.yanlis
      if (dogru + yanlis <= sinir) {
        onceki.kayit = { dersId: hedef.id, dogru, yanlis }
        oncekiEtiketler.add(anahtar)
        return
      }
    } else if (onceki.kayit.dogru === sayilar.dogru && onceki.kayit.yanlis === sayilar.yanlis) return
    if (!cakisanlar.has(hedef.id) && onceki.hamParca) anlasilmayan.add(onceki.hamParca)
    cakisanlar.add(hedef.id)
    if (hamParca) anlasilmayan.add(hamParca)
  }

  for (const bolum of denemeBolumleri) {
    const hamDenemeMetni = hazir.norm.slice(bolum.bas, bolum.son)
    // "toplam netim 85" netin sayıdan önce söylendiği tek yaygın biçimdir.
    const netler: { bas: number; son: number; deger: number; toplamSozu: boolean }[] = []
    let temizMetin = bosluklaMaskele(hamDenemeMetni, /(?<![a-z0-9])toplam(?:da)?\s+net[a-z]*\s+(\d+)(?:(?:[.,]|\s*(?:virgul|nokta)\s*)(\d+)|\s+(bucuk))?(?![a-z0-9])/g, (es) => {
      const deger = es[2] !== undefined ? Number(`${es[1]}.${es[2]}`) : es[3] ? Number(es[1]) + 0.5 : Number(es[1])
      netler.push({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length, deger, toplamSozu: true })
    })
    temizMetin = bosluklaMaskele(temizMetin, NET_DESENI, (es) => {
      const deger = es[2] !== undefined ? Number(`${es[1]}.${es[2]}`) : es[3] ? Number(es[1]) + 0.5 : Number(es[1])
      netler.push({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length, deger, toplamSozu: false })
    })
    // Süre deneme sonucu değildir; sonuç sayılarına karışmasın ama kullanıcıya sorulsun.
    // Test adedi deseni burada kullanılmaz: "coğrafya-1 testi"ndeki 1 ders adının parçasıdır.
    temizMetin = bosluklaMaskele(temizMetin, SURE_DESENI, (es) => {
      const bas = es.index ?? 0
      const son = bas + es[0].length
      const ham = hazir.hamKesit(bolum.bas + bas, bolum.bas + son + (/^\s*[a-z]+/.exec(hamDenemeMetni.slice(son))?.[0].length ?? 0))
      if (ham) anlasilmayan.add(ham)
    })
    // "tarih 2 doğru 3 yanlış": addaki son sayının ardından sonuç etiketi geliyorsa
    // sayı ad numarası değil sonuçtur; ad kısa biçimiyle yeniden eşlenir.
    const bulgular = dersleriTara(temizMetin, hedefler, yedekSinirlar).map((bulgu) => {
      const sonSayi = /\s+\d+$/.exec(temizMetin.slice(bulgu.bas, bulgu.son))
      if (!sonSayi || !/^\s*(?:dogru|yanlis|bos)|^\s*[dyb](?![a-z0-9])/.test(temizMetin.slice(bulgu.son))) return bulgu
      const kisa = dersleriTara(temizMetin.slice(bulgu.bas, bulgu.son - sonSayi[0].length), hedefler, yedekSinirlar)[0]
      return kisa ? { hedef: kisa.hedef, bas: bulgu.bas + kisa.bas, son: bulgu.bas + kisa.son } : bulgu
    })
    const tumAdHedefleri: DersHedefi<SesliAd>[] = SESLI_AD_TABLOSU.map((ad) => ({
      hedef: ad, kimlik: ad.ad, anahtarlar: anahtarlariGenislet([ad.ad]),
    }))
    const denemedeOlmayanBulgular = dersleriTara(temizMetin, tumAdHedefleri).filter((bulgu) => {
      const ad = bulgu.hedef
      if (!ad) return false
      const dersVar = ad.dersKimlikleri.some((id) => sablon.dersler.some((ders) => ders.id === id))
      const grupVar = ad.grup !== null && topluGrupDersleri(sablon.dersler, ad.grup).length >= 2
      return !dersVar && !grupVar
    })
    for (const bulgu of denemedeOlmayanBulgular) {
      const ad = bulgu.hedef!
      const turkceAilesi =
        (ad.dersKimlikleri.includes('turkce') && ad.dersKimlikleri.includes('edebiyat')) ||
        ad.soruDersi === 'Türkçe'
      const resmi = HAZIR_SABLONLAR.flatMap((s) => s.dersler).find((ders) => sadelestir(ders.ad) === ad.ad)?.ad
      const gorunenAd = turkceAilesi
        ? 'Türkçe'
        : ad.grup === 'sosyal'
          ? 'Sosyal'
          : ad.grup === 'fen'
            ? 'Fen'
            : resmi ?? ad.soruDersi ?? ad.ad
      denemedeYok.add(gorunenAd)
    }
    const grupBulgulari = topluGrupBulgulari(temizMetin).filter(
      // Uzun grup adı, aynı yerden başlayan kısa bir ders adıyla bastırılmaz:
      // "edebiyat sosyal 1"deki Edebiyat tek başına ayrı sonuç değildir.
      (grup) => !bulgular.some((ders) => ders.bas === grup.bas && ders.son >= grup.son && ders.hedef !== null),
    )

    // Ders ya da grup adının hemen ardından gelen net, o dersin netidir: doğru/yanlışa
    // çevrilemez ve toplam net de değildir. Sınav adı, "toplam" ya da adsız net toplam nettir.
    // Tek dersli şablonda (YDT) dersin neti denemenin netinin ta kendisidir.
    const adBitisleri = [...bulgular, ...grupBulgulari].map((b) => b.son)
    const dersNetleri = netler.filter(
      (net) =>
        sablon.dersler.length > 1 &&
        !net.toplamSozu &&
        !/(?<![a-z0-9])(?:toplam\w*|genel|tyt|ayt|ydt|deneme\w*)(?:'?[a-z]+)?\s*$/.test(hamDenemeMetni.slice(0, net.bas)) &&
        adBitisleri.some((son) => son <= net.bas && /^[\s,]*(?:(?:d[ea]|ise|sadece)\s+)?$/.test(temizMetin.slice(son, net.bas))),
    )
    const toplamNetAdayi = [...netler].sort((a, b) => Number(b.toplamSozu) - Number(a.toplamSozu) || a.bas - b.bas).find((net) => !dersNetleri.includes(net))
    if (toplamNet === null && toplamNetAdayi && toplamNetAdayi.deger >= 0 && toplamNetAdayi.deger <= EN_COK_SORU) toplamNet = toplamNetAdayi.deger
    const dersNetiVarMi = (bas: number, son: number) => dersNetleri.some((net) => net.bas >= bas && net.bas < son)

    if (bulgular.length === 0 && grupBulgulari.length === 0 && sablon.dersler.length === 1) {
      const tek = sablon.dersler[0]!
      const sonDeneme = [...temizMetin.matchAll(DENEME_KELIMESI_DESENI)].pop()
      const aday = sonDeneme?.index !== undefined ? temizMetin.slice(sonDeneme.index + sonDeneme[0].length) : temizMetin
      const sayilar = denemeSayilariCoz(aday, tek.soruSayisi) ?? denemeSayilariCoz(temizMetin, tek.soruSayisi)
      if (sayilar) kayitEkle(tek, sayilar, hazir.hamKesit(bolum.bas, bolum.son))
      continue
    }

    // Sonuçların ders adından önce söylendiği düzen ("yanlış 5 doğru 30 türkçe"):
    // ilk addan önce sonuç var ve son adın ardında sayı yoksa her ad önündeki sonucu alır.
    const ilkAdBas = Math.min(bulgular[0]?.bas ?? temizMetin.length, grupBulgulari[0]?.bas ?? temizMetin.length)
    const sonDers = bulgular[bulgular.length - 1]
    const sonucOnceDuzeni =
      bulgular.length > 0 &&
      grupBulgulari.length === 0 &&
      sonucIzVarMi(denemeParcasiniDuzenle(temizMetin.slice(0, ilkAdBas))) &&
      !/\d/.test(temizMetin.slice(sonDers!.son))
    let onBolgeKullanildi = sonucOnceDuzeni

    // "tarih 3 coğrafya 4 din 4 doğru": çıplak tek sayılı ders zincirinin sonunda tek
    // etiketli sonuç varsa etiket zincirin hepsine aittir. Zincirsiz tek sayı belirsiz kalır.
    const ortakEtiket = new Map<number, string>()
    const ardParca = (i: number) => temizMetin.slice(bulgular[i]!.son, bulgular[i + 1]?.bas ?? temizMetin.length)
    for (let i = 0; i < bulgular.length; i++) {
      let j = i
      while (j < bulgular.length && bulgular[j]!.hedef && /^[\s,]*\d+[\s,]*(?:ve\s*)?$/.test(ardParca(j))) j++
      if (j === i || j >= bulgular.length || !bulgular[j]!.hedef) {
        i = j
        continue
      }
      const son = denemeParcasiniDuzenle(ardParca(j))
      const etiket = /^\s*\d+\s+(dogru|yanlis)[a-z]*/.exec(son)?.[1]
      if (etiket && (son.match(/\d+/g)?.length ?? 0) === 1) for (let k = i; k < j; k++) ortakEtiket.set(k, etiket)
      i = j
    }

    for (let sira = 0; sira < bulgular.length; sira++) {
      const bulgu = bulgular[sira]!
      const sonraki = bulgular[sira + 1]
      const parcaSon = sonraki?.bas ?? temizMetin.length
      const parca = temizMetin.slice(bulgu.son, parcaSon)
      if (bulgu.hedef === null && (grupBulgulari.some((grup) => grup.bas === bulgu.bas) || (kipliDeneme && denemedeOlmayanBulgular.some((ad) => ad.bas === bulgu.bas)))) continue
      if (bulgu.hedef && sonraki?.hedef?.id === bulgu.hedef.id && /^[\s,;-]*$/.test(parca)) continue
      const etiket = temizMetin.slice(bulgu.bas, bulgu.son)
      const oncekiSon = bulgular[sira - 1]?.son ?? 0
      const onParca = temizMetin.slice(oncekiSon, bulgu.bas)

      // Kaynak: sonucun okunacağı aralık (temizMetin içinde).
      let kaynakBas = bulgu.son
      let kaynakSon = parcaSon
      if (sonucOnceDuzeni) {
        kaynakBas = oncekiSon
        kaynakSon = bulgu.bas
      } else if (bulgu.hedef && sonucDersinOnundeMi(parca) && sonucIzVarMi(denemeParcasiniDuzenle(onParca))) {
        if (sira === 0) onBolgeKullanildi = true
        kaynakBas = oncekiSon
        kaynakSon = bulgu.bas
      } else if (bulgu.hedef && dersArasindaSonucMu(parca) && /\d/.test(onParca)) {
        if (sira === 0) onBolgeKullanildi = true
        kaynakBas = oncekiSon
      }
      let kaynak = kaynakBas < bulgu.bas && kaynakSon > bulgu.son
        ? `${onParca} ${parca}`
        : temizMetin.slice(kaynakBas, kaynakSon)
      const hamParca = hazir.hamKesit(bolum.bas + Math.min(bulgu.bas, kaynakBas), bolum.bas + Math.max(bulgu.son, kaynakBas + parcaAnlamliSonu(kaynak)))
      const ortak = ortakEtiket.get(sira)
      if (ortak && !sonucOnceDuzeni) kaynak = `${parca.replace(/[\s,]*(?:ve\s*)?$/, '')} ${ortak}`

      const duzenli = denemeParcasiniDuzenle(kaynak)
      if (!/\d/.test(duzenli) && !HEPSI_DOGRU_DESENI.test(duzenli)) {
        // Sayısız ad: tamamen boş bırakılan test 0/0'dır; ders neti açıklama ister;
        // "fende fizik …" başlığı, vazgeçilen ya da yapılmayan ders ise kayıt dışı kalır.
        if (bulgu.hedef && BOS_TEST_DESENI.test(parca)) kayitEkle(bulgu.hedef, { dogru: 0, yanlis: 0 }, hamParca, etiket)
        else if (dersNetiVarMi(bulgu.son, parcaSon)) anlasilmayan.add(hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + parcaSon))
        else sessizAtlananlar.add(hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + parcaSon))
        continue
      }

      const ikinci = ikinciSonucuAyir(duzenli)
      if (ikinci !== null && kaynak === temizMetin.slice(kaynakBas, kaynakSon)) {
        const artik = duzenli.slice(ikinci)
        const artikHam = hazir.hamKesit(bolum.bas + kaynakBas + ikinci, bolum.bas + kaynakBas + ikinci + parcaAnlamliSonu(artik))
        if (artikHam) anlasilmayan.add(artikHam)
        const ilkTakim = duzenli.slice(0, ikinci)
        const ilkHam = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + kaynakBas + parcaAnlamliSonu(ilkTakim))
        kayitEkle(bulgu.hedef, bulgu.hedef ? denemeSayilariCoz(ilkTakim, bulgu.hedef.soruSayisi) : null, ilkHam, etiket)
        continue
      }
      kayitEkle(bulgu.hedef, bulgu.hedef ? denemeSayilariCoz(kaynak, bulgu.hedef.soruSayisi) : null, hamParca, etiket)
    }

    for (let sira = 0; sira < grupBulgulari.length; sira++) {
      const bulgu = grupBulgulari[sira]!
      const sonrakiDersBas = bulgular.find((ders) => ders.bas > bulgu.bas)?.bas ?? temizMetin.length
      const sonrakiBas = Math.min(grupBulgulari[sira + 1]?.bas ?? temizMetin.length, sonrakiDersBas)
      const parca = temizMetin.slice(bulgu.son, sonrakiBas)
      const uyeler = topluGrupDersleri(sablon.dersler, bulgu.grup)
      const soruSayisi = uyeler.reduce((toplam, ders) => toplam + ders.soruSayisi, 0)
      const hamParca = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + bulgu.son + parcaAnlamliSonu(parca))
      const oncekiDersSon = Math.max(
        0,
        ...bulgular.filter((ders) => ders.son <= bulgu.bas).map((ders) => ders.son),
        ...grupBulgulari.filter((grup) => grup.son <= bulgu.bas).map((grup) => grup.son),
      )
      const onParca = temizMetin.slice(oncekiDersSon, bulgu.bas)
      const ondenSonuc = sonucDersinOnundeMi(parca) || dersArasindaSonucMu(parca)
      if (ondenSonuc && bulgu.bas === ilkAdBas) onBolgeKullanildi = true
      const sayiliParca = ondenSonuc ? `${onParca} ${parca}` : parca
      if (!/\d/.test(sayiliParca) && !HEPSI_DOGRU_DESENI.test(sayiliParca)) {
        // "Sosyalden tarih 4 doğru…" başlığı ya da yapılmayan grup kayıt dışı; tamamen boş grup 0/0.
        if (BOS_TEST_DESENI.test(parca)) {
          if (uyeler.length >= 2) toplu.set(bulgu.grup, { grup: bulgu.grup, dogru: 0, yanlis: 0 })
        } else if (dersNetiVarMi(bulgu.son, sonrakiBas) && hamParca && (!kipliDeneme || !denemedeOlmayanBulgular.some((ad) => ad.bas === bulgu.bas))) {
          anlasilmayan.add(hamParca)
        } else sessizAtlananlar.add(hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + sonrakiBas))
        continue
      }
      // Tek dersli şablonda "fen" ya da "sosyal" diyerek hangi grubu kastettiği belli değildir.
      if (uyeler.length < 2) {
        if (hamParca && (!kipliDeneme || !denemedeOlmayanBulgular.some((ad) => ad.bas === bulgu.bas))) anlasilmayan.add(hamParca)
        continue
      }
      const sayilar = sonucDersinOnundeMi(parca)
        ? topluSonuclariCoz(onParca, soruSayisi) ?? topluSonuclariCoz(parca, soruSayisi)
        : dersArasindaSonucMu(parca)
          ? topluSonuclariCoz(`${onParca} ${parca}`, soruSayisi) ?? topluSonuclariCoz(parca, soruSayisi)
        : topluSonuclariCoz(parca, soruSayisi)
      if (!sayilar) {
        if (hamParca) anlasilmayan.add(hamParca)
        continue
      }
      if (sayilar.dogru + sayilar.yanlis > soruSayisi) {
        if (hamParca) anlasilmayan.add(hamParca)
        continue
      }
      toplu.set(bulgu.grup, { grup: bulgu.grup, ...sayilar })
    }

    // Hiçbir ada bağlanmayan sonuç ("deneme çözdüm 30 doğru 5 yanlış") bir derse
    // yazılmaz ama sessizce de düşmez: kullanıcıya hangi ders olduğu sorulur.
    if (!onBolgeKullanildi) {
      const onBolge = temizMetin.slice(0, ilkAdBas)
      if (sonucIzVarMi(denemeParcasiniDuzenle(onBolge))) {
        const ilkSayi = /\d|(?:dogru|yanlis|bos)/.exec(onBolge)?.index ?? 0
        const ham = hazir.hamKesit(bolum.bas + ilkSayi, bolum.bas + parcaAnlamliSonu(onBolge))
        if (ham) anlasilmayan.add(ham)
      }
    }
  }
  if (toplamNet === null) {
    for (const bolum of bolumler) {
      if (bolum.tur === 'soru') toplamNet = netAyiklaVeMaskele(hazir.norm.slice(bolum.bas, bolum.son)).net
      if (toplamNet !== null) break
    }
  }

  for (const id of cakisanlar) bulunanlar.delete(id)
  const dersler = sablon.dersler.map((d) => bulunanlar.get(d.id)?.kayit).filter((o): o is OkunanDers => o !== undefined)

  if (dersler.length === 0 && toplu.size === 0 && toplamNet === null) {
    if (anlasilmayan.size === 0 && fazlaSoru.size === 0) for (const ham of sessizAtlananlar) if (ham) anlasilmayan.add(ham)
    const yalnizBirDeneme = denemeBolumleri.length === 1 && !/^\s*\d+\s+/.test(hazir.norm.slice(denemeBolumleri[0]!.bas, denemeBolumleri[0]!.son))
    if (yalnizBirDeneme && anlasilmayan.size === 0) return { deneme: denemeOlustur(sablon.id, [], [], null), anlasilmayan: [], denemedeYok: [...denemedeYok], fazlaSoru: [...fazlaSoru].map(([ad, soruSayisi]) => ({ ad, soruSayisi })) }
    if (anlasilmayan.size === 0) {
      for (const b of denemeBolumleri) {
        const ham = hazir.hamKesit(b.bas, b.son)
        if (ham) anlasilmayan.add(ham)
      }
    }
    return { deneme: null, anlasilmayan: [...anlasilmayan], denemedeYok: [...denemedeYok], fazlaSoru: [...fazlaSoru].map(([ad, soruSayisi]) => ({ ad, soruSayisi })) }
  }
  return { deneme: denemeOlustur(sablon.id, dersler, [...toplu.values()], toplamNet), anlasilmayan: [...anlasilmayan], denemedeYok: [...denemedeYok], fazlaSoru: [...fazlaSoru].map(([ad, soruSayisi]) => ({ ad, soruSayisi })) }
}

// --- Soru Takibi çözümleme ---

const CUMLE_SINIRI_DESENI =
  /(?:[,;.\n]|(?<![a-z0-9])(?:coz\w*|bak\w*|yap\w*|calis\w*|bitir\w*|sonra|ardindan|ayrica|bir\s+de|daha)(?![a-z0-9]))/

/** İki ders grubu arasındaki sayıları sol dersin kuyruğu ile sağ dersin ön sayısı arasında böler. */
function araSayilariBol(solOncedenSayiAldi: boolean, araSayilar: SayiOgesi[], kesit: string, aralikBas: number, sagSonrasiSayilar: SayiOgesi[]): { sola: SayiOgesi[]; saga: SayiOgesi[] } {
  let solToplamAldi = solOncedenSayiAldi
  let solIsaretAldi = false
  const bol = (i: number) => ({ sola: araSayilar.slice(0, i), saga: araSayilar.slice(i) })

  for (let i = 0; i < araSayilar.length; i++) {
    const s = araSayilar[i]!
    if (s.tur !== 'toplam' && s.tur !== 'ulestirme') {
      const araMetin = kesit.slice(i === 0 ? aralikBas : araSayilar[i - 1]!.son, s.bas)
      if ((solToplamAldi || solIsaretAldi) && sagSonrasiSayilar.length === 0 && /(?<![a-z0-9])(?:sonra|ardindan|ayrica|bir\s+de)(?![a-z0-9])/.test(araMetin)) return bol(i)
      solIsaretAldi = true
      continue
    }
    if (solToplamAldi) return bol(i)
    if (solIsaretAldi) {
      if (i === araSayilar.length - 1 && sagSonrasiSayilar.length === 0) return bol(i)
      solToplamAldi = true
      continue
    }
    if (i === araSayilar.length - 1 && sagSonrasiSayilar.length === 0 && CUMLE_SINIRI_DESENI.test(kesit.slice(aralikBas, s.bas))) return bol(i)
    solToplamAldi = true
  }
  return { sola: araSayilar, saga: [] }
}

// Soru Takibi'ne özgü sonuç ifadeleri. Deneme çözümü bunları görmez; bu
// yüzden ortak `araliktakiSayilar` yerine burada ayıklanır.
const SONUC_KOKU_DESENI = '(dogru|yanlis|bos)\\w*'
// "3 ders çalıştım" ders adedidir; soru sayısı sanılırsa sonraki derse kayar.
const DERS_ADEDI_DESENI = /(?<![a-z0-9])\d+\s+(?:tane\s+)?ders(?:e|i|ten|te|de|den|ler\w*)?(?![a-z0-9])/g
// "bir tane bile yanlışım yok": öndeki "bir" soru adedi değildir.
const YANLIS_YOK_BILE_DESENI =
  /(?<![a-z0-9])(?:(?:1|hic)\s+(?:tane\s+)?bile|hic)\s+yanlis\w*\s+(?:yok|yapmadi\w*)(?![a-z0-9])|(?<![a-z0-9])yanlis\w*\s+yapmadi\w*(?![a-z0-9])/g
// "hepsi doğru değil 3 yanlış": olumsuzlanan "hepsi doğru" sonuç değildir.
const HEPSI_DOGRU_DEGIL_DESENI = /(?<![a-z0-9])(?:hepsi|tamami|tumu)(?:\s+d[ea])?\s+dogru\w*\s+degil\w*(?![a-z0-9])/g
// Sayıya dökülemeyen miktar: kayda uydurulmaz, öğrenciye sorulur.
const BELIRSIZ_SONUC_DESENI = new RegExp(
  '(?<![a-z0-9])(?:' +
    '(?:neredeyse|nerdeyse|hemen\\s+hemen)\\s+(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)' +
    '|yarisindan\\s+(?:fazlasi|azi|cogu)\\w*' +
    '|(?:cogu(?:nu)?|cogunlugu|bircogu|bazilari(?:ni)?|bazisi|birkac|bir\\s+kac|biraz|baya\\w*|epey\\w*|cok|az|fazla)(?:\\s+tane(?:si)?|\\s+soru\\w*)?' +
    `)(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])` +
    `|(?<![a-z0-9])${SONUC_KOKU_DESENI}\\s+(?:cok|az|fazla|baya\\w*|epey\\w*)(?![a-z0-9])`,
  'g',
)
// "yarısı yanlış", "%80 doğru", "yüzde 90'ı doğru": toplamdan hesaplanır.
const ORAN_SONUC_DESENI = new RegExp(
  `(?<![a-z0-9])(?:(yarisi(?:ni|nda)?)|(?:%\\s*|yuzde\\s*)(\\d+)${IYELIK_EK_DESENI}?)(?:\\s+tane(?:si)?|\\s+soru\\w*)?(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])`,
  'g',
)
// Etiket sayıdan önce: "yanlışım 3", "doğrum 12", "yanlış sayım 5".
const ON_ETIKETLI_SONUC_DESENI =
  /(?<![a-z0-9])(dogru|yanlis|bos)(m|um|im|larim|lerim|muz|umuz|imiz)?(\s+say(?:im|isi|imiz))?(?:\s+d[ea])?\s*:?\s+(\d+)(?![a-z0-9])/g
const SONUC_ETIKETI_ARDINDAN_SAYI_DESENI = /^(?:\s+say\w*)?(?:\s+d[ea])?\s*:?\s+\d/

type SoruOzelIfadeleri = { temizMetin: string; ogeler: SayiOgesi[]; dersAdetleri: { bas: number; son: number }[] }

/** Soru kipine özgü oran, belirsiz miktar ve önden etiketli sonuçları ayıklayıp yerlerini boşlukla maskeler. */
function soruOzelIfadeleriniAyir(kesit: string): SoruOzelIfadeleri {
  const ogeler: SayiOgesi[] = []
  const dersAdetleri: { bas: number; son: number }[] = []
  const ekle = (tur: SayiOgesi['tur'], deger: number, es: RegExpExecArray, sonuc?: SonucEtiketi) => {
    const bas = es.index ?? 0
    ogeler.push({ tur, deger, bas, son: bas + es[0].length, toplamEtiketli: false, ...(sonuc ? { sonuc } : {}) })
  }
  let temiz = bosluklaMaskele(kesit, DERS_ADEDI_DESENI, (es) => {
    const bas = es.index ?? 0
    dersAdetleri.push({ bas, son: bas + es[0].length })
  })
  temiz = bosluklaMaskele(temiz, YANLIS_YOK_BILE_DESENI, (es) => ekle('yanlis', 0, es))
  temiz = bosluklaMaskele(temiz, HEPSI_DOGRU_DEGIL_DESENI)
  temiz = bosluklaMaskele(temiz, BELIRSIZ_SONUC_DESENI, (es) => ekle('belirsiz', 0, es, (es[1] ?? es[2]) as SonucEtiketi))
  temiz = bosluklaMaskele(temiz, ORAN_SONUC_DESENI, (es) => ekle('oran', es[1] ? 50 : Number(es[2]), es, es[3] as SonucEtiketi))

  // Sayıdan sonra kendi etiketi gelen "doğrum 5 yanlışım var"daki 5 yanlıştır;
  // sonraki etiket de bir sayıyla sürüyorsa ("yanlışım 3 doğrum 20") önden etiket geçerlidir.
  for (const es of temiz.matchAll(ON_ETIKETLI_SONUC_DESENI)) {
    if (!es[2] && !es[3]) continue
    const sag = temiz.slice((es.index ?? 0) + es[0].length)
    const sonEtiket = SAYI_SON_ETIKETLERI.filter((e) => e.tur !== 'ulestirme').map((e) => e.desen.exec(sag)).find((x) => x)
    if (sonEtiket && !SONUC_ETIKETI_ARDINDAN_SAYI_DESENI.test(sag.slice(sonEtiket[0].length))) continue
    ekle(es[1] as SonucEtiketi, Number(es[4]), es as unknown as RegExpExecArray)
  }
  for (const o of ogeler) {
    if (o.tur === 'yanlis' || o.tur === 'dogru' || o.tur === 'bos') temiz = temiz.slice(0, o.bas) + ' '.repeat(o.son - o.bas) + temiz.slice(o.son)
  }
  return { temizMetin: temiz, ogeler: ogeler.sort((a, b) => a.bas - b.bas), dersAdetleri }
}

type SoruHesabi = { toplam: number; dogru: number; yanlis: number; sonucVar: boolean; eksik: boolean }

/**
 * Bir derse bağlanan sayılardan toplam/doğru/yanlış hesaplar. Toplam
 * söylenmediyse d+y+b'dir; `oncekiToplam`, sonucu aynı dersin önceki
 * toplamına bağlarken kullanılır. Sayıya dökülemeyen oran ya da miktar
 * toplamı düşürmez, `eksik` ile öğrenciye sorulur.
 */
function soruSonucunuHesapla(sayilar: SayiOgesi[], oncekiToplam?: number): SoruHesabi | null {
  const oranlar = sayilar.filter((s) => s.tur === 'oran')
  const belirsizVar = sayilar.some((s) => s.tur === 'belirsiz')
  const ayrilan = etiketleriAyir(sayilar.filter((s) => s.tur !== 'oran' && s.tur !== 'belirsiz'))
  if (!ayrilan) return null
  if (oncekiToplam !== undefined && ayrilan.toplamlar.length > 0) return null
  if (ayrilan.toplamlar.length > 1) return null

  let { d, y, b } = ayrilan
  const { kalan, hepsiDogru } = ayrilan
  const toplam = oncekiToplam ?? ayrilan.toplamlar[0]?.deger
  let eksik = belirsizVar
  if (kalan !== undefined) {
    if (toplam === undefined || (kalan === 'dogru' && d !== null) || (kalan === 'yanlis' && y !== null) || (kalan === 'bos' && b !== null)) return null
    const kalanSayi = toplam - (d ?? 0) - (y ?? 0) - (b ?? 0)
    if (kalanSayi < 0) return null
    if (kalan === 'dogru') d = kalanSayi
    if (kalan === 'yanlis') y = kalanSayi
    if (kalan === 'bos') b = kalanSayi
  }
  for (const oran of oranlar) {
    // Yüzde ya da yarı tam sayı çıkmıyorsa (25'in yarısı) hangi sayının kastedildiği bilinmez.
    const deger = toplam === undefined ? Number.NaN : (toplam * oran.deger) / 100
    if (!Number.isInteger(deger)) {
      eksik = true
      continue
    }
    if (oran.sonuc === 'dogru') d = d === null || d === deger ? deger : Number.NaN
    if (oran.sonuc === 'yanlis') y = y === null || y === deger ? deger : Number.NaN
    if (oran.sonuc === 'bos') b = b === null || b === deger ? deger : Number.NaN
  }
  if ([d, y, b].some((x) => x !== null && Number.isNaN(x))) return null

  const bos = b ?? 0
  const sonucVar = d !== null || y !== null || b !== null || hepsiDogru
  let cozum: { toplam: number; dogru: number; yanlis: number } | null
  if (hepsiDogru) {
    cozum = toplam !== undefined && (d === null || d === toplam) && y === null ? { toplam, dogru: toplam, yanlis: 0 } : null
  } else if (toplam !== undefined) {
    cozum = {
      toplam,
      dogru: d ?? (y !== null ? toplam - y - bos : 0),
      yanlis: y ?? (d !== null && b !== null ? toplam - d - bos : 0),
    }
  } else if (d !== null || y !== null) {
    // Toplam söylenmediyse söylenen sonuçların toplamıdır: "fizikte 10 doğru" 10 soru.
    cozum = { toplam: (d ?? 0) + (y ?? 0) + bos, dogru: d ?? 0, yanlis: y ?? 0 }
  } else cozum = null

  if (!cozum || cozum.toplam <= 0 || cozum.toplam > EN_COK_SORU || cozum.dogru < 0 || cozum.yanlis < 0 || cozum.dogru + cozum.yanlis + bos > cozum.toplam) return null
  return { ...cozum, sonucVar, eksik }
}

/** Bir ders grubuna bağlanan sayıları doğrular; çelişki, grup adı veya sınır aşımı varsa `null` döner. */
function soruGrubuDegerlendir(grup: DersGrubu, sayilar: SayiOgesi[]): { sorular: SesliSoru[]; sonucVar: boolean; eksik: boolean } | null {
  if (sayilar.length === 0 || grup.dersler.some((d) => d === null)) return null
  const ulestirmeVar = sayilar.some((s) => s.tur === 'ulestirme')
  // Dikte tekrarı ("fizik fizik 20 soru") tek derstir; üleştirmede ("matematik ve
  // geometriden 10'ar") her ad ayrı pay aldığından tekrar korunur.
  const dersler = ulestirmeVar ? (grup.dersler as string[]) : [...new Set(grup.dersler as string[])]
  if (dersler.length > 1 && !ulestirmeVar) return null
  const hesap = soruSonucunuHesapla(sayilar)
  if (!hesap) return null
  const { toplam, dogru, yanlis } = hesap
  return { sorular: dersler.map((ders) => ({ ders, toplam, dogru, yanlis })), sonucVar: hesap.sonucVar, eksik: hesap.eksik }
}

// "kimya yapmadım", "matematik çözmedim", "fiziğe bakamadım" o dersin olmadığını;
// "yarın kimyaya bakacağım" henüz yapılmamış bir planı söyler. İkisi de kayıt değildir.
const KAYITSIZ_YUKLEM_DESENI =
  /^(?:[a-z]+(?:m[ae]d[iu](?:m|k|n|niz)?|[ae]m[ae]d[iu](?:m|k|n)?|m[ae]yece\w*|m[ae]yaca\w*|[ae]c[ae]k\w*|[ae]c[ae]g\w*|[ae]c[ae]m)|yok|hic)$/

/** Ders adından hemen sonra gelen birkaç sözcükte olumsuz ya da gelecek zamanlı yüklem arar. */
function dersKayitsizMi(kesit: string, grup: DersGrubu, sonrakiBas: number): boolean {
  const once = kesit.slice(Math.max(0, grup.bas - 6), grup.bas)
  if (/(?:^|\s)hic\s+$/.test(once)) return true
  const sozler = kesit.slice(grup.son, sonrakiBas).match(/[a-z0-9]+/g) ?? []
  return sozler.slice(0, 3).some((soz) => KAYITSIZ_YUKLEM_DESENI.test(soz))
}

/**
 * "toplamda 100 soru çözdüm 60'ı matematik 40'ı fizik": baştaki genel toplam,
 * derslere dağıtılan sayıların toplamına eşitse ders kaydı değildir.
 */
function genelToplamiAyikla(atanan: SayiOgesi[][], gruplar: DersGrubu[]): void {
  const ilk = atanan[0]!
  const ilkToplamlar = ilk.filter((s) => s.tur === 'toplam')
  if (gruplar.length < 2 || ilkToplamlar.length !== 2 || ilk.some((s) => s.tur !== 'toplam')) return
  const genel = ilkToplamlar[0]!
  if (genel.bas >= gruplar[0]!.bas) return
  const paylar = [ilkToplamlar[1]!, ...atanan.slice(1).map((s) => s.filter((o) => o.tur === 'toplam'))].flat()
  if (atanan.slice(1).some((s) => s.filter((o) => o.tur === 'toplam' || o.tur === 'ulestirme').length !== 1)) return
  if (paylar.reduce((t, o) => t + o.deger, 0) !== genel.deger) return
  atanan[0] = ilk.filter((s) => s !== genel)
}

// --- Soru kipine özgü sayı dönüşümleri (uzunluk korunur) ---

/** Aralığı yeni metinle değiştirir; kalan yer boşlukla doldurulur ki ham dizinler kaymasın. */
function araligaYaz(metin: string, bas: number, son: number, yeni = ''): string {
  return yerindeDegistir(metin, bas, son - bas, yeni)
}

/** Her eşleşmeye `uret`in verdiği (en çok aynı uzunlukta) metni yazar; `null` dokunmaz. */
function desenleDegistir(metin: string, desen: RegExp, uret: (es: RegExpExecArray) => string | null): string {
  let sonuc = metin
  for (const es of metin.matchAll(new RegExp(desen.source, 'g'))) {
    const e = es as RegExpExecArray
    const yeni = uret(e)
    if (yeni !== null && yeni.length <= e[0].length) sonuc = araligaYaz(sonuc, e.index, e.index + e[0].length, yeni)
  }
  return sonuc
}

const ULESTIRME_EKI = "\\s*'?\\s*(?:ser|sar|er|ar)"
// "test 5 ve test 6", "testi 1 ve 2", "test 4 test 5 test 6", "test 7": numaralı test.
const TEST_LISTESI_DESENI =
  /(?<![a-z0-9])test\w*\s+\d+(?![a-z0-9])(?!\s+(?:tane|soru|dogru|yanlis|bos|net))(?:\s*(?:,|ve|ile|-)?\s*(?:test\w*\s+)?\d+(?![a-z0-9])(?!\s+(?:tane|soru|dogru|yanlis|bos|net)))*/g

/**
 * "2 test 24'er soruluk" = 48 soru, "3x16 soru" = 48, "biri 12 biri 16 soru" = 28,
 * "her test 12 soru … 3 test" = 36, "test 5 ve test 6 her biri 13 soru" = 26.
 * Test adedi tek başına soru sayısı değildir; test başına soru da söylenmişse
 * toplam kesin hesaplanır.
 */
function soruCarpimlariniAc(kesit: string): string {
  let m = kesit
  const carp = (es: RegExpExecArray) => `${Number(es[1]) * Number(es[2])} soru`
  m = desenleDegistir(m, new RegExp(`(?<![a-z0-9])(\\d+)\\s+test\\w*\\s+(\\d+)(?:${ULESTIRME_EKI}\\s+soru\\w*|\\s+soruluk\\w*)`), carp)
  m = desenleDegistir(m, new RegExp(`(?<![a-z0-9])(\\d+)(?:${ULESTIRME_EKI}\\s+soru\\w*|\\s+soruluk\\w*)\\s+(\\d+)\\s+test\\w*`), carp)
  m = desenleDegistir(m, /(?<![a-z0-9])(\d+)\s*[x*×]\s*(\d+)(?=\s+soru)/, (es) => `${Number(es[1]) * Number(es[2])}`)
  // "2 test biri 12 biri 16 soru": iki testin soruları toplanır.
  m = desenleDegistir(
    m,
    /(?:(?<![a-z0-9])\d+\s+test\w*\s+)?(?<![a-z0-9])biri(?:nde)?\s+(\d+)(?:\s+soru\w*)?\s+(?:digeri|oburu|biri)(?:nde)?\s+(\d+)\s+soru\w*/,
    (es) => `${Number(es[1]) + Number(es[2])} soru`,
  )
  // Numaralı listedeki sayı ("test 4 test 5") adet değildir.
  const testAdetleri = (metin: string) => [...metin.matchAll(/(?<![a-z0-9])(?<!test\w*\s+)(\d+)\s+test\w*/g)]
  // "her test 12 soru" ile ayrı yerde söylenen tek "N test".
  const herTest = /(?<![a-z0-9])her\s+(?:bir\s+)?test\w*\s+(\d+)\s+soru\w*/.exec(m)
  if (herTest) {
    const adetler = testAdetleri(m)
    if (adetler.length === 1) {
      const adet = adetler[0]!
      m = araligaYaz(m, herTest.index, herTest.index + herTest[0].length, `${Number(adet[1]) * Number(herTest[1])} soru`)
      m = araligaYaz(m, adet.index!, adet.index! + adet[0].length)
    }
  }
  // "her biri 13 soru", "ikisi de 12şer soru": test adedi ya "N test" ya da numaralı test listesidir.
  const herBiri = /(?<![a-z0-9])(?:her\s+biri(?:nde|nden)?|ikisi\s+de|ucu\s+de|(hepsi))\s+(?:d[ea]\s+)?(\d+)(?:\s*'?\s*(?:ser|sar|er|ar))?\s+soru\w*/.exec(m)
  if (herBiri) {
    const once = m.slice(0, herBiri.index)
    const adetler = testAdetleri(once)
    const listeler = [...once.matchAll(TEST_LISTESI_DESENI)].filter((l) => (l[0].match(/\d+/g) ?? []).length >= 2)
    // "3 test hepsi 36 soru" toplamdır; "hepsi" yalnız numaralı listeden sonra "her biri"dir.
    const kaynak = adetler.length + listeler.length === 1 && !(herBiri[1] && adetler.length > 0) ? (adetler[0] ?? listeler[0]!) : null
    if (kaynak) {
      const adet = adetler[0] ? Number(adetler[0][1]) : (kaynak[0].match(/\d+/g) ?? []).length
      m = araligaYaz(m, herBiri.index, herBiri.index + herBiri[0].length, `${adet * Number(herBiri[2])} soru`)
      m = araligaYaz(m, kaynak.index!, kaynak.index! + kaynak[0].length)
    }
  }
  return m
}

/**
 * Sıra numaralı soru ("15. soru", "17. ve 23. sorular"): numara soru sayısı
 * değildir ama ardından gelen sonuç, sayılan soru kadardır: "17. ve 23. sorular
 * yanlış" = 2 yanlış. "5. soru hariç hepsi doğru" kalanın doğru olduğunu söyler;
 * dışarıda kalanın boş mu yanlış mı olduğu bilinmediğinden yanlış uydurulmaz
 * (hesapta boş gibi taşınır, boş kayda geçmez). "8. soruyu çözemedim" sonuç değildir.
 */
function siraliSorulariAc(kesit: string): string {
  let m = kesit
  for (const es of kesit.matchAll(/(?<![a-z0-9])((?:\d+\s*\.\s*(?:(?:,|ve|ile)\s*)?)+)soru\w*/g)) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    const adet = (es[1]!.match(/\d+/g) ?? []).length
    const ardi = kesit.slice(son)
    const sonuc = /^(?:\s+(?:d[ea]|ise))?\s+(yanlis|bos)\w*(?:\s+(?:yaptim|biraktim|cikti|oldu|gitti))?(?![a-z0-9])/.exec(ardi)
    const haric = /^\s+(?:haric|disinda)\s+(?:hepsi(?:ni)?|tamami(?:ni)?|gerisi(?:ni)?|kalani)(?:\s+d[ea])?\s+dogru\w*(?:\s+(?:yaptim|cikti))?(?![a-z0-9])/.exec(ardi)
    const cozulmedi = /^\s+(?:yapama|cozeme|bileme|cozme|yapma|atla)\w*/.exec(ardi)
    if (sonuc) m = araligaYaz(m, bas, son + sonuc[0].length, `${adet} ${sonuc[1]}`)
    else if (haric) m = araligaYaz(m, bas, son + haric[0].length, `${adet} bos kalani dogru`)
    else if (cozulmedi) m = araligaYaz(m, bas, son + cozulmedi[0].length)
    else m = araligaYaz(m, bas, bas + es[1]!.length)
  }
  // "test 7 bitti", "testi 1 ve 2": numara, test adedi değil.
  return desenleDegistir(m, TEST_LISTESI_DESENI, (es) => es[0].replace(/\d+/g, (s) => ' '.repeat(s.length)))
}

const GELECEK_FIILI_DESENI = /(?<![a-z0-9])[a-z]+(?:[ae]c[ae]k|[ae]c[ae]g|[ae]c[ae]m|[iu]c[ae]m)\w*(?![a-z0-9])/g
// Gelecek cümlesinin başını bulmak için: noktalama, bağlaç, geçmiş zamanlı fiil ve sonuç sözü.
const ZAMAN_SINIRI_DESENI =
  /(?:[,.;!?]|(?<![a-z0-9])(?:bugun\w*|ama|fakat|ancak|simdi|sonra|[a-z]+(?:d[iu]m|t[iu]m|mis(?:im|tim)|mus(?:um|tum))|(?:dogru|yanlis|bos)\w*)(?![a-z0-9]))/g

/**
 * Soru kipinde bugünün kaydı olmayan zaman parçaları: gelecek ("yarın 50 fizik
 * çözeceğim") ve "bugün"den önce anılan dün ("dün 40 bugün 60 matematik").
 * Gelecek cümlesi tümüyle, dünkü parçanın yalnız sayıları maskelenir: ders adı
 * bugünkü sayıya da ait olabilir ("dün 50 fizik çözmüştüm bugün de 30 çözdüm").
 */
function soruKipiZamanMaskele(norm: string): string {
  let m = norm
  const sinirlar = [...norm.matchAll(ZAMAN_SINIRI_DESENI)].map((es) => ({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length }))
  for (const es of norm.matchAll(GELECEK_FIILI_DESENI)) {
    const fiilBas = es.index ?? 0
    const sinirSonu = Math.max(0, ...sinirlar.filter((s) => s.son <= fiilBas).map((s) => s.son))
    const yarin = [...norm.slice(sinirSonu, fiilBas).matchAll(/(?<![a-z0-9])yarin(?![a-z0-9])/g)][0]
    const bas = yarin ? sinirSonu + (yarin.index ?? 0) : sinirSonu
    m = araligaYaz(m, bas, fiilBas + es[0].length)
  }
  // Fiilsiz "yarın …" ("yarın 6. deneme var o yüzden bugün …") de plandır.
  for (const es of norm.matchAll(/(?<![a-z0-9])yarin(?![a-z0-9])/g)) {
    const bas = es.index ?? 0
    const son = sinirlar.find((s) => s.bas > bas)?.bas
    if (son !== undefined) m = araligaYaz(m, bas, son)
  }
  for (const es of norm.matchAll(/(?<![a-z0-9])(?:dun(?:ku)?|evvelsi\s+gun|onceki\s+gun)(?![a-z0-9])/g)) {
    const bas = (es.index ?? 0) + es[0].length
    const bugun = /(?<![a-z0-9])bugun\w*/.exec(norm.slice(bas))
    if (!bugun) continue
    const son = bas + bugun.index
    m = m.slice(0, bas) + m.slice(bas, son).replace(/\d+(?:'?[a-z]+)?(?:\s+(?:soru\w*|tane))?/g, (s) => ' '.repeat(s.length)) + m.slice(son)
  }
  return m
}

/**
 * Bütün kiplerde: tuzak sayıları (yayın adı, saat, sıra numarası, sıralama…)
 * boşlukla maskeler ve "20+5" toplamasını açar. Ondalık sayı gibi ne olduğu
 * sorulması gerekenler ham hâliyle döner.
 */
function tuzaklariAyikla(hazir: HazirMetin): { hazir: HazirMetin; anlasilmayan: string[]; maskeVar: boolean } {
  let norm = hazir.norm
  const anlasilmayan: string[] = []
  const tuzaklar = tuzakSayiAraliklari(hazir.norm)
  for (const t of tuzaklar) {
    norm = araligaYaz(norm, t.bas, t.son)
    if (t.anlasilmayanMi) anlasilmayan.push(hazir.hamKesit(t.bas, t.son))
  }
  // "iki üç tane yanlışım", "iki üç test": ardışık iki küçük sayı aralıktır, kesin sayı
  // değil; "çok" gibi belirsiz miktara indirilir (toplam kaydedilir, sonuç sorulur).
  norm = desenleDegistir(norm, /(?<![a-z0-9])(\d)\s+(\d)(?=\s+(?:tane|test|soru|sayfa)\w*(?![a-z0-9]))/, (es) =>
    Number(es[2]) === Number(es[1]) + 1 ? 'cok' : null,
  )
  // "mat 20+20", "20+5 doğru": toplama işareti iki sayıyı tek sayı yapar.
  norm = desenleDegistir(norm, /(?<![a-z0-9.,])\d+(?:\s*\+\s*\d+)+(?![a-z0-9.,])/, (es) =>
    String(es[0].split('+').reduce((t, s) => t + Number(s.trim()), 0)),
  )
  return { hazir: { ...hazir, norm }, anlasilmayan: anlasilmayan.filter(Boolean), maskeVar: tuzaklar.length > 0 }
}

const DAGITIM_SOZU_DESENI = /(?<![a-z0-9])(?:(?:geri\s+)?kalan(?:i|lari)?|gerisi|yarisi)(?=\s+[a-z])/g

/**
 * "toplam 80 soru mat 50 gerisi fizik", "70 soru çözdüm 40'ı türkçe kalanı tarih",
 * "60 soru yarısı kimya yarısı biyoloji": baştaki genel toplamdan derse düşen
 * pay hesaplanıp sözün yerine yazılır. Genel toplam ders adından önce ve
 * `soru/tane` ile söylenmiş olmalı; pay tam ve artı değilse dokunulmaz.
 */
function dagitimiAc(kesit: string, bulgular: DersBulgu<string>[]): { metin: string; acildi: boolean } {
  const ilkDers = bulgular[0]
  if (!ilkDers || bulgular.length < 2) return { metin: kesit, acildi: false }
  const sozler = [...kesit.matchAll(DAGITIM_SOZU_DESENI)].filter((es) =>
    bulgular.some((b) => b.bas === (es.index ?? 0) + es[0].length + (/^\s+/.exec(kesit.slice((es.index ?? 0) + es[0].length))?.[0].length ?? 0)),
  )
  if (sozler.length === 0) return { metin: kesit, acildi: false }
  const sayilar = araliktakiSayilar(kesit, 0, kesit.length)
  const genel = sayilar[0]
  if (!genel || genel.tur !== 'toplam' || genel.son > ilkDers.bas || !/^\d+\s+(?:soru|tane)/.test(kesit.slice(genel.bas))) return { metin: kesit, acildi: false }
  const paylar = sayilar.slice(1).filter((s) => s.tur === 'toplam')
  if (sayilar.slice(1).some((s) => s.tur !== 'toplam' && s.tur !== 'dogru' && s.tur !== 'yanlis' && s.tur !== 'bos')) return { metin: kesit, acildi: false }
  const yarilar = sozler.filter((es) => es[0] === 'yarisi')
  const kalanlar = sozler.filter((es) => es[0] !== 'yarisi')
  if (kalanlar.length > 1 || (yarilar.length > 0 && genel.deger % 2 !== 0)) return { metin: kesit, acildi: false }
  const yari = genel.deger / 2
  const kalan = genel.deger - paylar.reduce((t, p) => t + p.deger, 0) - yarilar.length * yari
  if (kalan < 0 || (kalanlar.length === 1 && kalan === 0) || (kalanlar.length === 0 && kalan !== 0)) return { metin: kesit, acildi: false }
  let metin = kesit
  for (const es of sozler) metin = araligaYaz(metin, es.index ?? 0, (es.index ?? 0) + es[0].length, String(es[0] === 'yarisi' ? yari : kalan))
  return { metin, acildi: true }
}

/**
 * Ders adından önce `N soru` ile söylenen genel toplam ("100 soru 3 ders mat 50 fiz
 * 30 kim 20") hiçbir dersin sayısı değildir. Paylar toplamı tutuyorsa sessizce,
 * "toplam" denip tutmuyorsa kullanıcıya sorularak (kalan sorulur) ayrılır.
 * Çekilen genel toplam döner; tutmayan toplamın aralığı `sorulacak`tır.
 */
function genelToplamiCek(
  araliklar: SayiOgesi[][],
  gruplar: DersGrubu[],
  kesit: string,
  dagitimVar: boolean,
): { sorulacak: SayiOgesi | null } {
  const ilk = araliklar[0]!
  const genel = ilk[0]
  if (gruplar.length < 2 || !genel || genel.tur !== 'toplam' || genel.bas >= gruplar[0]!.bas) return { sorulacak: null }
  if (!/^\d+\s+(?:soru|tane)/.test(kesit.slice(genel.bas))) return { sorulacak: null }
  const paylar = araliklar.flat().filter((s) => s !== genel && s.tur === 'toplam')
  const toplam = paylar.reduce((t, p) => t + p.deger, 0)
  const sonKuyruk = araliklar[gruplar.length]!
  const sekilTutarli = ilk.filter((s) => s.tur === 'toplam').length >= 2 || sonKuyruk.some((s) => s.tur === 'toplam')
  if (toplam === genel.deger && (dagitimVar || genel.toplamEtiketli || sekilTutarli)) {
    araliklar[0] = ilk.slice(1)
    return { sorulacak: null }
  }
  if (genel.toplamEtiketli && paylar.length >= 2 && toplam < genel.deger) {
    araliklar[0] = ilk.slice(1)
    return { sorulacak: genel }
  }
  return { sorulacak: null }
}

/** Tek bir soru bölümündeki ders gruplarını ve sayılarını eşleştirir. */
function soruBolumunuCoz(bolum: Bolum, hazir: HazirMetin): { sorular: SesliSoru[]; anlasilmayan: string[] } {
  const soruDisi = soruDisiSayilariAyir(siraliSorulariAc(soruCarpimlariniAc(hazir.norm.slice(bolum.bas, bolum.son))))
  const ozel = soruOzelIfadeleriniAyir(soruDisi.temizMetin)
  const maskeler: SayiMaskesi[] = [...soruDisi.maskeler, ...ozel.dersAdetleri.map((m) => ({ ...m, tur: 'sure' as const, anlasilmayanMi: true }))]
  const anlasilmayanMaskeler = maskeler.filter((m) => m.anlasilmayanMi)
  const bulgular = dersleriTara(ozel.temizMetin, SORU_HEDEFLERI, GRUP_ANAHTARLARI)
  const dagitim = dagitimiAc(ozel.temizMetin, bulgular)
  const kesit = dagitim.metin
  if (bulgular.length === 0) {
    // Ders adı olmadan söylenen soru adedini ya da sonucu bir derse yazmak
    // güvenli değildir; sessizce de yutulmaz, kullanıcıya geri verilir.
    const veriVar =
      /\d/.test(kesit) || ozel.ogeler.length > 0 || anlasilmayanMaskeler.length > 0 || HEPSI_DOGRU_DESENI.test(kesit) || YANLIS_YOK_DESENI.test(kesit)
    const ham = veriVar ? hazir.hamKesit(bolum.bas, bolum.son) : ''
    return { sorular: [], anlasilmayan: ham ? [ham] : [] }
  }

  const gruplar = dersGruplariniKur(bulgular, kesit)
  const araliklar = Array.from({ length: gruplar.length + 1 }, (_, i) => {
    const bas = i === 0 ? 0 : gruplar[i - 1]!.son
    const son = i === gruplar.length ? kesit.length : gruplar[i]!.bas
    const ozelOgeler = ozel.ogeler.filter((o) => o.bas >= bas && o.bas < son)
    return [...araliktakiSayilar(kesit, bas, son), ...ozelOgeler].sort((a, b) => a.bas - b.bas)
  })

  // "son 3 günde 300 soru çözdüm bugün de mat 50": "bugün"den önceki sayı başka
  // zamanındır, ardından gelen derse yazılmaz; kullanıcıya sorulur.
  const bugunSiniri = [...kesit.slice(0, gruplar[0]!.bas).matchAll(/(?<![a-z0-9])bugun\w*/g)].pop()
  const bugundenOnce = bugunSiniri ? araliklar[0]!.filter((s) => s.son <= (bugunSiniri.index ?? 0)) : []
  if (bugundenOnce.length > 0) araliklar[0] = araliklar[0]!.filter((s) => !bugundenOnce.includes(s))
  const genelCekim = genelToplamiCek(araliklar, gruplar, kesit, dagitim.acildi)
  const atanan: SayiOgesi[][] = gruplar.map(() => [])
  atanan[0]!.push(...araliklar[0]!)
  for (let m = 1; m < gruplar.length; m++) {
    const solAldi = atanan[m - 1]!.some((s) => s.tur !== 'bos' && s.tur !== 'hepsi-dogru')
    const { sola, saga } = araSayilariBol(solAldi, araliklar[m]!, kesit, gruplar[m - 1]!.son, araliklar[m + 1]!)
    atanan[m - 1]!.push(...sola)
    atanan[m]!.push(...saga)
  }

  const sonIndeks = gruplar.length - 1
  const sonKuyruk = [...araliklar[gruplar.length]!]
  if (gruplar.length >= 2 && sonKuyruk[sonKuyruk.length - 1]?.toplamEtiketli && [...atanan[sonIndeks]!, ...sonKuyruk.slice(0, -1)].some((s) => s.tur === 'toplam' || s.tur === 'ulestirme')) {
    sonKuyruk.pop()
  }
  atanan[sonIndeks]!.push(...sonKuyruk)
  genelToplamiAyikla(atanan, gruplar)

  const sorular: SesliSoru[] = []
  // Yalnız toplamı bilinen kayıtlar: aynı ders yeniden anılıp sonuç söylenirse
  // ("matematik 40 fizik 20 fiziğin 3'ü yanlış") yeni kayıt değil, ona bağlanır.
  const sonucsuzlar = new Set<SesliSoru>()
  const anlasilmayan: string[] = []
  const hamEkle = (bas: number, son: number) => {
    const ham = hazir.hamKesit(bolum.bas + bas, bolum.bas + son)
    if (ham) anlasilmayan.push(ham)
  }
  const sayiliHamEkle = (grup: DersGrubu, sayilar: SayiOgesi[]) =>
    hamEkle(Math.min(grup.bas, sayilar[0]!.bas), Math.max(grup.son, sayilar[sayilar.length - 1]!.son))
  if (genelCekim.sorulacak) hamEkle(genelCekim.sorulacak.bas, genelCekim.sorulacak.son)
  if (bugundenOnce.length > 0) hamEkle(bugundenOnce[0]!.bas, bugundenOnce[bugundenOnce.length - 1]!.son)
  // Bir önceki grubun yazdığı kayıtlar: "fizik de o kadar" / "kimya da aynı" onları kopyalar.
  let oncekiGrupSorulari: SesliSoru[] = []

  for (let i = 0; i < gruplar.length; i++) {
    const grup = gruplar[i]!
    const sayilar = atanan[i]!
    const oncekiler = oncekiGrupSorulari
    oncekiGrupSorulari = []
    const aralikBas = i === 0 ? 0 : gruplar[i - 1]!.son
    const aralikSon = gruplar[i + 1]?.bas ?? kesit.length
    const araliktakiMaskeler = maskeler.filter((maske) => maske.bas >= aralikBas && maske.son <= aralikSon)
    if (sayilar.length === 0) {
      // "matematik 40 fizik de o kadar": önceki dersin toplamı; "kimya da aynı" sonucu da kopyalar.
      const aynisi = /^\s*(?:d[ea]\s+)?(?:(o\s+kadar)|ayni(?:\s+sekilde|\s+sayida)?)(?![a-z0-9])/.exec(kesit.slice(grup.son, aralikSon))
      const tekDersi = new Set(grup.dersler).size === 1 ? grup.dersler[0] : null
      if (aynisi && tekDersi && oncekiler.length === 1) {
        const kaynak = oncekiler[0]!
        const kopya = aynisi[1] ? { ders: tekDersi, toplam: kaynak.toplam, dogru: 0, yanlis: 0 } : { ...kaynak, ders: tekDersi }
        sorular.push(kopya)
        continue
      }
      const anlamliMaskeler = araliktakiMaskeler.filter((maske) => maske.anlasilmayanMi)
      // Net, sınıf ve sıra bilgisi ders adını tek başına anlaşılmayan yapmaz.
      // Buna karşılık test adedi ya da süre, soru sayısı olmadığı için kullanıcıdan açıklama ister.
      if (anlamliMaskeler.length > 0) {
        hamEkle(Math.min(grup.bas, ...anlamliMaskeler.map((maske) => maske.bas)), aralikSon)
        continue
      }
      // Sayısız ders: "kimya yapmadım" o dersin olmadığını söyler; aynı ders
      // başka yerde sayıyla anılıyorsa ("türkçe çalıştım 40 soru") eksik yoktur.
      // Aksi hâlde ("matematik 40 fizik") sayı kaybolmuş olabilir, sorulur.
      if (araliktakiMaskeler.length > 0 || grup.dersler.some((d) => d === null) || dersKayitsizMi(kesit, grup, aralikSon)) continue
      // Bölümün sonundaki ders adı ardından gelen denemenin başıdır ("matematik denemesinde").
      if (bolum.son < hazir.norm.length && /^\s*$/.test(kesit.slice(grup.son))) continue
      const baskaYerdeVar = gruplar.some((g, j) => j !== i && atanan[j]!.length > 0 && g.dersler.some((d) => grup.dersler.includes(d)))
      if (!baskaYerdeVar) hamEkle(grup.bas, grup.son)
      continue
    }
    // "kimya 0": çözmediğini söylüyor; kayıt da anlaşılmayan da oluşmaz.
    // "0 soru çözdüm" ise yanlış duyma olabileceğinden aşağıda reddedilir.
    if (sayilar.length === 1 && sayilar[0]!.tur === 'toplam' && sayilar[0]!.deger === 0 && /^\d+$/.test(kesit.slice(sayilar[0]!.bas, sayilar[0]!.son))) continue

    // "3 test çözdüm 5 yanlışım var": soru adedi testle söylendi; toplamı d+y saymak uydurma olur.
    if (!sayilar.some((s) => s.tur === 'toplam' || s.tur === 'ulestirme') && araliktakiMaskeler.some((m) => m.tur === 'test')) {
      sayiliHamEkle(grup, sayilar)
      continue
    }

    const tekDers = new Set(grup.dersler).size === 1 ? grup.dersler[0] : null
    const onceki = tekDers ? sorular.find((soru) => soru.ders === tekDers && sonucsuzlar.has(soru)) : undefined
    if (onceki && !sayilar.some((s) => s.tur === 'toplam' || s.tur === 'ulestirme')) {
      const hesap = soruSonucunuHesapla(sayilar, onceki.toplam)
      if (hesap) {
        onceki.dogru = hesap.dogru
        onceki.yanlis = hesap.yanlis
        if (hesap.sonucVar) sonucsuzlar.delete(onceki)
        if (hesap.eksik) sayiliHamEkle(grup, sayilar)
        continue
      }
    }
    // "sabah 20 matematik çözdüm akşam 20 daha": ikinci sayı aynı derse eklenen yeni çalışmadır.
    const dahaIndeks = sayilar.findIndex((s, k) => k > 0 && s.tur === 'toplam' && /^\s+daha(?![a-z0-9])/.test(kesit.slice(s.son)))
    const parcalar = dahaIndeks > 0 ? [sayilar.slice(0, dahaIndeks), sayilar.slice(dahaIndeks)] : [sayilar]
    const cozumler = parcalar.map((parca) => soruGrubuDegerlendir(grup, parca))
    if (cozumler.every((c) => c !== null)) {
      for (const cozum of cozumler) {
        sorular.push(...cozum.sorular)
        if (!cozum.sonucVar) for (const s of cozum.sorular) sonucsuzlar.add(s)
        oncekiGrupSorulari.push(...cozum.sorular)
      }
      if (cozumler.some((c) => c.eksik)) sayiliHamEkle(grup, sayilar)
      continue
    }
    sayiliHamEkle(grup, sayilar)
  }
  return { sorular, anlasilmayan }
}

/** Aynı derse ait birden çok kaydı toplar ve `CALISMA_DERSLERI` sırasına dizer. */
function sorulariBirlestir(hamSorular: SesliSoru[]): SesliSoru[] {
  const harita = new Map<string, SesliSoru>()
  for (const s of hamSorular) {
    const m = harita.get(s.ders)
    if (m) harita.set(s.ders, { ders: s.ders, toplam: m.toplam + s.toplam, dogru: m.dogru + s.dogru, yanlis: m.yanlis + s.yanlis })
    else harita.set(s.ders, { ...s })
  }
  return CALISMA_DERSLERI.map((d) => harita.get(d)).filter((k): k is SesliSoru => k !== undefined)
}

const TANIDIK_YARDIMCI_KOKLER = new Set(
  TANIMA_IPUCLARI.map((s) => sadelestir(s)).filter(
    (s) => s !== 'tyt' && s !== 'ayt' && s !== 'ydt' && !SORU_HEDEFLERI.some((h) => h.anahtarlar.some((a) => a.metin === s)),
  ),
)

/** Bir adayın tanıdık sözcük (ders adı, TYT/AYT/YDT, sayı; eşitlikte diğer tanıma ipuçları) puanını hesaplar. */
function adayTanidikPuani(aday: string): number {
  if (!aday.trim()) return 0
  const cevrilmis = sayilariRakamaCevir(aday)
  const sade = sadelestir(cevrilmis).replace(/[’`]/g, "'")
  if (!sade) return 0

  const kapaliAraliklar: { bas: number; son: number }[] = []
  const cakisiyorMu = (bas: number, son: number) => kapaliAraliklar.some((a) => bas < a.son && a.bas < son)

  let anaPuan = 0
  for (const es of sade.matchAll(/(?<![a-z0-9])(tyt|ayt|ydt)(?:'?([a-z]+))?(?![a-z0-9])/g)) {
    const bas = es.index ?? 0
    const tam = es[0]
    const ek = es[2]
    if (ek !== undefined && !CEKIM_EKLERI.has(ek) && !SINAV_BITISIK_EKLERI.has(ek)) continue
    kapaliAraliklar.push({ bas, son: bas + tam.length })
    anaPuan += 1
  }

  for (const ders of dersleriTara(sade, SORU_HEDEFLERI, [], false)) {
    if (ders.hedef !== null && !cakisiyorMu(ders.bas, ders.son)) {
      kapaliAraliklar.push({ bas: ders.bas, son: ders.son })
      anaPuan += 1
    }
  }

  for (const es of sade.matchAll(/(?<![a-z0-9])\d+(?:[.,]\d+)?/g)) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    if (!cakisiyorMu(bas, son)) {
      kapaliAraliklar.push({ bas, son })
      anaPuan += 1
    }
  }

  let yardimciPuan = 0
  for (const es of sade.matchAll(/[a-z0-9]+/g)) {
    const bas = es.index ?? 0
    const kelime = es[0]
    const son = bas + kelime.length
    if (cakisiyorMu(bas, son)) continue
    if (/^(?:rabi|net(?:im|imiz|le|ten|te|e|i)?|dogru\w*|yanlis\w*|bos(?:luk)?|deneme\w*)$/.test(kelime)) {
      for (const kok of TANIDIK_YARDIMCI_KOKLER) {
        if (kelime.startsWith(kok)) {
          yardimciPuan += 0.01
          break
        }
      }
    }
  }

  return anaPuan + yardimciPuan
}

/**
 * Konuşma tanımanın döndürdüğü alternatiflerden en çok tanıdık sözcük
 * (ders adı, TYT/AYT/YDT, sayı) içereni seçer; eşitlikte ilk adayı korur.
 */
export function enIyiAdayiSec(adaylar: string[]): string {
  if (adaylar.length === 0) return ''
  let enIyi = adaylar[0]!
  let enIyiPuan = adayTanidikPuani(enIyi)
  for (let i = 1; i < adaylar.length; i++) {
    const aday = adaylar[i]!
    const puan = adayTanidikPuani(aday)
    if (puan > enIyiPuan) {
      enIyi = aday
      enIyiPuan = puan
    }
  }
  return enIyi
}

/** Günlük soru anlatımını deneme kipindeki metinden ayırır; yer tutucular dizinleri korur. */
function denemeKipindeGunlukSoruyuMaskele(metin: string): { metin: string; gunlukSoruVar: boolean } {
  const dersAdi = `(?:${SESLI_SORU_ADLARI
    .map((ad) => ad.ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll(' ', '\\s+'))
    .sort((a, b) => b.length - a.length)
    .join('|')})(?:[a-z0-9]+)?`
  const desen = new RegExp(
    `\\b(?:\\d+\\s+(?:tane\\s+)?soru\\w*|\\d+\\s+(?:tane\\s+)?${dersAdi}|${dersAdi}\\s+\\d+(?:\\s+tane)?)\\s+(?:soru\\w*\\s+)?(?:coz|yap|bitir|hallet|bak)\\w*` +
      // Fiilden sonra gelen ders adı ("…çözdüm bugün paragraftan") ve o çalışmanın
      // sonucu ("…çözdüm 25 doğru") da günlük anlatıma aittir; ardından sayı gelen ad
      // ise deneme dersi olabileceği için alınmaz.
      `(?:\\s+(?:bugun|dun|sabah|aksam|gece|d[ea]))*(?:\\s+${dersAdi}(?![a-z]*[\\s']*\\d))?` +
      `(?:\\s+\\d+\\s*(?:'?\\s*[a-z]+\\s+)?(?:dogru|yanlis|bos)\\w*|\\s+(?:hepsi|tamami)\\w*\\s+dogru\\w*)*`,
    'g',
  )
  let gunlukSoruVar = false
  const maskelenmis = metin.replace(desen, (eslesen) => {
    gunlukSoruVar = true
    return eslesen.replace(/[^\s]/g, ' ')
  })
  return { metin: maskelenmis, gunlukSoruVar }
}

/** Deneme kipinde seçili şablon için boş da olsa kararlı sonuç biçimini döndürür. */
function denemeKipiSonucunuTamamla(
  deneme: SesliDeneme | null,
  sablonId: string,
): SesliDeneme {
  return {
    sablonId,
    dersler: deneme?.dersler.map((ders) => ({ ...ders })) ?? [],
    toplu: deneme?.toplu?.map((sonuc) => ({ ...sonuc })) ?? [],
    toplamNet: deneme?.toplamNet ?? null,
  }
}

const GELECEK_ZAMAN_DESENI = /(?<![a-z0-9])(?:yarin|[a-z]+(?:[ae]c[ae]k|[ae]c[ae]g|[ae]c[ae]m)\w*)(?![a-z0-9])/

/** Sayı taşımayan ve gelecek zamanlı deneme sözünü ("yarın denemeye gireceğim") ayırt eder. */
function gelecekDenemeSozuMu(metin: string): boolean {
  return !/\d/.test(metin) && GELECEK_ZAMAN_DESENI.test(metin)
}

/** Konuşma tanıma metnini Soru Takibi ve Deneme kayıtlarına dönüştürür. */
export function sesliMetniCoz(
  metin: string,
  secenek: { sablonlar: Sablon[]; varsayilanSablonId: string; kip?: SesliKip },
): SesliCozum {
  const ayiklanan = tuzaklariAyikla(metniHazirla(sesliOnisle(duyulaniDuzelt(metin), secenek.kip)))
  const hazir = ayiklanan.hazir
  if (secenek.kip === 'soru') hazir.norm = soruKipiZamanMaskele(hazir.norm)
  if (!/[a-z0-9]/.test(hazir.norm)) {
    if (secenek.kip === 'deneme') {
      return { sorular: [], deneme: denemeKipiSonucunuTamamla(null, secenek.varsayilanSablonId), anlasilmayan: ayiklanan.anlasilmayan }
    }
    return { sorular: [], deneme: null, anlasilmayan: ayiklanan.anlasilmayan }
  }

  const bolumler = bolumlereAyir(hazir.norm)

  if (secenek.kip === 'soru') {
    const hamSorular: SesliSoru[] = []
    const anlasilmayan = new Set<string>(ayiklanan.anlasilmayan)
    // "yarın denemeye gireceğim" henüz olmamış bir denemeden söz eder; sonuç
    // anlatılmadığı için Denemeler'e yönlendirmek gereksizdir.
    const denemeVar = bolumler.some((bolum) => bolum.tur === 'deneme' && !gelecekDenemeSozuMu(hazir.norm.slice(bolum.bas)))
    for (const bolum of bolumler) {
      if (bolum.tur !== 'soru') continue
      const sonuc = soruBolumunuCoz(bolum, hazir)
      hamSorular.push(...sonuc.sorular)
      for (const parca of sonuc.anlasilmayan) anlasilmayan.add(parca)
    }
    // Yalnız yayın adı, sıra numarası gibi tuzak sayı taşıyan mesaj ("345'i bitirdim")
    // sessizce yutulmaz: kaç soru çözüldüğü sorulur.
    if (hamSorular.length === 0 && anlasilmayan.size === 0 && !denemeVar && ayiklanan.maskeVar) {
      const ham = hazir.hamKesit(0, hazir.norm.length)
      if (ham) anlasilmayan.add(ham)
    }
    const sonuc: SesliCozum = { sorular: sorulariBirlestir(hamSorular), deneme: null, anlasilmayan: [...anlasilmayan] }
    if (denemeVar) sonuc.yanlisYer = 'deneme'
    return sonuc
  }

  if (secenek.kip === 'deneme') {
    const maskelenen = denemeKipindeGunlukSoruyuMaskele(hazir.norm)
    // Maskeleme uzunluğu korur; ilk hazırlıktaki izleri saklamak, çözülemeyen
    // parçayı kullanıcının Türkçe karakterli ham söyleyişiyle göstermemizi sağlar.
    const denemeHazir: HazirMetin = { ...hazir, norm: maskelenen.metin }
    const denemeBolumu: Bolum[] = denemeHazir.norm ? [{ tur: 'deneme', bas: 0, son: denemeHazir.norm.length }] : []
    const denemeSonucu = denemeBolumleriniCoz(denemeBolumu, denemeHazir, { ...secenek, sabitSablonMu: true })
    const sonuc: SesliCozum = {
      sorular: [],
      deneme: denemeKipiSonucunuTamamla(denemeSonucu.deneme, secenek.varsayilanSablonId),
      anlasilmayan: [...new Set([...ayiklanan.anlasilmayan, ...denemeSonucu.anlasilmayan])],
    }
    if (denemeSonucu.denemedeYok.length > 0) sonuc.denemedeYok = denemeSonucu.denemedeYok
    if (denemeSonucu.fazlaSoru.length > 0) sonuc.fazlaSoru = denemeSonucu.fazlaSoru
    if (maskelenen.gunlukSoruVar) sonuc.yanlisYer = 'soru'
    return sonuc
  }

  const denemeSonucu = denemeBolumleriniCoz(bolumler, hazir, secenek)
  const hamSorular: SesliSoru[] = []
  const anlasilmayan = new Set<string>()
  let denemeEklendi = false

  for (const bolum of bolumler) {
    if (bolum.tur === 'deneme') {
      if (!denemeEklendi) {
        for (const p of denemeSonucu.anlasilmayan) anlasilmayan.add(p)
        denemeEklendi = true
      }
      continue
    }
    const sonuc = soruBolumunuCoz(bolum, hazir)
    hamSorular.push(...sonuc.sorular)
    for (const p of sonuc.anlasilmayan) anlasilmayan.add(p)
  }
  return { sorular: sorulariBirlestir(hamSorular), deneme: denemeSonucu.deneme, anlasilmayan: [...anlasilmayan] }
}
