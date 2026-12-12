/**
 * Öğrencinin gününü sesli anlattığı metni Soru Takibi ve Deneme verilerine
 * ayırır — saf mantık, cihaz ya da arayüz bağımlılığı yok.
 *
 * Belirsiz veya kural dışı hiçbir parça tahminle tamamlanmaz; düşürülüp ham
 * hâliyle `anlasilmayan` listesine konur ki kullanıcı ekranda görüp düzeltsin.
 */

import { type OkunanDers, sozSiniriMi } from './deneme-okuma'
import { CALISMA_DERSLERI } from './dersler'
import { net as netHesapla } from './hesap'
import { sadelestir } from './metin'
import {
  BELIRSIZ_KONU_ADLARI,
  KISA_SESLI_ADLAR,
  NUMARALI_SESLI_ADLAR,
  SESLI_AD_TABLOSU,
  SESLI_IPUCU_ADLARI,
  SESLI_KONU_ADLARI,
  SESLI_SORU_ADLARI,
  edebiyataYakinMi,
  type SesliAd,
} from './sesli-adlar'
import { sesliOnisle, tanidikKisaltmaMi, tuzakSayiAraliklari, type TuzakAraligi, type TuzakTuru } from './sesli-onisleme'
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
// Yalnız hitap konumunda (cümle başı, virgül/ünlem) silinir. "Ruby", "Robbie" İngilizceye
// kaçış, "Robi", "Rabiya" ünlü kayması; hiçbiri Türkçe sohbette başka anlama gelmez.
export const RABI_ADLARI: ReadonlySet<string> = new Set(['rabi', 'rabbi', 'arabi', 'rabia', 'ravi', 'rabiye', 'ruby', 'robbie', 'robi', 'rabiya'])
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
  { parcalar: ['tiyete'], hedef: 'TYT' },
  { parcalar: ['teye', 'te'], hedef: 'TYT' },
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
  { parcalar: ['eyete'], hedef: 'AYT' },
  { parcalar: ['ayede'], hedef: 'AYT' },
  { parcalar: ['ayt'], hedef: 'AYT' },
  { parcalar: ['AT'], hedef: 'AYT', buyukHarfZorunlu: true },
  { parcalar: ['ye', 'de', 'te'], hedef: 'YDT' },
  { parcalar: ['yde', 'te'], hedef: 'YDT' },
  { parcalar: ['y', 'd', 't'], hedef: 'YDT' },
  { parcalar: ['yedete'], hedef: 'YDT' },
  { parcalar: ['yedet'], hedef: 'YDT' },
  { parcalar: ['yede', 'te'], hedef: 'YDT' },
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
  // Tamlayan hâli toplamı söyler: "kırkın otuz beşi doğru" = 40'ın 35'i (16. tur). "onun"
  // zamir, "altının" altın olabildiği için eklenmez.
  ikinin: [2, "'nin"], üçün: [3, "'ün"], ucun: [3, "'ün"], dördün: [4, "'ün"], dordun: [4, "'ün"],
  beşin: [5, "'in"], besin: [5, "'in"], yedinin: [7, "'nin"], sekizin: [8, "'in"], dokuzun: [9, "'un"],
  yirminin: [20, "'nin"], otuzun: [30, "'un"], kırkın: [40, "'ın"], kirkin: [40, "'ın"],
  ellinin: [50, "'nin"], altmışın: [60, "'ın"], altmisin: [60, "'ın"], yetmişin: [70, "'in"], yetmisin: [70, "'in"],
  seksenin: [80, "'in"], doksanın: [90, "'ın"], doksanin: [90, "'ın"], yüzün: [100, "'ün"], yuzun: [100, "'ün"],
  kırkının: [40, "'ının"], kirkinin: [40, "'ının"], otuzunun: [30, "'unun"], yirmisinin: [20, "'sinin"],
  ellisinin: [50, "'sinin"], sekseninin: [80, "'inin"],
  // Saat söyleyişi: "dokuzdan on bire kadar", "ikiden beşe". "ona/ondan" zamirdir, eklenmez;
  // bulunma hâli ("dörtte biri") kesir paydasıdır, eklenmez. "bire/birden" yalnız onluktan sonra.
  bire: [1, "'e"], birden: [1, "'den"], ikiye: [2, "'ye"], ikiden: [2, "'den"],
  üçe: [3, "'e"], uce: [3, "'e"], üçten: [3, "'ten"], ucten: [3, "'ten"],
  dörde: [4, "'e"], dorde: [4, "'e"], dörtten: [4, "'ten"], dortten: [4, "'ten"],
  beşe: [5, "'e"], bese: [5, "'e"], beşten: [5, "'ten"], besten: [5, "'ten"],
  altıya: [6, "'ya"], altiya: [6, "'ya"], altıdan: [6, "'dan"], altidan: [6, "'dan"],
  yediye: [7, "'ye"], yediden: [7, "'den"], sekize: [8, "'e"], sekizden: [8, "'den"],
  dokuza: [9, "'a"], dokuzdan: [9, "'dan"],
}
const YALNIZ_ONLUKTAN_SONRA = new Set(['bire', 'birden'])
const BELIRSIZ_BIR_SONRASI = new Set([
  'de', 'da', 'daha', 'çok', 'cok', 'az', 'kaç', 'kac', 'şey', 'sey', 'sürü', 'suru', 'kısım', 'kisim',
  'türlü', 'turlu', 'ara', 'arada', 'kere', 'kez', 'defa', 'tyt', 'ayt', 'ydt', 'seviye', 'okul', 'sınav', 'sinav',
  'tek', 'ton', 'yığın', 'yigin', 'parça', 'parca',
])
/** Yalın "bir"in 1 sayıldığı ardıl sözler: sonuç etiketi (bozuk yazımlarıyla), adet ve süre birimi. */
const BIR_SAYI_ARDI_DESENI =
  /^(?:dogr|doru|dogu|dolu|dgr|yanl|yani?s|yaln|ynl|bos|soru(?!n)|sru|tane|test|net|neet|ned|saat|dakika|dk|gun|hafta|ay$|aylik|yil|sayfa|ders|konu|puan|bucuk|cevap|hata|eksik|fasikul|foy|kitap|unite|bolum|sinif|kere|kez|defa|numara|tur|set|paragraf|problem|duzine|deste|adet|cift)/
/** "kimya bir", "tarih bir dokuz doğru": ders adından hemen sonraki "bir" sayı ya da ad numarasıdır. */
const BIR_ONCESI_DERS_DESENI = new RegExp(
  `^(?:${SESLI_AD_TABLOSU.map((ad) => sadelestir(ad.ad).replace(/[.*+?^\${}()|[\]\\]/g, '\\$&')).filter((ad) => !ad.includes(' ')).join('|')})[a-z]*$`,
)
/** Ders adı + "bir"den sonra "bir"i sayı bırakan bağlaç ve yüklemler ("kimya bir ve fizik iki", "fizik bir çözdüm"). */
const BIR_DERS_ARDI_DESENI = /^(?:ve|ile|veya|arti|sonra|de|da|daha|coz|yap|bitir|hallet|bak|calis|oku|tamam)/
const KESIR_PAYDASI_DESENI = /^(?:iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on)(?:de|da|te|ta)$/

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
    const onceki = imlec > 0 ? kelimeler[imlec - 1] : undefined
    const kesirPayiMi =
      imlec === basIndeks &&
      onceki !== undefined &&
      yanYana(onceki, kelimeler[imlec]) &&
      KESIR_PAYDASI_DESENI.test(sadelestir(onceki.ham))
    if (
      !ekli ||
      ekli[0] < alt ||
      ekli[0] > ust ||
      kesirPayiMi ||
      (YALNIZ_ONLUKTAN_SONRA.has(k) && imlec === basIndeks) ||
      ((k === 'biri' || k === 'birini' || k === 'ikisi' || k === 'ikisini') && imlec === basIndeks && !ardindanSonucEtiketiVarMi(imlec))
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
  // "problemler beni yedi", "kafamı yedi": belirtme hâlli zamir/addan sonraki yalın "yedi"
  // "yemek" fiilidir, 7 değil (15. tur).
  if (imlec === basIndeks + 1 && ilk.kucuk === 'yedi' && basIndeks > 0) {
    const onceki = kelimeler[basIndeks - 1]!
    if (yanYana(onceki, ilk) && /^(?:beni|bizi|seni|onu|kafami|kafamizi|kafayi|canimi|sinirimi|vaktimi|zamanimi|suremi)$/.test(sadelestir(onceki.ham))) return null
  }
  // "akşam bir 20 daha" / "bir yirmi soru": rakam veya onluk/yüz/bin önündeki "bir"
  // belirsiz belirteçtir, 1 sayılmaz; ardışık "bir iki tane" aralık kuralı için korunur.
  const sonrakiBelirsizSayiMi =
    s !== undefined &&
    (/^\d+$/.test(s.kucuk) || ONLAR[s.kucuk] !== undefined || s.kucuk === 'yüz' || s.kucuk === 'yuz' || s.kucuk === 'bin')
  if (
    imlec === basIndeks + 1 &&
    ilk.kucuk === 'bir' &&
    yanYana(ilk, s) &&
    (sonrakiBelirsizSayiMi || BELIRSIZ_BIR_SONRASI.has(s.kucuk) || /^deneme/.test(sadelestir(s.ham)))
  ) {
    return null
  }
  // "dur bir dakika kitapçığı açayım": mesaj başında ya da bekleme sözünden sonra yalın
  // "bir dakika/saniye" beklemedir, süre değildir ("1 dakika kala bitti" süre kalır).
  if (imlec === basIndeks + 1 && ilk.kucuk === 'bir' && s && yanYana(ilk, s) && /^(?:dakika|saniye)$/.test(s.kucuk)) {
    const onceki = basIndeks > 0 ? kelimeler[basIndeks - 1] : undefined
    const sonraki = kelimeler[basIndeks + 2]
    const oncekiUygun = !onceki || !yanYana(onceki, ilk) || /^(?:dur|durun|bekle|bekleyin|ya|abi|tamam|pardon|hmm|sey|rabi)$/.test(sadelestir(onceki.ham))
    const sureArdi = sonraki && yanYana(s, sonraki) && /^(?:kala|kaldi|surdu|sur|once|icinde|erken|gec|fazla|eksik|daha|\d)/.test(sadelestir(sonraki.ham))
    if (oncekiUygun && !sureArdi) return null
  }
  // "tam bir maratondu", "bir türkçeden 40 soru": sayı ya da ders adından sonra gelmeyen,
  // ardından sayılabilir birim/sonuç sözü ya da sayı gelmeyen yalın "bir" belirsiz
  // tanımlıktır. 1 sayılırsa sonraki derse kayıp bütün sayıları kaydırıyordu.
  if (imlec === basIndeks + 1 && ilk.kucuk === 'bir' && yanYana(ilk, s) && /^[a-zçğıöşü]/.test(s.kucuk)) {
    const onceki = basIndeks > 0 ? kelimeler[basIndeks - 1] : undefined
    const oncekiSade = onceki && yanYana(onceki, ilk) ? sadelestir(onceki.ham) : ''
    const sonrakiSade = sadelestir(s.ham)
    const sayiSozuMu = (k: string) => BIRLER[k] !== undefined || ONLAR[k] !== undefined || SON_EKLI_SAYILAR[k] !== undefined
    const oncekiSayiyaBagli = /^\d/.test(oncekiSade) || sayiSozuMu(onceki?.kucuk ?? '') || BIR_ONCESI_DERS_DESENI.test(oncekiSade)
    if (!oncekiSayiyaBagli && !sayiSozuMu(s.kucuk) && !BIR_SAYI_ARDI_DESENI.test(sonrakiSade)) return null
    // "fiziki bir sorun var", "edebi bir dili var": ders adı (ya da ders sanılan sıfat) sonrası
    // "bir"in ardında sayı, birim, sonuç, başka ders adı ya da bağlaç/yüklem yoksa tanımlıktır.
    if (
      BIR_ONCESI_DERS_DESENI.test(oncekiSade) &&
      !sayiSozuMu(s.kucuk) &&
      !BIR_SAYI_ARDI_DESENI.test(sonrakiSade) &&
      // "dil" hem ders adı hem sıradan sözcük ("bir dili var"); ardında ders sayılmaz.
      !(BIR_ONCESI_DERS_DESENI.test(sonrakiSade) && !/^dil/.test(sonrakiSade)) &&
      !BIR_DERS_ARDI_DESENI.test(sonrakiSade)
    ) {
      return null
    }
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

const HIZLI_SADE_HARF: Record<string, string> = {
  ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i', I: 'i',
  ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u', â: 'a', Â: 'a',
}

/** Tek karakteri `sadelestir(c)` ile birebir aynı kuralda ama ayırma/RegExp maliyeti olmadan sadeleştirir. */
function harfiSadelestir(c: string): string {
  if (c === ' ' || c === '\t' || c === '\n' || c === '\r') return ' '
  if (c === '’' || c === '‘' || c === '`') return "'"
  const code = c.charCodeAt(0)
  if (code >= 65 && code <= 90) return c === 'I' ? 'i' : String.fromCharCode(code + 32)
  if (code < 128) return /\s/.test(c) ? ' ' : c
  return HIZLI_SADE_HARF[c] ?? (/\s/.test(c) ? ' ' : sadelestir(c).replace(/\u0307/g, ''))
}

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
      const sade = harfiSadelestir(c)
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
  // Ek eylem: "hepsi matematikti", "kimyaydı".
  'ti', 'di', 'tu', 'du', 'ydi', 'ydu',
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
  // "kimyanın çoğu doğru": çoğu, çoğunu, çoğunda coğ + ek değildir (16. tur).
  'cogu', 'cogun', 'cogunu', 'cogunda', 'cogundan', 'coguna',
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
 * sözcüğü önünde ders adıdır. Ekli ("tarih ikide 8,75 net") veya "hepsi
 * doğru / boş bıraktım" ile süren numaralı adlar sayı olmasa da ders adıdır.
 */
function adBaglamiUygunMu(satir: string, bas: number, son: number, anahtar: AnahtarTanimi): boolean {
  const ardi = satir.slice(son)
  if (KISA_SESLI_ADLAR.has(anahtar.metin)) {
    return /^\s*(?:[:,-]\s*)?(?:\d|(?:ders|test|soru)[a-z]*)/.test(ardi)
  }
  if (NUMARALI_SESLI_ADLAR.has(anahtar.metin)) {
    if (/^\s*(?:dogru|dogr|dog|dg|yanlis|yanis|yan|yn|bos|net|tane|soru|d|y|b)(?![a-z])/.test(ardi)) return false
    if (/^\s*d[ea]\s+\d+\s*y[ea]?(?![a-z])/.test(ardi)) return false
    const ekVar = son > bas + anahtar.metin.length
    // "…, 9 doğru 2 yanlış tarih 2": sonucun ardından gelip tümceyi kapatan numaralı ad,
    // sonucu önde söylenmiş addır; numarası sonuç değildir.
    const sonucArdindaKapanan =
      /(?<![a-z0-9])\d+\s*'?\s*(?:dogru|yanlis|bos)\w*\s*$/.test(satir.slice(0, bas)) && /^\s*(?:[,;.]|$)/.test(ardi)
    // Tireli ya da bitişik numara ("coğrafya-2", "cog2") adın kendisidir; ardında sonuç olmasa da
    // ("coğrafya-2 biraz zordu") numaralı derstir. Numarasız kalınca Sözel'de sorulurdu (19. tur).
    const bitisikNumara = /[a-z]-?\d$/.test(anahtar.metin)
    // Ardından olumsuz yüklem gelen numara da adındır: "tarih 1 coğrafya 1 yapmadım" iki testi
    // anlatır; "1" sonuç sayısı sanılınca "coğrafya 1" soruluyordu (20. tur).
    const olumsuzYuklemOnu = /^\s*(?:(?:,|ve|ile|d[ae]|bugun|hic)\s*)*(?:yap|coz|bak|gir|calis|dokun)[a-z]*?(?:m[ae]d|[ae]m[ae]d|m[ae]z|m[iu]yor)/.test(ardi)
    if (!ekVar && !bitisikNumara && !sonucArdindaKapanan && !olumsuzYuklemOnu && !/\d/.test(ardi) && !HEPSI_DOGRU_DESENI.test(ardi) && !BOS_TEST_DESENI.test(ardi)) return false
  }
  return true
}

/** Eşleşen ders kelimesinin çekim eki dahil bitiş dizinini döner; geçersizse -1. */
function dersEslesmeSonu(satir: string, bas: number, anahtar: AnahtarTanimi): number {
  const son = dersKokuEslesmeSonu(satir, bas, anahtar)
  return son !== -1 && adBaglamiUygunMu(satir, bas, son, anahtar) ? son : -1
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
  // "dil denememiz açıklandı": iyelikli biçim de sınav adıdır (15. tur).
  return /^\s+(?:dil\s+)?deneme(?:si|sinde|sinden|sinin|de|den|ye|yi|nin|ler|m|mde|min|miz|mizde|mizin)?(?![a-z0-9])/.test(metin.slice(son))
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
/** Soru bölümünde dersi bilinmeyen sınır adları: gruplar ve iki derse açılan konu adları. */
const SORU_YEDEK_ANAHTARLARI: AnahtarTanimi[] = [...GRUP_ANAHTARLARI, ...anahtarlariGenislet(BELIRSIZ_KONU_ADLARI, true)]
// Kimlik adın gösterdiği derstir, yazımı değil: aynı yere oturan iki yazım
// ("felsefe" ve ekli bozuk "felsef-e") aynı dersi gösteriyorsa belirsizlik yoktur.
const TUM_AD_HEDEFLERI: DersHedefi<SesliAd>[] = SESLI_AD_TABLOSU.map((ad) => ({
  hedef: ad,
  kimlik: `${ad.soruDersi}|${ad.dersKimlikleri.join(',')}|${ad.grup}`,
  anahtarlar: anahtarlariGenislet([ad.ad]),
}))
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
const ON_NET_DESENI =
  /(?<![a-z0-9])net(?:i|im|imiz|in)?(?:\s*[:=]\s*|\s+)(\d+)(?:(?:[.,]|\s*(?:virgul|nokta)\s*)(\d+)|\s+(bucuk))?(?!\s*(?:net|dogru|yanlis|bos|soru|tane|[dyb](?![a-z0-9])))(?![a-z0-9])/g
// "ayrıca" bağlacındaki "ay", süre birimi değildir; aksi hâlde önceki
// dersin soru sayısı da bağlaçla birlikte maskelenir.
/** "N dakikalık" süresinin ardından gelince onu sınavın süresi yapan sözler. */
const SINAV_SURESI_ARDI_DESENI = /^\s*(?:sinav\w*|deneme\w*|tyt\w*|ayt\w*|ydt\w*|test\w*|oturum\w*)/
const SURE_DESENI = /(?<![a-z0-9])\d+(?:[.,]\d+)?(?:\s+bucuk)?\s+(?:saat|dakika|dk|saniye|sn|gun|hafta|ay(?!rica)|yil)\w*(?![a-z0-9])/g
const SIRA_DESENI = /(?<![a-z0-9])\d+\s*(?:\.\s*|(?:inci|nci|uncu|ncu)\s+)(?:sinif|unite|adim|deneme|konu|bolum)\w*(?![a-z0-9])/g
const TEST_SIRA_DESENI = /(?<![a-z0-9])\d+\s*(?:\.\s*|(?:inci|nci|uncu|ncu)\s+)test\w*(?![a-z0-9])/g
const TEST_DESENI = /(?<![a-z0-9])\d+\s+test\w*(?![a-z0-9])/g
// "3 sayfa paragraf", "iki fasikül", "bir deste": ölçü/bölüm adedi soru sayısı değildir.
const SAYFA_ADEDI_DESENI = /(?<![a-z0-9])\d+\s+sayfa\w*(?![a-z0-9])/g
const BIRIM_ADEDI_DESENI = /(?<![a-z0-9])\d+\s+(?:deste|fasikul|foy|kitap|kitab|unite|konu|bolum|cilt|set|kisim)\w*(?![a-z0-9])/g
const BELIRSIZ_TOPLAM_DESENI =
  /(?<![a-z0-9])(?:(?:bir|bi)\s+(?:suru|ton|yigin)|onlarca|yuzlerce|binlerce|(?:birkac|bir\s+kac|cok|baya\w*|epey\w*)\s+(?:soru\w*|tane\w*))(?!(?:\s+d[ea])?\s+(?:dogru|yanlis|bos))(?![a-z0-9])/g
const SINIF_DESENI = /(?<![a-z0-9])(?:9|10|11|12)\s+sinif\w*(?![a-z0-9])/g
const REDDEDILEN_TOPLAM_DESENI = /(?<![a-z0-9])toplam\s+\d+\s+degil(?![a-z0-9])/g
// "yanlışım da yok", "yanlış ve boş yok", "boş ve yanlış yok": yanlış sıfır.
const YANLIS_YOK_DESENI =
  /(?<![a-z0-9])(?:(?:hic\s+)?yanlis\w*(?:\s+(?:ve|ile)\s+bos\w*)?(?:\s+d[ea])?\s+yok|bos\w*\s+(?:ve|ile)\s+yanlis\w*(?:\s+d[ea])?\s+yok|yanlissiz)(?![a-z0-9])/
// "full çalıştım", "full kasıldım": çalışma fiilinden önceki "full" zarftır (tam gaz), sonuç değil.
const HEPSI_DOGRU_DESENI =
  /(?<![a-z0-9])(?:(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)(?:\s+d[ea])?\s+dogru\w*(?!\s+sayisi)|full?(?!\s+(?:calis|kasil|odaklan)\w*)(?:e\w*)?(?:\s+dogru\w*)?)(?![a-z0-9])/
const HEPSI_DOGRU_COKLU_DESENI = new RegExp(HEPSI_DOGRU_DESENI.source, 'g')
const ON_SAYI_DESENI = /(\d+(?:\s*'?\s*(?:ser|sar|er|ar))?)\s*(?:d[ea]\s+)?$/

/** Eşleşen ilgisiz ifadeleri aynı uzunlukta boşlukla siler ki ham metin dizinleri kaymasın. */
function bosluklaMaskele(metin: string, desen: RegExp, onEslesme?: (es: RegExpExecArray) => void): string {
  let temiz = metin
  const genelDesen = desen.global ? desen : new RegExp(desen.source, 'g')
  genelDesen.lastIndex = 0
  for (const es of metin.matchAll(genelDesen)) {
    onEslesme?.(es as unknown as RegExpExecArray)
    const yer = es.index ?? 0
    temiz = temiz.slice(0, yer) + ' '.repeat(es[0].length) + temiz.slice(yer + es[0].length)
  }
  return temiz
}

/** Net ifadelerini ayıklar ve ders doğru/yanlış sayılarına karışmaması için maskeler. */
function netAyiklaVeMaskele(metin: string): { temizMetin: string; net: number | null } {
  let net: number | null = null
  const onEslesme = (es: RegExpExecArray) => {
    const deger = es[2] !== undefined ? Number(`${es[1]}.${es[2]}`) : es[3] ? Number(es[1]) + 0.5 : Number(es[1])
    if (net === null && Number.isFinite(deger) && deger >= 0 && deger <= EN_COK_SORU) net = deger
  }
  let temizMetin = bosluklaMaskele(metin, NET_DESENI, onEslesme)
  temizMetin = bosluklaMaskele(temizMetin, ON_NET_DESENI, onEslesme)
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
  temizMetin = maskele(temizMetin, ON_NET_DESENI, 'net', false)
  temizMetin = maskele(temizMetin, SURE_DESENI, 'sure', true)
  temizMetin = maskele(temizMetin, SIRA_DESENI, 'sira', false)
  temizMetin = maskele(temizMetin, TEST_SIRA_DESENI, 'test', true)
  temizMetin = maskele(temizMetin, TEST_DESENI, 'test', true)
  temizMetin = maskele(temizMetin, SAYFA_ADEDI_DESENI, 'test', true)
  temizMetin = maskele(temizMetin, BIRIM_ADEDI_DESENI, 'test', true)
  temizMetin = maskele(temizMetin, BELIRSIZ_TOPLAM_DESENI, 'test', true)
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
    // Yalnız Soru Takibi üretir: "yarısı yanlış", "üçte biri yanlış", "%80 doğru" (oran)
    // ve "çoğu doğru" gibi sayıya dökülemeyen sonuç (belirsiz).
    | 'oran' | 'belirsiz'
    // İki kipte: hangi sayının kastedildiği bilinmeyen dizi ("20 5 doğru": 25 mi, 20 soru 5 doğru mu?).
    // Dersin sonucu bütünüyle sorulur; parça kayda girmez.
    | 'belirsiz-sayi'
  deger: number
  payda?: number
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
const YAKLASIK_SON_DESENI = '(?:\\s+(?:kadar|civari|falan|filan|gibi))'
const KALAN_SONUC_DESENI =
  /(?<![a-z0-9])(?:(?:geri\s+)?kalan(?:i|lari)?|gerisi(?:ni)?)\s+(?:ise\s+|d[ea]\s+)?(dogru|yanlis|bos)\w*(?![a-z0-9])/g
const KALAN_SONUC_TEK_DESENI = new RegExp(KALAN_SONUC_DESENI.source)
/** Ad önündeki parçanın sonunda (açılmış) numaralı soru listesi: "6. 19. ve 33. sorular yanlış". */
// Liste bu noktada "3 yanlis" olarak açılmıştır; numaralı olduğu ayrıca denetlenir.
const NUMARALI_LISTE_SONU_DESENI = /(?<![a-z0-9])\d+\s+(?:yanlis|bos)\w*[\s,]*$/
const SAYI_SON_ETIKETLERI: readonly { tur: SayiOgesi['tur']; desen: RegExp }[] = [
  {
    tur: 'dogru',
    desen: new RegExp(
      `^${SAYI_ARA_EK_DESENI}?${YAKLASIK_SON_DESENI}?${SONUC_BAGLACI_DESENI}(?:\\s+d[ea])?\\s*dogru\\w*|^${IYELIK_EK_DESENI}?\\s*d(?![a-z0-9])`,
    ),
  },
  {
    tur: 'yanlis',
    desen: new RegExp(
      `^(?:${SAYI_ARA_EK_DESENI}?${YAKLASIK_SON_DESENI}?${SONUC_BAGLACI_DESENI}(?:\\s+d[ea])?\\s*(?:yanlis\\w*|hata(?:m|larim)?(?:\\s+(?:yap|cik|ol|var)\\w*)?(?![a-z0-9]))|(?:${SAYI_ARA_EK_DESENI}|\\s+soru\\w*)?${YAKLASIK_SON_DESENI}?\\s+hata(?:m|larim)?(?:\\s+(?:yap|cik|ol|var)\\w*)?(?![a-z0-9]))|^${IYELIK_EK_DESENI}?\\s*y(?![a-z0-9])`,
    ),
  },
  {
    tur: 'bos',
    desen: new RegExp(
      `^(?:${SAYI_ARA_EK_DESENI}?${YAKLASIK_SON_DESENI}?${SONUC_BAGLACI_DESENI}(?:\\s+d[ea])?\\s*bos\\w*|(?:${SAYI_ARA_EK_DESENI}|\\s+soru\\w*)?${YAKLASIK_SON_DESENI}?\\s+atla(?:d[iu](?:m|k)?|mis\\w*)(?![a-z0-9]))|^${IYELIK_EK_DESENI}?\\s*b(?![a-z0-9])`,
    ),
  },
  // Sonuçtan sonra denenir: "2'şer yanlış" her derse 2 yanlıştır, üleştirilen toplam değil.
  { tur: 'ulestirme', desen: /^\s*'?\s*(?:ser|sar|er|ar)(?![a-z0-9])/ },
]

const BOLUNMUS_SAYI_DESENI = new RegExp(
  `^(?:\\s+(?:ve\\s+)?|\\s*\\.\\s+)[1-9](?![0-9])${SAYI_ARA_EK_DESENI}?(?:\\s+d[ea])?\\s+dogru\\w*`,
)
const SAHIPSIZ_ON_ETIKET_DESENI = /^[\s,:]*(dogru|yanlis|bos)\s+$/
// "fizik 20 soru xyz yanlış": etiketin önündeki tanınmayan sözcük okunamamış bir sayıdır;
// sonuç sessizce düşmesin diye ders sorulur. Önünde sayı ya da sayılı sonuç olmalı.
const OKUNAMAYAN_SONUC_DESENI =
  /(?<=(?<![a-z0-9])\d+\s+(?:soru\w*|tane\w*|dogru\w*|yanlis\w*|bos\w*)\s+)([a-z]{2,5})\s+(?:dogru|yanlis|bos)(?![a-z0-9])(?!\s+(?:yok|degil|yap(?:ma|ama)|cik(?:ma|ama))\w*)/g
const OKUNAMAYAN_OLMAYAN_SOZLER = new Set([
  'hic', 'cok', 'az', 've', 'ile', 'de', 'da', 'ise', 'ama', 'yani', 'sey', 'ki', 'bir', 'hep', 'tum', 'tam', 'full',
  'daha', 'yok', 'var', 'en', 'hepsi', 'tamam', 'gibi', 'kadar', 'falan', 'ayni', 'sonra', 'once', 'baya', 'epey',
  'biraz', 'fazla', 'kalan', 'geri', 'yine', 'gene', 'ayrica', 'artik', 'zaten', 'bence', 'bunu', 'sunu', 'onu',
])

/** Verilen aralıktaki sayıları, doğru/yanlış/boş etiketlerini ve "hepsi doğru" ifadelerini çıkarır. */
function araliktakiSayilar(kesit: string, aralikBas: number, aralikSon: number): SayiOgesi[] {
  const aralik = kesit.slice(aralikBas, aralikSon)
  const ogeler: SayiOgesi[] = []
  const ekle = (tur: SayiOgesi['tur'], deger: number, bas: number, son: number, toplamEtiketli = false) =>
    ogeler.push({ tur, deger, bas: aralikBas + bas, son: aralikBas + son, toplamEtiketli })

  let atlaSon = -1
  for (const es of aralik.matchAll(/\d+/g)) {
    const nBas = es.index ?? 0
    if (nBas < atlaSon) continue
    const nSon = nBas + es[0].length
    const deger = Number(es[0])
    const sag = aralik.slice(nSon)
    // "20 5 doğru", "30 ve 2 doğru", "30. 2 doğru": dikte "yirmi beş"i bölmüş olabilir
    // ya da 20 soru 5 doğrudur; ikisi de olası. Yanlış/boşta ("fizik 20 2 yanlış")
    // toplam + sonuç okuması yerleşiktir; doğruda bölünmüş sayı daha olasıdır, sorulur.
    const bolunmus = deger >= 10 && deger % 10 === 0 && deger <= 90 ? BOLUNMUS_SAYI_DESENI.exec(sag) : null
    if (bolunmus) {
      ekle('belirsiz-sayi', 0, nBas, nSon + bolunmus[0].length)
      atlaSon = nSon + bolunmus[0].length
      continue
    }
    const etiket = SAYI_SON_ETIKETLERI.map((e) => ({ tur: e.tur, es: e.desen.exec(sag) })).find((x) => x.es)
    // "Türkçe doğru 4 yanlış": dersin hemen ardındaki etiketin sayısı dikteden düşmüş;
    // 4'ü yanlışa yazıp doğruyu 0 saymak uydurma olur.
    const sahipsizOnEtiket = etiket?.es ? SAHIPSIZ_ON_ETIKET_DESENI.exec(aralik.slice(0, nBas)) : null
    if (etiket?.es && sahipsizOnEtiket && sahipsizOnEtiket[1] !== etiket.tur) {
      ekle('belirsiz-sayi', 0, nBas, nSon + etiket.es[0].length)
      continue
    }
    if (etiket?.es) {
      const esSon = nSon + etiket.es[0].length
      const tekHarfParantezSonu =
        aralik[esSon] === ')' && !/(?:dogru|yanlis|bos|hata|atla|ser|sar|er|ar)/.test(etiket.es[0])
      let gecerliEtiket = true
      if (tekHarfParantezSonu) {
        const satirBasi = kesit.lastIndexOf('\n', aralikBas + nBas) + 1
        const once = kesit.slice(satirBasi, aralikBas + nBas)
        gecerliEtiket = (once.match(/\(/g)?.length ?? 0) > (once.match(/\)/g)?.length ?? 0)
      }
      if (gecerliEtiket) {
        ekle(etiket.tur, deger, nBas, esSon)
        continue
      }
    }
    const sol = aralik.slice(0, nBas)
    const soruEki = /^\s+(?:tane(?:\s+d[ea])?|soru\w*)/.exec(sag)
    const tur = /(?:her\s+birinden|ikisi\s+de|ayri\s+ayri)\s+$/.test(sol) ? 'ulestirme' : 'toplam'
    ekle(tur, deger, nBas, nSon + (soruEki ? soruEki[0].length : 0), /(?:^|[^a-z0-9])toplam(?:da)?\s+$/.test(sol))
  }

  for (const es of aralik.matchAll(HEPSI_DOGRU_COKLU_DESENI)) {
    const yer = es.index ?? 0
    ekle('hepsi-dogru', 0, yer, yer + es[0].length)
  }
  for (const es of aralik.matchAll(OKUNAMAYAN_SONUC_DESENI)) {
    if (OKUNAMAYAN_OLMAYAN_SOZLER.has(es[1]!)) continue
    const yer = es.index ?? 0
    ekle('belirsiz-sayi', 0, yer, yer + es[0].length)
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
  if (say('belirsiz-sayi').length > 0) return null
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
  /(?<![a-z0-9])(?:deneme(?:si(?:nde|nden|ni|nin|ne|yle)?|de|den|ye|yi|nin|yle|m(?:de|den|i|e|in)?|miz(?:de|den|i|e|in)?|ler(?:i|de|den)?)?|seviye\s+tespit(?:te|ten|i|e)?(?:\s+sinav\w*)?(?!\s+deneme)|(?<=(?:tyt|ayt|ydt)\s+)prova(?:si(?:na|nda|ndan|ni|nin)?|ya|da|dan|yi)?)(?![a-z0-9])/g
const ACIK_SORU_GECISI_DESENI =
  /(?<![a-z0-9])(?:(?:onun|bunun|deneme|denemenin)\s+(?:disinda|haricinde)|disinda|haricinde|ayrica|bir\s+de|(?:buna\s+)?ek\s+olarak|ustune)(?![a-z0-9])/
const SORU_BELIRTECI_DESENI =
  /(?<![a-z0-9])(?:tane(?![a-z0-9])(?!\s+[a-z0-9]+\s+(?:d[ea]\s+)?(?:dogru|yanlis|bos|net))|soru(?:su|da|dan|lar|lari)?(?![a-z0-9]))/
const SINAV_KISA_ADLARI_DESENI = /(?<![a-z0-9])(?:tyt|ayt|ydt)(?:'?([a-z]+))?(?![a-z0-9])/g

/** Arada sayı veya yüklem olmadan "ve / ile / veya" ile bağlanan dersleri tek grup yapar. */
function dersGruplariniKur(bulgular: DersBulgu<string>[], kesit: string): DersGrubu[] {
  const gruplar: DersGrubu[] = []
  for (let i = 0; i < bulgular.length; i++) {
    const b = bulgular[i]!
    const onceki = gruplar[gruplar.length - 1]
    const ara = onceki ? kesit.slice(onceki.son, b.bas) : ''
    const baglacli = /^[\s,]*(?:ve|ile|veya|arti)\s+$/.test(ara)
    // "matematik 30 + 10 geometri, türkçe 40" gibi önceki ders solundaki sayıyı
    // zaten aldıysa ve virgül yeni tümceyi ayırıyorsa birleştirilmez; "kimya biyoloji 20"
    // gibi sayısız ikili ise belirsiz grup olarak birleşir.
    const oncekiKendiSayisiniAldi =
      onceki !== undefined &&
      ara.includes(',') &&
      i >= 2 &&
      araliktakiSayilar(kesit, bulgular[i - 2]!.son, onceki.bas).filter((s) => s.tur === 'toplam').length >= 2
    // "kimya kitabından çözeltiler 22 soru": aynı dersin adı ve konusu arada yalnız kaynak sözüyle
    // (en çok iki söz, sayısız) ardışıksa tek anılıştır. Ayrı grup olunca öndeki sahipsiz sonuç ("… 14 soru
    // 1 yanlış bir de kimya kitabından çözeltiler 22 soru") birinciye yazılıp ikinciyle toplanıyordu
    // (20. tur, sessiz yanlış veri); tek grupta iki yandaki sayılar çakışır ve sorulur.
    const araSozleri = ara.trim().split(/\s+/).filter(Boolean)
    const ayniDersinKonusu =
      onceki !== undefined &&
      onceki.dersler.every((d) => d === b.hedef) &&
      !/[\d,.;:]/.test(ara) &&
      araSozleri.length <= 2 &&
      araSozleri.length > 0 &&
      // Yalnız kaynak sözü ("kitabından", "fasikülünden", "soru bankasından"); fiil ya da "bütün"
      // ("matematik çözdüm bütün matematikten toplam 6 yanlış") ayrı anılıştır.
      araSozleri.every((k) => /^(?:kitab|kitap|fasikul|foy|odev|kaynag|kaynak|soru|bankas|yayin|konu|unite)\w*$/.test(k))
    if (onceki && ((/^[\s,]*$/.test(ara) && !oncekiKendiSayisiniAldi) || baglacli || ayniDersinKonusu)) {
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
  // sonucudur; toplam neti derslere dağıtmadan deneme kartına taşır. Ekin ayrı
  // yazıldığı "TYT de toplam 78,5 net"te ekle sayı arasına "toplam/genel" girer;
  // dikte küsuratı yazıyla söyler ("78 buçuk", "58 virgül 75").
  // Alan adı iki sözcük olabilir: "ayt eşit ağırlıkta toplam 58 buçuk net" (20. tur).
  if (/^\s*(?:'?\s*[a-z]+|\s+esit\s+agirlik\w*)?(?:\s+(?:toplam\w*|genel(?:de)?))?\s+\d+(?:(?:[.,]|\s*(?:virgul|nokta)\s*)\d+|\s+bucuk)?\s+net\w*(?![a-z0-9])/.test(sag)) return true
  const gecis = denemeKuyrugundaSoruGecisi(sag)
  const adayDilim = sag.slice(0, gecis.denemeUzunluk)
  if (!adayDilim.trim()) return false

  const temizDilim = soruDisiSayilariMaskele(adayDilim)
  const dersler = dersleriTara(temizDilim, SORU_HEDEFLERI, GRUP_ANAHTARLARI, false)
  const ilkDers = dersler[0]
  if (!ilkDers) return false

  const ara = temizDilim.slice(0, ilkDers.bas)
  if (/\d/.test(ara) || SORU_BELIRTECI_DESENI.test(ara) || ACIK_SORU_GECISI_DESENI.test(ara)) return false
  // "TYT sonucum türkçe 33d 5y": sonuç/net/karne sözü sınav adıyla dersin arasına girebilir (17. tur).
  const araKelimeler = ara.match(/[a-z0-9]+/g) ?? []
  if (
    !araKelimeler.every((k) =>
      /^(?:sayisal\w*|esit|agirlik\w*|sozel\w*|yabanci|dil\w*|coz\w*|yap\w*|gir\w*|ol\w*|toplam\w*|bugun|dun|sabah|aksam|gece|okulda|dershanede|kurs\w*|d[ea]|sonuc\w*|netler\w*|karne\w*)$/.test(k),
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

const sablonHedefOnbellegi = new WeakMap<SablonDers[], DersHedefi<SablonDers>[]>()

/** Şablon dersinin arama anahtarlarını üretir; şablonda "Sosyal"/"Fen" adlı tek ders varsa eşler. */
function sablonDersHedefleri(sablonDersleri: SablonDers[]): DersHedefi<SablonDers>[] {
  const hazir = sablonHedefOnbellegi.get(sablonDersleri)
  if (hazir) return hazir

  const turkceVar = sablonDersleri.some((d) => d.id === 'turkce')
  const edebiyatVar = sablonDersleri.some((d) => d.id === 'edebiyat')
  const ikisiBirden = turkceVar && edebiyatVar

  const sonuc = sablonDersleri.map((ders) => {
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
  sablonHedefOnbellegi.set(sablonDersleri, sonuc)
  return sonuc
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
// Olumsuzu ("hepsini boş bırakmadım", "tamamı boş değil", "boş bırakmadım") tersini söyler; 0/0 değildir.
const BOS_TEST_DESENI =
  /(?<![a-z0-9])(?:hic\s+(?:yap|coz|bak|dokun|gir|isaretle)[a-z]*?(?:a|e)?m[ae][a-z]*|(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?|tamamen|komple)\s+bos\w*(?!\s+(?:birak|kal|gec)m[ae]|\s+degil)|bos\s+(?:birak|gec)(?!m[ae])(?:t[iu]m|t[iu]k|t[iu]|misim|mis))(?![a-z0-9])/

/**
 * Yalnız boş sayısı taşıyan parça ("10 boş", "12 boşum var"). Denemede boş
 * kaydedilmediği için dersi söylenmemiş böyle bir parça kullanıcıya sorulmaz.
 */
function yalnizBosMu(metin: string): boolean {
  const ogeler = araliktakiSayilar(metin, 0, metin.length)
  return ogeler.length > 0 && ogeler.every((o) => o.tur === 'bos') && !/(?:dogru|yanlis)/.test(metin)
}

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

/**
 * Sessiz kayıp güvencesi: ders (ya da grup) sonucu okunduktan sonra parçada
 * sonuca bağlanmamış çıplak sayı kaldıysa ("edb 18 doğru 5 yanlış tarh 7 2":
 * tanınmayan bir adın sonucu) o kuyruk düşmez; dersin sonucu kaydedilir, kuyruk
 * sorulur. Döndürülen konum son etiketli sonucun bittiği yerdir. Adet sözlü
 * sayı ("… 40 soruda") ve sıra sayısı ("1. sıradayım") kuyruk sayılmaz; "hepsi
 * doğru" yanındaki çıplak sayıları ("sosyal full 20 0") sonuç zaten denetler.
 */
function sahipsizKuyrukBasi(parca: string): number | null {
  const ogeler = araliktakiSayilar(parca, 0, parca.length)
  if (ogeler.some((o) => o.tur === 'hepsi-dogru')) return null
  let sonEtiketli = -1
  for (let i = 0; i < ogeler.length; i++) if (ogeler[i]!.tur !== 'toplam' && ogeler[i]!.tur !== 'ulestirme') sonEtiketli = i
  if (sonEtiketli < 0) return null
  const kuyrukVar = ogeler
    .slice(sonEtiketli + 1)
    .some(
      (o) =>
        o.tur === 'toplam' &&
        !/(?:soru|tane)/.test(parca.slice(o.bas, o.son)) &&
        !SIRA_SAYISI_ARDI_DESENI.test(parca.slice(o.son)),
    )
  return kuyrukVar ? ogeler[sonEtiketli]!.son : null
}
const SIRA_SAYISI_ARDI_DESENI = /^(?:\s*\.(?!\d)|'?(?:inci|nci|unci|uncu|ncu)(?![a-z0-9]))/
/** "bir dahakine": yazıyla tek "bir" sayı değil belirteçtir; kuyrukta rakam ya da başka sayı sözü aranır. */
const KUYRUK_SAYISI_DESENI = /\d|(?<![a-zçğıöşü])(?:iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz)(?![a-zçğıöşü])/i

// Matematik/Türkçe/Felsefe/YDT testinin alt bölümleri: ayrı söylenen iki bölüm aynı derse toplanır.
const ALT_BOLUM_DESENI =
  /^(?:geometri|geo|problem|paragraf|dil\s*bilgi|psikoloji|sosyoloji|mantik|kelime|gramer|grammar|vocabulary|okuma|reading|cloze|ceviri|diyalog|cumle\s*tamamla|diger)/
/**
 * Alt bölüm adının yanlış duyulan/yazılan biçimleri (`jeometri`, `proplem`; ad tablosu
 * `YANLIS_DUYULAN_ADLAR`) bölüm anahtarında doğru adıyla aynı sayılır; yoksa "matematik
 * 20 doğru … jeometri 8 doğru" iki ayrı bölüm değil aynı bölümün çakışan iki sonucu sanılır.
 */
function altBolumAnahtariBul(etiket: string): string {
  const duz = etiket
    .replace(/^(?:jeometri|geometrik|geomatri|geometi)/, 'geometri')
    .replace(/^(?:proplem|problen)/, 'problem')
  const es = ALT_BOLUM_DESENI.exec(duz)
  return es ? es[0].replace(/\s+/g, '').replace(/^geometri$/, 'geo') : 'ana'
}
/** Tek dersli YDT şablonunda ders adı yerine söylenen bölüm adları ("kelime 3 yanlış gramer 2 yanlış"). */
// "okumaktan yoruldum": mastar "okumak" bölüm adı değildir (15. tur).
const YDT_BOLUM_DESENI =
  /(?<![a-z0-9])(?:kelime(?:\s+bilgi\w*)?|gramer|grammar|vocabulary|okuma(?!k)\w*|reading|cloze|ceviri|diyalog|cumle\s+tamamla\w*|diger\s+(?:bolum|kisim)\w*)(?:\s*'?\s*(?:de|da|te|ta))?(?:\s+kism\w*)?(?![a-z0-9])/g

/**
 * Deneme ders sonucu. `bos` kaydedilmez; yalnız soru sayısı denetimine girer
 * (d + y + b dersin soru sayısını aşıyorsa sonuç imkânsızdır → `fazlaSoru`).
 */
type DenemeSayilari = { dogru: number; yanlis: number; bos: number }

/**
 * "40ta 40", "40ta 37 3 yanlış", "12de 11" kalıbında baştaki "M'de" soru sayısını
 * ayırır ve hemen ardındaki çıplak K sayısını doğruya çevirir. K > M ise null.
 */
function nDeNDonustur(parca: string, ogeler: SayiOgesi[]): { ogeler: SayiOgesi[]; ustSinir: number | null } | null {
  const guncel = [...ogeler]
  let ustSinir: number | null = null
  for (let i = 0; i + 1 < guncel.length; i++) {
    const m = guncel[i]!
    const k = guncel[i + 1]!
    if (m.tur !== 'toplam') continue
    if (!/^\s*'?\s*(?:de|da|te|ta)\s+$/.test(parca.slice(m.son, k.bas))) continue
    if (m.deger <= 0 || k.deger < 0 || k.deger > m.deger) return null
    ustSinir = m.deger
    if (k.tur === 'toplam') {
      guncel[i + 1] = { ...k, tur: 'dogru' }
    } else if (k.tur !== 'dogru' && k.tur !== 'yanlis' && k.tur !== 'bos') {
      return null
    }
    guncel.splice(i, 1)
    i--
  }
  return { ogeler: guncel, ustSinir }
}

/** Deneme ders parçasından doğru/yanlış çıkarır; tek ve belirsiz sayılarda uydurmayıp `null` döner. */
function denemeSayilariCoz(hamParca: string, soruSayisi: number, esnekSinir = false): DenemeSayilari | null {
  const parca = denemeParcasiniDuzenle(hamParca)
  const hamOgeler = araliktakiSayilar(parca, 0, parca.length)
  if (hamOgeler.some((o) => o.tur === 'ulestirme')) return null
  const donusum = nDeNDonustur(parca, hamOgeler)
  if (!donusum) return null
  const ayrilan = etiketleriAyir(donusum.ogeler)
  if (!ayrilan) return null

  let { d, y, b } = ayrilan
  const { kalan, hepsiDogru, toplamlar: yalinar } = ayrilan
  if (kalan !== undefined) {
    if ((kalan === 'dogru' && d !== null) || (kalan === 'yanlis' && y !== null) || (kalan === 'bos' && b !== null)) return null
    const kalanSayi = soruSayisi - (d ?? 0) - (y ?? 0) - (b ?? 0)
    if (kalanSayi < 0) {
      if (!(esnekSinir && kalan === 'bos')) return null
    } else {
      if (kalan === 'dogru') d = kalanSayi
      if (kalan === 'yanlis') y = kalanSayi
      if (kalan === 'bos') b = kalanSayi
    }
  }
  const bos = b ?? 0
  if (hepsiDogru) {
    if ((d !== null && d !== soruSayisi) || yalinar.some((o) => o.deger !== soruSayisi && o.deger !== 0)) return null
    return { dogru: soruSayisi, yanlis: 0, bos }
  }
  if (donusum.ustSinir !== null && (d ?? 0) + (y ?? 0) + bos > donusum.ustSinir && (d ?? 0) + (y ?? 0) + bos <= soruSayisi) {
    return null
  }

  // Boş yalnız söylenen sonucu taşır: d + y + b'nin soru sayısına eşit olması
  // beklenmez (öğrenci boşu yuvarlak ya da kısmen söyler) ve eksik doğru/yanlışı
  // tamamlamak için kullanılmaz. "20 doğru 2 boş" 20/0'dır; 18 yanlış uydurulmaz.
  if (d !== null && y !== null) {
    // "türkçe 30 doğru 34 5 yanlış": doğru ile yanlışın arasında kalan etiketsiz sayı
    // (testin soru sayısı ya da d + y + b değilse) ikinci bir doğru/düzeltme olabilir;
    // yutulursa 30/5 sessizce yazılıyordu. Hangisi olduğu bilinmez, sorulur. Dizinin
    // dışındaki sayılar ("deneme 2:", "1. sıradayım") kuyruk/tuzak kurallarına kalır.
    const sonucBaslari = donusum.ogeler.filter((o) => o.tur === 'dogru' || o.tur === 'yanlis').map((o) => o.bas)
    const diziBas = Math.min(...sonucBaslari)
    const diziSon = Math.max(...sonucBaslari)
    const sahipsiz = yalinar.filter(
      (o) =>
        o.bas > diziBas &&
        o.bas < diziSon &&
        !o.toplamEtiketli &&
        o.deger !== 0 &&
        o.deger !== soruSayisi &&
        o.deger !== d + y + bos &&
        !/^\s*'?\s*[a-z]{0,4}\s*(?:soru|tane|test)/.test(parca.slice(o.son)),
    )
    if (sahipsiz.length > 0) return null
    return { dogru: d, yanlis: y, bos }
  }
  // Denemede yalnız doğru söylendiyse yanlış, yalnız yanlış söylendiyse doğru
  // sıfırdır; yanına çıplak sayı eklenmişse hangisi olduğu belirsiz kalır.
  if (yalinar.length === 0 && d !== null && y === null) return { dogru: d, yanlis: 0, bos }
  if (yalinar.length === 0 && y !== null && d === null) return { dogru: 0, yanlis: y, bos }
  if (d === soruSayisi) return { dogru: d, yanlis: 0, bos }
  if (y === soruSayisi) return { dogru: 0, yanlis: y, bos }
  // Testin tamamı boş ("matematik 40 boş") 0/0'dır; daha az boş tek başına sonuç değildir.
  if (yalinar.length === 0 && d === null && y === null && b === soruSayisi) return { dogru: 0, yanlis: 0, bos }
  if (d !== null || y !== null || b !== null) return null

  if (yalinar.length === 2) return { dogru: yalinar[0]!.deger, yanlis: yalinar[1]!.deger, bos: 0 }
  if (yalinar.length === 3 && yalinar[0]!.deger + yalinar[1]!.deger + yalinar[2]!.deger === soruSayisi) {
    return { dogru: yalinar[0]!.deger, yanlis: yalinar[1]!.deger, bos: yalinar[2]!.deger }
  }
  return null
}

/** Sonuçların ders isminden önce söylendiği "20 doğru Türkçe yaptım" kalıbını ayırt eder. */
function sonucDersinOnundeMi(metin: string): boolean {
  // Olumsuz ya da gelecek zamanlı yüklem ("kimya yapmadım") öndeki sonucu almaz; o ders hiç yapılmamıştır.
  const yuklem = /^\s*((?:yap|coz|bitir)\w*)/.exec(metin)
  return yuklem !== null && !KAYITSIZ_YUKLEM_DESENI.test(yuklem[1]!)
}

/** "10 tane Türkçe doğrusu yaptım" sonucunun ders adını ortada taşıdığını ayırt eder. */
function dersArasindaSonucMu(metin: string): boolean {
  return /^\s*(?:dogru|yanlis|bos)\w*\s+(?:yap|coz|bitir)\w*/.test(metin)
}

/** Toplu grupta yalnız doğru veya yanlış söylense de öteki değer sıfırdır; net asla sonuç sayılmaz. */
function topluSonuclariCoz(parca: string, soruSayisi: number, esnekSinir = false): DenemeSayilari | null {
  const tam = denemeSayilariCoz(parca, soruSayisi, esnekSinir)
  if (tam) return tam
  const ayrilan = etiketleriAyir(araliktakiSayilar(parca, 0, parca.length))
  if (!ayrilan || ayrilan.toplamlar.length > 0 || ayrilan.b !== null || ayrilan.kalan !== undefined || ayrilan.hepsiDogru) return null
  if (ayrilan.d !== null && ayrilan.y === null && ayrilan.d <= soruSayisi) return { dogru: ayrilan.d, yanlis: 0, bos: 0 }
  if (ayrilan.y !== null && ayrilan.d === null && ayrilan.y <= soruSayisi) return { dogru: 0, yanlis: ayrilan.y, bos: 0 }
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
    `\\d+${SAYI_ARA_EK_DESENI}?(?:\\s+d[ea])?(?:\\s+(?:dogru|yanlis|bos)\\w*)?(?:\\s+var)?|(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?|full|ful)(?:\\s+d[ea])?(?:\\s+(?:dogru|yanlis|bos)\\w*)?|fulle\\w*|yanlis\\w*\\s+yok|yanlissiz|(?:(?:geri\\s+)?kalan(?:i|lari)?|gerisi(?:ni)?)\\s+(?:ise\\s+|d[ea]\\s+)?(?:dogru|yanlis|bos)\\w*`,
    'g',
  )
  const son = [...parca.matchAll(desen)].pop()
  return son?.index !== undefined ? son.index + son[0].length : parca.length
}

// Ders adı ile ardındaki net arasında kalabilecek sözler: bağlaç ve boş sayısı.
const DERS_NETI_ARASI_DESENI = new RegExp(
  `^[\\s,]*(?:\\d+${SAYI_ARA_EK_DESENI}?\\s*bos\\w*(?:\\s+(?:var|birak\\w*|gec\\w*|kaldi))?[\\s,]*)?(?:(?:'?(?:d[ea]n?|t[ea]n?)|ise|sadece)\\s+)?$`,
)
const NET_ONCESI_FIIL_DESENI = /^\s*(?:(?:cikti|geldi|yaptim|yaptik|oldu|var|aldim|kaldi|etti|getirdi|d[ea]|ise)\s+)*$/

// Kıyas, ortalama ve hedef belirteçleri: bu denemenin sonucu değildir.
const KIYAS_ONEK_DESENI =
  /(?<![a-z0-9])(?:gecen(?:\s+(?:hafta|ay|gun|sefer|deneme\w*|tyt\w*|ayt\w*|ydt\w*|sozel\w*|sayisal\w*|esit\s+agirlik\w*|okul\w*))?|onceki(?:\s+(?:deneme\w*|hafta|ay|sefer|tyt\w*|ayt\w*|ydt\w*))?|evvelki|eski|ortalama\w*|hedef\w*)(?![a-z0-9])/
const KIYAS_SIFIRLAMA_DESENI =
  /(?<![a-z0-9])(?:bu\s+(?:deneme\w*|sefer|tyt\w*|ayt\w*|ydt\w*|sinav\w*)|bunda|simdi|bugun|ama|fakat|lakin|ancak|benimki\w*|bense|bende|benim|ben)(?![a-z0-9])|[,;.\n]/
const KIYAS_SIFIRLAMA_COKLU_DESENI = new RegExp(KIYAS_SIFIRLAMA_DESENI.source, 'g')
const KIYAS_ARD_DESENI =
  /^\s*(?:fazla|eksik|az|artt\w*|artir\w*|yuksel\w*|dus\w*|azald\w*|fark\w*|fazlasi|eksigi)(?![a-z0-9])/
// Sayı yarıdan bölünmez: "62,5 netti"de geri izleme "62"yi alıp ",5 netti"yi toplam net 5 diye
// bırakıyordu (19. tur); `(?![.,]?\d)` sayının tamamını şart koşar.
const KIYAS_SKOR_DESENI =
  /(?<![a-z0-9])(?:gecen\s+(?:hafta|ay|gun|sefer|deneme\w*|tyt\w*|ayt\w*|ydt\w*)|onceki(?:\s+(?:deneme\w*|hafta|ay|sefer|tyt\w*|ayt\w*|ydt\w*))?|ortalama\w*|hedef\w*)(?:\s+(?:deneme\w*|sinav\w*|hafta|tyt\w*|ayt\w*|ydt\w*|d[ea]))*\s+(\d+(?:[.,]\d+)?)(?![.,]?\d)(?!\s*(?:\.|inci|nci|uncu|ncu|net|dogru|yanlis|bos|soru|tane|d(?![a-z])|y(?![a-z])|b(?![a-z])))\s*(?:(?:ydi|idi|du|tu|ti|di|yap\w*|cik\w*|gel\w*|al\w*|ol\w*|et\w*|bekl\w*)(?![a-z0-9]))?(?![a-z0-9])/g
// "sıralamam 50 bin geliyo", "sıralama 35 bin falan": YKS sıralaması ders/deneme sonucu değildir.
const SIRALAMA_DESENI =
  /(?<![a-z0-9])(?:siralama\w*(?:\s*[:=])?(?:\s+(?:tahmini|yaklasik|ortalama|en\s+az|en\s+fazla|falan|icin|olarak))*\s+\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?(?:\s*(?:bin|milyon|k))?(?![a-z0-9])|\d+(?:[.,]\d+)?\s*(?:bin|milyon)(?:\s+(?:falan|civari|kadar|gel\w*|bekl\w*|ol\w*|siralama\w*))+(?![a-z0-9]))/g

const LISTE_BASLIK_DESENI =
  /(?<![a-z0-9])(dogru|yanlis|bos)(?:lar(?:im|imiz|i)?|im|um)?(?:\s+sayilar(?:im|imiz|i)?)?(?![a-z0-9])\s*:?\s*/g
const HEPSI_DOGRU_SAYISI_DESENI = /(?<![a-z0-9])(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)\s+dogru\s+sayisi(?![a-z0-9])/g
const IPTAL_SONU_DESENI =
  /(?<![a-z0-9])(?:degil|pardon|hayir|yok\s+yok|yanlis\s+soyledim|yanlis\s+dedim|karistirdim)(?:\s+(?:ya|yani|dur|olsun))?[\s,;.-]*$/
const SAYISIZ_SILINEN_SOZ_DESENI =
  /^(?:[a-z]+(?:m[ae]d[iu](?:m|k|n|niz)?|[ae]m[ae]d[iu](?:m|k|n)?|m[ae]yece\w*|m[ae]yaca\w*|[ae]c[ae]k\w*|[ae]c[ae]g\w*|[ae]c[ae]m)|yok|degil|pardon|hayir|hic)$/

type NetOgesi = { bas: number; son: number; deger: number; toplamSozu: boolean; kiyasMi: boolean }

type TabloHedefi =
  | { tur: 'ders'; ders: SablonDers; bas: number; son: number; etiket: string }
  | { tur: 'grup'; grup: TopluGrup; uyeler: SablonDers[]; soruSayisi: number; bas: number; son: number; etiket: string }
  | { tur: 'belirsiz'; bas: number; son: number; etiket: string; yokMu: boolean }

/**
 * Bir net ifadesinin önceki deneme, hedef, ortalama ya da net farkı olup olmadığını
 * belirler; bunlar güncel denemenin sonucu olarak kaydedilmez.
 */
function netKiyasMi(hamDenemeMetni: string, net: { bas: number; son: number }, oncekiNetSon: number): boolean {
  if (/net(?:ten|tan)(?![a-z0-9])/.test(hamDenemeMetni.slice(net.bas, net.son))) return true
  if (KIYAS_ARD_DESENI.test(hamDenemeMetni.slice(net.son))) return true
  const on = hamDenemeMetni.slice(oncekiNetSon, net.bas)
  let baslangic = 0
  for (const es of on.matchAll(KIYAS_SIFIRLAMA_COKLU_DESENI)) {
    baslangic = (es.index ?? 0) + es[0].length
  }
  return KIYAS_ONEK_DESENI.test(on.slice(baslangic))
}

/**
 * "tarih 2nin hepsi doğru" gibi değil de "1. tarih … 2. tarih …" diye noktalı
 * sıra sayısıyla söylenen AYT derslerini tek teste bağlar.
 */
function numaraliAdlariNoktaIleTamamla(
  bulgular: DersBulgu<SablonDers>[],
  temizMetin: string,
  sablonDersleri: SablonDers[],
  denemedeYok: Set<string>,
  kipliDeneme: boolean,
): DersBulgu<SablonDers>[] {
  return bulgular.map((bulgu, idx) => {
    const adMetin = temizMetin.slice(bulgu.bas, bulgu.son)
    const kok = /^(tarih|tar|cografya|cog)(?![a-z0-9])/.exec(adMetin)?.[1]
    if (!kok) return bulgu
    const oncekiSon = idx === 0 ? 0 : bulgular[idx - 1]!.son
    const on = temizMetin.slice(oncekiSon, bulgu.bas)
    const es = /(?<![a-z0-9])([12])\.\s*$/.exec(on)
    if (!es || es.index === undefined) return bulgu
    const no = es[1]!
    const temel = kok.startsWith('tar') ? 'tarih' : 'cografya'
    if (!sablonDersleri.some((d) => d.id === `${temel}1` || d.id === `${temel}2`)) return bulgu
    const hedefId = `${temel}${no}`
    const hedef = sablonDersleri.find((d) => d.id === hedefId) ?? null
    if (!hedef && kipliDeneme) {
      denemedeYok.add(`${temel === 'tarih' ? 'Tarih' : 'Coğrafya'}-${no}`)
    }
    return { hedef, bas: oncekiSon + es.index, son: bulgu.son }
  })
}

/** Sayısız bir adın başlıktan/negasyondan/boş kesilmeden dolayı sessizce atlanıp atlanmayacağını belirler. */
function sessizSayisizAdMi(parca: string, baskaAdVar: boolean): boolean {
  if (/^[\s,:;.-]*(?:ve|ile|d[ea])?\s*$/.test(parca)) return true
  if (!baskaAdVar && /^[\s,:;.-]*$/.test(parca)) return true
  const sozler = parca.match(/[a-z0-9]+/g) ?? []
  if (sozler.some((soz) => SAYISIZ_SILINEN_SOZ_DESENI.test(soz))) return true
  if (/(?<![a-z0-9])bos\s+(?:birak|gec|kal)m[ae]/.test(parca)) return true
  return false
}

/**
 * Sütunlu/etiketli tabloları ("türkçe mat \n doğru 32 24 \n yanlış 5 9") ve
 * "önce doğrular sonra yanlışlar" listelerini çözüp işlenen hedeflerin `bas`
 * dizinlerini döndürür.
 */
function tabloVeListeleriCoz(
  temizMetin: string,
  hedefler: TabloHedefi[],
  bolumBas: number,
  hazir: HazirMetin,
  kipliDeneme: boolean,
  sablonTur: SablonTuru,
  kayitEkle: (hedef: SablonDers | null, cozulen: DenemeSayilari | null, hamParca: string, etiket?: string) => void,
  toplu: Map<TopluGrup, SesliTopluSonuc>,
  anlasilmayan: Set<string>,
): { islenenBaslar: Set<number>; onBolgeKullanildi: boolean } {
  const islenenBaslar = new Set<number>()
  let onBolgeKullanildi = false
  if (hedefler.length === 0) return { islenenBaslar, onBolgeKullanildi }

  // 1) "Önce doğrular sonra yanlışlar" listesi
  const basliklar: { tur: SonucEtiketi; bas: number; son: number; cogulMu: boolean }[] = []
  for (const es of temizMetin.matchAll(LISTE_BASLIK_DESENI)) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    const once = temizMetin.slice(0, bas)
    const cogulMu = /(?:lar|sayilar)/.test(es[0])
    const ikiNokta = es[0].includes(':')
    if (/(?:hepsi|tamami|tumu)\s+$/.test(once)) continue
    if (basliklar.length === 0 ? !cogulMu && /\d\s*$/.test(once) : !cogulMu && !ikiNokta) continue
    if (!hedefler.some((h) => h.bas === son)) continue
    basliklar.push({ tur: es[1] as SonucEtiketi, bas, son, cogulMu })
  }

  if (basliklar.length >= 2 || (basliklar.length === 1 && basliklar[0]!.cogulMu)) {
    type BolumOgesi = { hedef: TabloHedefi; tur: SonucEtiketi; deger: number; hamParca: string }
    const toplananlar: BolumOgesi[] = []
    let hepsiGecerli = true
    const adayBaslar = new Set<number>()

    for (let bIdx = 0; bIdx < basliklar.length; bIdx++) {
      const baslik = basliklar[bIdx]!
      const bolumSon = basliklar[bIdx + 1]?.bas ?? temizMetin.length
      const ogeler = hedefler.filter((h) => h.bas >= baslik.son && h.son <= bolumSon)
      if (ogeler.length === 0) {
        hepsiGecerli = false
        break
      }
      for (let i = 0; i < ogeler.length; i++) {
        const h = ogeler[i]!
        const aralikSon = ogeler[i + 1]?.bas ?? bolumSon
        const ara = temizMetin.slice(h.son, aralikSon)
        if (/(?<![a-z0-9])(?:dogru|yanlis|bos)\w*(?![a-z0-9])/.test(ara)) {
          hepsiGecerli = false
          break
        }
        const sayiEs = /^[\s,:;-]*(\d+)(?![a-z0-9])/.exec(ara)
        if (!sayiEs || /\d/.test(ara.slice(sayiEs[0].length))) {
          hepsiGecerli = false
          break
        }
        const hamParca = hazir.hamKesit(bolumBas + h.bas, bolumBas + h.son + sayiEs[0].length)
        toplananlar.push({ hedef: h, tur: baslik.tur, deger: Number(sayiEs[1]), hamParca })
        adayBaslar.add(h.bas)
      }
      if (!hepsiGecerli) break
    }

    if (hepsiGecerli && toplananlar.length >= 2 && (basliklar.length >= 2 || toplananlar.length >= 2)) {
      type Birikim = { hedef: TabloHedefi; dogru?: number; yanlis?: number; bos?: number; hamlar: string[]; cakisti: boolean }
      const harita = new Map<string, Birikim>()
      const altAnahtar = altBolumAnahtariBul
      for (const o of toplananlar) {
        const anahtar =
          o.hedef.tur === 'ders'
            ? `ders:${o.hedef.ders.id}:${altAnahtar(o.hedef.etiket)}`
            : o.hedef.tur === 'grup'
              ? `grup:${o.hedef.grup}`
              : `belirsiz:${o.hedef.bas}`
        const mevcut = harita.get(anahtar) ?? { hedef: o.hedef, hamlar: [], cakisti: false }
        if (mevcut[o.tur] !== undefined) mevcut.cakisti = true
        mevcut[o.tur] = o.deger
        mevcut.hamlar.push(o.hamParca)
        harita.set(anahtar, mevcut)
      }
      for (const b of harita.values()) {
        const birlesikHam = b.hamlar[0] ?? ''
        if (b.cakisti) {
          for (const h of b.hamlar) if (h) anlasilmayan.add(h)
          continue
        }
        if (b.hedef.tur === 'ders') {
          kayitEkle(b.hedef.ders, { dogru: b.dogru ?? 0, yanlis: b.yanlis ?? 0, bos: b.bos ?? 0 }, birlesikHam, b.hedef.etiket)
        } else if (b.hedef.tur === 'grup') {
          const d = b.dogru ?? 0
          const y = b.yanlis ?? 0
          const bos = b.bos ?? 0
          if (b.hedef.uyeler.length < 2) {
            if (birlesikHam && !kipliDeneme) anlasilmayan.add(birlesikHam)
          } else if (d + y + bos > b.hedef.soruSayisi && sablonTur !== 'okul') {
            if (birlesikHam) anlasilmayan.add(birlesikHam)
          } else {
            toplu.set(b.hedef.grup, { grup: b.hedef.grup, dogru: d, yanlis: y })
          }
        } else if (!b.hedef.yokMu && birlesikHam) {
          anlasilmayan.add(birlesikHam)
        }
      }
      for (const bas of adayBaslar) islenenBaslar.add(bas)
      if (basliklar[0]!.bas <= hedefler[0]!.bas) onBolgeKullanildi = true
    }
  }

  // 2) Sütunlu / etiketli tablo ("türkçe mat \n doğru 32 24 \n yanlış 5 9")
  for (let i = 0; i < hedefler.length; ) {
    if (islenenBaslar.has(hedefler[i]!.bas)) {
      i++
      continue
    }
    let j = i
    while (
      j + 1 < hedefler.length &&
      !islenenBaslar.has(hedefler[j + 1]!.bas) &&
      /^[\s,|/;-]*(?:ve|ile)?\s*$/.test(temizMetin.slice(hedefler[j]!.son, hedefler[j + 1]!.bas))
    ) {
      j++
    }
    const k = j - i + 1
    if (k < 2) {
      i = j + 1
      continue
    }
    const grup = hedefler.slice(i, j + 1)
    const kuyrukSon = hedefler[j + 1]?.bas ?? temizMetin.length
    const kuyruk = temizMetin.slice(grup[k - 1]!.son, kuyrukSon)
    const tokenlar: ({ tur: 'etiket'; etiket: SonucEtiketi; bas: number; son: number } | { tur: 'sayi'; deger: number; bas: number; son: number })[] = []
    let gecersiz = false
    for (const es of kuyruk.matchAll(/\d+|[a-z]+/g)) {
      const s = es[0]
      const bas = es.index ?? 0
      const son = bas + s.length
      if (/^\d+$/.test(s)) {
        tokenlar.push({ tur: 'sayi', deger: Number(s), bas, son })
      } else if (/^(?:dogru|yanlis|bos)[a-z]*$/.test(s)) {
        const etiket = s.startsWith('dogru') ? 'dogru' : s.startsWith('yanlis') ? 'yanlis' : 'bos'
        tokenlar.push({ tur: 'etiket', etiket, bas, son })
      } else {
        gecersiz = true
        break
      }
    }
    const satirBoyu = k + 1
    const satirSayisi = tokenlar.length / satirBoyu
    if (gecersiz || tokenlar.length === 0 || tokenlar.length % satirBoyu !== 0 || satirSayisi > 3) {
      i = j + 1
      continue
    }

    const satirlar = new Map<SonucEtiketi, number[]>()
    let satirlarGecerli = true
    for (let r = 0; r < satirSayisi; r++) {
      const parca = tokenlar.slice(r * satirBoyu, (r + 1) * satirBoyu)
      const etiketIndeks = parca.findIndex((t) => t.tur === 'etiket')
      const etiketSayisi = parca.filter((t) => t.tur === 'etiket').length
      if (etiketSayisi !== 1 || (etiketIndeks !== 0 && etiketIndeks !== 1 && etiketIndeks !== k)) {
        satirlarGecerli = false
        break
      }
      const etiketToken = parca[etiketIndeks]! as { tur: 'etiket'; etiket: SonucEtiketi }
      if (satirlar.has(etiketToken.etiket)) {
        satirlarGecerli = false
        break
      }
      const sayilar = parca.filter((t): t is { tur: 'sayi'; deger: number; bas: number; son: number } => t.tur === 'sayi').map((t) => t.deger)
      satirlar.set(etiketToken.etiket, sayilar)
    }

    if (satirlarGecerli && (satirlar.has('dogru') || satirlar.has('yanlis'))) {
      for (let m = 0; m < k; m++) {
        const h = grup[m]!
        const d = satirlar.get('dogru')?.[m] ?? 0
        const y = satirlar.get('yanlis')?.[m] ?? 0
        const bos = satirlar.get('bos')?.[m] ?? 0
        const hamParca = hazir.hamKesit(bolumBas + h.bas, bolumBas + h.son)
        if (h.tur === 'ders') {
          kayitEkle(h.ders, { dogru: d, yanlis: y, bos }, hamParca, h.etiket)
        } else if (h.tur === 'grup') {
          if (h.uyeler.length < 2) {
            if (hamParca && !kipliDeneme) anlasilmayan.add(hamParca)
          } else if (d + y + bos > h.soruSayisi && sablonTur !== 'okul') {
            if (hamParca) anlasilmayan.add(hamParca)
          } else {
            toplu.set(h.grup, { grup: h.grup, dogru: d, yanlis: y })
          }
        } else if (!h.yokMu && hamParca) {
          anlasilmayan.add(hamParca)
        }
        islenenBaslar.add(h.bas)
      }
    }
    i = j + 1
  }

  return { islenenBaslar, onBolgeKullanildi }
}

const TOPLAM_SATIRI_BASI_DESENI = /(?<![a-z0-9])(?:genel\s+)?toplam(?:da|i|im)?\s*:?\s+(?=\d)/g
/** Toplam satırının parçası: sayı ve onu izleyen etiket ("59 doğru", "80 soruda") ya da önden "net". */
const TOPLAM_SATIRI_OGESI_DESENI =
  /^\s*(?:(net\w*)\s*:?\s*)?(\d+(?:[.,]\d+)?)(?:\s*(?:'?\s*(?:de|da|te|ta))?\s+(?:(dogru|yanlis|bos|soru)\w*|(net)\w*(?!\s*:?\s*\d)))?(?![a-z0-9])/

type ToplamSatiri = { dogru?: number; yanlis?: number; adaylar?: { dogru: number; yanlis: number }[]; net?: number; ham: string }

/**
 * Çok dersli denemede "toplam 93 18 9 net 88,5", "toplam 80 soruda 59 doğru" gibi
 * toplam satırını okur. Satır ders kaydı değildir: konumu döner ki ders parçalarından
 * maskelensin; doğru/yanlış sonda ders toplamlarıyla karşılaştırılır. Yalnız net
 * ("toplam 85 net") ya da yalnız boş taşıyan satır mevcut net kuralına bırakılır.
 */
function toplamSatiriOku(metin: string, bas: number): { son: number; satir: Omit<ToplamSatiri, 'ham'> } | null {
  let imlec = bas
  const etiketli: Partial<Record<'dogru' | 'yanlis' | 'bos' | 'soru', number>> = {}
  const ciplak: number[] = []
  let net: number | undefined
  for (;;) {
    const es = TOPLAM_SATIRI_OGESI_DESENI.exec(metin.slice(imlec))
    if (!es) break
    const deger = Number(es[2]!.replace(',', '.'))
    const etiket = es[1] || es[4] ? 'net' : (es[3] as 'dogru' | 'yanlis' | 'bos' | 'soru' | undefined)
    if (etiket === 'net') {
      if (net !== undefined) return null
      net = deger
    } else if (/[.,]/.test(es[2]!)) {
      return null
    } else if (etiket) {
      if (etiketli[etiket] !== undefined) return null
      etiketli[etiket] = deger
    } else {
      ciplak.push(deger)
    }
    imlec += es[0].length
  }
  const etiketliSonuc = etiketli.dogru !== undefined || etiketli.yanlis !== undefined
  if (etiketliSonuc && ciplak.length > 0) return null
  if (etiketliSonuc) return { son: imlec, satir: { dogru: etiketli.dogru, yanlis: etiketli.yanlis, net } }
  // Çıplak sayılar: D Y, D Y B ya da S D Y (hangisi olduğu ders toplamlarıyla seçilir), S D Y B.
  if (ciplak.length === 2) return { son: imlec, satir: { dogru: ciplak[0], yanlis: ciplak[1], net } }
  if (ciplak.length === 3) {
    const [a, b, c] = ciplak as [number, number, number]
    return { son: imlec, satir: { adaylar: [{ dogru: a, yanlis: b }, { dogru: b, yanlis: c }], net } }
  }
  if (ciplak.length === 4 && ciplak[0] === ciplak[1]! + ciplak[2]! + ciplak[3]!) {
    return { son: imlec, satir: { dogru: ciplak[1], yanlis: ciplak[2], net } }
  }
  return null
}

const KIRILIM_BASI_DESENI = /(?<![a-z0-9])(?:bunun|bunlarin|bundan|bunlardan|icinden)(?:\s+icinde)?(?![a-z0-9])|\(/g
const KIRILIM_VAR_DESENI = new RegExp(KIRILIM_BASI_DESENI.source)
/** Kırılım sözü ile alt bölüm adı arasında kalabilecekler: ekli sayı ve sonuç etiketi ("5 doğrusu", "30u"). */
const KIRILIM_ARASI_DESENI = /^(?:\s*\d+\s*'?\s*[a-z]{0,4}(?:\s+(?:dogru|yanlis|bos|net)\w*)?)*\s*$/
const KIRILIM_SONUCU_DESENI = /(\d+)\s*'?\s*[a-z]{0,4}\s+(dogru|yanlis|bos)\w*/g

/**
 * Bir sonucun alt kırılımı ("matematik 22 doğru 6 yanlış bunun 5 doğrusu geometriden",
 * "fen 21 doğru 7 yanlış bunun 6 doğrusu fizik", "türkçe 33 doğru 4 yanlış (paragraf 20/2)")
 * zaten o sonucun içindedir: alt bölüm aynı dersin, alt ders aynı grubun parçasıysa ve
 * sayıları sonucu aşmıyorsa sessizce maskelenir. Kırılım bir ders sonucuna değil de
 * toplam nete bağlıysa ("toplam netim 64 bunun 30u türkçeden") ya da tutmuyorsa sorulur;
 * ayrı ders sonucu olarak asla yazılmaz.
 */
function kirilimlariAyikla(
  metin: string,
  hedefler: DersHedefi<SablonDers>[],
  yedekSinirlar: readonly AnahtarTanimi[],
): { metin: string; sorulacaklar: { bas: number; son: number }[] } {
  if (!KIRILIM_VAR_DESENI.test(metin)) return { metin, sorulacaklar: [] }
  type Ad = { ders: SablonDers | null; grup: TopluGrup | null; bas: number; son: number }
  const adlar: Ad[] = [
    ...dersleriTara(metin, hedefler, yedekSinirlar).map((b) => ({ ders: b.hedef, grup: null, bas: b.bas, son: b.son })),
    ...topluGrupBulgulari(metin).map((g) => ({ ders: null, grup: g.grup, bas: g.bas, son: g.son })),
  ].sort((a, b) => a.bas - b.bas || b.son - a.son)
  const sorulacaklar: { bas: number; son: number }[] = []
  let sonuc = metin
  for (const es of metin.matchAll(KIRILIM_BASI_DESENI)) {
    const bas = es.index ?? 0
    const parantez = es[0] === '('
    const icBas = bas + es[0].length
    let ad: Ad | undefined
    let son: number
    if (parantez) {
      const kapanis = metin.indexOf(')', icBas)
      if (kapanis === -1) continue
      ad = adlar.find((a) => a.bas >= icBas && a.son <= kapanis)
      if (!ad || !/^\s*$/.test(metin.slice(icBas, ad.bas)) || !sonucIzVarMi(metin.slice(ad.son, kapanis))) continue
      son = kapanis + 1
    } else {
      ad = adlar.find((a) => a.bas >= icBas)
      if (!ad || !KIRILIM_ARASI_DESENI.test(metin.slice(icBas, ad.bas)) || !/\d/.test(metin.slice(icBas, ad.bas))) continue
      son = ad.son
    }
    const ust = [...adlar].reverse().find((a) => a.son <= bas)
    const ustParca = ust ? metin.slice(ust.son, bas) : ''
    const altMi =
      ust !== undefined &&
      ad.ders !== null &&
      ((ust.ders !== null && ust.ders.id === ad.ders.id) || (ust.grup !== null && dersinGrubu(ad.ders.id) === ust.grup))
    let icinde = altMi && sonucIzVarMi(ustParca) && !/[.!?\n]/.test(ustParca)
    if (icinde) {
      const ustSayilar = new Map<string, number>()
      for (const s of ustParca.matchAll(KIRILIM_SONUCU_DESENI)) ustSayilar.set(s[2]!, Number(s[1]))
      for (const s of metin.slice(icBas, son).matchAll(KIRILIM_SONUCU_DESENI)) {
        const ustDeger = ustSayilar.get(s[2]!)
        if (ustDeger === undefined || Number(s[1]) > ustDeger) icinde = false
      }
    }
    if (!icinde) sorulacaklar.push({ bas, son })
    sonuc = araligaYaz(sonuc, bas, son)
  }
  return { metin: sonuc, sorulacaklar }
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
  const toplamSatirlari: ToplamSatiri[] = []
  // Sayısız söylenen adlar başka veri varken kayıt dışı kalır; mesajda hiç veri
  // yoksa ("kimya") kullanıcıya ne demek istediği sorulur.
  const sessizAtlananlar = new Set<string>()

  const altBolumAnahtari = altBolumAnahtariBul
  const bulunanEtiketleri = new Map<string, Set<string>>()

  const kayitEkle = (hedef: SablonDers | null, cozulen: DenemeSayilari | null, hamParca: string, etiket = '') => {
    const sinir = sablon.tur === 'okul' ? EN_COK_SORU : Math.min(hedef?.soruSayisi ?? EN_COK_SORU, EN_COK_SORU)
    // Boş kayda girmez ama söylenen d + y + b soru sayısını aşıyorsa sonuç imkânsızdır.
    const sayilar = cozulen ? { dogru: cozulen.dogru, yanlis: cozulen.yanlis } : null
    const soruToplami = cozulen ? cozulen.dogru + cozulen.yanlis + cozulen.bos : 0
    if (!hedef || !sayilar || sayilar.dogru < 0 || sayilar.yanlis < 0 || soruToplami > sinir) {
      if (kipliDeneme && sablon.tur !== 'okul' && hedef && sayilar && soruToplami > sinir) {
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
    // "önceki denemede 64.5 yapmıştım", "geçen sefer 62 ydi": kıyas puanı maskelenir.
    let temizMetin = bosluklaMaskele(hamDenemeMetni, KIYAS_SKOR_DESENI)
    // "kimyanın çoğu doğru", "fende neredeyse hepsi doğru": sayıya dökülemeyen sonuç; dersin
    // adıyla birlikte maskelenir ve sorulur (16. tur; önce "neredeyse hepsi" full yazılıyordu).
    const belirsizler: { bas: number; son: number }[] = []
    temizMetin = bosluklaMaskele(temizMetin, DENEME_BELIRSIZ_SONUC_DESENI, (es) => {
      belirsizler.push({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length })
    })
    if (belirsizler.length > 0) {
      const adlar = [...dersleriTara(temizMetin, hedefler, yedekSinirlar), ...topluGrupBulgulari(temizMetin)]
      for (const b of belirsizler) {
        const ad = adlar
          .filter((a) => {
            const ara = temizMetin.slice(a.son, b.bas)
            return a.son <= b.bas && !/[\d.,;!?\n]/.test(ara) && ara.trim().split(/\s+/).filter(Boolean).length <= 2
          })
          .sort((x, y) => x.son - y.son)
          .at(-1)
        const bas = ad ? ad.bas : b.bas
        temizMetin = araligaYaz(temizMetin, bas, b.son, ' '.repeat(b.son - bas))
        anlasilmayan.add(hazir.hamKesit(bolum.bas + bas, bolum.bas + b.son))
      }
    }
    // "toplam netim 85" ve "neti 78 çıktı denemenin": netin sayıdan önce geldiği biçimler.
    const netler: NetOgesi[] = []
    if (sablon.dersler.length > 1) {
      for (const es of [...temizMetin.matchAll(TOPLAM_SATIRI_BASI_DESENI)]) {
        const satirBas = es.index ?? 0
        const okunan = toplamSatiriOku(temizMetin, satirBas + es[0].length)
        if (!okunan) continue
        // Hemen öndeki ad satırın sahibidir ("türkçe toplam 35 doğru"); "ve" ile bağlı
        // iki adın ortak toplamı ("tarih1 ve tarih2 toplam 17 doğru") derslere bölünemez.
        const onAdlar = [...dersleriTara(temizMetin, hedefler, yedekSinirlar), ...topluGrupBulgulari(temizMetin)]
          .filter((ad) => ad.son <= satirBas)
          .sort((a, b) => a.bas - b.bas)
        const sonAd = onAdlar[onAdlar.length - 1]
        let maskeBas = satirBas
        if (sonAd && /^[\s,:]*$/.test(temizMetin.slice(sonAd.son, satirBas))) {
          const oncekiAd = onAdlar[onAdlar.length - 2]
          if (!oncekiAd || !/^[\s,]*(?:ve|ile|,)\s*$/.test(temizMetin.slice(oncekiAd.son, sonAd.bas))) continue
          maskeBas = oncekiAd.bas
          const ham = hazir.hamKesit(bolum.bas + maskeBas, bolum.bas + okunan.son)
          if (ham) anlasilmayan.add(ham)
        } else {
          toplamSatirlari.push({ ...okunan.satir, ham: hazir.hamKesit(bolum.bas + satirBas, bolum.bas + okunan.son) })
          if (okunan.satir.net !== undefined) {
            netler.push({ bas: satirBas, son: okunan.son, deger: okunan.satir.net, toplamSozu: true, kiyasMi: false })
          }
        }
        temizMetin = araligaYaz(temizMetin, maskeBas, okunan.son)
      }
    }
    temizMetin = bosluklaMaskele(temizMetin, /(?<![a-z0-9])toplam(?:da)?(?:\s+(?:d[ea]|ise))?\s+net[a-z]*\s+(\d+)(?:(?:[.,]|\s*(?:virgul|nokta)\s*)(\d+)|\s+(bucuk))?(?![a-z0-9])/g, (es) => {
      const deger = es[2] !== undefined ? Number(`${es[1]}.${es[2]}`) : es[3] ? Number(es[1]) + 0.5 : Number(es[1])
      netler.push({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length, deger, toplamSozu: true, kiyasMi: false })
    })
    temizMetin = bosluklaMaskele(temizMetin, NET_DESENI, (es) => {
      const deger = es[2] !== undefined ? Number(`${es[1]}.${es[2]}`) : es[3] ? Number(es[1]) + 0.5 : Number(es[1])
      netler.push({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length, deger, toplamSozu: false, kiyasMi: false })
    })
    temizMetin = bosluklaMaskele(temizMetin, ON_NET_DESENI, (es) => {
      const deger = es[2] !== undefined ? Number(`${es[1]}.${es[2]}`) : es[3] ? Number(es[1]) + 0.5 : Number(es[1])
      const son = (es.index ?? 0) + es[0].length
      const toplamSozu = /^\s*(?:(?:cikti|geldi|oldu|var)\s+)*(?:toplam\w*|genel|deneme\w*|tyt|ayt|ydt)(?![a-z0-9])(?!\s+\d)/.test(
        hamDenemeMetni.slice(son),
      )
      netler.push({ bas: es.index ?? 0, son, deger, toplamSozu, kiyasMi: false })
    })
    temizMetin = bosluklaMaskele(temizMetin, SIRALAMA_DESENI)
    netler.sort((a, b) => a.bas - b.bas)
    let oncekiNetSon = 0
    for (const net of netler) {
      if (!net.toplamSozu) net.kiyasMi = netKiyasMi(hamDenemeMetni, net, oncekiNetSon)
      oncekiNetSon = net.son
    }

    // Süre deneme sonucu değildir; "2 saat çalıştım" gibi çalışma süresi sorulur,
    // ancak "70 dakikada bitirdim" gibi test bitirme süresi ve "15 dk kala bitti" gibi
    // kalan süre sınav anlatımıdır.
    // Test adedi deseni burada kullanılmaz: "coğrafya-1 testi"ndeki 1 ders adının parçasıdır.
    temizMetin = bosluklaMaskele(temizMetin, SURE_DESENI, (es) => {
      const bas = es.index ?? 0
      const son = bas + es[0].length
      const sinavSuresiMi =
        /(?:saat|dakika|dk|saniye|sn)(?:'?(?:d[ae]|t[ae]))$/.test(es[0]) ||
        // "2 saat 45 dakika başında oturdum": bileşik süre tek süredir; "başında" sınavın başıdır.
        // "165 dakika boyunca kafam şişti": dakikayla ölçülen süre boyunca sınavın içindedir (15. tur).
        (/(?:dakika|dk)$/.test(es[0]) && /^\s*boyunca(?![a-z0-9])/.test(hamDenemeMetni.slice(son))) ||
        /^\s*(?:d[ae]\s+(?:bitir|coz|tamamla|yap)|t[ae]\s+(?:bitir|coz|tamamla|yap)|surdu|kala|kaldi\w*|kalmis\w*|basinda)(?![a-z0-9])/.test(
          hamDenemeMetni.slice(son).replace(/^\s*(?:ve\s+)?\d+(?:[.,]\d+)?\s+(?:saat|dakika|dk|saniye|sn)\w*/, ''),
        ) ||
        // "165 dakikalık sınavda", "180 dakikalık ayt": sınavın kendi süresidir.
        (/(?:saat|dakika|dk)l[iu]k$/.test(es[0]) && SINAV_SURESI_ARDI_DESENI.test(hamDenemeMetni.slice(son)))
      if (sinavSuresiMi) return
      // "çok garip bir gündü", "harika bir gün oldu": yazıyla "bir gün" belirsiz tanımlıktır, süre değil (15. tur).
      if (/^1\s+gun/.test(es[0]) && /^bir\s+g[üu]n/i.test(hazir.hamKesit(bolum.bas + bas, bolum.bas + son) ?? '')) return
      const ham = hazir.hamKesit(bolum.bas + bas, bolum.bas + son + (/^\s*[a-z]+/.exec(hamDenemeMetni.slice(son))?.[0].length ?? 0))
      if (ham) anlasilmayan.add(ham)
    })
    // Numaralı soru listeleri açılmadan önce yerleri saklanır (açılınca "3 yanlis" olur).
    const numaraliListeAraliklari = [...temizMetin.matchAll(SIRALI_SORU_LISTE_DESENI)].map((es) => ({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length }))
    temizMetin = siraliSorulariAc(temizMetin, false)
    const kirilim = kirilimlariAyikla(temizMetin, hedefler, yedekSinirlar)
    temizMetin = kirilim.metin
    for (const a of kirilim.sorulacaklar) {
      const ham = hazir.hamKesit(bolum.bas + a.bas, bolum.bas + a.son)
      if (ham) anlasilmayan.add(ham)
    }
    // "tarih 2 doğru 3 yanlış": addaki son sayının ardından sonuç etiketi geliyorsa
    // sayı ad numarası değil sonuçtur; ad kısa biçimiyle yeniden eşlenir.
    const ydtAltBolumuMu = (bas: number, son: number) =>
      sablon.tur === 'ydt' && sablon.dersler.length === 1 && /^(?:paragraf|dil\s*bilgi)/.test(temizMetin.slice(bas, son))
    const hamBulgular = dersleriTara(temizMetin, hedefler, yedekSinirlar).map((bulgu) => {
      if (bulgu.hedef === null && ydtAltBolumuMu(bulgu.bas, bulgu.son)) {
        return { hedef: sablon.dersler[0]!, bas: bulgu.bas, son: bulgu.son }
      }
      const sonSayi = /\s+\d+$/.exec(temizMetin.slice(bulgu.bas, bulgu.son))
      if (!sonSayi || !/^\s*(?:dogru|yanlis|bos)|^\s*[dyb](?![a-z0-9])/.test(temizMetin.slice(bulgu.son))) return bulgu
      const kisa = dersleriTara(temizMetin.slice(bulgu.bas, bulgu.son - sonSayi[0].length), hedefler, yedekSinirlar)[0]
      return kisa ? { hedef: kisa.hedef, bas: bulgu.bas + kisa.bas, son: bulgu.bas + kisa.son } : bulgu
    })
    if (sablon.tur === 'ydt' && sablon.dersler.length === 1) {
      // YDT bölümleri: kelime, gramer (dil bilgisi), paragraf.
      for (const es of temizMetin.matchAll(YDT_BOLUM_DESENI)) {
        const bas = es.index ?? 0
        const son = bas + es[0].length
        if (!hamBulgular.some((b) => bas < b.son && b.bas < son)) {
          hamBulgular.push({ hedef: sablon.dersler[0]!, bas, son })
        }
      }
      hamBulgular.sort((a, b) => a.bas - b.bas)
    }
    const denemedeOlmayanBulgular = dersleriTara(temizMetin, TUM_AD_HEDEFLERI).filter((bulgu) => {
      const ad = bulgu.hedef
      if (!ad) return false
      if (ydtAltBolumuMu(bulgu.bas, bulgu.son)) return false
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
    const bulgular = numaraliAdlariNoktaIleTamamla(hamBulgular, temizMetin, sablon.dersler, denemedeYok, kipliDeneme)
    const grupBulgulari = topluGrupBulgulari(temizMetin).filter(
      // Uzun grup adı, aynı yerden başlayan kısa bir ders adıyla bastırılmaz:
      // "edebiyat sosyal 1"deki Edebiyat tek başına ayrı sonuç değildir.
      (grup) => !bulgular.some((ders) => ders.bas === grup.bas && ders.son >= grup.son && ders.hedef !== null),
    )

    // Tek dersli şablonda yalnız sayı söylendiyse doğrudan o derse yazılır.
    if (bulgular.length === 0 && grupBulgulari.length === 0 && sablon.dersler.length === 1) {
      const tek = sablon.dersler[0]!
      const sonDeneme = [...temizMetin.matchAll(DENEME_KELIMESI_DESENI)].pop()
      const aday = sonDeneme?.index !== undefined ? temizMetin.slice(sonDeneme.index + sonDeneme[0].length) : temizMetin
      const sayilar = denemeSayilariCoz(aday, tek.soruSayisi) ?? denemeSayilariCoz(temizMetin, tek.soruSayisi)
      if (sayilar) kayitEkle(tek, sayilar, hazir.hamKesit(bolum.bas, bolum.son))
    }

    // D1 ("doğrularım … yanlışlarım …") ve D2 (sütunlu/etiketli tablo) önce çözülür.
    const tabloHedefleri: TabloHedefi[] = [
      ...bulgular
        .filter((b) => b.hedef !== null || !grupBulgulari.some((g) => g.bas === b.bas))
        .map((b): TabloHedefi => {
          const etiket = temizMetin.slice(b.bas, b.son)
          if (b.hedef !== null) return { tur: 'ders', ders: b.hedef, bas: b.bas, son: b.son, etiket }
          const yokMu = kipliDeneme && denemedeOlmayanBulgular.some((ad) => ad.bas === b.bas)
          return { tur: 'belirsiz', bas: b.bas, son: b.son, etiket, yokMu }
        }),
      ...grupBulgulari.map((g): TabloHedefi => {
        const uyeler = topluGrupDersleri(sablon.dersler, g.grup)
        return {
          tur: 'grup',
          grup: g.grup,
          uyeler,
          soruSayisi: uyeler.reduce((t, d) => t + d.soruSayisi, 0),
          bas: g.bas,
          son: g.son,
          etiket: temizMetin.slice(g.bas, g.son),
        }
      }),
    ].sort((a, b) => a.bas - b.bas)

    const { islenenBaslar, onBolgeKullanildi: tabloOnBolge } = tabloVeListeleriCoz(
      temizMetin,
      tabloHedefleri,
      bolum.bas,
      hazir,
      kipliDeneme,
      sablon.tur,
      kayitEkle,
      toplu,
      anlasilmayan,
    )

    // Ders netlerini (yalnız net ya da ders sonucunun hemen ardındaki net) ve
    // kıyas netlerini ayır; yalnız kalan güncel net toplamNet olur.
    const siraliAdlar = tabloHedefleri.map((t) => ({
      bas: t.bas,
      son: t.son,
      soruSayisi: t.tur === 'ders' ? t.ders.soruSayisi : t.tur === 'grup' ? t.soruSayisi : null,
    }))
    const dersNetiHaritasi = new Map<number, NetOgesi>()
    const ondenNetBaslari = new Set<number>()
    const dersNetleri = new Set<NetOgesi>()
    if (sablon.dersler.length > 1) {
      for (const net of netler) {
        if (net.kiyasMi || net.toplamSozu) continue
        if (
          /(?<![a-z0-9])(?:toplam\w*|genel|tyt|ayt|ydt|deneme\w*)(?:'?[a-z]+)?(?:\s+(?:d[ea]n?|t[ea]n?|ise|olarak|icin))*\s*$/.test(
            hamDenemeMetni.slice(0, net.bas),
          )
        ) {
          continue
        }
        const oncekiAd = [...siraliAdlar].reverse().find((ad) => ad.son <= net.bas)
        const sonrakiAd = siraliAdlar.find((ad) => ad.bas >= net.son)
        // "türkçe 33 doğru 5 yanlış, şimdi 81,75 net": kendi sonucu söylenmiş dersin soru sayısını
        // aşan net o dersin neti olamaz; ders netine bağlanmaz, toplam net adayı olarak kalır.
        // Sonucu olmayan adın ardındaki net ("matematik 81 net") yine onundur ve sorulur.
        const dersiAsar =
          oncekiAd?.soruSayisi != null &&
          sablon.tur !== 'okul' &&
          net.deger > oncekiAd.soruSayisi &&
          sonucIzVarMi(denemeParcasiniDuzenle(temizMetin.slice(oncekiAd.son, net.bas)))
        if (oncekiAd && !dersiAsar) {
          const arada = temizMetin.slice(oncekiAd.son, net.bas)
          if (
            DERS_NETI_ARASI_DESENI.test(arada) ||
            (!/[.!?\n]/.test(arada) && (sonucIzVarMi(denemeParcasiniDuzenle(arada)) || HEPSI_DOGRU_DESENI.test(arada)))
          ) {
            dersNetleri.add(net)
            if (!dersNetiHaritasi.has(oncekiAd.bas)) dersNetiHaritasi.set(oncekiAd.bas, net)
            continue
          }
        }
        // "otuz üç buçuk net çıktı türkçeden": ders adının ardında kendi sonucu yoksa net onundur.
        if (sonrakiAd && NET_ONCESI_FIIL_DESENI.test(temizMetin.slice(net.son, sonrakiAd.bas))) {
          const sonrakiSon = siraliAdlar.find((ad) => ad.bas > sonrakiAd.bas)?.bas ?? temizMetin.length
          const ard = temizMetin.slice(sonrakiAd.son, sonrakiSon)
          if (!/\d/.test(ard) && !HEPSI_DOGRU_DESENI.test(ard) && !BOS_TEST_DESENI.test(ard) && sessizSayisizAdMi(ard, true)) {
            dersNetleri.add(net)
            if (!dersNetiHaritasi.has(sonrakiAd.bas)) {
              dersNetiHaritasi.set(sonrakiAd.bas, net)
              ondenNetBaslari.add(sonrakiAd.bas)
            }
          }
        }
      }
    }

    const toplamNetAdayi = [...netler]
      .sort((a, b) => Number(b.toplamSozu) - Number(a.toplamSozu) || a.bas - b.bas)
      .find((net) => !net.kiyasMi && !dersNetleri.has(net))
    if (toplamNet === null && toplamNetAdayi && toplamNetAdayi.deger >= 0 && toplamNetAdayi.deger <= EN_COK_SORU) {
      toplamNet = toplamNetAdayi.deger
    }

    if (bulgular.length === 0 && grupBulgulari.length === 0 && sablon.dersler.length === 1) continue

    // Sonuçların ders adından önce söylendiği düzen ("yanlış 5 doğru 30 türkçe"):
    // ilk addan önce sonuç var ve son adın ardında sayı yoksa her ad önündeki sonucu alır.
    // Grup adları da bu düzende sona gelebilir ("16 doğru 3 yanlış sosyal, 13 doğru 3 yanlış fen").
    const sonAdSon = Math.max(...bulgular.map((b) => b.son), ...grupBulgulari.map((g) => g.son))
    // "biyolojiyle başladım … 12 doğru 1 yanlış biyoloji, 11 doğru 2 yanlış kimya": sonuç-önce
    // düzeninden önce sayısız anılan ve aynı adı sonra sonucuyla yeniden söylenen ad yorumdur (15. tur).
    const ilkYorumAdi = (() => {
      const [ilk, ikinci] = bulgular
      if (tabloOnBolge || !ilk?.hedef || !ikinci || /\d/.test(temizMetin.slice(0, ilk.bas))) return null
      if (grupBulgulari.some((g) => g.bas < ilk.bas)) return null
      if (!bulgular.slice(1).some((b) => b.hedef?.id === ilk.hedef!.id)) return null
      if (/\d/.test(temizMetin.slice(sonAdSon))) return null
      // "türkçe 30 doğru 5 yanlış matematik 20 doğru 3 yanlış türkçede dikkat hatam olmuş": ilk ad
      // sonucuyla hemen söylenmişse ders-sonuç düzenidir; sondaki sayısız ad yorumdur. Yorum adı
      // sanılınca sonuçlar bir ad kayıp Türkçe ile Matematik yer değiştiriyordu (19. tur).
      if (/^[\s,:]*\d/.test(temizMetin.slice(ilk.son))) return null
      return sonucIzVarMi(denemeParcasiniDuzenle(temizMetin.slice(ilk.son, ikinci.bas))) ? ilk : null
    })()
    if (ilkYorumAdi) islenenBaslar.add(ilkYorumAdi.bas)
    const ilkAdBas = ilkYorumAdi
      ? Math.min(bulgular[1]!.bas, grupBulgulari[0]?.bas ?? temizMetin.length)
      : Math.min(bulgular[0]?.bas ?? temizMetin.length, grupBulgulari[0]?.bas ?? temizMetin.length)
    const sonucOnceDuzeni =
      !tabloOnBolge &&
      bulgular.length + grupBulgulari.length > 0 &&
      sonucIzVarMi(denemeParcasiniDuzenle(temizMetin.slice(ilkYorumAdi?.son ?? 0, ilkAdBas))) &&
      !/\d/.test(temizMetin.slice(sonAdSon))
    /** Bu düzende bir adın sonucu, önceki adın (ders ya da grup) bittiği yerden başlar. */
    const oncekiAdSonu = (bas: number) =>
      Math.max(0, ...bulgular.filter((b) => b.son <= bas).map((b) => b.son), ...grupBulgulari.filter((g) => g.son <= bas).map((g) => g.son))
    let onBolgeKullanildi = tabloOnBolge || sonucOnceDuzeni

    // "tarih 3 coğrafya 4 din 4 doğru", "felsefe 5 din 5 full", "türkçe:30 mat:25 sos:15 fen:10 hepsi doğru sayısı":
    // çıplak tek sayılı zincirin sonunda ortak etiket veya "hepsi doğru sayısı" varsa hepsine yayılır.
    const ortakEtiketByBas = new Map<number, string>()
    const hepsiDogruSayisiBaslari = new Set<number>()
    const zincirOgeleri = tabloHedefleri.filter((t) => !islenenBaslar.has(t.bas))
    const ardParca = (i: number) => temizMetin.slice(zincirOgeleri[i]!.son, zincirOgeleri[i + 1]?.bas ?? temizMetin.length)
    for (let i = 0; i < zincirOgeleri.length; i++) {
      let j = i
      while (j < zincirOgeleri.length && zincirOgeleri[j]!.tur !== 'belirsiz' && /^[\s,:]*\d+[\s,]*(?:ve\s*)?$/.test(ardParca(j))) j++
      if (j === i || j >= zincirOgeleri.length || zincirOgeleri[j]!.tur === 'belirsiz') {
        i = j
        continue
      }
      const son = denemeParcasiniDuzenle(ardParca(j))
      const tekSayi = (son.match(/\d+/g)?.length ?? 0) === 1
      const etiket = /^\s*:?\s*\d+\s+(dogru|yanlis)[a-z]*/.exec(son)?.[1]
      if (etiket && tekSayi) {
        for (let k = i; k < j; k++) ortakEtiketByBas.set(zincirOgeleri[k]!.bas, etiket)
      } else if (tekSayi && /^\s*:?\s*\d+\s+(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)\s+dogru\s+sayisi(?![a-z0-9])/.test(son)) {
        for (let k = i; k < j; k++) ortakEtiketByBas.set(zincirOgeleri[k]!.bas, 'dogru')
        hepsiDogruSayisiBaslari.add(zincirOgeleri[j]!.bas)
      } else if (HEPSI_DOGRU_DESENI.test(son) && !/yanlis|bos/.test(son) && (son.match(/\d+/g)?.length ?? 0) <= 1) {
        for (let k = i; k < j; k++) ortakEtiketByBas.set(zincirOgeleri[k]!.bas, 'dogru')
      }
      i = j
    }

    // Tek dersli YDT'de bölüm bölüm yanlışlar + "gerisi doğru": kalan, bölümün değil
    // testin tamamının kalanıdır ("kelimede 2 yanlış … okumada 5 yanlış gerisi doğru" → 70/10).
    if (sablon.tur === 'ydt' && sablon.dersler.length === 1 && bulgular.length >= 2 && grupBulgulari.length === 0) {
      const tek = sablon.dersler[0]!
      const ogeler = araliktakiSayilar(temizMetin, 0, temizMetin.length)
      const kalanDogru = ogeler.filter((o) => o.tur === 'kalan-dogru').length
      const yalnizYanlisBos = ogeler.every((o) => o.tur === 'yanlis' || o.tur === 'bos' || o.tur === 'kalan-dogru')
      if (
        kalanDogru === 1 &&
        yalnizYanlisBos &&
        bulgular.every((b) => b.hedef?.id === tek.id) &&
        ogeler[ogeler.length - 1]!.tur === 'kalan-dogru'
      ) {
        const yanlis = ogeler.filter((o) => o.tur === 'yanlis').reduce((t, o) => t + o.deger, 0)
        const bos = ogeler.filter((o) => o.tur === 'bos').reduce((t, o) => t + o.deger, 0)
        if (yanlis + bos <= tek.soruSayisi) {
          kayitEkle(tek, { dogru: tek.soruSayisi - yanlis - bos, yanlis, bos }, hazir.hamKesit(bolum.bas, bolum.son))
          for (const b of bulgular) islenenBaslar.add(b.bas)
        }
      }
    }

    const netTutarsizMi = (sayilar: DenemeSayilari, bagliNet: NetOgesi | undefined) => {
      if (!bagliNet) return false
      const beklenenNet = netHesapla(sayilar.dogru, sayilar.yanlis, sablon.yanlisKatsayi)
      return Math.abs(bagliNet.deger - beklenenNet) >= 0.001
    }
    // "türkçe 30 net 4 yanlış": doğru söylenmemiş ama dersin neti ve yanlışı söylenmişse
    // doğru kesin hesaplanır (doğru = net + yanlış / katsayı → 31). Sonuç tam sayı değilse
    // ("türkçe 30 net 3 yanlış" → 30,75) söyleyiş tutarsızdır: 'tutarsiz', ders sorulur.
    // Doğru etiketi, "hepsi doğru" ya da "gerisi/kalanı" söylenen parçaya uygulanmaz.
    const nettenDogruHesapla = (
      sayilar: DenemeSayilari | null,
      net: NetOgesi | undefined,
      duzenli: string,
    ): DenemeSayilari | 'tutarsiz' | null => {
      if (!sayilar || !net || sayilar.dogru !== 0 || !/yanlis/.test(duzenli)) return null
      if (/dogru|hepsi|tamami|tumu|full|geri|kalan/.test(duzenli)) return null
      const dogru = net.deger + sayilar.yanlis / sablon.yanlisKatsayi
      if (Math.abs(dogru - Math.round(dogru)) >= 0.001 || dogru < 0) return 'tutarsiz'
      return { ...sayilar, dogru: Math.round(dogru) }
    }
    // Tek dersli şablonda (YDT) ders netleri toplam nete ayrılır; adın hemen ardındaki net
    // ("ydt 65,5 net 6 yanlış") yalnız doğrunun hesabı için o derse bağlanır.
    const tekDersNetiBul = (adSon: number, parcaSon: number) =>
      sablon.dersler.length === 1
        ? netler.find((n) => !n.kiyasMi && n.bas >= adSon && n.bas < parcaSon && DERS_NETI_ARASI_DESENI.test(temizMetin.slice(adSon, n.bas)))
        : undefined

    type SayisizAday =
      | { tur: 'ders'; hedefId: string | null; bas: number; ham: string }
      | { tur: 'grup'; grup: TopluGrup; bas: number; ham: string }
    const sayisizAdaylar: SayisizAday[] = []

    // "matematikte çok zorlandım … 6. 19. ve 33. sorular yanlış türkçede gerisi doğru": sonraki
    // adın ardında yalnız sayısız "gerisi doğru" varsa, önündeki numaralı soru listesi o adındır;
    // önceki ad (yorumla anılmış olsa da) onu almaz (15. tur).
    const listeyeBaslayanlar = new Map<number, number>()
    for (const sira of bulgular.keys()) {
      const ad = bulgular[sira]!
      if (sira === 0 || !ad.hedef) continue
      const ardParca = temizMetin.slice(ad.son, bulgular[sira + 1]?.bas ?? temizMetin.length)
      if (/\d/.test(ardParca) || !KALAN_SONUC_TEK_DESENI.test(ardParca)) continue
      const once = temizMetin.slice(bulgular[sira - 1]!.son, ad.bas)
      const liste = NUMARALI_LISTE_SONU_DESENI.exec(once)
      if (liste?.index === undefined) continue
      const listeBas = bulgular[sira - 1]!.son + liste.index
      if (numaraliListeAraliklari.some((a) => listeBas >= a.bas && listeBas < a.son)) listeyeBaslayanlar.set(ad.bas, listeBas)
    }

    for (let sira = 0; sira < bulgular.length; sira++) {
      const bulgu = bulgular[sira]!
      if (islenenBaslar.has(bulgu.bas)) continue
      const sonraki = bulgular[sira + 1]
      let parcaSon = (sonraki && listeyeBaslayanlar.get(sonraki.bas)) ?? sonraki?.bas ?? temizMetin.length
      let parca = temizMetin.slice(bulgu.son, parcaSon)
      // "ilk test 32 4 ikinci test 25 8": mevcut dersin sonucundan sonra belirsiz bir
      // "test" bölümü geliyorsa dersi bölmez, yalnız kalan kısmı anlaşılmayana ayırır.
      const testSiniri = /(?<![a-z0-9])test(?:i|te|ten|de|den|e)?(?![a-z0-9])/.exec(parca)
      if (
        testSiniri?.index !== undefined &&
        /\d|hepsi\s+dogru|yanlis\w*\s+yok/.test(parca.slice(0, testSiniri.index)) &&
        /\d|dogru|yanlis|bos/.test(parca.slice(testSiniri.index + testSiniri[0].length))
      ) {
        const artikBas = bulgu.son + testSiniri.index
        const artikHam = hazir.hamKesit(bolum.bas + artikBas, bolum.bas + parcaSon)
        if (artikHam) anlasilmayan.add(artikHam)
        parcaSon = artikBas
        parca = temizMetin.slice(bulgu.son, parcaSon)
      }
      if (bulgu.hedef === null && (grupBulgulari.some((grup) => grup.bas === bulgu.bas) || (kipliDeneme && denemedeOlmayanBulgular.some((ad) => ad.bas === bulgu.bas)))) continue
      if (bulgu.hedef && sonraki?.hedef?.id === bulgu.hedef.id && /^[\s,;-]*$/.test(parca)) continue
      const baskaAdVar = sira + 1 < bulgular.length || grupBulgulari.some((g) => g.bas > bulgu.bas)
      if (!sonucOnceDuzeni && baskaAdVar && IPTAL_SONU_DESENI.test(parca)) continue
      const etiket = temizMetin.slice(bulgu.bas, bulgu.son)
      const oncekiSon = bulgular[sira - 1]?.son ?? 0
      const onParca = temizMetin.slice(oncekiSon, bulgu.bas)

      // Kaynak: sonucun okunacağı aralık (temizMetin içinde).
      let kaynakBas = bulgu.son
      let kaynakSon = parcaSon
      if (sonucOnceDuzeni) {
        kaynakBas = oncekiAdSonu(bulgu.bas)
        // "13. ve 27. sorular yanlış türkçede gerisi doğru": adın ardındaki sayısız
        // "gerisi doğru" öndeki sonucun tamamlayıcısıdır.
        kaynakSon = !/\d/.test(parca) && KALAN_SONUC_TEK_DESENI.test(parca) ? parcaSon : bulgu.bas
      } else if (listeyeBaslayanlar.has(bulgu.bas)) {
        kaynakBas = listeyeBaslayanlar.get(bulgu.bas)!
      } else if (
        bulgu.hedef &&
        sira === 0 &&
        !/\d/.test(parca) &&
        KALAN_SONUC_TEK_DESENI.test(parca) &&
        sonucIzVarMi(denemeParcasiniDuzenle(onParca))
      ) {
        // "6. 19. ve 33. sorular yanlış türkçede gerisi doğru, dinde …": ilk adın önündeki
        // sahipsiz sonuç, ardında yalnız sayısız "gerisi doğru" taşıyan o adındır (sonraki
        // dersler kendi sırasıyla söylense de).
        onBolgeKullanildi = true
        kaynakBas = oncekiSon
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
      const ortak = ortakEtiketByBas.get(bulgu.bas)
      if (ortak && !sonucOnceDuzeni) kaynak = `${parca.replace(/[\s,]*(?:ve\s*)?$/, '')} ${ortak}`
      else if (hepsiDogruSayisiBaslari.has(bulgu.bas)) kaynak = kaynak.replace(HEPSI_DOGRU_SAYISI_DESENI, 'dogru')

      const bagliNet = dersNetiHaritasi.get(bulgu.bas)
      const duzenli = denemeParcasiniDuzenle(kaynak)
      if (!/\d/.test(duzenli) && !HEPSI_DOGRU_DESENI.test(duzenli)) {
        const kiyasNetVar = netler.some((n) => n.kiyasMi && n.bas >= bulgu.son && n.bas < parcaSon)
        // Tek dersli şablonda (YDT) "ydt'den 60 net yaptım" / "ingilizce 66.25 net" doğrudan toplamNettir; anlaşılmayan olmaz.
        const tekDersNetiVar =
          sablon.dersler.length === 1 &&
          toplamNet !== null &&
          netler.some(
            (n) =>
              !n.kiyasMi &&
              // "ydt toplam 71,25 net geldi", "ydt netim 68,75 net": tek dersli şablonda adın ardındaki toplam net de denemenindir.
              // "ydt bugün 71,75 net geldi", "ydt geçen denemede 64 netti bugün …": araya giren
              // sayısız söz (zaman, maskelenmiş kıyas) netin denemeye ait olduğunu değiştirmez (16. tur).
              ((n.bas >= bulgu.son && n.bas < parcaSon && (n.toplamSozu || /^\s*(?:(?:toplam\w*|genel|net\w*)\s*)+$/.test(temizMetin.slice(bulgu.son, n.bas)) || DERS_NETI_ARASI_DESENI.test(temizMetin.slice(bulgu.son, n.bas)) || /^[^\d]*$/.test(temizMetin.slice(bulgu.son, n.bas)))) ||
                (n.son <= bulgu.bas && NET_ONCESI_FIIL_DESENI.test(temizMetin.slice(n.son, bulgu.bas)))),
          )
        if (bulgu.hedef && BOS_TEST_DESENI.test(parca)) {
          kayitEkle(bulgu.hedef, { dogru: 0, yanlis: 0, bos: 0 }, hamParca, etiket)
        } else if (tekDersNetiVar) {
          // Toplam net olarak alındı; ders kaydı ve anlaşılmayan üretmez.
        } else if (bagliNet) {
          const netBas = Math.min(bulgu.bas, bagliNet.bas)
          const netSon = Math.max(bulgu.son, bagliNet.son)
          const netHam = hazir.hamKesit(bolum.bas + netBas, bolum.bas + netSon)
          if (ondenNetBaslari.has(bulgu.bas)) onBolgeKullanildi = true
          if (netHam) anlasilmayan.add(netHam)
        } else if (kiyasNetVar || sessizSayisizAdMi(parca, baskaAdVar)) {
          sessizAtlananlar.add(hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + parcaSon))
        } else {
          const anlamsizHam = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + parcaSon)
          if (anlamsizHam) sayisizAdaylar.push({ tur: 'ders', hedefId: bulgu.hedef?.id ?? null, bas: bulgu.bas, ham: anlamsizHam })
        }
        continue
      }

      const ikinci = ikinciSonucuAyir(duzenli)
      if (ikinci !== null && kaynak === temizMetin.slice(kaynakBas, kaynakSon)) {
        const artik = duzenli.slice(ikinci)
        const artikHam = hazir.hamKesit(bolum.bas + kaynakBas + ikinci, bolum.bas + kaynakBas + ikinci + parcaAnlamliSonu(artik))
        if (artikHam && !yalnizBosMu(artik)) anlasilmayan.add(artikHam)
        const ilkTakim = duzenli.slice(0, ikinci)
        const ilkHam = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + kaynakBas + parcaAnlamliSonu(ilkTakim))
        const cozulenIlk = bulgu.hedef ? denemeSayilariCoz(ilkTakim, bulgu.hedef.soruSayisi, sablon.tur === 'okul') : null
        if (cozulenIlk && netTutarsizMi(cozulenIlk, bagliNet)) {
          const tutarsizHam = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + Math.max(bulgu.son, bagliNet!.son))
          if (tutarsizHam) anlasilmayan.add(tutarsizHam)
          continue
        }
        kayitEkle(bulgu.hedef, cozulenIlk, ilkHam, etiket)
        continue
      }
      let cozulen = bulgu.hedef ? denemeSayilariCoz(kaynak, bulgu.hedef.soruSayisi, sablon.tur === 'okul') : null
      const nettenNet = bagliNet ?? tekDersNetiBul(bulgu.son, parcaSon)
      const nettenOkunan = nettenDogruHesapla(cozulen, nettenNet, duzenli)
      if (nettenOkunan === 'tutarsiz') {
        const tutarsizHam = hazir.hamKesit(bolum.bas + Math.min(bulgu.bas, kaynakBas), bolum.bas + Math.max(bulgu.son, kaynakBas + parcaAnlamliSonu(kaynak)))
        if (tutarsizHam) anlasilmayan.add(tutarsizHam)
        continue
      }
      if (nettenOkunan) cozulen = nettenOkunan
      if (cozulen && netTutarsizMi(cozulen, bagliNet)) {
        const tutarsizHam = hazir.hamKesit(bolum.bas + Math.min(bulgu.bas, kaynakBas), bolum.bas + Math.max(bulgu.son, bagliNet!.son))
        if (tutarsizHam) anlasilmayan.add(tutarsizHam)
        continue
      }
      if (cozulen && kaynak === temizMetin.slice(kaynakBas, kaynakSon) && duzenli.length === kaynak.length) {
        const kuyruk = sahipsizKuyrukBasi(duzenli)
        const kuyrukHam = kuyruk === null ? '' : hazir.hamKesit(bolum.bas + kaynakBas + kuyruk, bolum.bas + kaynakSon)
        if (kuyrukHam && KUYRUK_SAYISI_DESENI.test(kuyrukHam)) anlasilmayan.add(kuyrukHam)
      }
      kayitEkle(bulgu.hedef, cozulen, hamParca, etiket)
    }

    for (let sira = 0; sira < grupBulgulari.length; sira++) {
      const bulgu = grupBulgulari[sira]!
      if (islenenBaslar.has(bulgu.bas)) continue
      const sonrakiDersBas = bulgular.find((ders) => ders.bas > bulgu.bas)?.bas ?? temizMetin.length
      const sonrakiBas = Math.min(grupBulgulari[sira + 1]?.bas ?? temizMetin.length, sonrakiDersBas)
      const parca = temizMetin.slice(bulgu.son, sonrakiBas)
      const baskaAdVar = sira + 1 < grupBulgulari.length || bulgular.some((d) => d.bas > bulgu.bas)
      if (baskaAdVar && IPTAL_SONU_DESENI.test(parca)) continue
      const uyeler = topluGrupDersleri(sablon.dersler, bulgu.grup)
      const soruSayisi = uyeler.reduce((toplam, ders) => toplam + ders.soruSayisi, 0)
      const hamParca = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + bulgu.son + parcaAnlamliSonu(parca))
      const oncekiDersSon = Math.max(
        0,
        ...bulgular.filter((ders) => ders.son <= bulgu.bas).map((ders) => ders.son),
        ...grupBulgulari.filter((grup) => grup.son <= bulgu.bas).map((grup) => grup.son),
      )
      const onParca = temizMetin.slice(oncekiDersSon, bulgu.bas)
      const ondenSonuc = sonucOnceDuzeni || sonucDersinOnundeMi(parca) || dersArasindaSonucMu(parca)
      if (ondenSonuc && bulgu.bas === ilkAdBas) onBolgeKullanildi = true
      const sayiliParca = ondenSonuc ? `${onParca} ${parca}` : parca
      const bagliNet = dersNetiHaritasi.get(bulgu.bas)
      const ortak = ortakEtiketByBas.get(bulgu.bas)
      let guncelParca = ortak ? `${parca.replace(/[\s,]*(?:ve\s*)?$/, '')} ${ortak}` : parca
      if (hepsiDogruSayisiBaslari.has(bulgu.bas)) guncelParca = guncelParca.replace(HEPSI_DOGRU_SAYISI_DESENI, 'dogru')

      if (!/\d/.test(sayiliParca) && !HEPSI_DOGRU_DESENI.test(sayiliParca)) {
        const kiyasNetVar = netler.some((n) => n.kiyasMi && n.bas >= bulgu.son && n.bas < sonrakiBas)
        if (BOS_TEST_DESENI.test(parca)) {
          if (uyeler.length >= 2) toplu.set(bulgu.grup, { grup: bulgu.grup, dogru: 0, yanlis: 0 })
        } else if (bagliNet && (!kipliDeneme || !denemedeOlmayanBulgular.some((ad) => ad.bas === bulgu.bas))) {
          const netBas = Math.min(bulgu.bas, bagliNet.bas)
          const netSon = Math.max(bulgu.son, bagliNet.son)
          const netHam = hazir.hamKesit(bolum.bas + netBas, bolum.bas + netSon)
          if (ondenNetBaslari.has(bulgu.bas)) onBolgeKullanildi = true
          if (netHam) anlasilmayan.add(netHam)
        } else if (kiyasNetVar || sessizSayisizAdMi(parca, baskaAdVar)) {
          sessizAtlananlar.add(hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + sonrakiBas))
        } else {
          const anlamsizHam = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + sonrakiBas)
          if (anlamsizHam) sayisizAdaylar.push({ tur: 'grup', grup: bulgu.grup, bas: bulgu.bas, ham: anlamsizHam })
        }
        continue
      }
      // Tek dersli şablonda "fen" ya da "sosyal" diyerek hangi grubu kastettiği belli değildir.
      if (uyeler.length < 2) {
        if (hamParca && (!kipliDeneme || !denemedeOlmayanBulgular.some((ad) => ad.bas === bulgu.bas))) anlasilmayan.add(hamParca)
        continue
      }
      const esnekSinir = sablon.tur === 'okul'
      let sayilar = sonucOnceDuzeni
        ? topluSonuclariCoz(onParca, soruSayisi, esnekSinir)
        : sonucDersinOnundeMi(parca)
        ? topluSonuclariCoz(onParca, soruSayisi, esnekSinir) ?? topluSonuclariCoz(guncelParca, soruSayisi, esnekSinir)
        : dersArasindaSonucMu(parca)
          ? topluSonuclariCoz(`${onParca} ${guncelParca}`, soruSayisi, esnekSinir) ?? topluSonuclariCoz(guncelParca, soruSayisi, esnekSinir)
        : topluSonuclariCoz(guncelParca, soruSayisi, esnekSinir)
      const nettenOkunan = ondenSonuc ? null : nettenDogruHesapla(sayilar, bagliNet, denemeParcasiniDuzenle(guncelParca))
      if (nettenOkunan === 'tutarsiz') {
        if (hamParca) anlasilmayan.add(hamParca)
        continue
      }
      if (nettenOkunan) sayilar = nettenOkunan
      if (!sayilar) {
        if (hamParca) anlasilmayan.add(hamParca)
        continue
      }
      if (sayilar.dogru + sayilar.yanlis + sayilar.bos > soruSayisi && sablon.tur !== 'okul') {
        if (hamParca) anlasilmayan.add(hamParca)
        continue
      }
      if (netTutarsizMi(sayilar, bagliNet)) {
        const tutarsizHam = hazir.hamKesit(bolum.bas + bulgu.bas, bolum.bas + Math.max(bulgu.son, bagliNet!.son))
        if (tutarsizHam) anlasilmayan.add(tutarsizHam)
        continue
      }
      toplu.set(bulgu.grup, { grup: bulgu.grup, dogru: sayilar.dogru, yanlis: sayilar.yanlis })
      const kuyruk = !ondenSonuc && guncelParca === parca ? sahipsizKuyrukBasi(parca) : null
      const kuyrukHam = kuyruk === null ? '' : hazir.hamKesit(bolum.bas + bulgu.son + kuyruk, bolum.bas + sonrakiBas)
      if (kuyrukHam && KUYRUK_SAYISI_DESENI.test(kuyrukHam)) anlasilmayan.add(kuyrukHam)
    }

    for (const aday of sayisizAdaylar) {
      if (aday.tur === 'ders') {
        const hedefAd = aday.hedefId ? sablon.dersler.find((d) => d.id === aday.hedefId)?.ad : undefined
        const baskaYerdeSonucuVar =
          aday.hedefId !== null &&
          (bulunanlar.has(aday.hedefId) || (hedefAd !== undefined && fazlaSoru.has(hedefAd)) || cakisanlar.has(aday.hedefId))
        // 13. tur: sayısız ad, sonucu başka biçimde söylenmiş bir derse ait yorumdur
        // ("fen 14 doğru … fizikte hep zorlanırdım": fizik Fen grubunun içinde söylendi;
        // AYT'de "coğrafyada biraz dikkat hatam olmuş": iki coğrafyanın da sonucu var).
        const adayGrubu = aday.hedefId !== null ? dersinGrubu(aday.hedefId) : null
        const grupSonucuVar = adayGrubu !== null && toplu.has(adayGrubu)
        const numarasizKok = aday.hedefId === null ? /^(tar|coğ|cog)/i.exec(aday.ham)?.[1]?.toLocaleLowerCase('tr-TR') : undefined
        const numaraliAdaylar = numarasizKok
          ? sablon.dersler.filter((d) => d.id.startsWith(numarasizKok === 'tar' ? 'tarih' : 'cografya') && /\d$/.test(d.id))
          : []
        const numaralilarinSonucuVar = numaraliAdaylar.length > 0 && numaraliAdaylar.every((d) => bulunanlar.has(d.id))
        if (baskaYerdeSonucuVar || grupSonucuVar || numaralilarinSonucuVar) sessizAtlananlar.add(aday.ham)
        else anlasilmayan.add(aday.ham)
      } else {
        const grupSonrasiUyeSonucuVar =
          toplu.has(aday.grup) ||
          bulgular.some(
            (b) =>
              b.bas > aday.bas &&
              b.hedef !== null &&
              (dersinGrubu(b.hedef.id) === aday.grup || (aday.grup === 'sosyal' && b.hedef.id === 'edebiyat')) &&
              bulunanlar.has(b.hedef.id),
          )
        if (grupSonrasiUyeSonucuVar) sessizAtlananlar.add(aday.ham)
        else anlasilmayan.add(aday.ham)
      }
    }

    // Hiçbir ada bağlanmayan sonuç ("deneme çözdüm 30 doğru 5 yanlış") bir derse
    // yazılmaz ama sessizce de düşmez: kullanıcıya hangi ders olduğu sorulur.
    if (!onBolgeKullanildi) {
      const onBolge = temizMetin.slice(0, ilkAdBas)
      if (sonucIzVarMi(denemeParcasiniDuzenle(onBolge))) {
        const ilkSayi = /\d|(?:dogru|yanlis|bos)/.exec(onBolge)?.index ?? 0
        const ham = hazir.hamKesit(bolum.bas + ilkSayi, bolum.bas + parcaAnlamliSonu(onBolge))
        // Yalnız boş ("toplam 85 net 10 boş") kaydedilmez; başka veri yoksa yine sorulur.
        if (ham) (yalnizBosMu(onBolge) ? sessizAtlananlar : anlasilmayan).add(ham)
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
  // Toplam satırı kayıt değil denetimdir: ders ve grup sonuçlarının toplamına uymuyorsa sorulur.
  if (toplamSatirlari.length > 0) {
    const toplamDogru = dersler.reduce((t, d) => t + d.dogru, 0) + [...toplu.values()].reduce((t, g) => t + g.dogru, 0)
    const toplamYanlis = dersler.reduce((t, d) => t + d.yanlis, 0) + [...toplu.values()].reduce((t, g) => t + g.yanlis, 0)
    const uyar = (d: number | undefined, y: number | undefined) =>
      (d === undefined || d === toplamDogru) && (y === undefined || y === toplamYanlis)
    for (const satir of toplamSatirlari) {
      const tutar = satir.adaylar ? satir.adaylar.some((a) => uyar(a.dogru, a.yanlis)) : uyar(satir.dogru, satir.yanlis)
      if (!tutar && satir.ham) anlasilmayan.add(satir.ham)
    }
  }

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

const BUGUN_SOZU_DESENI = /(?<![a-z0-9])bugun(?:ku|de|den)?(?![a-z0-9])/

/** İki ders grubu arasındaki sayıları sol dersin kuyruğu ile sağ dersin ön sayısı arasında böler. */
function araSayilariBol(solOncedenSayiAldi: boolean, araSayilar: SayiOgesi[], kesit: string, aralikBas: number, sagSonrasiSayilar: SayiOgesi[], aralikSon = kesit.length): { sola: SayiOgesi[]; saga: SayiOgesi[] } {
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
    if (solToplamAldi) {
      // "felsefeden 30 soru 25 bir de din kültüründen 14 soru": etiketsiz sayının ardından
      // "bir de / sonra / ayrıca" geliyorsa sayı sağdaki derse değil soldakine aittir
      // (orada belirsiz çıplak sayı olarak sorulur), sağdaki ders kendi sayısıyla kalır (15. tur).
      const sonraki = araSayilar[i + 1]?.bas ?? aralikSon
      if (!s.toplamEtiketli && /(?<![a-z0-9])(?:sonra|ardindan|ayrica|bir\s+de)(?![a-z0-9])/.test(kesit.slice(s.son, sonraki))) return bol(i + 1)
      return bol(i)
    }
    // "dün tarih yaptım … bugün ise 20 felsefe 1 yanlış", "kimya yazılısı vardı … bugün 32 paragraf
    // 3 yanlış": "bugün" sözü soldaki sayısız adı başka bir zamana bırakır; hemen ardından ders
    // adı gelen ve ardında o dersin sonucu süren sayı o dersindir. Sola verilince sağdaki dersin
    // sonucu toplam sanılıyordu (19. tur). "matematik bugün 30 fizik 20" sağda toplam olduğu için girmez.
    const sagSonucuVar = sagSonrasiSayilar.length > 0 && sagSonrasiSayilar[0]!.tur !== 'toplam' && sagSonrasiSayilar[0]!.tur !== 'ulestirme'
    if (!solIsaretAldi && sagSonucuVar && BUGUN_SOZU_DESENI.test(kesit.slice(i === 0 ? aralikBas : araSayilar[i - 1]!.son, s.bas)) && /^\s*$/.test(kesit.slice(s.son, aralikSon))) {
      return bol(i)
    }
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
// "3 ders çalıştım", "5 dersimi ekler misin" ders adedidir; soru sayısı sanılırsa sonraki derse kayar.
// Denemede 1 ve 2 numaralı ad ("coğrafya-1 dersi", "tarih 2 dersinden") ders adedi değildir.
const DENEME_DERS_ADEDI_DESENI = /(?<![a-z0-9])(?:[3-9]|\d{2,})\s+(?:tane\s+)?ders(?:e|i|ten|te|de|den|ler\w*|im\w*|in)?(?![a-z0-9])/g
const NEREDEYSE_FULL_DESENI = /(?<![a-z0-9])(?:neredeyse|nerdeyse|hemen\s+hemen|az\s+kal(?:sin|di)\w*)\s+ful+(?:e|le|ledim|lemi\w*)?(?![a-z0-9])/g
const SINAV_SORU_ADEDI_DESENI =
  /(?<![a-z0-9])\d+\s+(?:tane\s+)?soru(?:da|dan|luk)(?![a-z0-9])(?!\s*,?\s*(?:\d|(?:dogru|yanlis|bos|net|[dyb])(?![a-z0-9])))/g
const DERS_ADEDI_DESENI = /(?<![a-z0-9])\d+\s+(?:tane\s+)?ders(?:e|i|ten|te|de|den|ler\w*|im\w*|in)?(?![a-z0-9])/g
const CALISMA_ADEDI_DESENI = /(?<![a-z0-9])\d+\s+(?:tane\s+)?calisma\w*(?![a-z0-9])/g
// "bir tane bile yanlışım yok": öndeki "bir" soru adedi değildir.
const YANLIS_YOK_BILE_DESENI =
  /(?<![a-z0-9])(?:(?:1|hic)\s+(?:tane\s+)?bile|hic)\s+yanlis\w*\s+(?:yok|yapmadi\w*)(?![a-z0-9])|(?<![a-z0-9])yanlis\w*\s+yapmadi\w*(?![a-z0-9])/g
// "1 tane bile soru çözmedim": hiç çözmediğini söyler; öndeki 1 soru adedi değildir
// (sohbet bunu çalışmadım niyeti olarak karşılar).
const HIC_COZMEDIM_BILE_DESENI =
  /(?<![a-z0-9])(?:1|hic)\s+(?:tane\s+)?bile\s+(?:[a-z]+\s+){0,2}[a-z]+(?:m[ae]d[iu]|[ae]m[ae]d[iu]|m[ae]mis)\w*(?![a-z0-9])/g
// "hepsi doğru değil 3 yanlış": olumsuzlanan "hepsi doğru" sonuç değildir.
const HEPSI_DOGRU_DEGIL_DESENI = /(?<![a-z0-9])(?:hepsi|tamami|tumu)(?:\s+d[ea])?\s+dogru\w*\s+degil\w*(?![a-z0-9])/g
// Sayıya dökülemeyen miktar: kayda uydurulmaz, öğrenciye sorulur.
const BELIRSIZ_SONUC_DESENI = new RegExp(
  '(?<![a-z0-9])(?:' +
    '(?:neredeyse|nerdeyse|hemen\\s+hemen)\\s+(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)' +
    '|yarisindan\\s+(?:fazlasi|azi|cogu)\\w*' +
    '|(?:cogu(?:nu)?|cogunlugu|bircogu|bazilari(?:ni)?|bazisi|birkac(?:i(?:ni)?)?|bir\\s+kac(?:i(?:ni)?)?|biraz(?:i(?:ni)?)?|baya\\w*|epey\\w*|cok|az|fazla)(?:\\s+tane(?:si)?|\\s+soru\\w*)?' +
    `)(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])` +
    `|(?<![a-z0-9])${SONUC_KOKU_DESENI}\\s+(?:cok|az|fazla|baya\\w*|epey\\w*)(?![a-z0-9])`,
  'g',
)
// Denemede sayıya dökülemeyen miktar ("kimyanın çoğu doğru", "fenden birkaçı yanlış",
// "fende neredeyse hepsi doğru"). "çok/az yanlış yaptım" denemede yorumdur (15. tur), girmez.
const DENEME_BELIRSIZ_SONUC_DESENI = new RegExp(
  '(?<![a-z0-9])(?:(?:neredeyse|nerdeyse|hemen\\s+hemen)\\s+(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)' +
    '|yarisindan\\s+(?:fazlasi|azi|cogu)\\w*|yarisina\\s+yakin\\w*' +
    '|cogu(?:nu)?|cogunlugu|bircogu|bazilari(?:ni)?|bazisi|birkac(?:i(?:ni)?)?|bir\\s+kac(?:i(?:ni)?)?|birazi(?:ni)?|bayagisi(?:ni)?|epeyi(?:si)?)' +
    `(?:\\s+tane(?:si)?)?(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])`,
  'g',
)
// "SONUÇ çok" kalıbının önünde sonucun kendi sayısı (12, 4ü, 3 tanesi) ya da "hepsi" varsa miktar bellidir.
const SAYILI_SONUC_ONU_DESENI = new RegExp(`(?:\\d${SAYI_ARA_EK_DESENI}?|(?<![a-z0-9])(?:hepsi|tamami|tumu)(?:\\s+d[ea])?)\\s*$`)
// "yarısı yanlış", "%80 doğru", "yüzde 90'ı doğru": toplamdan hesaplanır.
const ORAN_SONUC_DESENI = new RegExp(
  `(?<![a-z0-9])(?:(yarisi(?:ni|nda)?)|(?:%\\s*|yuzde\\s*)(\\d+)${IYELIK_EK_DESENI}?)(?:\\s+tane(?:si)?|\\s+soru\\w*)?(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])`,
  'g',
)
const PAYDA_SOZLERI: Record<string, number> = {
  ikide: 2, ucte: 3, dortte: 4, beste: 5, altida: 6, yedide: 7, sekizde: 8, dokuzda: 9, onda: 10,
}
const PAY_SOZLERI: Record<string, number> = {
  biri: 1, birini: 1, ikisi: 2, ikisini: 2, ucu: 3, ucunu: 3, dordu: 4, dordunu: 4,
  besi: 5, besini: 5, altisi: 6, altisini: 6, yedisi: 7, yedisini: 7, sekizi: 8, sekizini: 8, dokuzu: 9, dokuzunu: 9,
}
const KESIR_ORAN_DESENI = new RegExp(
  `(?<![a-z0-9])(?:(${Object.keys(PAYDA_SOZLERI).join('|')})\\s+(${Object.keys(PAY_SOZLERI).join('|')})|(ceyregi(?:ni)?))(?:\\s+tane(?:si)?|\\s+soru\\w*)?(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])`,
  'g',
)
// "5te 1i yanlış", "4te 3ü doğru": rakamla söylenmiş kesir (beşte biri). Payda tek basamaklı
// olmalı ve pay iyelik eki almalı; "40'ta 35'i doğru" 40 soruda 35 doğrudur, oran değil.
const RAKAM_KESIR_DESENI = new RegExp(
  `(?<![a-z0-9])([2-9])\\s*'?\\s*(?:de|da|te|ta)\\s+([1-8])\\s*'?\\s*(?:s?[iu]|[iu]n[iu]|s[iu]n[iu])(?:\\s+tane(?:si)?|\\s+soru\\w*)?(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])`,
  'g',
)
// "35 36 doğru", "8 10 arası yanlış": yaklaşık aralık kesin sayı değil, sorulur.
const ARALIK_SONUC_DESENI = new RegExp(
  `(?<![a-z0-9])(\\d+)\\s*(?:[-–]|\\s+)\\s*(\\d+)(?:\\s+tane(?:si)?|\\s+soru\\w*)?(?:\\s+(?:arasi\\w*|civari\\w*|falan|filan|gibi|kadar))?(?:\\s+d[ea])?\\s+${SONUC_KOKU_DESENI}(?![a-z0-9])`,
  'g',
)
// "4ünü yapamadım", "3 tanesini bilemedim", "5 tane kaçırdım": boş mu yanlış mı belirsiz.
const BELIRSIZ_SONUC_FIILI_DESENI = new RegExp(
  `(?<![a-z0-9])\\d+(?:${SAYI_ARA_EK_DESENI}|\\s+soru\\w*)?${SONUC_BAGLACI_DESENI}(?:\\s+d[ea])?\\s+(?:yapama|cozeme|bileme|kacir)(?:d[iu](?:m|k)?|mis\\w*)(?![a-z0-9])`,
  'g',
)
// "geometri 20 soru hepsini doğru yaptım sayılır 1 tane hariç"
const HARIC_SAYISI_DESENI = new RegExp(
  `(?<![a-z0-9])(\\d+)(?:${SAYI_ARA_EK_DESENI}|\\s+soru\\w*)?\\s+(?:haric|disinda)(?![a-z0-9])`,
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
  const ekle = (tur: SayiOgesi['tur'], deger: number, es: RegExpExecArray, sonuc?: SonucEtiketi, payda?: number) => {
    const bas = es.index ?? 0
    ogeler.push({
      tur,
      deger,
      bas,
      son: bas + es[0].length,
      toplamEtiketli: false,
      ...(payda !== undefined ? { payda } : {}),
      ...(sonuc ? { sonuc } : {}),
    })
  }
  let temiz = bosluklaMaskele(kesit, DERS_ADEDI_DESENI, (es) => {
    const bas = es.index ?? 0
    dersAdetleri.push({ bas, son: bas + es[0].length })
  })
  // "şu iki çalışmamı ekler misin": çalışma adedi ders adedi gibidir, soru sayısı değil.
  temiz = bosluklaMaskele(temiz, CALISMA_ADEDI_DESENI)
  temiz = bosluklaMaskele(temiz, YANLIS_YOK_BILE_DESENI, (es) => ekle('yanlis', 0, es))
  temiz = bosluklaMaskele(temiz, HIC_COZMEDIM_BILE_DESENI)
  temiz = bosluklaMaskele(temiz, HEPSI_DOGRU_DEGIL_DESENI)

  // "hepsini doğru ... 1 tane hariç": hariç tutulan dışındakiler doğru kabul edilir.
  const hepsiEslesmeleri = [...temiz.matchAll(HEPSI_DOGRU_COKLU_DESENI)].map((es) => ({
    bas: es.index ?? 0,
    son: (es.index ?? 0) + es[0].length,
    kullanildi: false,
  }))
  for (const es of [...temiz.matchAll(HARIC_SAYISI_DESENI)]) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    const hepsi = hepsiEslesmeleri.find((h) => {
      if (h.kullanildi) return false
      const ara = h.son <= bas ? temiz.slice(h.son, bas) : temiz.slice(son, h.bas)
      return ara.length <= 60 && !/[.!?\n]/.test(ara)
    })
    if (!hepsi) continue
    hepsi.kullanildi = true
    ogeler.push({ tur: 'kalan-dogru', deger: 0, bas: hepsi.bas, son: hepsi.son, toplamEtiketli: false })
    ogeler.push({ tur: 'bos', deger: Number(es[1]), bas, son, toplamEtiketli: false })
    temiz = temiz.slice(0, hepsi.bas) + ' '.repeat(hepsi.son - hepsi.bas) + temiz.slice(hepsi.son)
    temiz = temiz.slice(0, bas) + ' '.repeat(son - bas) + temiz.slice(son)
  }

  for (const es of [...temiz.matchAll(BELIRSIZ_SONUC_DESENI)]) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    // "12 yanlış çok mu sence": sayıdan sonraki "yanlış" kesin sayıdır, belirsiz değildir.
    // "dördü yanlış çok yoruldum", "hepsi doğru çok rahatladım" (13. tur): sonucun sayısı zaten
    // söylenmiş; ardındaki "çok/baya" sonraki yorumun zarfıdır, miktar değildir.
    if (es[2] && (SAYILI_SONUC_ONU_DESENI.test(temiz.slice(0, bas)) || /^\s+m[iu](?![a-z0-9])/.test(temiz.slice(son)))) continue
    ekle('belirsiz', 0, es as unknown as RegExpExecArray, (es[1] ?? es[2]) as SonucEtiketi)
    temiz = temiz.slice(0, bas) + ' '.repeat(son - bas) + temiz.slice(son)
  }
  for (const es of [...temiz.matchAll(ARALIK_SONUC_DESENI)]) {
    const n1 = Number(es[1])
    const n2 = Number(es[2])
    const arasiVar = /(?:arasi|civari|falan|filan|gibi|kadar)/.test(es[0]) || /[-–]/.test(es[0])
    if (!(n2 > n1 && (arasiVar ? n2 - n1 <= 20 : n2 - n1 <= 2 && n1 % 10 !== 0))) continue
    const bas = es.index ?? 0
    const son = bas + es[0].length
    ekle('belirsiz', 0, es as unknown as RegExpExecArray, es[3] as SonucEtiketi)
    temiz = temiz.slice(0, bas) + ' '.repeat(son - bas) + temiz.slice(son)
  }
  temiz = bosluklaMaskele(temiz, BELIRSIZ_SONUC_FIILI_DESENI, (es) => ekle('belirsiz', 0, es))
  temiz = bosluklaMaskele(temiz, ORAN_SONUC_DESENI, (es) => ekle('oran', es[1] ? 50 : Number(es[2]), es, es[3] as SonucEtiketi, 100))
  for (const es of [...temiz.matchAll(KESIR_ORAN_DESENI)]) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    const payda = es[3] ? 4 : PAYDA_SOZLERI[es[1]!]!
    const pay = es[3] ? 1 : PAY_SOZLERI[es[2]!]!
    if (pay >= payda) continue
    ekle('oran', pay, es as unknown as RegExpExecArray, es[4] as SonucEtiketi, payda)
    temiz = temiz.slice(0, bas) + ' '.repeat(son - bas) + temiz.slice(son)
  }
  for (const es of [...temiz.matchAll(RAKAM_KESIR_DESENI)]) {
    const payda = Number(es[1])
    const pay = Number(es[2])
    if (pay >= payda) continue
    const bas = es.index ?? 0
    ekle('oran', pay, es as unknown as RegExpExecArray, es[3] as SonucEtiketi, payda)
    temiz = temiz.slice(0, bas) + ' '.repeat(es[0].length) + temiz.slice(bas + es[0].length)
  }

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
  for (const oran of oranlar) {
    // Yüzde ya da kesir tam sayı çıkmıyorsa (25'in yarısı) hangi sayının kastedildiği bilinmez.
    const payda = oran.payda ?? 100
    const deger = toplam !== undefined && (toplam * oran.deger) % payda === 0
      ? (toplam * oran.deger) / payda
      : Number.NaN
    if (!Number.isInteger(deger)) {
      eksik = true
      continue
    }
    if (oran.sonuc === 'dogru') d = d === null || d === deger ? deger : Number.NaN
    if (oran.sonuc === 'yanlis') y = y === null || y === deger ? deger : Number.NaN
    if (oran.sonuc === 'bos') b = b === null || b === deger ? deger : Number.NaN
  }
  if ([d, y, b].some((x) => x !== null && Number.isNaN(x))) return null
  // Kalan, oranlar hesaplandıktan sonra bulunur: "dörtte biri boş gerisi doğru" (16 → 4 boş, 12 doğru).
  // Hesaplanamayan oran varken kalan bilinemez.
  if (kalan !== undefined) {
    if (eksik && oranlar.length > 0) return null
    if (toplam === undefined || (kalan === 'dogru' && d !== null) || (kalan === 'yanlis' && y !== null) || (kalan === 'bos' && b !== null)) return null
    const kalanSayi = toplam - (d ?? 0) - (y ?? 0) - (b ?? 0)
    if (kalanSayi < 0) return null
    if (kalan === 'dogru') d = kalanSayi
    if (kalan === 'yanlis') y = kalanSayi
    if (kalan === 'bos') b = kalanSayi
  }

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
  // "fiziki olarak çok yoruldum", "edebi bir dil": dersten türeyen sıfat sayıyla gelmedikçe ders
  // adı değildir (sayılı dikte biçimi "fiziki 24 soru" önişlemede zaten "fizik" olur) (19. tur).
  if (/^(?:fiziki|edebi|kimyevi|cografi|biyolojik)$/.test(kesit.slice(grup.bas, grup.son).trim())) return true
  // "okulda kimya yazılısı vardı o yüzden …": sayısız ad olayın adıdır, çalışma kaydı değil (19. tur).
  if (/^\s+(?:[a-z]+\s+)?(?:yazili|sinav|quiz)\w*\s+(?:var|vardi|vardir|oldu|olacak|oldugu)(?![a-z0-9])/.test(kesit.slice(grup.son, sonrakiBas))) return true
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
// "testten 20 felsefe sorusu", "4. testten 20 soru": ayrılma ekli test sözünün ardındaki sayı
// testin numarası değil, o testten çözülen soru adedidir (19. tur).
const TEST_LISTESI_DESENI =
  /(?<![a-z0-9])test(?!(?:ten|den|lerden|inden|lerinden)(?![a-z0-9]))\w*\s+\d+(?![a-z0-9])(?!\s+(?:tane|soru|dogru|yanlis|bos|net))(?:\s*(?:,|ve|ile|-)?\s*(?:test\w*\s+)?\d+(?![a-z0-9])(?!\s+(?:tane|soru|dogru|yanlis|bos|net)))*/g

/**
 * "2 test 24'er soruluk" = 48 soru, "3x16 soru" = 48, "biri 12 biri 16 soru" = 28,
 * "her test 12 soru … 3 test" = 36, "test 5 ve test 6 her biri 13 soru" = 26.
 * Test adedi tek başına soru sayısı değildir; test başına soru da söylenmişse
 * toplam kesin hesaplanır.
 */
function soruCarpimlariniAc(kesit: string): string {
  let m = kesit
  // "limit testi 2 tane", "paragraf testinden 3 tane": adet ardda söylenmiş test sayısıdır ("2 test").
  m = desenleDegistir(
    m,
    /(?<![a-z0-9])test(?:i|ten|den|inden)?\s+(\d+)\s+tane(?!\s+(?:soru|dogru|yanlis|bos))(?![a-z0-9])/,
    (es) => `${es[1]} test`,
  )
  // "bir düzine" = 12, "yarım düzine" = 6, "N düzine" = 12 * N.
  m = desenleDegistir(m, /(?<![a-z0-9])(\d+)\s+duzine\w*(?![a-z0-9])/, (es) => String(Number(es[1]) * 12))
  m = desenleDegistir(m, /(?<![a-z0-9])yarim\s+duzine\w*(?![a-z0-9])/, () => '6')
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
const SIRA_EKI_DESENI = "(?:\\.|'?(?:inci|nci|unci|uncu|ncu))"
const SIRALI_SORU_LISTE_DESENI = new RegExp(
  `(?<![a-z0-9])((?:\\d+\\s*(?:${SIRA_EKI_DESENI}\\s*)?(?:(?:,|ve|ile)\\s*)?)*\\d+\\s*${SIRA_EKI_DESENI}\\s*)soru\\w*`,
  'g',
)

function siraliSorulariAc(kesit: string, testListesiAc = true): string {
  let m = kesit
  for (const es of kesit.matchAll(SIRALI_SORU_LISTE_DESENI)) {
    let bas = es.index ?? 0
    let listeMetin = es[1]!
    // "tarih 1 2. soru" gibi numaralı ders adındaki 1/2 soru numarası sanılmasın.
    const onDers = /(?:tarih|tar|cografya|cog)\s+$/.exec(kesit.slice(0, bas))
    const onNumara = onDers ? /^([12]\s+)/.exec(listeMetin) : null
    if (onNumara) {
      bas += onNumara[1]!.length
      listeMetin = listeMetin.slice(onNumara[1]!.length)
    }
    const son = (es.index ?? 0) + es[0].length
    const adet = (listeMetin.match(/\d+/g) ?? []).length
    if (adet === 0) continue
    const ardi = kesit.slice(son)
    const sonuc = /^(?:\s+(?:d[ea]|ise))?\s+(yanlis|bos)\w*(?:\s+(?:yaptim|biraktim|cikti|oldu|gitti))?(?![a-z0-9])/.exec(ardi)
    const haric = /^\s+(?:haric|disinda)\s+(?:hepsi(?:ni)?|tamami(?:ni)?|gerisi(?:ni)?|kalani)(?:\s+d[ea])?\s+dogru\w*(?:\s+(?:yaptim|cikti))?(?![a-z0-9])/.exec(ardi)
    const cozulmedi = /^\s+(?:yapama|cozeme|bileme|cozme|yapma|atla)\w*/.exec(ardi)
    if (sonuc) m = araligaYaz(m, bas, son + sonuc[0].length, `${adet} ${sonuc[1]}`)
    else if (haric) m = araligaYaz(m, bas, son + haric[0].length, `${adet} bos kalani dogru`)
    else if (cozulmedi) m = araligaYaz(m, bas, son + cozulmedi[0].length)
    else m = araligaYaz(m, bas, bas + listeMetin.length)
  }
  if (!testListesiAc) return m
  // "test 7 bitti", "testi 1 ve 2": numara, test adedi değil.
  return desenleDegistir(m, TEST_LISTESI_DESENI, (es) => es[0].replace(/\d+/g, (s) => ' '.repeat(s.length)))
}

// Çalışma fiilinin geniş zamanı ("birazdan 40 soru çözerim herhalde", "akşam yaparım") da
// henüz yapılmamış işi anlatır; gelecek gibi plandır (18. tur).
const GELECEK_FIILI_DESENI =
  /(?<![a-z0-9])(?:[a-z]+(?:[ae]c[ae]k|[ae]c[ae]g|[ae]c[ae]m|[iu]c[ae]m)\w*|(?:cozer|yapar|bakar|bitirir|halleder|calisir|okur|ugrasir)(?:im|iz))(?![a-z0-9])/g
const VARSAYIM_FIILI_DESENI = /(?<![a-z0-9])[a-z]+(?:saydi|seydi)[a-z]*(?![a-z0-9])/g
const BASKASI_YUKLEMI_DESENI = /(?<![a-z0-9])(?:(?:coz|yap|bak|bitir|ver)(?:mis|mus)|verdi)(?![a-z0-9])/g
// Gelecek cümlesinin başını bulmak için: noktalama, bağlaç, geçmiş zamanlı fiil ve sonuç sözü.
const ZAMAN_SINIRI_DESENI =
  /(?:[,.;!?]|(?<![a-z0-9])(?:bugun\w*|ama|fakat|ancak|simdi|sonra|[a-z]+(?:d[iu]m|t[iu]m|mis(?:im|tim)|mus(?:um|tum))|(?:dogru|yanlis|bos)\w*)(?![a-z0-9]))/g

const YARIN_PLAN_KAPANISI_DESENI =
  /(?<![a-z0-9])(?:var(?:dir|di)?|oldugu\s+icin|(?:o|bu)\s+yuzden|diye)(?![a-z0-9])(?:\s+(?:o|bu)\s+yuzden(?![a-z0-9]))?/

const GORUS_SORUSU_DESENI =
  /(?<![a-z0-9])(?:az|cok|fazla|yeter\w*|iyi|kotu|normal|mantikli|zor|kolay)\s+m[iu](?:\s+(?:sence|acaba|ya))?(?![a-z0-9])/g
const GORUS_SOZU_DESENI = /(?<![a-z0-9])(?:sence|acaba)(?![a-z0-9])/
// "dünden 10 fazla", "dünkünden 2 az yanlışım var", "düne göre 5 eksik": kıyas sayısı.
const DUN_KIYAS_DESENI =
  /(?<![a-z0-9])dun(?:ku|ki)?n?(?:den|dan|e)(?:\s+gore)?\s+(\d+)\s+(?:(?:soru|tane)\w*\s+)?(?:daha\s+)?(fazla|az|eksik)(?:\s+((?:dogru|yanlis|bos|net)\w*))?(?:\s+(?:var|yaptim|cozdum|cikti))?(?![a-z0-9])/g
// "iki katı 40", "2 katı": dünkünün katı.
const KAT_KIYAS_DESENI = /(?<![a-z0-9])(\d+)\s+kat(?:i|ini)?(?:\s+(?:fazla|daha))?(?![a-z0-9])/g
const DUN_SOZU_DESENI = /(?<![a-z0-9])dun(?:ku)?(?![a-z0-9])/g

/**
 * Dünle kıyas sayısı bugünün kaydı değildir. Dünkü tek sayı söylendiyse ve bugün başka
 * sayı yoksa bugünkü sayı kesin hesaplanır ("dün 40 matematik çözmüştüm bugün dünden 10
 * fazla" → 50); yoksa kıyas sözü maskelenir, sorulmaz da ("bugün 60 soru dünden 15 fazla").
 * Sonuç kıyası ("dünkünden 2 az yanlışım var") hiçbir zaman hesaplanmaz.
 */
function dunKiyasiniCoz(norm: string): string {
  let m = norm
  const dunkuSayi = (kiyasBas: number): number | null => {
    const dun = [...m.slice(0, kiyasBas).matchAll(DUN_SOZU_DESENI)][0]
    if (!dun) return null
    const segBas = (dun.index ?? 0) + dun[0].length
    const bugun = /(?<![a-z0-9])bugun\w*/.exec(m.slice(segBas, kiyasBas))
    if (!bugun) return null
    const sayilar = m.slice(segBas, segBas + bugun.index).match(/\d+/g) ?? []
    return sayilar.length === 1 ? Number(sayilar[0]) : null
  }
  // Bugün kısmında kıyastan başka sayı varsa ("iki katı 40") o sayı söylenmiştir; hesap gerekmez.
  const bugunBaskaSayiYok = (bas: number, son: number) => {
    const bugun = [...m.slice(0, bas).matchAll(/(?<![a-z0-9])bugun\w*/g)].pop()
    const segBas = bugun ? (bugun.index ?? 0) : bas
    return !/\d/.test(m.slice(segBas, bas) + m.slice(son))
  }
  for (const es of m.matchAll(DUN_KIYAS_DESENI)) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    const dunku = es[3] ? null : dunkuSayi(bas)
    const deger = dunku === null ? null : es[2] === 'fazla' ? dunku + Number(es[1]) : dunku - Number(es[1])
    m = araligaYaz(m, bas, son, deger !== null && deger > 0 && bugunBaskaSayiYok(bas, son) ? String(deger) : '')
  }
  for (const es of m.matchAll(KAT_KIYAS_DESENI)) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    const dunku = dunkuSayi(bas)
    const deger = dunku === null ? null : dunku * Number(es[1])
    m = araligaYaz(m, bas, son, deger !== null && deger > 0 && bugunBaskaSayiYok(bas, son) ? String(deger) : '')
  }
  return m
}

/**
 * Soru kipinde bugünün kaydı olmayan zaman parçaları: gelecek ("yarın 50 fizik
 * çözeceğim"), varsayım ("20 mi yapsaydım"), başkasının/öğretmenin sayısı,
 * gelecek deneme geri sayımı, deneme sırası ve dünkü dersle birlikte anılan
 * sayı ("dün 50 fizik çözmüştüm bugün de 30").
 */
function soruKipiZamanMaskele(norm: string): string {
  let m = norm
  m = desenleDegistir(
    m,
    /(?<![a-z0-9])deneme\w*(?:\s+sinav\w*)?\s+(?:\d+\s+(?:gun|hafta|ay|saat)\w*|az)\s+(?:kaldi|var)(?![a-z0-9])/,
    () => '',
  )
  m = desenleDegistir(
    m,
    /(?<![a-z0-9])(?:(?:sinifta|okulda|denemede|sinavda)\s+)*\d+\s*\.\s*(?:oldum|olduk|ciktim|bitirdim)(?:\s+(?:denemede|sinavda|sinifta))?(?![a-z0-9])/,
    () => '',
  )
  const sinirlar = [...m.matchAll(ZAMAN_SINIRI_DESENI)].map((es) => ({ bas: es.index ?? 0, son: (es.index ?? 0) + es[0].length }))
  for (const es of m.matchAll(GELECEK_FIILI_DESENI)) {
    const fiilBas = es.index ?? 0
    const sinirSonu = Math.max(0, ...sinirlar.filter((s) => s.son <= fiilBas).map((s) => s.son))
    const yarin = [...m.slice(sinirSonu, fiilBas).matchAll(/(?<![a-z0-9])yarin(?![a-z0-9])/g)][0]
    const bas = yarin ? sinirSonu + (yarin.index ?? 0) : sinirSonu
    const son = fiilBas + es[0].length
    // "yarın 60 mat çözecem bugün 35 çözdüm": bugünkü sayının dersi söylenmemişse
    // plandaki tek ders onun dersidir; yalnız plandaki sayılar silinir, ad kalır. Planda
    // sayı yoksa ("yarın kimyaya bakacağım bugün 20 soru") karşılaştırma değildir, ders sorulur.
    const bugunkuSayi = /\d/.test(m.slice(bas, fiilBas))
      ? /^\s*(?:ama\s+|ise\s+)?bugun\w*\s+(?:d[ea]\s+)?\d+[^.,;\n]*/.exec(m.slice(son))
      : null
    const planDersleri = bugunkuSayi ? dersleriTara(m.slice(bas, son), SORU_HEDEFLERI, []) : []
    if (bugunkuSayi && planDersleri.length === 1 && dersleriTara(bugunkuSayi[0], SORU_HEDEFLERI, []).length === 0) {
      const ders = planDersleri[0]!
      m = araligaYaz(m, bas, bas + ders.bas)
      m = araligaYaz(m, bas + ders.son, son)
      continue
    }
    m = araligaYaz(m, bas, son)
  }
  for (const es of m.matchAll(VARSAYIM_FIILI_DESENI)) {
    const fiilBas = es.index ?? 0
    const sinirSonu = Math.max(0, ...sinirlar.filter((s) => s.son <= fiilBas).map((s) => s.son))
    m = araligaYaz(m, sinirSonu, fiilBas + es[0].length)
  }
  for (const es of m.matchAll(BASKASI_YUKLEMI_DESENI)) {
    const fiilBas = es.index ?? 0
    const sinirSonu = Math.max(0, ...sinirlar.filter((s) => s.son <= fiilBas).map((s) => s.son))
    if (/\d/.test(m.slice(sinirSonu, fiilBas))) m = araligaYaz(m, sinirSonu, fiilBas + es[0].length)
  }
  // Fiilsiz "yarın …" ("yarın 50 fizik çözsem yeter mi", "yarın 6. deneme var o yüzden bugün …") de plandır.
  // Plan "var"la ya da gerekçe sözüyle kapanır: "yarın tarih yazılısı var (o yüzden) tarihten
  // 38 soru çözdüm" yazılının bugünkü çalışmaya gerekçesidir, sonrası bugünündür.
  for (const es of m.matchAll(/(?<![a-z0-9])yarin(?![a-z0-9])/g)) {
    const bas = es.index ?? 0
    const sinirBas = sinirlar.find((s) => s.bas > bas)?.bas ?? m.length
    const kapanis = YARIN_PLAN_KAPANISI_DESENI.exec(m.slice(bas, sinirBas))
    const son = kapanis ? bas + kapanis.index + kapanis[0].length : sinirBas
    m = araligaYaz(m, bas, son)
  }
  // "sence 30 paragraf az mı ben bugün 30 paragraf çözdüm": görüş sorusundaki sayı kayıt
  // değildir. Görüş sorusu kesin olmalı ("sence/acaba" var ya da sayısı sonra yeniden
  // söyleniyor) ve sonrasında başka sayı kalmalı; tek başına "matematik 40 soru az mı"
  // ya da "fizik 20 soru iyi mi 2 yanlış" çözülen sayıyı söyler.
  for (const es of m.matchAll(GORUS_SORUSU_DESENI)) {
    const soruSon = (es.index ?? 0) + es[0].length
    const bas = Math.max(0, ...sinirlar.filter((s) => s.son <= (es.index ?? 0)).map((s) => s.son))
    const soru = m.slice(bas, soruSon)
    const sayilar = soru.match(/\d+/g) ?? []
    if (sayilar.length === 0) continue
    const kalanSayilar = new Set(m.slice(soruSon).match(/\d+/g) ?? [])
    const gorus = GORUS_SOZU_DESENI.test(soru) || sayilar.every((s) => kalanSayilar.has(s))
    if (gorus && kalanSayilar.size > 0) m = araligaYaz(m, bas, soruSon)
  }
  m = dunKiyasiniCoz(m)
  for (const es of m.matchAll(/(?<![a-z0-9])(?:dun(?:ku)?|evvelsi\s+gun|onceki\s+gun)(?![a-z0-9])/g)) {
    const bas = (es.index ?? 0) + es[0].length
    const bugun = /(?<![a-z0-9])bugun\w*/.exec(m.slice(bas))
    if (!bugun) continue
    const son = bas + bugun.index
    const dunku = m.slice(bas, son)
    let maskeli = dunku.replace(/\d+(?:'?[a-z]+)?(?:\s+(?:soru\w*|tane))?/g, (s) => ' '.repeat(s.length))
    // "dün 40 kimya yaptım bugün 30 kimya": bugün bir ders anılıyorsa dünkü ad
    // da düşer, yoksa sayısız kalan ad bugünkü sayıları kendine çeker. Bugün ad yoksa
    // ("dün 50 fizik çözmüştüm bugün de 30") dünkü ad bugünkü sayının dersidir, kalır.
    // Bugünün ilk sayısı başka bir dersle söyleniyorsa ("dün 25 tarih yaptım … bugün ise 20
    // felsefe") dünkü ad da bugüne ait değildir; kalsaydı "tarih" diye sorulurdu (19. tur).
    {
      const bugunKismi = m.slice(son)
      const bugunkuBulgular = dersleriTara(bugunKismi, SORU_HEDEFLERI, [])
      const bugunkuDersler = new Set(bugunkuBulgular.map((d) => d.hedef))
      // Bugünün ilk sayısı kendi dersiyle söylenmiş mi ("bugün ise 20 felsefe", "bugün fizik 20")?
      // "bugün de 28 çözdüm … kimyadan 26" ise 28'in dersi dünkü addır, ad kalır.
      const ilkSayi = /\d/.exec(bugunKismi)?.index
      const ilkDers = bugunkuBulgular[0]
      const bugunKendiDersli =
        ilkDers !== undefined && (ilkSayi === undefined || ilkDers.bas < ilkSayi || /^\d+\s+$/.test(bugunKismi.slice(ilkSayi, ilkDers.bas)))
      // Sayısız dünkü ad yalnız bugün kendi dersiyle söylenince düşer ("dün fizik çalıştım bugün 25
      // kimya"); "dün fizik çalıştım bugün de 30 çözdüm"de 30'un dersi odur, kalır.
      const sayiMaskelendi = maskeli !== dunku
      for (const d of dersleriTara(maskeli, SORU_HEDEFLERI, [])) {
        if (bugunKendiDersli || (sayiMaskelendi && bugunkuDersler.has(d.hedef))) maskeli = araligaYaz(maskeli, d.bas, d.son)
      }
    }
    m = m.slice(0, bas) + maskeli + m.slice(son)
  }
  return m
}

/**
 * Bütün kiplerde: tuzak sayıları (yayın adı, saat, sıra numarası, sıralama…)
 * boşlukla maskeler ve "20+5" toplamasını açar. Ondalık sayı gibi ne olduğu
 * sorulması gerekenler ham hâliyle döner.
 */
/**
 * Deneme anlatımında "önceki denemede 64.5 yapmıştım", "ortalamam 72.25" gibi
 * kıyas sözünden sonra gelen ondalık sayı geçmişin netidir; sonuç değildir ve
 * sorulmaz (güncel net deneme çözümünde ayrıca alınır).
 */
const KIYAS_ONCESI_DESENI = /(?:onceki|gecen|ortalama\w*|hedef\w*|eskiden|evvelki)\s+(?:\S+\s+){0,3}$/
// "önceki yazdıklarımı silme, üstüne ekle": ardından ortaç (-dık/-diği) gelen "önceki/geçen/eski"
// geçmiş sonuç değil, Rabi'ye söylenen sözdür; kıyas başlatmaz (18. tur).
const KIYAS_ORTAC_DEGIL = '(?!\\s+[a-z]+[dt][iu][kg](?:lar|ler|[iu]m|[iu]n)\\w*)'
const KIYAS_BASLANGIC_GENIS_DESENI = new RegExp(
  String.raw`(?<![a-z0-9])(?:gecen${KIYAS_ORTAC_DEGIL}(?:\s+(?:hafta|ay|gun|sefer|deneme\w*|tyt\w*|ayt\w*|ydt\w*|sozel\w*|sayisal\w*|esit\s+agirlik\w*|okul\w*))?|onceki${KIYAS_ORTAC_DEGIL}(?:\s+(?:deneme\w*|hafta|ay|sefer|tyt\w*|ayt\w*|ydt\w*))?|evvelki${KIYAS_ORTAC_DEGIL}|eski${KIYAS_ORTAC_DEGIL}|dun(?:ku)?|(?:(?:sinif|okul|genel|turkiye)\s+)?ortalama\w*|hedef\w*|kankam\w*|arkadasim\w*|kardesim\w*|(?:(?:sinif|okul|sube|dershane|kurs|turkiye|il|ilce)\s+)?(?:birincisi|ikincisi|ucuncusu)(?!\s+ol\w*)|(?:o|onun)(?=\s+(?!zaman|yuzden|kadar|da\s+var)(?:[a-z]+\s+){0,3}\d))(?![a-z0-9])`,
  'g',
)
const KIYAS_SIFIRLAMA_TEK_DESENI =
  /(?<![a-z0-9])(?:bu\s+(?:deneme\w*|sefer|tyt\w*|ayt\w*|ydt\w*|sinav\w*)|bunda|simdi|bugun|su\s+an|ama|fakat|lakin|ancak|benimki\w*|bense|bende|benim|ben)(?![a-z0-9])/
const KIYAS_GECMIS_SONU_DESENI =
  /(?<![a-z0-9])\d+(?:[.,]\d+)?\s*'?\s*(?:(?:dogru|yanlis|bos|net|soru)(?:y?d[iu]|t[iu])|y?[dt][iu])(?:m|k)?(?![a-z0-9])/
const KISI_SIFIRLAMA_DESENI = /(?<![a-z0-9])(?:benimki\w*|bense|bende|benim|ben)(?![a-z0-9])/
/** "yapmıştım", "çözmüştüm", "28di": dünkü sonucun geçmiş kipte söylendiğini gösterir. */
const DUN_GECMIS_KIPI_DESENI = /(?<![a-z0-9])(?:[a-z]+m[iu]st[iu](?:m|k|n)?|\d+\s*'?\s*y?[dt][iu](?:m|k)?)(?![a-z0-9])/

/**
 * Denemede geçmiş/hedef/ortalama/başkası kıyas parçalarının maskelenecek
 * aralıklarını bulur. Kıyasın içindeki ders adı, hemen ardından güncel ders
 * sonucu geliyorsa korunur ("geçen deneme türkçe 28 doğruydu bu sefer 33 doğru 5 yanlış").
 */
function denemeKiyasAraliklari(norm: string): { bas: number; son: number }[] {
  const araliklar: { bas: number; son: number }[] = []
  let imlec = 0
  for (const es of norm.matchAll(KIYAS_BASLANGIC_GENIS_DESENI)) {
    const bas = es.index ?? 0
    if (bas < imlec) continue
    const araBas = bas + es[0].length
    const kalan = norm.slice(araBas)
    const cumleBitisi = /[.!?\n]/.exec(kalan)?.index
    const cumleSonu = cumleBitisi !== undefined ? araBas + cumleBitisi : norm.length
    const cumleIci = norm.slice(araBas, cumleSonu)
    const oMi = es[0] === 'o' || es[0] === 'onun'
    if (oMi && !KISI_SIFIRLAMA_DESENI.test(cumleIci)) continue
    // "dün girdiğim deneme: …" bugünkü denemeyi anlatır; "dün" ancak karşısında bugün /
    // bu sefer / ama varsa ya da geçmiş kipte söylendiyse ("dün de 30 doğru yapmıştım") kıyastır.
    if (/^dun/.test(es[0]) && !KIYAS_SIFIRLAMA_TEK_DESENI.test(cumleIci) && !DUN_GECMIS_KIPI_DESENI.test(cumleIci)) continue

    const sifirEs = KIYAS_SIFIRLAMA_TEK_DESENI.exec(cumleIci)
    let spanSon: number
    if (sifirEs?.index !== undefined) {
      spanSon = araBas + sifirEs.index
      // "hedefim matematikte 32 doğruydu 26 doğru 6 yanlışta kaldım ama diğer dersler kurtardı":
      // sıfırlayıcıdan (ama) önce geçmiş kipli kıyas sayısı kıyası bitirmişse ardındaki sonuç
      // günceldir; yoksa güncel sonuç da sessizce düşüyordu (15. tur).
      const gecmisSonu = KIYAS_GECMIS_SONU_DESENI.exec(cumleIci.slice(0, sifirEs.index))
      if (gecmisSonu?.index !== undefined) {
        const aday = araBas + gecmisSonu.index + gecmisSonu[0].length
        if (/\d/.test(norm.slice(aday, spanSon))) spanSon = aday
      }
    } else {
      spanSon = cumleSonu
      // "hedefim matematikte 35 doğruydu 29 doğru 6 yanlışta kaldım": geçmiş kipli
      // kıyas sayısı ("doğruydu", "netti") kıyası bitirir; ardındaki sonuç günceldir.
      const gecmisSonu = KIYAS_GECMIS_SONU_DESENI.exec(cumleIci)
      if (gecmisSonu?.index !== undefined) {
        const aday = araBas + gecmisSonu.index + gecmisSonu[0].length
        if (/\d/.test(norm.slice(aday, cumleSonu))) spanSon = aday
      }
      const dersler = dersleriTara(norm.slice(bas, spanSon), TUM_AD_HEDEFLERI, [], false)
      const sonrakiDers = dersler.find((d) => /\d/.test(norm.slice(bas, bas + d.bas)))
      if (sonrakiDers) spanSon = bas + sonrakiDers.bas
    }
    if (spanSon <= bas) continue

    const kesim = norm.slice(bas, spanSon)
    if (!/\d/.test(kesim)) continue
    if (/(?<![a-z0-9])soru\w*\s+(?:daha\s+)?(?:az|eksik|fazla)(?![a-z0-9])/.test(kesim)) continue
    const kisiKiyasi = /^(?:kankam|arkadasim|kardesim|o|onun)|(?:birincisi|ikincisi|ucuncusu)$/.test(es[0])
    const netVarIc = /(?<![a-z0-9])net\w*(?![a-z0-9])/.test(kesim)
    const sonucVarIc = /(?<![a-z0-9])(?:dogru|yanlis|bos)\w*(?![a-z0-9])/.test(kesim) || /\d\s*[dyb](?![a-z0-9])/.test(kesim)
    // Ders sonucu yoksa (yalnız net), 2. turun net kıyas kuralı güncel neti koruyarak çözer.
    if (netVarIc && !sonucVarIc && !kisiKiyasi) continue

    const icDersler = dersleriTara(kesim, TUM_AD_HEDEFLERI, [], false)
    if (icDersler.length === 0) {
      araliklar.push({ bas, son: spanSon })
    } else {
      const kuyruk = norm.slice(spanSon)
      const kuyrukDersler = dersleriTara(kuyruk, TUM_AD_HEDEFLERI, [], false)
      const ilkKuyruk = kuyruk.slice(0, kuyrukDersler[0]?.bas ?? kuyruk.length)
      // Kıyastan sonraki İLK güncel söz net mi sonuç mu? Kuyruğun ilerisindeki toplam net
      // ("ben 33 doğru 5 yanlış, şimdi 81,75 net") ders adını düşürmez: aynı kişi kıyası
      // net eklenince de eklenmeyince de aynı çözülür (9. tur, İş 2).
      const ilkNet = Math.min(
        ...[NET_DESENI, ON_NET_DESENI].map((d) => new RegExp(d.source).exec(ilkKuyruk)?.index ?? Infinity),
      )
      const ilkSonuc = /(?<![a-z0-9])(?:dogru|yanlis|bos)\w*(?![a-z0-9])|\d\s*[dyb](?![a-z0-9])/.exec(ilkKuyruk)?.index ?? Infinity
      const netVar = ilkNet !== Infinity && ilkNet < ilkSonuc
      const sonucVar =
        !netVar &&
        (sonucIzVarMi(denemeParcasiniDuzenle(ilkKuyruk)) || HEPSI_DOGRU_DESENI.test(ilkKuyruk) || BOS_TEST_DESENI.test(ilkKuyruk))
      if (sonucVar) {
        const sonDers = icDersler[icDersler.length - 1]!
        if (sonDers.bas > 0) araliklar.push({ bas, son: bas + sonDers.bas })
        if (bas + sonDers.son < spanSon) araliklar.push({ bas: bas + sonDers.son, son: spanSon })
      } else {
        araliklar.push({ bas, son: spanSon })
      }
    }
    imlec = spanSon
  }
  return araliklar
}

/** Deneme kipinde geçmiş/hedef/başkası sonuç sayılarını boşlukla maskeler. */
function denemeKiyasSonuclariniMaskele(norm: string): string {
  let m = norm
  for (const a of denemeKiyasAraliklari(norm)) {
    m = araligaYaz(m, a.bas, a.son)
  }
  return m
}

const KAYIT_DISI_TUZAKLAR: ReadonlySet<TuzakTuru> = new Set(['gecmis', 'hedef', 'siralama', 'puan', 'yuzdelik', 'yorum'])

function tuzaklariAyikla(hazir: HazirMetin, kip?: SesliKip): { hazir: HazirMetin; anlasilmayan: string[]; maskeVar: boolean } {
  let norm = hazir.norm
  const anlasilmayan: string[] = []
  const tuzaklar = tuzakSayiAraliklari(hazir.norm)
  const kiyasAraliklari = kip === 'deneme' ? denemeKiyasAraliklari(hazir.norm) : []
  // Deneme kipinde "dün türkçe 28 doğruydu bugün 34 doğru 4 yanlış": geçmiş tuzağı ders adını
  // da örter, oysa ad güncel sonucundur. Tuzağın bütün sayıları kıyas aralıklarındaysa ve kıyas
  // adı açık bırakıyorsa maskeyi kıyas kuralına bırak (ad korunur, geçmiş sayı yine düşer).
  const kiyasaBirakilir = (t: TuzakAraligi) => {
    if (t.tur !== 'gecmis' || kiyasAraliklari.length === 0) return false
    const icinde = (i: number) => kiyasAraliklari.some((a) => i >= a.bas && i < a.son)
    const sayilar = [...hazir.norm.slice(t.bas, t.son).matchAll(/\d/g)].map((es) => t.bas + (es.index ?? 0))
    if (sayilar.length === 0 || !sayilar.every(icinde)) return false
    return dersleriTara(hazir.norm.slice(t.bas, t.son), TUM_AD_HEDEFLERI, [], false).some((d) => !icinde(t.bas + d.bas))
  }
  for (const t of tuzaklar) {
    if (kiyasaBirakilir(t)) continue
    norm = araligaYaz(norm, t.bas, t.son)
    const kiyasNeti =
      kip === 'deneme' &&
      t.tur === 'ondalik' &&
      (KIYAS_ONCESI_DESENI.test(hazir.norm.slice(0, t.bas)) || kiyasAraliklari.some((a) => t.bas >= a.bas && t.son <= a.son))
    if (t.anlasilmayanMi && !kiyasNeti) anlasilmayan.push(hazir.hamKesit(t.bas, t.son))
  }
  // "iki üç tane yanlışım", "iki üç test": ardışık iki küçük sayı aralıktır, kesin sayı
  // değil; "çok" gibi belirsiz miktara indirilir (toplam kaydedilir, sonuç sorulur).
  norm = desenleDegistir(norm, /(?<![a-z0-9])(\d)\s+(\d)(?=\s+(?:tane|test|soru|sayfa)\w*(?![a-z0-9]))/, (es) =>
    Number(es[2]) === Number(es[1]) + 1 ? 'cok' : null,
  )
  // "mat 20+20", "20+5 doğru": toplama işareti iki sayıyı tek sayı yapar;
  // "matematik 30 + 10 geometri" gibi sonraki derse ait paya dokunulmaz.
  norm = desenleDegistir(norm, /(?<![a-z0-9.,])\d+(?:\s*\+\s*\d+)+(?![a-z0-9.,])/, (es) => {
    if (/\s+\+\s+/.test(es[0]) && new RegExp(`^\\s+${GUNLUK_SORU_DERS_ADI}(?![a-z0-9])`).test(norm.slice((es.index ?? 0) + es[0].length))) {
      return null
    }
    return String(es[0].split('+').reduce((t, s) => t + Number(s.trim()), 0))
  })
  if (kip === 'soru') {
    for (const es of norm.matchAll(BELIRSIZ_AYRAC_DESENI)) {
      anlasilmayan.push(hazir.hamKesit(es.index, es.index + es[0].length))
      norm = araligaYaz(norm, es.index, es.index + es[0].length)
    }
  }
  // Yalnız yayın, sıra, saat gibi adlandırıcı tuzaklar kalan mesajı sorulur kılar ("345'i
  // bitirdim"). Kıyas, hedef, geçmiş, puan ve durum sözü kayıt dışı sayıdır: mesaj anlaşıldı,
  // Rabi "anlayamadım" yerine sayıyı kayda geçirmediğini söyler ("hedefim 80 soruydu ama olmadı").
  const maskeVar = tuzaklar.some((t) => !KAYIT_DISI_TUZAKLAR.has(t.tur))
  return { hazir: { ...hazir, norm }, anlasilmayan: anlasilmayan.filter(Boolean), maskeVar }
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
  if (gruplar.length < 1 || !genel || genel.tur !== 'toplam' || genel.bas >= gruplar[0]!.bas) return { sorulacak: null }
  if (!/^\d+\s+(?:soru|tane)/.test(kesit.slice(genel.bas))) return { sorulacak: null }
  const paylar = araliklar.flat().filter((s) => s !== genel && s.tur === 'toplam')
  // Tek derste aynı sayı yeniden söylenir: "40 soru çözdüm Türkçe'den 40 soru 2 yanlış"
  // önce sayı, sonra ders adıyla aynı 40'tır; iki ayrı kayıt değil.
  if (gruplar.length === 1) {
    if (paylar.length === 1 && paylar[0]!.deger === genel.deger) araliklar[0] = ilk.slice(1)
    return { sorulacak: null }
  }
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
/**
 * Bir testin bölümleri: soru kipinde "ingilizce 40 soru kelime 3 yanlış gramer 2
 * yanlış", "matematik 30 soru geometri 3 yanlış problem 2 yanlış" aynı soruların
 * bölüm bölüm yanlışıdır; yanlışlar toplanır (40/35/5). Yalnız bölümlerin hepsi
 * hemen önde toplamı söylenen dersin bölümüyse uygulanır; başka derse ait bölüm
 * ("paragraf 3 yanlış geometri 2 yanlış") ayrı kalır.
 */
const SORU_BOLUM_AILELERI: readonly { ders: string; bolumler: readonly string[] }[] = [
  { ders: 'Matematik', bolumler: ['geometri', 'geo', 'problem'] },
  { ders: 'Türkçe', bolumler: ['paragraf', 'dil bilgisi', 'dilbilgisi'] },
  { ders: 'Yabancı Dil', bolumler: ['kelime', 'gramer', 'grammar', 'vocabulary', 'okuma', 'cloze', 'ceviri', 'diyalog'] },
  { ders: 'Felsefe', bolumler: ['psikoloji', 'sosyoloji', 'mantik'] },
]
const SORU_BOLUM_DESENLERI: readonly RegExp[] = SORU_BOLUM_AILELERI.map(({ ders, bolumler }) => {
  const adlar = SESLI_SORU_ADLARI.filter((a) => a.soruDersi === ders).map((a) => a.ad.replace(/ /g, '\\s+'))
  const bolum = `(?:${[...bolumler].sort((a, b) => b.length - a.length).map((b) => b.replace(/ /g, '\\s+')).join('|')})[a-z]*`
  return new RegExp(
    `((?<![a-z0-9])(?:${adlar.join('|')})[a-z]*\\s+\\d+\\s+soru[a-z]*)((?:[\\s,]+(?:ve\\s+)?${bolum}\\s+\\d+\\s+yanlis[a-z]*(?![a-z0-9])){2,})`,
    'g',
  )
})

function bolumYanlislariniTopla(kesit: string): string {
  let m = kesit
  for (const desen of SORU_BOLUM_DESENLERI) {
    for (const es of kesit.matchAll(desen)) {
      const toplam = (es[2]!.match(/\d+/g) ?? []).reduce((t, s) => t + Number(s), 0)
      const bas = (es.index ?? 0) + es[1]!.length
      m = araligaYaz(m, bas, bas + es[2]!.length, ` ${toplam} yanlis`)
    }
  }
  return m
}

/**
 * Ders-ekli sonuç listesi, ortak etiket sonda: "coğrafya 30 soru tarih 30 soru …
 * coğrafyada 4 tarihte 3 felsefede 2 yanlış" → her sayı yanlıştır. Yalnız listedeki
 * bütün dersler daha önce anıldıysa (yeniden anılan derse sonuç bağlanır); aksi hâlde
 * "matematikte 3" adet de olabilir, dokunulmaz. Uzunluk korunur: bulunma eki yerine
 * tek harfli etiket yazılır ("coğrafya 4 y").
 */
const DERSLI_LISTE_OGESI = `(?<![a-z0-9])(${SESLI_SORU_ADLARI.map((a) => a.ad.replace(/ /g, '\\s+'))
  .sort((a, b) => b.length - a.length)
  .join('|')})'?(?:n?d[ae]|t[ae])\\s+(\\d+)(?![a-z0-9])`
const DERSLI_SONUC_LISTESI_DESENI = new RegExp(
  `${DERSLI_LISTE_OGESI}(?:[\\s,]+(?:ve\\s+)?${DERSLI_LISTE_OGESI})+\\s+(dogru|yanlis|bos)\\w*(?![a-z0-9])`,
  'g',
)
const DERSLI_LISTE_OGESI_DESENI = new RegExp(DERSLI_LISTE_OGESI, 'g')

function dersliSonucListesiniAc(kesit: string): string {
  let m = kesit
  for (const es of kesit.matchAll(DERSLI_SONUC_LISTESI_DESENI)) {
    const listeBas = es.index ?? 0
    const etiket = es[es.length - 1]!
    const etiketBas = listeBas + es[0].lastIndexOf(etiket)
    const ogeler = [...kesit.slice(listeBas, etiketBas).matchAll(DERSLI_LISTE_OGESI_DESENI)]
    const oncekiDersler = new Set(dersleriTara(kesit.slice(0, listeBas), SORU_HEDEFLERI, []).map((b) => b.hedef))
    const hepsiAnildi = ogeler.every((o) =>
      dersleriTara(o[1]!, SORU_HEDEFLERI, []).some((b) => b.hedef !== null && oncekiDersler.has(b.hedef)),
    )
    if (ogeler.length < 2 || !hepsiAnildi) continue
    // Sonuncunun etiketi zaten yerinde; öncekilerin her birine aynı etiket yazılır.
    for (const o of ogeler.slice(0, -1)) {
      const bas = listeBas + (o.index ?? 0)
      m = araligaYaz(m, bas, bas + o[0].length, `${o[1]} ${o[2]} ${etiket[0]}`)
    }
  }
  return m
}

// "2'si boş kalan 38'in 5'i yanlış": kalan sayı yeniden söylenmiştir (40 − 2), ayrı toplam değil.
const KALAN_TEKRARI_DESENI = /(?<![a-z0-9])(?:geri\s+)?kalan\s+(\d+)\s*'?\s*n?[iu]n\s+(?=\d)/g

function kalanTekrariniSil(kesit: string): string {
  let m = kesit
  for (const es of kesit.matchAll(KALAN_TEKRARI_DESENI)) {
    const kalan = Number(es[1])
    const onceki = (kesit.slice(0, es.index ?? 0).match(/\d+/g) ?? []).map(Number)
    // Tutarlıysa (öndeki iki sayının farkı) silinir; tutmayan "kalan" sorulsun diye kalır.
    const tutarli = onceki.some((t, i) => onceki.some((x, j) => i !== j && t - x === kalan))
    if (tutarli) m = araligaYaz(m, es.index ?? 0, (es.index ?? 0) + es[0].length)
  }
  return m
}

/**
 * "sabah 18 soru biyoloji … akşam 12 daha biyoloji … toplamda 3 yanlışım çıktı biyolojiden":
 * toplam sonucunun hemen ardından (yalnız "çıktı/var/oldu" gibi yüklemle) gelen sayısız ad,
 * sonucun sahibidir; "bütün biyolojiden toplam 3 yanlış"ın sondan söylenişidir. Sonuç o
 * dersin yalnız toplamlı bütün kayıtlarına aittir; kayıtlardan biri kendi sonucunu
 * taşıyorsa paylaştırılamaz, dokunulmaz (sonuç olduğu yerde kalır).
 */
function sonradanAdlananToplamSonucu(kesit: string, gruplar: DersGrubu[], atanan: SayiOgesi[][]): void {
  for (let k = 0; k + 1 < gruplar.length; k++) {
    const sonraki = gruplar[k + 1]!
    const ders = new Set(sonraki.dersler).size === 1 ? sonraki.dersler[0] : null
    if (!ders || atanan[k + 1]!.length > 0) continue
    const ortak = atanan[k]!.filter(
      (s) => (s.tur === 'dogru' || s.tur === 'yanlis' || s.tur === 'bos') && /(?<![a-z0-9])toplam(?:da)?\s+$/.test(kesit.slice(0, s.bas)),
    )
    if (ortak.length === 0) continue
    if (!/^\s*(?:(?:cikti|cikmis|var|vardi|oldu|geldi)\s*)?$/.test(kesit.slice(ortak[ortak.length - 1]!.son, sonraki.bas))) continue
    const ayniDersler = gruplar.slice(0, k + 1).flatMap((g, i) => (g.dersler.every((d) => d === ders) ? [i] : []))
    const kayitlar = (i: number) => atanan[i]!.filter((s) => !ortak.includes(s))
    if (ayniDersler.length === 0 || !ayniDersler.every((i) => kayitlar(i).length > 0 && kayitlar(i).every((s) => s.tur === 'toplam'))) continue
    const toplam = ayniDersler.reduce((t, i) => t + kayitlar(i).reduce((a, s) => a + s.deger, 0), 0)
    const ilk = kayitlar(ayniDersler[0]!)[0]!
    atanan[k] = kayitlar(k)
    for (const i of ayniDersler) atanan[i] = []
    atanan[ayniDersler[0]!] = [{ ...ilk, deger: toplam }, ...ortak]
    return
  }
}

/**
 * "paragraf 40 dil bilgisi 20 toplam 6 yanlış": "toplam" ile söylenen sonuç bütün
 * derslerin toplamına aittir. Hepsi aynı dersse (bölümleri) tek kayıtta toplanır;
 * farklı derslerse paylaştırılamaz: sonuç sorulmak üzere döner, hiçbir derse yazılmaz.
 */
function toplamSonucunuBirlestir(kesit: string, gruplar: DersGrubu[], atanan: SayiOgesi[][]): SayiOgesi[] {
  if (gruplar.length < 2) return []
  sonradanAdlananToplamSonucu(kesit, gruplar, atanan)
  const son = atanan[atanan.length - 1]!
  const ortak = son.filter(
    (s) => (s.tur === 'dogru' || s.tur === 'yanlis' || s.tur === 'bos') && /(?<![a-z0-9])toplam(?:da)?\s+$/.test(kesit.slice(0, s.bas)),
  )
  if (ortak.length === 0) return []
  atanan[atanan.length - 1] = son.filter((s) => !ortak.includes(s))
  // "matematikten 20 … kimyadan 25 … matematikten 15 daha … bütün matematikten toplam 5
  // yanlış": adı söylenen dersin yalnız toplamlı bütün kayıtlarının ortak sonucudur.
  const sonGrup = gruplar[gruplar.length - 1]!
  const sonDers = new Set(sonGrup.dersler).size === 1 ? sonGrup.dersler[0] : null
  if (sonDers && atanan[atanan.length - 1]!.length === 0 && /^\s*(?:d[ea]\s+)?toplam/.test(kesit.slice(sonGrup.son))) {
    const ayniDersler = gruplar.slice(0, -1).flatMap((g, i) => (g.dersler.every((d) => d === sonDers) ? [i] : []))
    const yalnizToplamlar = ayniDersler.every((i) => atanan[i]!.length > 0 && atanan[i]!.every((s) => s.tur === 'toplam'))
    if (ayniDersler.length > 0 && yalnizToplamlar) {
      const ilkIndeks = ayniDersler[0]!
      const toplam = ayniDersler.reduce((t, i) => t + atanan[i]!.reduce((a, s) => a + s.deger, 0), 0)
      const ilk = atanan[ilkIndeks]![0]!
      for (const i of ayniDersler) atanan[i] = []
      atanan[ilkIndeks] = [{ ...ilk, deger: toplam }, ...ortak]
      return []
    }
  }
  const dersler = new Set(gruplar.flatMap((g) => g.dersler))
  const yalnizToplam = atanan.every((s) => s.length === 1 && s[0]!.tur === 'toplam')
  if (dersler.size !== 1 || !yalnizToplam) return ortak
  const ilk = atanan[0]![0]!
  atanan[0] = [{ ...ilk, deger: atanan.reduce((t, s) => t + s[0]!.deger, 0) }, ...ortak]
  for (let i = 1; i < atanan.length; i++) atanan[i] = []
  return []
}

/**
 * "mat 60 soru, fizik 30 soru, kimya 20 soru. yanlışlar sırayla 10 5 3": sayılar
 * derslere söylendikleri sırayla dağılır. Sayı adedi ders adedine eşit ve her ders
 * yalnız kendi toplamını taşıyorsa uygulanır; değilse olduğu yerde kalır (sorulur).
 */
const SIRAYLA_DESENI = /(?<![a-z0-9])(dogru|yanlis|bos)\w*\s+(?:d[ea]\s+)?(?:sirasiyla|sirayla)((?:[\s,]+(?:ve\s+)?\d+(?![a-z0-9]))+)/g

function siraylaSonuclariDagit(kesit: string, gruplar: DersGrubu[], atanan: SayiOgesi[][]): void {
  for (const es of kesit.matchAll(SIRAYLA_DESENI)) {
    const son = (es.index ?? 0) + es[0].length
    const bas = son - es[2]!.length
    const sayilar = atanan.flat().filter((s) => s.bas >= bas && s.son <= son)
    const oncekiler = gruplar.map((_, j) => j).filter((j) => gruplar[j]!.son <= (es.index ?? 0))
    if (sayilar.length !== oncekiler.length || sayilar.length < 2 || sayilar.some((s) => s.tur !== 'toplam')) continue
    const kendi = oncekiler.map((j) => atanan[j]!.filter((s) => !sayilar.includes(s)))
    if (kendi.some((k) => k.length !== 1 || k[0]!.tur !== 'toplam')) continue
    oncekiler.forEach((j, k) => {
      atanan[j] = [...kendi[k]!, { ...sayilar[k]!, tur: es[1] as SonucEtiketi }]
    })
    // "… yanlışlar sırayla 6 4 2 bir de biyoloji 20 soru": listenin ardından gelen dersin
    // payına düşmüş liste sayıları ondan alınır (15. tur).
    for (let j = 0; j < atanan.length; j++) {
      if (!oncekiler.includes(j)) atanan[j] = atanan[j]!.filter((s) => !sayilar.includes(s))
    }
  }
}

/**
 * Paylaştırılan sonuç: "fzk 20 kmy 20 ikisinde de 3er yanlış" → her ikisine 3
 * yanlış. "ikisi/üçü" o kadar sayıda, "hepsi/her biri" bölümdeki bütün önceki
 * derslere gider; derslerin her biri yalnız kendi toplamını taşıyorsa uygulanır,
 * yoksa sonuç olduğu yerde kalır ve kurallar onu tek derse bağlar ya da sorar.
 */
const PAYLASTIRMA_DESENI = new RegExp(
  /(?<![a-z0-9])(ikisinde|ikisinden|ikisi|ucunde|ucunden|ucu|hepsinde|hepsinden|hepsi|her\s+birinde|her\s+birinden|her\s+biri)(?:\s+d[ea])?\s+(\d+)\s*'?\s*(?:ser|sar|er|ar)\s+(?:dogru|yanlis|bos)/.source,
  'dg',
)

/**
 * Sayısız ortak sonuç: "sabah 16 felsefe akşam 14 felsefe daha ikisinde de hiç yanlış yok",
 * "mat 30 fizik 20 ikisinin de hepsi doğru". Kurallar PAYLASTIRMA_DESENI ile aynıdır.
 */
const SAYISIZ_PAYLASTIRMA_DESENI =
  /(?<![a-z0-9])(ikisinde|ikisinin|ikisi|ucunde|ucunun|ucu|hepsinde|hepsinin|her\s+birinde|her\s+birinin|her\s+ikisinde)(?:\s+d[ea])?(?![a-z0-9])/g

function paylastirilanSonuclariDagit(kesit: string, gruplar: DersGrubu[], atanan: SayiOgesi[][]): void {
  const eslesmeler = [
    ...[...kesit.matchAll(PAYLASTIRMA_DESENI)].map((es) => ({ es, sayiBas: es.indices![2]![0] })),
    // Ardındaki ilk öğe sayısız sonuçsa ("hiç yanlış yok" maskelenmiş olarak yanlış 0, "hepsi doğru").
    ...[...kesit.matchAll(SAYISIZ_PAYLASTIRMA_DESENI)].flatMap((es) => {
      const son = (es.index ?? 0) + es[0].length
      const oge = atanan.flat().filter((s) => s.bas >= son && /^\s*$/.test(kesit.slice(son, s.bas))).sort((a, b) => a.bas - b.bas)[0]
      const sayisiz = oge && (oge.tur === 'hepsi-dogru' || (oge.tur === 'yanlis' && oge.deger === 0 && !/\d/.test(kesit.slice(oge.bas, oge.son))))
      return sayisiz ? [{ es, sayiBas: oge.bas }] : []
    }),
  ]
  for (const { es, sayiBas } of eslesmeler) {
    const sahip = atanan.findIndex((sayilar) => sayilar.some((s) => s.bas === sayiBas))
    if (sahip < 0) continue
    const oge = atanan[sahip]!.find((s) => s.bas === sayiBas)!
    if (oge.tur !== 'dogru' && oge.tur !== 'yanlis' && oge.tur !== 'bos' && oge.tur !== 'hepsi-dogru') continue
    const oncekiler = gruplar.map((g, j) => j).filter((j) => gruplar[j]!.son <= (es.index ?? 0))
    const adet = /^iki/.test(es[1]!) ? 2 : /^uc/.test(es[1]!) ? 3 : oncekiler.length
    if (adet < 2 || oncekiler.length < adet) continue
    const hedefler = oncekiler.slice(-adet)
    const uygun = hedefler.every((j) => {
      const sayilar = atanan[j]!.filter((s) => s !== oge)
      return gruplar[j]!.dersler.length === 1 && sayilar.length === 1 && sayilar[0]!.tur === 'toplam'
    })
    if (!uygun || !hedefler.includes(sahip)) continue
    atanan[sahip] = atanan[sahip]!.filter((s) => s !== oge)
    for (const j of hedefler) atanan[j]!.push({ ...oge })
  }
}

/**
 * "18 doğru 3 yanlış 4 boş fizik, 20 doğru 2 yanlış kimya": her ders kendinden önce
 * söylenen sonucu alır. Yalnız şu tek anlamlı düzende uygulanır: son dersin ardında sayı
 * yok, her dersin önünde yalnız sonuç etiketli (toplamsız) sayılar var ve ders adı son
 * sonucun hemen ardından geliyor. "40 soru çözdüm matematik 30 fizik" gibi toplamlı
 * diziler belirsizdir, dokunulmaz.
 */
function sonucOnceDersSonraDuzeni(araliklar: SayiOgesi[][], gruplar: DersGrubu[], kesit: string, atanan: SayiOgesi[][]): void {
  if (gruplar.length < 2 || araliklar[gruplar.length]!.length > 0) return
  const yalnizSonuc = (o: SayiOgesi) => o.tur === 'dogru' || o.tur === 'yanlis' || o.tur === 'bos'
  for (let m = 0; m < gruplar.length; m++) {
    const aralik = araliklar[m]!
    if (aralik.length === 0 || !aralik.every(yalnizSonuc)) return
    if (!/^[\s,;.]*$/.test(kesit.slice(aralik[aralik.length - 1]!.son, gruplar[m]!.bas))) return
  }
  for (let m = 0; m < gruplar.length; m++) atanan[m] = [...araliklar[m]!]
}

/**
 * Liste satırının (satır başı, `;` ya da `,` sonrası) başındaki çözülemeyen ünsüz
 * kısaltması ("kmz 20/2", "flz 15 soru 2 yanlış"): yazım hatası yüzünden hangi ders
 * olduğu bilinmez. Ünlüsüz söz Türkçe sözcük olamaz ve ünsüz iskeleti hiçbir derse
 * açılmamıştır (önişleme açabildiğini açar). Satır yalnız kendisi sorulur; öteki
 * satırların sonuçlarına karışmaz (17. tur; önce bütün mesaj soruluyordu).
 */
function bilinmeyenKisaltmaSatirlari(kesit: string): { metin: string; araliklar: { bas: number; son: number }[] } {
  const araliklar: { bas: number; son: number }[] = []
  let metin = kesit
  for (const es of kesit.matchAll(/(?:^|[\n;,])[ \t]*((?![dyb](?![a-z]))[bcdfghjklmnprstvyzqwx]{2,5})[ \t]*:?[ \t]*\d+[^\n;,]*/g)) {
    const bas = (es.index ?? 0) + es[0].indexOf(es[1]!)
    const son = (es.index ?? 0) + es[0].length
    if (tanidikKisaltmaMi(es[1]!) || dersleriTara(es[1]!, SORU_HEDEFLERI, SORU_YEDEK_ANAHTARLARI).length > 0) continue
    araliklar.push({ bas, son })
    metin = araligaYaz(metin, bas, son, ' '.repeat(son - bas))
  }
  return { metin, araliklar }
}

function soruBolumunuCoz(bolum: Bolum, hazir: HazirMetin): { sorular: SesliSoru[]; anlasilmayan: string[] } {
  const onHazir = kalanTekrariniSil(dersliSonucListesiniAc(bolumYanlislariniTopla(soruCarpimlariniAc(hazir.norm.slice(bolum.bas, bolum.son)))))
  const soruDisi = soruDisiSayilariAyir(siraliSorulariAc(onHazir))
  const ozel = soruOzelIfadeleriniAyir(soruDisi.temizMetin)
  const bilinmeyenKisaltmalar = bilinmeyenKisaltmaSatirlari(ozel.temizMetin)
  ozel.temizMetin = bilinmeyenKisaltmalar.metin
  const maskeler: SayiMaskesi[] = [...soruDisi.maskeler, ...ozel.dersAdetleri.map((m) => ({ ...m, tur: 'sure' as const, anlasilmayanMi: true }))]
  const anlasilmayanMaskeler = maskeler.filter((m) => m.anlasilmayanMi)
  const bulgular = dersleriTara(ozel.temizMetin, SORU_HEDEFLERI, SORU_YEDEK_ANAHTARLARI)
  const dagitim = dagitimiAc(ozel.temizMetin, bulgular)
  const kesit = dagitim.metin
  const kisaltmaHamlari = bilinmeyenKisaltmalar.araliklar.map((a) => hazir.hamKesit(bolum.bas + a.bas, bolum.bas + a.son)).filter((h): h is string => !!h)
  if (bulgular.length === 0) {
    if (kisaltmaHamlari.length > 0 && !/\d/.test(kesit)) return { sorular: [], anlasilmayan: kisaltmaHamlari }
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

  // Önce dağıtılan genel toplamı çek, sonra "bugün" öncesi sayıları ayır ki
  // "250 soru çözdüm bugün 40ı fizik gerisi mat"taki 250 anlaşılmayana düşmesin.
  const genelCekim = genelToplamiCek(araliklar, gruplar, kesit, dagitim.acildi)
  const bugunSiniri = [...kesit.slice(0, gruplar[0]!.bas).matchAll(/(?<![a-z0-9])bugun\w*/g)].pop()
  const bugundenOnce = bugunSiniri ? araliklar[0]!.filter((s) => s.son <= (bugunSiniri.index ?? 0)) : []
  if (bugundenOnce.length > 0) araliklar[0] = araliklar[0]!.filter((s) => !bugundenOnce.includes(s))
  // "bugün dikkatsizlikten çok yanlış yaptım sinir oldum … matematikten 40 soru": ilk dersten
  // uzakta, yüklemiyle kapanmış sayısız miktar günün yorumudur; ilk dersin sonucu sayılmaz (15. tur).
  araliklar[0] = araliklar[0]!.filter((s) => {
    if (s.tur !== 'belirsiz') return true
    const ara = kesit.slice(s.son, gruplar[0]!.bas).trim().split(/\s+/).filter(Boolean)
    return !(ara.length >= 3 && /^(?:yap|coz|cikar)\w*$/.test(ara[0] ?? ''))
  })
  const atanan: SayiOgesi[][] = gruplar.map(() => [])
  atanan[0]!.push(...araliklar[0]!)
  for (let m = 1; m < gruplar.length; m++) {
    const solAldi = atanan[m - 1]!.some((s) => s.tur !== 'bos' && s.tur !== 'hepsi-dogru')
    const { sola, saga } = araSayilariBol(solAldi, araliklar[m]!, kesit, gruplar[m - 1]!.son, araliklar[m + 1]!, gruplar[m]!.bas)
    atanan[m - 1]!.push(...sola)
    atanan[m]!.push(...saga)
  }

  const sonIndeks = gruplar.length - 1
  const sonKuyruk = [...araliklar[gruplar.length]!]
  if (gruplar.length >= 2 && sonKuyruk[sonKuyruk.length - 1]?.toplamEtiketli && [...atanan[sonIndeks]!, ...sonKuyruk.slice(0, -1)].some((s) => s.tur === 'toplam' || s.tur === 'ulestirme')) {
    sonKuyruk.pop()
  }
  atanan[sonIndeks]!.push(...sonKuyruk)
  sonucOnceDersSonraDuzeni(araliklar, gruplar, kesit, atanan)
  genelToplamiAyikla(atanan, gruplar)
  paylastirilanSonuclariDagit(kesit, gruplar, atanan)
  siraylaSonuclariDagit(kesit, gruplar, atanan)
  const paylasilamayanSonuc = toplamSonucunuBirlestir(kesit, gruplar, atanan)

  const sorular: SesliSoru[] = []
  // Yalnız toplamı bilinen kayıtlar: aynı ders yeniden anılıp sonuç söylenirse
  // ("matematik 40 fizik 20 fiziğin 3'ü yanlış") yeni kayıt değil, ona bağlanır.
  const sonucsuzlar = new Set<SesliSoru>()
  const anlasilmayan: string[] = [...kisaltmaHamlari]
  const hamEkle = (bas: number, son: number) => {
    const ham = hazir.hamKesit(bolum.bas + bas, bolum.bas + son)
    if (ham) anlasilmayan.push(ham)
  }
  const sayiliHamEkle = (grup: DersGrubu, sayilar: SayiOgesi[]) =>
    hamEkle(Math.min(grup.bas, sayilar[0]!.bas), Math.max(grup.son, sayilar[sayilar.length - 1]!.son))
  if (genelCekim.sorulacak) hamEkle(genelCekim.sorulacak.bas, genelCekim.sorulacak.son)
  if (bugundenOnce.length > 0) hamEkle(bugundenOnce[0]!.bas, bugundenOnce[bugundenOnce.length - 1]!.son)
  for (const s of paylasilamayanSonuc) hamEkle(s.bas, s.son)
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
    // "türkçe 40 soru 3 yanlış bir de iki test çözdüm": ek iş bağlacından sonra gelen test adedi
    // dersin sayılarından sonra yeni bir iştir; soru sayısı bilinmediği için sorulur (18. tur).
    // Bağlaçsız "40 soru 3 yanlış 2 test" 40 sorunun kaç testte çözüldüğü olabilir, dokunulmaz.
    for (const m of araliktakiMaskeler) {
      if (m.tur !== 'test' || !m.anlasilmayanMi || m.bas < grup.son || !sayilar.every((s) => s.son <= m.bas)) continue
      if (/(?<![a-z0-9])(?:bir\s+de|ayrica|ek\s+olarak|bunun\s+yaninda)\s+$/.test(kesit.slice(Math.max(0, m.bas - 24), m.bas))) hamEkle(m.bas, m.son)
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
    const sonucsuzOncekiler = tekDers ? sorular.filter((soru) => soru.ders === tekDers && sonucsuzlar.has(soru)) : []
    const onceki = sonucsuzOncekiler[0]
    if (onceki && !sayilar.some((s) => s.tur === 'toplam' || s.tur === 'ulestirme')) {
      // "kimyadan 18 soru … kimyadan 12 soru daha … kimyanın hepsi doğru": yeniden anılan
      // dersin sonucu, sonucu henüz söylenmemiş bütün kayıtlarınındır; toplamlar birleşir
      // (yalnız ilk kayda bağlanınca 30/18 gibi tutarsız bir kayıt çıkıyordu; 11. tur).
      const toplam = sonucsuzOncekiler.reduce((t, soru) => t + soru.toplam, 0)
      const hesap = soruSonucunuHesapla(sayilar, toplam)
      if (hesap) {
        onceki.toplam = toplam
        for (const fazla of sonucsuzOncekiler.slice(1)) {
          sorular.splice(sorular.indexOf(fazla), 1)
          sonucsuzlar.delete(fazla)
        }
        onceki.dogru = hesap.dogru
        onceki.yanlis = hesap.yanlis
        if (hesap.sonucVar) sonucsuzlar.delete(onceki)
        if (hesap.eksik) sayiliHamEkle(grup, sayilar)
        continue
      }
    }
    // "mat 40 soru 32": 32'nin doğru mu, yanlış mı olduğu belirsiz; "soru" sözüyle
    // söylenen toplam yazılır, ardındaki çıplak sayı sorulur.
    const soruluToplam = sayilar[0]?.tur === 'toplam' && /(?:soru|tane)/.test(kesit.slice(sayilar[0].bas, sayilar[0].son)) ? sayilar[0] : null
    if (
      soruluToplam &&
      sayilar.length >= 2 &&
      // "akşam 20 daha" ayrı bir çalışmadır, belirsiz sonuç değil (aşağıda eklenir).
      sayilar.slice(1).every((s) => s.tur === 'toplam' && s.deger <= soruluToplam.deger && /^\d+$/.test(kesit.slice(s.bas, s.son)) && !/^\s+daha(?![a-z0-9])/.test(kesit.slice(s.son)))
    ) {
      const cozum = soruGrubuDegerlendir(grup, [soruluToplam])
      if (cozum) {
        sorular.push(...cozum.sorular)
        for (const s of cozum.sorular) sonucsuzlar.add(s)
        oncekiGrupSorulari.push(...cozum.sorular)
        sayiliHamEkle(grup, sayilar)
        continue
      }
    }
    // "sabah 20 matematik çözdüm akşam 20 daha": ikinci sayı aynı derse eklenen yeni çalışmadır.
    const dahaIndeks = sayilar.findIndex((s, k) => k > 0 && s.tur === 'toplam' && /^\s+daha(?![a-z0-9])/.test(kesit.slice(s.son)))
    const parcalar = dahaIndeks > 0 ? [sayilar.slice(0, dahaIndeks), sayilar.slice(dahaIndeks)] : [sayilar]
    const cozumler = parcalar.map((parca) => soruGrubuDegerlendir(grup, parca))
    if (cozumler.every((c) => c !== null)) {
      // "sabah 15 kimya akşam 15 kimya daha hepsi doğru": "daha" ile eklenen çalışmadan sonra
      // gelen sayısız "hepsi doğru" o dersin sonucu söylenmemiş bütün kayıtlarınındır (17. tur).
      const grupMetni = kesit.slice(Math.min(grup.bas, sayilar[0]!.bas), aralikSon)
      if (sonucsuzOncekiler.length > 0 && sayilar.some((s) => s.tur === 'hepsi-dogru') && /(?<![a-z0-9])daha(?![a-z0-9])/.test(grupMetni)) {
        for (const soru of sonucsuzOncekiler) {
          soru.dogru = soru.toplam
          soru.yanlis = 0
          sonucsuzlar.delete(soru)
        }
      }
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

/**
 * Yerli eklentinin ara sonucundan adayı seçer; boş ya da yalnız boşluk olan
 * adayları atar. Hiç dolu aday yoksa `null`: Android/iOS kapanışta `[""]`
 * yayabiliyor, o zaman o ana dek söylenen ara metin silinmemeli.
 */
export function gecerliAdaySec(adaylar: readonly string[]): string | null {
  const dolu = adaylar.filter((aday) => typeof aday === 'string' && aday.trim() !== '')
  return dolu.length === 0 ? null : enIyiAdayiSec(dolu)
}
const GUNLUK_SORU_DERS_ADI = `(?:${SESLI_SORU_ADLARI
  .map((ad) => ad.ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll(' ', '\\s+'))
  .sort((a, b) => b.length - a.length)
  .join('|')})(?:'?[a-z0-9]+)?` // kesmeli ek de ektir: "grammar'dan 30 soru" (20. tur)

/**
 * Soru kipinde önişlemenin doğru/yanlışa açmadığı "DERS N/M" ("mat 40/32": toplam/doğru
 * mu, doğru/yanlış mı belirsiz). Ders adıyla birlikte tek parça olarak sorulur; parça
 * ayrılmazsa sayılar komşu derse kayar ("32 fiz") ve sonraki ders de kaybolur.
 */
const BELIRSIZ_AYRAC_DESENI = new RegExp(
  `(?<![a-z0-9])${GUNLUK_SORU_DERS_ADI}(?:\\s*:)?\\s*\\d+\\s*[/-]\\s*\\d+(?![a-z0-9.,']|\\s*[/-]\\s*\\d)`,
  'g',
)

/**
 * Ders adıyla sayı arasındaki kaynak sözü ("biyoloji ödevinden 30 soru", "kimya
 * fasikülünden 20 soru çözdüm"): okul/kitap çalışması da günlük anlatımdır.
 */
const GUNLUK_KAYNAK_SOZU = `(?:\\s+(?:odev|kitab|kitap|fasikul|foy|kaynag|kaynak|yazili|soru\\s+bankas|calisma\\s+kagid)[a-z]*)?`
/** "sabah 20 soru geometri akşam 30 soru problem": iki günlük parçayı zaman sözü de ayırır. */
const GUNLUK_ZAMAN_AYRACI = `(?:(?:sabah|ogle\\w*|aksam|gece|sonra|ondan\\s+sonra)\\s+)?`
/**
 * Olumsuz yüklem günlük çalışma değildir (20. tur): "tarih 1 coğrafya 1 yapmadım" içindeki
 * "1 coğrafya … yap-" günlük "N DERS yaptım" sanılıp Soru Takibi'ne yönlendiriyordu.
 * Ad-fiil ("çalışmamı kaydeder misin") olumludur, girmez.
 */
const GUNLUK_OLUMSUZ_DEGIL = '(?!m[ae]d|m[ae]z|m[iu]yor|[ae]m[ae]d|[ae]m[ae]z|[ae]m[iu]yor)'
const GUNLUK_SORU_MASKE_DESENI = new RegExp(
  // "tarihten 20 soru coğrafyadan 20 soru çözdüm", "40 soru matematik ve 30 soru paragraf
  // çalışmamı": fiili paylaşan önceki "DERS N soru" / "N soru DERS" parçaları da günlüktür.
  // "matematiği 30 yaptım" (soru/tane sözü olmadan yap-) denemede sonuç anlatımıdır, etiketi
  // eksik olduğu için sorulur; günlük değildir (16. tur).
  `\\b(?:${GUNLUK_SORU_DERS_ADI}${GUNLUK_KAYNAK_SOZU}\\s+\\d+\\s+(?:tane\\s+)?soru(?:lar)?(?![a-z])\\s*(?:(?:,|ve|ile)\\s*)?|\\d+\\s+(?:tane\\s+)?soru\\s+${GUNLUK_SORU_DERS_ADI}(?:(?![a-z]*[\\s']*\\d)\\s*(?:,|ve|ile)\\s*|\\s+${GUNLUK_ZAMAN_AYRACI}(?=\\d+\\s+(?:tane\\s+)?soru(?![a-z]))))*(?:\\d+\\s+(?:tane\\s+)?soru\\w*(?:\\s+daha)?(?:\\s+${GUNLUK_SORU_DERS_ADI}(?![a-z]*[\\s']*\\d))?|\\d+\\s+(?:tane\\s+)?${GUNLUK_SORU_DERS_ADI}|${GUNLUK_SORU_DERS_ADI}${GUNLUK_KAYNAK_SOZU}\\s+\\d+(?:\\s+tane|(?!\\s+yap)))\\s+(?:soru\\w*\\s+)?(?:daha\\s+)?(?:coz|yap|bitir|hallet|bak|calis)${GUNLUK_OLUMSUZ_DEGIL}\\w*` +
    // Fiilden sonra gelen ders adı ("…çözdüm bugün paragraftan") ve o çalışmanın
    // sonucu ("…çözdüm 25 doğru") da günlük anlatıma aittir; ardından sayı gelen ad
    // ise deneme dersi olabileceği için alınmaz.
    `(?:\\s+(?:bugun|dun|sabah|aksam|gece|d[ea]))*(?:\\s+${GUNLUK_SORU_DERS_ADI}(?![a-z]*[\\s']*\\d))?` +
    `(?:\\s+\\d+\\s*(?:'?\\s*[a-z]+\\s+)?(?:dogru|yanlis|bos)\\w*|\\s+(?:hepsi|tamami)\\w*\\s+dogru\\w*)*`,
  'g',
)

const SORU_TAKIBI_ANILISI_DESENI = /(?<![a-z0-9])soru\s+takib\w*/
const GUNLUK_SORU_DEVAMI_DESENI =
  /(?<![a-z0-9])\d+\s+(?:tane\s+)?soru(?:\s+[a-z]+)?\s+(?:daha\s+)?(?:cozdu|yapti|bitirdi|hallett?i)\w*(?:\s+\d+\s*(?:'?\s*[a-z]+\s+)?(?:dogru|yanlis|bos)\w*)*/g

/** Günlük soru anlatımını deneme kipindeki metinden ayırır; yer tutucular dizinleri korur. */
function denemeKipindeGunlukSoruyuMaskele(metin: string): { metin: string; gunlukSoruVar: boolean } {
  let gunlukSoruVar = false
  GUNLUK_SORU_MASKE_DESENI.lastIndex = 0
  let maskelenmis = metin.replace(GUNLUK_SORU_MASKE_DESENI, (eslesen) => {
    gunlukSoruVar = true
    return eslesen.replace(/[^\s]/g, ' ')
  })
  // "ingilizceden 60 soru çözdüm … sonra 30 soru kelime çözdüm 2 yanlış": günlük anlatım
  // başladıysa aynı kalıptaki sonraki parçanın konusu ders adı olmasa da (kelime, gramer)
  // günlüktür (15. tur). Olumsuz yüklem ("5 soru yapamadım") girmez.
  if (gunlukSoruVar) maskelenmis = maskelenmis.replace(GUNLUK_SORU_DEVAMI_DESENI, (es) => es.replace(/[^\s]/g, ' '))
  // "bugün çözdüğüm soruları da soru takibine ekle": ekranın adı anılıyor; kayıt orada yapılır.
  if (SORU_TAKIBI_ANILISI_DESENI.test(metin)) gunlukSoruVar = true
  // "45 soru geometri çalışmamı kaydeder misin? 6 yanlışım çıktı": geride ders adı ve
  // deneme sözü olmadan yalnız sonuç kaldıysa o sonuç da günlük anlatımındır.
  if (gunlukSoruVar && !DERSLI_KALAN_DESENI.test(maskelenmis)) {
    return { metin: maskelenmis.replace(SAHIPSIZ_GUNLUK_SONUC_DESENI, (es) => es.replace(/[^\s]/g, ' ')), gunlukSoruVar }
  }
  return { metin: maskelenmis, gunlukSoruVar }
}
const DERSLI_KALAN_DESENI = new RegExp(
  `(?<![a-z0-9])(?:${GUNLUK_SORU_DERS_ADI}|sosyal\\w*|sos|fen\\w*|tyt\\w*|ayt\\w*|ydt\\w*|deneme\\w*|sinav\\w*|net\\w*|toplam\\w*)(?![a-z0-9])`,
)
const SAHIPSIZ_GUNLUK_SONUC_DESENI = /(?<![a-z0-9])\d+\s*'?\s*[a-z]*\s+(?:dogru|yanlis|bos)\w*/g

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

const SOHBET_AD_DESENI = new RegExp(
  `(?<![a-z0-9])(?:${[...new Set(SESLI_AD_TABLOSU.map((a) => a.ad))]
    .sort((a, b) => b.length - a.length)
    .map((ad) => ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'))
    .join('|')})(?:'?[a-z]{0,6})?(?![a-z0-9])`,
  'g',
)
const OLUMSUZ_AD_SOZU = /^(?:yok|yoktu|[a-z]+(?:m[ae]d[iu](?:m|k)?|[ae]m[ae]d[iu](?:m|k)?))$/
// "kimyaya bakmadım bile", "fiziğe daha girmedim": pekiştirme sözleri olumsuzu değiştirmez.
// "onlara bakmadım": olumsuzun nesnesi olan zamir de artıktır (16. tur).
const OLUMSUZ_AD_ARTIGI = /^(?:ve|ile|da|de|hem|hic|o|bu|iki|ikisi\w*|abi|bugun|bu\s+sefer|bile|daha|onlara|onlari|ona|onu|bunlara|bunlari|simdilik|hicbirine)$/
const GELECEK_YUKLEMI_DESENI = /(?<![a-z0-9])[a-z]+(?:[ae]c[ae]k|[ae]c[ae]g|[ae]c[ae]m|[iu]c[ae]m)\w*(?![a-z0-9])/

/**
 * Deneme kipinde veri taşımayan sohbet sözü: yalnız ders adları + olumsuz yüklem
 * ("tarih coğrafya yok", "kimya yapmadım") ya da gelecek zamanlı plan ("yarın ydt
 * denemesine giricem"). Sohbet bunları niyet olarak karşılar; çözülemeyen parça değildir.
 * YDT şablonunda "ydt" ders adı da olduğu için plan cümlesi ders sanılıyordu.
 * Numaralı testleri olan şablonda ad numarası sayı değildir ("tarih 2 coğrafya 2 yok").
 */
function denemeSohbetSozuMu(norm: string, numaraliAdVar = false): boolean {
  if (numaraliAdVar) norm = norm.replace(/(?<![a-z0-9])((?:tarih|tar|cografya|cog)[a-z']*)\s*-?\s*[12](?![0-9])(?!\s*(?:dogru|yanlis|bos|net)(?![a-z]))/g, '$1')
  if (/\d/.test(norm)) return false
  if (GELECEK_YUKLEMI_DESENI.test(norm)) return true
  const kalan = norm.replace(SOHBET_AD_DESENI, ' ')
  if (kalan === norm) return false
  const sozler = kalan.match(/[a-z]+/g) ?? []
  return sozler.some((soz) => OLUMSUZ_AD_SOZU.test(soz)) && sozler.every((soz) => OLUMSUZ_AD_SOZU.test(soz) || OLUMSUZ_AD_ARTIGI.test(soz))
}

/** Rabi'ye yönelik istek (sil, düzelt, geri al), kip sorusu ya da ikinci tekil kişili sitem. */
const RABIYE_SOZ_DESENI = new RegExp(
  [
    '(?<![a-z0-9])(?:sil|silebilir|siler|silsene|kaldir|iptal|sifirla|guncelle|duzelt|degistir)[a-z]*',
    '(?<![a-z0-9])geri\\s+al[a-z]*',
    '(?<![a-z0-9])(?:listeden|karttan|ozetten)\\s+cikar[a-z]*',
    '(?<![a-z0-9])deneme\\s+mi\\s+soru\\s+mu(?![a-z0-9])|(?<![a-z0-9])soru\\s+mu\\s+deneme\\s+mi(?![a-z0-9])',
    '(?<![a-z0-9])(?:anlam|duym|dinlem|yazm)(?:iyor|uyor)(?:sun|\\s+musun)(?![a-z0-9])',
    '(?<![a-z0-9])(?:anlama|duyma|dinleme)d[iu]n(?![a-z0-9])',
  ].join('|'),
)

/**
 * Sayısız (maskelemeden sonra rakamı kalmamış) mesaj Rabi'ye istek ya da sitem mi? Ders adı en
 * çok bir kez geçer: "matematik değil fizik düzelt" gibi iki adlı söz takip düzeltmesine kalır.
 */
function rabiyeSozMu(norm: string): boolean {
  if (/\d/.test(norm) || !RABIYE_SOZ_DESENI.test(norm)) return false
  return dersleriTara(norm, TUM_AD_HEDEFLERI, [], false).length <= 1
}

const ONDE_HARF_SONUC_DESENI =
  /(?<![a-z0-9çğıöşüÇĞİÖŞÜâÂ])([dybDYB])\s+(\d+)\s+([dybDYB])\s+(\d+)(?:\s+([dybDYB])\s+(\d+))?(?![a-z0-9çğıöşüÇĞİÖŞÜâÂ])/g

/**
 * "türkçe d 33 y 5 b 2" gibi harfin sayıdan önce geldiği takımları önişlemeden
 * önce sayı + tam etikete çevirir ki `kisaEtiketleriAc` "33 y"yi yanlış
 * bağlamasın. Öncesinde rakam varsa ("20 d 5 y") dokunulmaz.
 */
function ondeHarfSonuclariAc(metin: string): string {
  const adlar: Record<string, string> = { d: 'doğru', y: 'yanlış', b: 'boş' }
  return metin.replace(
    ONDE_HARF_SONUC_DESENI,
    (tam, h1: string, s1: string, h2: string, s2: string, h3: string | undefined, s3: string | undefined, yer: number) => {
      if (/\d\s*$/.test(metin.slice(0, yer))) return tam
      const harfler = [h1, h2, h3].filter((h): h is string => h !== undefined).map((h) => h.toLocaleLowerCase('tr-TR'))
      if (new Set(harfler).size !== harfler.length) return tam
      const parcalar = [`${s1} ${adlar[harfler[0]!]!}`, `${s2} ${adlar[harfler[1]!]!}`]
      if (s3 !== undefined && harfler[2]) parcalar.push(`${s3} ${adlar[harfler[2]!]!}`)
      return parcalar.join(' ')
    },
  )
}

/** "doğrularım türkçe 30 … yanlışlarım …" listesinde `ciplakIkiSayi`nın "tarih 1 8"i bozmasını önler. */
function dogruYanlisListesiVarMi(temelOnislenmis: string): boolean {
  const sade = metniHazirla(temelOnislenmis).norm
  if (!sade) return false
  const adlar = dersleriTara(sade, SORU_HEDEFLERI, GRUP_ANAHTARLARI, false)
  for (const es of sade.matchAll(LISTE_BASLIK_DESENI)) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    const cogulMu = /(?:lar|sayilar)/.test(es[0])
    if (!cogulMu && /\d\s*$/.test(sade.slice(0, bas))) continue
    if (adlar.some((ad) => ad.bas === son)) return true
  }
  return false
}

const TABLO_YER_TUTUCU_HARFLER = 'bcdfghjklmnpqrst'
const TABLO_SATIR_DESENI =
  /(?<![a-zçğıöşü0-9])((?:do[gğ]ru|doru|yanl[ıi][sş]|yan[ıi]s|yaln[ıi][sş]|bo[sş])\w*[ \t]*:?)((?:[ \t]+\d+){2,})(?![a-zçğıöşü0-9])/i
const TABLO_SONRASI_ETIKET_DESENI =
  /^\s*(?:do[gğ]ru|doru|yanl[ıi][sş]|yan[ıi]s|yaln[ıi][sş]|bo[sş]|d|y|b)(?![a-zçğıöşü0-9])/i
const LISTE_ADAY_DESENI =
  /(?:do[gğ]ru|dor|yanl[ıi][sş]|yan[ıi][sş]|yaln[ıi][sş]|bo[sş])(?:lar[a-zçğıöşü]*|[ıi]m|[uü]m)?(?:\s+say[ıi]lar[a-zçğıöşü]*)?\s*:?\s*[a-zçğıöşü]/i

/** Tablo başlıklarını taramak için uzunluğu birebir koruyan sadeleştirilmiş gölge metin üretir. */
function tabloGolgesi(metin: string): string {
  let golge = ''
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i]!
    if (c === '\n') golge += '\n'
    else if (c === '\r' || c === '\t' || c === ' ') golge += ' '
    else if (c === '’' || c === '‘' || c === '`') golge += "'"
    else if (HIZLI_SADE_HARF[c]) golge += HIZLI_SADE_HARF[c]
    else {
      const kucuk = c.toLocaleLowerCase('tr-TR')
      golge += kucuk.length === 1 ? kucuk : c
    }
  }
  return golge
}

/**
 * Gerçek sütunlu/etiketli tablo satırlarındaki sayı dizilerini önişlemede
 * bozulmaması için geçici simgeyle korur; tek dersli "boş 3 9 doğru" gibi
 * normal cümlelere dokunmaz.
 */
function tabloSayilariniKoru(metin: string): { korunmus: string; sayilar: string[] } {
  if (!TABLO_SATIR_DESENI.test(metin)) return { korunmus: metin, sayilar: [] }

  const golge = tabloGolgesi(metin)
  const adlar = dersleriTara(golge, TUM_AD_HEDEFLERI)
  const satirDeseni = new RegExp(TABLO_SATIR_DESENI.source, 'gi')
  const araliklar: { bas: number; son: number; metin: string }[] = []

  for (let i = 0; i < adlar.length; ) {
    let j = i
    while (
      j + 1 < adlar.length &&
      /^[\s,|/;-]*(?:ve|ile)?\s*$/.test(golge.slice(adlar[j]!.son, adlar[j + 1]!.bas))
    ) {
      j++
    }
    const k = j - i + 1
    if (k < 2) {
      i = j + 1
      continue
    }

    const bolgeBas = adlar[j]!.son
    const bolgeSon = adlar[j + 1]?.bas ?? metin.length
    const bolge = metin.slice(bolgeBas, bolgeSon)
    let imlec = 0
    const adaySatirlar: { rakamMetin: string; rakamBas: number }[] = []

    while (adaySatirlar.length < 3) {
      const onBosluk = /^[\s,|/;-]*/.exec(bolge.slice(imlec))![0].length
      const bas = imlec + onBosluk
      satirDeseni.lastIndex = bas
      const es = satirDeseni.exec(bolge)
      if (!es || es.index !== bas) break
      const rakamlar = [...es[2]!.matchAll(/\d+/g)]
      if (rakamlar.length !== k) break
      adaySatirlar.push({ rakamMetin: es[2]!, rakamBas: bolgeBas + bas + es[1]!.length })
      imlec = bas + es[0].length
    }

    if (adaySatirlar.length > 0 && !TABLO_SONRASI_ETIKET_DESENI.test(bolge.slice(imlec))) {
      for (const satir of adaySatirlar) {
        for (const r of satir.rakamMetin.matchAll(/\d+/g)) {
          const rBas = satir.rakamBas + (r.index ?? 0)
          araliklar.push({ bas: rBas, son: rBas + r[0].length, metin: r[0] })
        }
      }
    }
    i = j + 1
  }

  if (araliklar.length === 0) return { korunmus: metin, sayilar: [] }

  const sayilar: string[] = []
  const kodla = (indeks: number) => {
    let n = indeks
    let kod = ''
    do {
      kod = TABLO_YER_TUTUCU_HARFLER[n % 16]! + kod
      n = Math.floor(n / 16)
    } while (n > 0)
    return `\uE000${kod}\uE001`
  }

  let korunmus = ''
  let son = 0
  for (const a of araliklar) {
    korunmus += metin.slice(son, a.bas) + kodla(sayilar.length)
    sayilar.push(a.metin)
    son = a.son
  }
  korunmus += metin.slice(son)
  return { korunmus, sayilar }
}

/** Önişleme sonrası korunan tablo sayılarını geri yazar. */
function tabloSayilariniAc(metin: string, sayilar: string[]): string {
  if (sayilar.length === 0) return metin
  return metin.replace(/\uE000([bcdfghjklmnpqrst]+)\uE001/g, (_tam, kod: string) => {
    let indeks = 0
    for (const ch of kod) indeks = indeks * 16 + TABLO_YER_TUTUCU_HARFLER.indexOf(ch)
    return sayilar[indeks] ?? ''
  })
}

/** Dikte kaynaklı "29. Doğru." noktasını ve sayı ardındaki "5 yalnız" yanlış duymasını düzeltir. */
function denemeDikteDuzelt(metin: string): string {
  return metin
    .replace(/(\d+)\.\s*(?=(?:do[gğ]ru|doru|yanl[ıi][sş]|yan[ıi]s|yaln[ıi][sş]|bo[sş])(?![a-zçğıöşü]))/gi, '$1 ')
    .replace(/(\d+[ \t]+)yaln[ıi]z(?![a-zçğıöşü0-9])/gi, '$1yanlış')
}

/** Karne / optik tablo satırını ("Türkçe 40 32 5 3 30,75", "|", sekme) D/Y/B biçimine açar. */
function karneSatirlariniCoz(metin: string, sablon: Sablon): string {
  const hedefler = sablonDersHedefleri(sablon.dersler)
  const satirDeseni =
    /^\s*(?:[-•*]\s*)?(.+?)\s*(?:[:|]\s*|\s+)(\d+)\s*(?:\|\s*|\s+)(\d+)\s*(?:\|\s*|\s+)(\d+)\s*(?:\|\s*|\s+)(\d+)\s*(?:\|\s*|\s+)(\d+(?:[.,]\d+)?)\s*$/
  const satiriCoz = (satir: string): string => {
    const es = satirDeseni.exec(satir)
    if (!es) return satir
    const etiket = es[1]!.trim()
    const s = Number(es[2])
    const d = Number(es[3])
    const y = Number(es[4])
    const b = Number(es[5])
    const netStr = es[6]!
    if (s <= 0 || d + y + b !== s) return satir
    const sade = metniHazirla(etiket).norm
    if (!sade) return satir
    if (/^(?:genel\s+)?toplam$/.test(sade)) return `toplam ${netStr} net`

    const netDeger = Number(netStr.replace(',', '.'))
    const tutarli = Math.abs(netDeger - netHesapla(d, y, sablon.yanlisKatsayi)) < 0.001
    // Numaralı ad ("Tarih-1") yalnız ardında sayı varken ad sayılır; satırda sayılar
    // etiketin ardındadır, o yüzden etiket kendi sayılarıyla birlikte taranır.
    const ders = dersleriTara(`${sade} ${s} ${d} ${y} ${b}`, hedefler, [], false).find(
      (bulgu) => bulgu.bas === 0 && bulgu.son === sade.length,
    )?.hedef
    if (ders && (sablon.tur === 'okul' || ders.soruSayisi === s)) {
      return tutarli ? `${etiket} ${d} doğru ${y} yanlış ${b} boş` : `${etiket} ${d} doğru ${y} yanlış ${b} boş ${netStr} net`
    }
    const grup = topluGrupBulgulari(sade).find((g) => g.bas === 0 && g.son === sade.length)?.grup
    if (grup) {
      const uyeler = topluGrupDersleri(sablon.dersler, grup)
      const grupToplami = uyeler.reduce((t, x) => t + x.soruSayisi, 0)
      if (uyeler.length >= 2 && (sablon.tur === 'okul' || grupToplami === s)) {
        return tutarli ? `${etiket} ${d} doğru ${y} yanlış ${b} boş` : `${etiket} ${d} doğru ${y} yanlış ${b} boş ${netStr} net`
      }
    }
    return satir
  }
  return metin
    .split('\n')
    .map((satir) => {
      // Tek satıra "|" ile dizilmiş karne ("Matematik 40 32 4 4 31 | Fizik 14 11 2 1 10,5"):
      // ardından ad gelen ayraç satır sonudur. Yalnız her parça karne satırıysa açılır.
      const parcalar = satir.split(/\s*\|\s*(?=[a-zA-ZçğıöşüÇĞİÖŞÜ])/)
      if (parcalar.length > 1) {
        const acik = parcalar.map(satiriCoz)
        if (acik.every((p, i) => p !== parcalar[i])) return acik.join('\n')
      }
      return satiriCoz(satir)
    })
    .join('\n')
}

const SOSYAL_BILIMLER_TESTI_DESENI =
  /(?<![a-z0-9])sosyal\s+bilimler\s*-?\s*(1|2|bir|iki|birinci|ikinci)(?:'?(?:de|da|te|ta|in|nin|un|nun|i|u)(?:ki|n?de|n?den)?)?(?![a-z0-9])/g
const NUMARASIZ_TARIH_COG_DESENI =
  /(?<![a-z0-9])(?:tarih|cografya)(?=(?:'?(?:de|da|te|ta|den|dan|ten|tan|i|u|e|a|yi|yu|ye|ya|nin|in))?(?![a-z0-9]))(?!\s*-?\s*(?:[12]|bir|iki)(?![a-z0-9]))/g

/**
 * AYT'de "sosyal bilimler 2 testinde tarih 9 doğru …": testin numarası, sonraki
 * başlığa kadar numarasız söylenen tarih/coğrafyayı o teste bağlar (Sosyal
 * Bilimler-1: Tarih-1, Coğrafya-1; Sosyal Bilimler-2: Tarih-2, Coğrafya-2).
 */
function sosyalBilimlerTestiniAc(metin: string, sablon: Sablon): string {
  if (!sablon.dersler.some((d) => d.id === 'tarih1' || d.id === 'cografya1')) return metin
  // "sosyal 2 kısmında": ardından bölüm sözü gelen numaralı "sosyal" testin adıdır
  // (Sosyal Bilimler-2), sonuçsuz "sosyal" grubu ve "2" sayısı değil ("sosyal iki tarafına geçtim", 13. tur).
  metin = metin.replace(
    /(^|[^a-zçğıöşü0-9])(sosyal)(\s*-?\s*(?:1|2|bir|iki|birinci|ikinci)\s+(?:kısm|kism|test|bölüm|bolum|oturum|taraf)[a-zçğıöşü]*)/gi,
    '$1$2 bilimler$3',
  )
  if (!/sosyal\s+bilimler/i.test(metin)) return metin
  // Tireli başlık ("sosyal-1 bölümünde", "sosyal bilimler-2 testinde") boşlukluyla aynıdır;
  // tire kalınca ad tablosundaki "sosyal bilimler 1" tanınmıyor, başlık soruluyordu (20. tur).
  metin = metin.replace(/(sosyal\s+bilimler)\s*-\s*(?=(?:1|2|bir|iki|birinci|ikinci)(?![a-zçğıöşü0-9]))/gi, '$1 ')
  const golge = tabloGolgesi(metin)
  const basliklar = [...golge.matchAll(SOSYAL_BILIMLER_TESTI_DESENI)]
  if (basliklar.length === 0) return metin
  const ekler: { konum: number; no: string }[] = []
  basliklar.forEach((baslik, i) => {
    const no = /^(?:1|bir|birinci)$/.test(baslik[1]!) ? '1' : '2'
    const bas = (baslik.index ?? 0) + baslik[0].length
    const son = basliklar[i + 1]?.index ?? golge.length
    for (const es of golge.slice(bas, son).matchAll(NUMARASIZ_TARIH_COG_DESENI)) {
      const adBas = bas + (es.index ?? 0)
      // Önündeki "1." / "birinci" adı zaten numaralar; "8/1 coğrafya"daki 1 ise önceki sonucun
      // parçasıdır, numara değildir (20. tur; coğrafya numarasız kalıp soruluyordu).
      if (/(?:(?<![0-9/,.:-])[12]\.?|birinci|ikinci)\s+$/.test(golge.slice(Math.max(0, adBas - 10), adBas))) continue
      ekler.push({ konum: adBas + es[0].length, no })
    }
  })
  let sonuc = ''
  let imlec = 0
  for (const { konum, no } of ekler) {
    // Hâl eki numaralı adla birlikte okunmaz ("coğrafya-1'yı"); ek atılır, sonuç sözü yerinde kalır.
    const ek = /^'?[a-zçğıöşü]*/i.exec(metin.slice(konum))![0]
    sonuc += metin.slice(imlec, konum) + `-${no}`
    imlec = konum + ek.length
  }
  return sonuc + metin.slice(imlec)
}

/** TYT şablonunda ders adı olmadan söylenen "ilk/birinci/1. test"i Türkçe'ye çevirir. */
function ilkTestiCoz(metin: string, sablon: Sablon): string {
  if (sablon.tur !== 'tyt') return metin
  const hedefler = sablonDersHedefleri(sablon.dersler)
  return metin.replace(
    /(^|\s)(?:ilk|birinci|1\.)\s+test(i|te|ten|de|den|e)?(?![a-zçğıöşü0-9])/gi,
    (tam, on: string, ek: string | undefined, yer: number) => {
      const ardiNorm = metniHazirla(metin.slice(yer + tam.length)).norm
      const ardiDers = dersleriTara(ardiNorm, hedefler, GRUP_ANAHTARLARI, false).some((b) => b.bas === 0)
      if (ardiDers) return tam
      const kucukEk = ek?.toLocaleLowerCase('tr-TR')
      const yeniEk = kucukEk === 'te' || kucukEk === 'de' ? 'de' : kucukEk === 'ten' || kucukEk === 'den' ? 'den' : kucukEk === 'e' ? 'ye' : ''
      return `${on}türkçe${yeniEk}`
    },
  )
}

const SIRALI_LISTE_BASLIGI_DESENI =
  /(?<![a-z0-9])(dogru|yanlis|bos)lar(?:im|imiz|i)?(?:\s+d[ae])?(?:\s+(?:sirayla|sirasiyla))?\s*:?/g
const SIRALI_LISTE_VAR_DESENI = new RegExp(SIRALI_LISTE_BASLIGI_DESENI.source)
/** Gölge çıkarmadan önce ucuz ön denetim (gölge her harfte küçültme yapar). */
const SIRALI_LISTE_ON_DENETIM_DESENI = /(?:do[gğ]ru|yanl[ıi][sş]|bo[sş])lar/i
/** Başlığın hemen ardındaki etiketsiz sayı dizisi ("yanlışlar sırayla 5 8 2 4"). */
const ADSIZ_LISTE_DESENI = /^(?:[\s,]*(?:ve\s+)?\d+(?![a-z0-9.]|\s*'|\s+(?:dogru|yanlis|bos|net|soru|tane)))+/
const LISTE_DOLGUSU_DESENI = /(?<![a-z0-9])(?:sirayla|sirasiyla|ve|ile)(?![a-z0-9])|[,;:]/g
/** Ad ardında listedeki tek sayı ("türkçe 4,"). */
const LISTE_TEK_SAYI_DESENI = /^[\s,:;]*(\d+)[\s,;]*(?:ve\s*)?$/

/**
 * Sırayla verilen sonuç listesini her ad için tek söyleyişe açar (sesli-konusma-kaliplari.md →
 * "sırayla liste"):
 * - "türkçe 32 doğru matematik 24 doğru … yanlışlar sırayla 5 8 2 4",
 * - "doğrular 34 26 15 11 yanlışlar 4 7 3 5 türkçe mat sosyal fen sırasıyla",
 * - "yanlışlarım türkçe 4 mat 9 … doğrularım da 33 24 11 16",
 * - "biyo 13te 12 kimya 13te 9 … yanlışlarım biyo 1 kimya 3 fizik 2".
 * Adsız listenin sayıları mesajdaki adlara söylenme sırasıyla dağıtılır. Sayı adedi ad
 * adedini tutmazsa ya da bir ad aynı etiketi iki kez alırsa `belirsiz` döner: hiçbiri
 * yazılmaz, sorulur. Liste yoksa ya da yalnız ayrı adlı listeler varsa (eski çözüm
 * okur) metin olduğu gibi döner.
 */
function siraliListeleriAc(metin: string, sablon: Sablon): { metin: string; belirsiz: boolean } {
  const degismez = { metin, belirsiz: false }
  if (!SIRALI_LISTE_ON_DENETIM_DESENI.test(metin)) return degismez
  const golge = tabloGolgesi(metin)
  if (!SIRALI_LISTE_VAR_DESENI.test(golge)) return degismez
  const basliklar = [...golge.matchAll(SIRALI_LISTE_BASLIGI_DESENI)].map((es) => ({
    etiket: es[1] as SonucEtiketi,
    bas: es.index ?? 0,
    son: (es.index ?? 0) + es[0].length,
  }))
  type Ad = { anahtar: string; bas: number; son: number }
  const adlar: Ad[] = [
    ...dersleriTara(golge, sablonDersHedefleri(sablon.dersler)).map((b) => ({ anahtar: b.hedef?.id ?? '', bas: b.bas, son: b.son })),
    ...topluGrupBulgulari(golge).map((g) => ({ anahtar: `grup:${g.grup}`, bas: g.bas, son: g.son })),
  ]
    .filter((ad) => !basliklar.some((b) => ad.bas < b.son && b.bas < ad.son))
    .sort((a, b) => a.bas - b.bas)
    .filter((ad, i, dizi) => i === 0 || ad.bas >= dizi[i - 1]!.son)
  if (adlar.length === 0) return degismez

  type Oge = { tur: 'baslik'; b: (typeof basliklar)[number] } | { tur: 'ad'; ad: Ad }
  const ogeler: Oge[] = [
    ...basliklar.map((b): Oge => ({ tur: 'baslik', b })),
    ...adlar.map((ad): Oge => ({ tur: 'ad', ad })),
  ].sort((x, y) => (x.tur === 'baslik' ? x.b.bas : x.ad.bas) - (y.tur === 'baslik' ? y.b.bas : y.ad.bas))
  const basOf = (o: Oge | undefined) => (o === undefined ? golge.length : o.tur === 'baslik' ? o.b.bas : o.ad.bas)

  const sira: string[] = []
  const etiketler = new Map<string, string>()
  const parcalar = new Map<string, string[]>()
  const listeDegerleri = new Map<string, Partial<Record<SonucEtiketi, number>>>()
  const adsizListeler: { etiket: SonucEtiketi; sayilar: number[] }[] = []
  const artiklar: string[] = []
  let adliBaslik: SonucEtiketi | null = null
  let adliListeOncekiAd = false
  let cakisti = false
  const anahtariKaydet = (ad: Ad) => {
    if (!etiketler.has(ad.anahtar)) {
      sira.push(ad.anahtar)
      etiketler.set(ad.anahtar, metin.slice(ad.bas, ad.son))
      parcalar.set(ad.anahtar, [])
    }
  }
  const listeyeYaz = (anahtar: string, etiket: SonucEtiketi, deger: number) => {
    const degerler = listeDegerleri.get(anahtar) ?? {}
    if (degerler[etiket] !== undefined) cakisti = true
    degerler[etiket] = deger
    listeDegerleri.set(anahtar, degerler)
  }

  for (let i = 0; i < ogeler.length; i++) {
    const oge = ogeler[i]!
    const sonrakiBas = basOf(ogeler[i + 1])
    if (oge.tur === 'baslik') {
      const ard = golge.slice(oge.b.son, sonrakiBas)
      const adsiz = ADSIZ_LISTE_DESENI.exec(ard)
      if (adsiz && (adsiz[0].match(/\d+/g)?.length ?? 0) >= 2) {
        adsizListeler.push({ etiket: oge.b.etiket, sayilar: adsiz[0].match(/\d+/g)!.map(Number) })
        adliBaslik = null
        const artikBas = oge.b.son + adsiz[0].length
        if (golge.slice(artikBas, sonrakiBas).replace(LISTE_DOLGUSU_DESENI, '').trim()) artiklar.push(metin.slice(artikBas, sonrakiBas).trim())
      } else if (/^\s*$/.test(ard)) {
        adliBaslik = oge.b.etiket
      } else if (/^\s*(?:ve\s+|ile\s+)?[a-z]/.test(ard) && !/^\s*(?:ve\s+|ile\s+)?(?:dogru|yanlis|bos)/.test(ard)) {
        // "doğruları ayrı yanlışları ayrı saydım", "doğruları ve yanlışları sırayla söyleyeyim":
        // ardından sayı gelmeyen başlık öğrencinin anlatışıdır, liste değil (15. tur).
        adliBaslik = null
      } else {
        return degismez
      }
      continue
    }
    const ad = oge.ad
    if (ad.anahtar === '') return degismez
    const parca = golge.slice(ad.son, sonrakiBas)
    if (adliBaslik) {
      const tek = LISTE_TEK_SAYI_DESENI.exec(parca)
      if (!tek) return degismez
      if (etiketler.has(ad.anahtar)) adliListeOncekiAd = true
      anahtariKaydet(ad)
      listeyeYaz(ad.anahtar, adliBaslik, Number(tek[1]))
      continue
    }
    anahtariKaydet(ad)
    if (parca.replace(LISTE_DOLGUSU_DESENI, '').trim()) parcalar.get(ad.anahtar)!.push(metin.slice(ad.son, sonrakiBas).trim().replace(/[,;]\s*$/, ''))
  }
  if (adsizListeler.length === 0 && !adliListeOncekiAd) return degismez
  for (const liste of adsizListeler) {
    if (liste.sayilar.length !== sira.length) return { metin, belirsiz: true }
    liste.sayilar.forEach((deger, i) => listeyeYaz(sira[i]!, liste.etiket, deger))
  }
  if (cakisti) return { metin, belirsiz: true }

  const satirlar: string[] = []
  const ilkBas = Math.min(adlar[0]!.bas, basliklar[0]!.bas)
  const onEk = metin.slice(0, ilkBas).trim()
  if (onEk) satirlar.push(onEk)
  for (const anahtar of sira) {
    const ham = parcalar.get(anahtar)!.join(' ')
    const sadeHam = tabloGolgesi(ham)
    const degerler = listeDegerleri.get(anahtar) ?? {}
    for (const etiket of Object.keys(degerler) as SonucEtiketi[]) {
      const acik = new RegExp(`\\d+\\s*(?:'?\\s*[a-z]+\\s+)?${etiket}`).test(sadeHam)
      const ortuk = etiket === 'dogru' && /\d+\s*'?\s*(?:de|da|te|ta)\s+\d+/.test(sadeHam)
      if (acik || ortuk || /(?:hepsi|tamami|tumu|full)/.test(sadeHam)) return { metin, belirsiz: true }
    }
    const ekler = (Object.entries(degerler) as [SonucEtiketi, number][]).map(
      ([etiket, deger]) => `${deger} ${etiket === 'dogru' ? 'doğru' : etiket === 'yanlis' ? 'yanlış' : 'boş'}`,
    )
    satirlar.push([etiketler.get(anahtar)!, ham, ...ekler].filter(Boolean).join(' '))
  }
  satirlar.push(...artiklar)
  return { metin: satirlar.join(' '), belirsiz: false }
}

/** Bir denemeyi ötekinden ayıran sıra/zaman sözü: "ilkinde", "ikincisinde", "sabahki", "öğleden sonraki". */
// "akşamkinde", "sabahkinde": "-ki" sıfatı ekli de söylenir; "öğleden önceki" de ayırıcıdır.
// "1. denemede … 2. denemede": numara ardındaki "deneme" yeri de ayırıcıdır (yalın "3. deneme" adıdır).
// Yalın zaman sözü ("sabah tyt … öğlen ayt") yalnız ardından sınav adı ya da "deneme" gelirse ayırıcıdır.
const DENEME_AYIRICI_DESENI =
  /(?<![a-z0-9])(?:(?:ilk|birinci|ikinci|ucuncu|dorduncu|sonuncu)(?:i|si|su)?n?(?:de|da)|(?:ilk|birinci|ikinci|ucuncu|son|\d+\s*\.)\s*deneme(?:de|den|si(?:nde|nden))|(?:sabah|ogle|ogleden\s+(?:sonra|once)|aksam|gece|ikindi)ki(?:n?(?:de|da))?(?:\s+deneme\w*)?|(?:sabah|ogle|oglen|ogleden\s+(?:sonra|once)|aksam|gece|ikindi)(?=\s+(?:tyt|ayt|ydt|deneme)))(?![a-z0-9])/g
/** Sınav türü adı ("tytde", "ayt"): iki ayrı tür ardında sayıyla anılırsa iki deneme anlatılıyordur. */
const SINAV_TURU_AYIRICI_DESENI = /(?<![a-z0-9])(tyt|ayt|ydt)[a-z]*(?![a-z0-9])/g

/** En az iki ayrı ayırıcı sözün her biri ardında sayı taşıyorsa mesaj iki denemeyi anlatır. */
function ikiDenemeAnlatimiMi(norm: string): boolean {
  const sayiliAyiricilar = (desen: RegExp, anahtar: (es: RegExpMatchArray) => string) => {
    const ayiricilar = [...norm.matchAll(desen)]
    const sayili = new Set<string>()
    ayiricilar.forEach((es, i) => {
      const bas = (es.index ?? 0) + es[0].length
      if (/\d/.test(norm.slice(bas, ayiricilar[i + 1]?.index ?? norm.length))) sayili.add(anahtar(es))
    })
    return sayili.size
  }
  if (sayiliAyiricilar(DENEME_AYIRICI_DESENI, (es) => es[0].replace(/\s+deneme\w*$/, '')) >= 2) return true
  return sayiliAyiricilar(SINAV_TURU_AYIRICI_DESENI, (es) => es[1]!) >= 2
}

const SORU_AD_KOKLERI = SESLI_SORU_ADLARI.map((ad) => ad.ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll(' ', '\\s+')).join('|')
/**
 * "kimya 15. tamam. kimya 19 soru 2 yanlış": aynı ders, sonuçsuz sayının ardından
 * "tamam/neyse" ile kapanıp yeni sayıyla yeniden söyleniyor. Yarım kalan söyleyiş
 * (aynı onluk, "Matematik 20. Tamam. Matematik 24") önişlemede tek söyleyişe iner;
 * geride kalan bu biçim hem yeniden başlama hem iki ayrı çalışma olabilir. Toplanıp
 * (34) sessizce yazılmaz, o dersin kaydı sorulur. "daha" ile süren ikinci söyleyiş
 * ("matematik 20 … matematikten 10 daha") bilinçli eklemedir, dokunulmaz.
 */
const YENIDEN_BASLAMA_DESENI = new RegExp(
  `(?<![a-z0-9])(${SORU_AD_KOKLERI})[a-z']*\\s*\\d+(?:\\s+(?:tane\\s+)?soru)?[\\s.,!?;:]+(?:tamam\\w*|neyse|peki|ok|okey)[\\s.,!?;:]+\\1[a-z']*\\s+\\d+(?![a-z0-9])(?!\\s+(?:tane\\s+)?(?:soru\\w*\\s+)?daha)`,
  'g',
)
const SORU_ADI_DESENI = new RegExp(`(?<![a-z0-9])(?:${SORU_AD_KOKLERI})`, 'g')

function yenidenBaslamalariSor(hazir: HazirMetin, sorular: SesliSoru[], anlasilmayan: Set<string>): void {
  for (const es of hazir.norm.matchAll(YENIDEN_BASLAMA_DESENI)) {
    const ad = es[1]!.replace(/\s+/g, ' ')
    const ders = SESLI_SORU_ADLARI.find((a) => a.ad === ad)?.soruDersi
    if (!ders) continue
    // Sorulan parça ikinci söyleyişin sonuçlarını da kapsar: sonraki ders adına kadar.
    const ikinciSon = (es.index ?? 0) + es[0].length
    SORU_ADI_DESENI.lastIndex = ikinciSon
    const sonraki = SORU_ADI_DESENI.exec(hazir.norm)
    const ham = hazir.hamKesit(es.index ?? 0, sonraki ? sonraki.index : hazir.norm.length).replace(/[\s,]+(?:ve|ile|sonra|bir de)$/i, '')
    for (let i = sorular.length - 1; i >= 0; i--) if (sorular[i]!.ders === ders) sorular.splice(i, 1)
    if (ham) anlasilmayan.add(ham)
  }
}

/** Konuşma tanıma metnini Soru Takibi ve Deneme kayıtlarına dönüştürür. */
const TERS_SOYLEYIS_DESENI =
  /(?<![a-z0-9])(?:(?:ters|tersine|tam\s+tersi(?:ni)?|karisik|yanlis\s+sirayla)\s+(?:soyle\w*|dedim|demisim|yaz\w*|gir\w*)|(?:sayi|sonuc|yer)\w*\s+(?:[a-z]+\s+)?karistir\w*|yer(?:ler)?(?:i|ini)\s+degis\w*)(?![a-z0-9])/

export function sesliMetniCoz(
  metin: string,
  secenek: { sablonlar: Sablon[]; varsayilanSablonId: string; kip?: SesliKip },
): SesliCozum {
  const seciliSablon = secenek.kip === 'deneme' ? secenek.sablonlar.find((s) => s.id === secenek.varsayilanSablonId) : undefined
  let duzeltilmis =
    secenek.kip === 'deneme' ? ondeHarfSonuclariAc(denemeDikteDuzelt(duyulaniDuzelt(metin))) : duyulaniDuzelt(metin)
  if (secenek.kip === 'deneme' && seciliSablon) {
    duzeltilmis = karneSatirlariniCoz(duzeltilmis, seciliSablon)
    duzeltilmis = ilkTestiCoz(duzeltilmis, seciliSablon)
    duzeltilmis = sosyalBilimlerTestiniAc(duzeltilmis, seciliSablon)
    if (!seciliSablon.dersler.some((d) => /1$/.test(d.id))) {
      duzeltilmis = duzeltilmis.replace(/(^|(?<=\s))[12]\.\s+(?=(?:tarih|tar|coğrafya|coğ|cog)\b)/gi, '$1')
    }
  }
  let onislenmis: string
  if (secenek.kip === 'deneme') {
    const { korunmus, sayilar } = tabloSayilariniKoru(duzeltilmis)
    if (LISTE_ADAY_DESENI.test(korunmus)) {
      const temel = sesliOnisle(korunmus)
      onislenmis = tabloSayilariniAc(dogruYanlisListesiVarMi(temel) ? temel : sesliOnisle(korunmus, 'deneme'), sayilar)
    } else {
      onislenmis = tabloSayilariniAc(sesliOnisle(korunmus, 'deneme'), sayilar)
    }
  } else {
    onislenmis = sesliOnisle(duzeltilmis, secenek.kip)
  }
  if (secenek.kip === 'deneme' && seciliSablon) {
    const liste = siraliListeleriAc(onislenmis, seciliSablon)
    if (liste.belirsiz) {
      const ham = metin.trim()
      return { sorular: [], deneme: denemeKipiSonucunuTamamla(null, secenek.varsayilanSablonId), anlasilmayan: ham ? [ham] : [] }
    }
    onislenmis = liste.metin
  }
  const tuzakOncesi = metniHazirla(onislenmis)
  const ayiklanan = tuzaklariAyikla(tuzakOncesi, secenek.kip)
  const hazir = ayiklanan.hazir
  if (secenek.kip === 'soru') hazir.norm = soruKipiZamanMaskele(hazir.norm)
  if (!/[a-z0-9]/.test(hazir.norm)) {
    if (secenek.kip === 'deneme') {
      return { sorular: [], deneme: denemeKipiSonucunuTamamla(null, secenek.varsayilanSablonId), anlasilmayan: ayiklanan.anlasilmayan }
    }
    return { sorular: [], deneme: null, anlasilmayan: ayiklanan.anlasilmayan }
  }

  // "matematik satırını kaldırır mısın", "fiziği yanlış söylemiştim düzeltebilir miyiz", "deneme mi
  // soru mu seçeyim", "aynı şeyi üç kere söyledim hâlâ anlamıyorsun": sayısız mesajda Rabi'ye
  // yönelik istek ya da sitem veri değildir; içindeki ders adı sorulmaz, sohbet karşılar (18. tur).
  if (rabiyeSozMu(hazir.norm)) {
    return { sorular: [], deneme: secenek.kip === 'deneme' ? denemeKipiSonucunuTamamla(null, secenek.varsayilanSablonId) : null, anlasilmayan: [] }
  }

  // "fizik 20 soru kimya 15 soru pardon ikisinin sayılarını ters söyledim": öğrenci söylediğinin
  // yer değiştirdiğini bildiriyor ama doğrusunu söylemiyor; hangi sayının nereye gittiği tahmin
  // edilmez, söylenenler de olduğu gibi yazılmaz (sessiz yanlış veri). Ardından yeni sayı yoksa
  // bütün mesaj sorulur; ardından doğrusu söylenmişse ("… karıştırdım fizik 15 kimya 20")
  // öncesi geri alınmıştır, yalnız yenisi okunur (19. tur).
  const ters = TERS_SOYLEYIS_DESENI.exec(hazir.norm)
  if (ters && /\d/.test(hazir.norm.slice(0, ters.index))) {
    const tersSon = ters.index + ters[0].length
    if (!/\d/.test(hazir.norm.slice(tersSon))) {
      const ham = hazir.hamKesit(0, hazir.norm.length)
      return {
        sorular: [],
        deneme: secenek.kip === 'deneme' ? denemeKipiSonucunuTamamla(null, secenek.varsayilanSablonId) : null,
        anlasilmayan: ham ? [ham] : [],
      }
    }
    hazir.norm = araligaYaz(hazir.norm, 0, tersSon)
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
    yenidenBaslamalariSor(hazir, hamSorular, anlasilmayan)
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
    // "sabahki 74 net öğleden sonraki 79 net", "ilkinde … ikincisinde …": mesaj iki
    // denemeyi anlatıyor; seçili tek denemeye hangisinin yazılacağı bilinmez, sorulur.
    // Sıra sözü ("ikinci denemede") tuzak olarak maskelendiği için tuzak öncesi metne bakılır.
    if (ikiDenemeAnlatimiMi(tuzakOncesi.norm)) {
      const ham = hazir.hamKesit(0, hazir.norm.length)
      return { sorular: [], deneme: denemeKipiSonucunuTamamla(null, secenek.varsayilanSablonId), anlasilmayan: ham ? [ham] : [] }
    }
    const kiyasMaskeli = denemeKiyasSonuclariniMaskele(hazir.norm)
    // "yani dokuz dersi de eksiksiz saydım": ders adedi sonuç değildir; ardından sonuç
    // gelmeyen "yani 80 soruda iyi iş çıkardım" da sınavın soru adedini anar. "neredeyse
    // full geliyordu" söylenen sonuca yorumdur, sayı taşımaz (sonuç yoksa ders yine sorulur).
    const maskelenen = denemeKipindeGunlukSoruyuMaskele(
      bosluklaMaskele(bosluklaMaskele(bosluklaMaskele(kiyasMaskeli, DENEME_DERS_ADEDI_DESENI), SINAV_SORU_ADEDI_DESENI), NEREDEYSE_FULL_DESENI),
    )
    // Maskeleme uzunluğu korur; ilk hazırlıktaki izleri saklamak, çözülemeyen
    // parçayı kullanıcının Türkçe karakterli ham söyleyişiyle göstermemizi sağlar.
    const denemeHazir: HazirMetin = { ...hazir, norm: maskelenen.metin }
    const denemeBolumu: Bolum[] = denemeHazir.norm ? [{ tur: 'deneme', bas: 0, son: denemeHazir.norm.length }] : []
    const denemeSonucu = denemeBolumleriniCoz(denemeBolumu, denemeHazir, { ...secenek, sabitSablonMu: true })
    const veriYok =
      !denemeSonucu.deneme ||
      (denemeSonucu.deneme.dersler.length === 0 && (denemeSonucu.deneme.toplu?.length ?? 0) === 0 && denemeSonucu.deneme.toplamNet === null)
    const sohbetSozu = veriYok && !maskelenen.gunlukSoruVar && denemeSonucu.fazlaSoru.length === 0 && denemeSohbetSozuMu(hazir.norm, seciliSablon?.dersler.some((d) => /[12]$/.test(d.id)) ?? false)
    const sonuc: SesliCozum = {
      sorular: [],
      deneme: denemeKipiSonucunuTamamla(denemeSonucu.deneme, secenek.varsayilanSablonId),
      anlasilmayan: sohbetSozu ? [] : [...new Set([...ayiklanan.anlasilmayan, ...denemeSonucu.anlasilmayan])],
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
