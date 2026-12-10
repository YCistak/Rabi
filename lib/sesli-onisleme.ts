/**
 * "Rabi'ye anlat" metni için yüzey önişlemesi: öğrencinin yazdığı ya da
 * telefonun duyduğu KISA ve BOZUK biçimleri, çözücünün (`sesli-giris.ts`)
 * zaten anladığı kanonik Türkçeye çevirir. Anlam çıkarmaz, sayı uydurmaz;
 * yalnız aynı bilginin başka yazımını tek yazıma indirir. Emin olunamayan
 * biçime dokunulmaz, çözücü onu `anlasilmayan`a atar.
 *
 * Çıktı yine okunaklı Türkçedir ("20d5y" → "20 doğru 5 yanlış"); çözücü
 * anlaşılmayan parçayı bu metinden kestiği için kullanıcı ekranda kendi
 * söylediğinin düzgün yazılmış hâlini görür.
 *
 * Kalıpların kataloğu: docs/kurallar/sesli-konusma-kaliplari.md → "Önişleme".
 */

import { SESLI_AD_TABLOSU } from './sesli-adlar'
import type { SesliKip } from './sesli-giris'

// --- Gölge metin: aynı uzunlukta, küçük harfli, Türkçe harfleri sadeleşmiş ---

const GOLGE_HARF: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' }

/**
 * Desenler gölgede aranır, değişiklik özgün metne uygulanır. Uzunluk birebir
 * korunur (UTF-16 birimi başına bir karakter) ki eşleşme konumları özgün
 * metinde de geçerli olsun ve dokunulmayan yerlerin yazımı aynen kalsın.
 */
function golgeCikar(metin: string): string {
  let golge = ''
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i]!
    if (/\s/.test(c)) {
      golge += ' '
      continue
    }
    if (c === '’' || c === '‘' || c === '`') {
      golge += "'"
      continue
    }
    const kucuk = c.toLocaleLowerCase('tr-TR')
    const sade = kucuk.length === 1 ? (GOLGE_HARF[kucuk] ?? kucuk) : c
    golge += sade
  }
  return golge
}

type Degisim = { bas: number; son: number; yeni: string }

function degisimleriUygula(metin: string, degisimler: Degisim[]): string {
  if (degisimler.length === 0) return metin
  const sirali = [...degisimler].sort((a, b) => a.bas - b.bas)
  let sonuc = ''
  let imlec = 0
  for (const d of sirali) {
    if (d.bas < imlec) continue
    sonuc += metin.slice(imlec, d.bas) + d.yeni
    imlec = d.son
  }
  return sonuc + metin.slice(imlec)
}

/**
 * Gölgede deseni arar, `uret` her eşleşme için yeni metni (ya da `null` = dokunma)
 * verir. Grup konumları için `d` bayrağı kullanılır.
 */
function golgedeDegistir(
  metin: string,
  kaynak: string,
  uret: (es: RegExpExecArray, ozgun: (grup: number) => string, golge: string) => string | null,
): string {
  const golge = golgeCikar(metin)
  const desen = new RegExp(kaynak, 'gd')
  const degisimler: Degisim[] = []
  for (const es of golge.matchAll(desen)) {
    const e = es as RegExpExecArray
    const ozgun = (grup: number) => {
      const aralik = e.indices?.[grup]
      return aralik ? metin.slice(aralik[0], aralik[1]) : ''
    }
    const yeni = uret(e, ozgun, golge)
    if (yeni !== null) degisimler.push({ bas: e.index, son: e.index + e[0].length, yeni })
  }
  return degisimleriUygula(metin, degisimler)
}

// --- Ortak desen parçaları (gölge üzerinde) ---

const SOL = '(?<![a-z0-9])'
const SAG = '(?![a-z0-9])'
const SAYI_SOZLERI = [
  'sifir', 'bir', 'iki', 'uc', 'dort', 'bes', 'alti', 'yedi', 'sekiz', 'dokuz', 'on', 'yirmi', 'otuz', 'kirk', 'elli',
  'altmis', 'yetmis', 'seksen', 'doksan', 'yuz', 'bin',
]
const SAYI_SOZU = `${SOL}(?:${SAYI_SOZLERI.join('|')})${SAG}`
const YAZILI_SAYI = `${SAYI_SOZU}(?:\\s+${SAYI_SOZU})*`
/** Rakamla ya da yazıyla bir sayı. */
const SAYI = `(?:${SOL}\\d+${SAG}|${YAZILI_SAYI})`
const EKLI_SAYI_SOZU = new RegExp(`^(?:${SAYI_SOZLERI.join('|')})(?:'?(?:s?[iu](?:n[iu]|nd[ae]|nd[ae]n)?|y[iu]))?$`)
const ONLAR_SOZLERI = ['on', 'yirmi', 'otuz', 'kirk', 'elli', 'altmis', 'yetmis', 'seksen', 'doksan', 'yuz']

const kacisla = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Tabloda olmayan, YKS öğrencisinin yazarken herkesçe kullandığı ders
 * kısaltmaları. İki harfli "tr" ad tablosuna giremez (en az üç harf), o yüzden
 * burada; yalnız ardından sayı gelirse açılır ki sıradan sözcüğe dokunulmasın.
 */
const DERS_KISALTMALARI: Record<string, string> = {
  tr: 'türkçe', trk: 'türkçe', edb: 'edebiyat', edeb: 'edebiyat', sos: 'sosyal', sosy: 'sosyal',
  tar: 'tarih', trh: 'tarih', fel: 'felsefe', fls: 'felsefe', ing: 'ingilizce', biy: 'biyoloji',
  kmy: 'kimya', fzk: 'fizik',
}

const DERS_ADLARI = [...new Set(SESLI_AD_TABLOSU.map((a) => a.ad))].sort((a, b) => b.length - a.length)
const DERS_ADI = `${SOL}(?:${DERS_ADLARI.map((ad) => kacisla(ad).replace(/ /g, '\\s+')).join('|')})`
// Sonuç ayracı ders adının çekimli biçiminden de sonra gelebilir ("matematikten 32/8").
const DERS_EKI = "(?:'?(?:nden|ndan|den|dan|ten|tan|nde|nda|de|da|te|ta))?"
const DERS_EKLI = `${DERS_ADI}${DERS_EKI}${SAG}`
const DERS_YALIN = `${DERS_ADI}${SAG}`

const ETIKET_SOZLERI = ['dogru', 'yanlis', 'bos', 'net', 'soru', 'tane', 'test', 'dakika', 'saat', 'sayfa']
/** Sayıdan sonra gelince o sayıyı başka bir şeye bağlayan sözcükler. */
const SONRAKI_ETIKET = `(?:\\s+(?:${ETIKET_SOZLERI.join('|')})|\\s+[dyb]${SAG})`

// --- 1. Dolgu sesleri ---

/** "ıı", "eee", "hıı", "hmm" gibi duraksama sesleri bilgi taşımaz ama sayı/ders bitişikliğini bozar. */
function dolguyuTemizle(metin: string): string {
  return golgedeDegistir(metin, `${SOL}(?:i{2,}|e{2,}h?|h+i{2,}|h+m+|i+m{2,}|e+m{2,}|a{3,})(?![a-z0-9'])[ \\t]*,?[ \\t]*`, (_es, ozgun) =>
    // Büyük "II" Romen rakamıdır ("Tarih II"), duraksama değil.
    /^I/.test(ozgun(0)) ? null : '',
  )
}

// --- 2. Kekeleme ve tekrar ---

/** "otuz otuz iki" → "otuz iki": aynı onluk sözcüğün hemen tekrarı yeniden başlamadır. */
function yaziliSayiTekrari(metin: string): string {
  return golgedeDegistir(metin, `${SOL}(${ONLAR_SOZLERI.join('|')})\\s+(?=\\1${SAG})`, () => '')
}

/** "fizik fizik 20", "Matematik Matematik" → tek ad. */
function dersTekrari(metin: string): string {
  return golgedeDegistir(metin, `(${DERS_YALIN})\\s+(?=\\1${SAG})`, () => '')
}

// --- 3. Ders adı biçimleri ---

/** "türkçe32d4y", "tarih1" → ders adıyla sayı arasına boşluk. */
function dersSayiBitisikligi(metin: string): string {
  const adlar = [...DERS_ADLARI.filter((ad) => !ad.includes(' ')), ...Object.keys(DERS_KISALTMALARI)]
    .sort((a, b) => b.length - a.length)
    .map(kacisla)
  return golgedeDegistir(metin, `${SOL}(?:${adlar.join('|')})(?=\\d)`, (_es, ozgun) => `${ozgun(0)} `)
}

function dersKisaltmalariniAc(metin: string): string {
  const kisaltmalar = Object.keys(DERS_KISALTMALARI).sort((a, b) => b.length - a.length)
  let sonuc = golgedeDegistir(metin, `${SOL}(${kisaltmalar.join('|')})(?=\\s*:?\\s*\\d)`, (es) => DERS_KISALTMALARI[es[1]!]!)
  // Telefonun "biyoloji"yi sık duyduğu biçim; yalnız ardından sayı gelirse
  // ders adıdır, "biyolojik saat" gibi gerçek kullanıma dokunulmaz.
  sonuc = golgedeDegistir(sonuc, `${SOL}biyolojik(?=\\s+${SAYI})`, () => 'biyoloji')
  return sonuc
}

// --- 4. Sonuç etiketlerinin yazımı ---

/** Yutulmuş harfli yazımlar: "doru", "yanış", "yalnış", "yanlş". */
function etiketYazimi(metin: string): string {
  let sonuc = golgedeDegistir(metin, `${SOL}doru(?![kg])([a-z]*)${SAG}`, (_es, ozgun) => `doğru${ozgun(1)}`)
  sonuc = golgedeDegistir(sonuc, `${SOL}(?:yanis|yalnis|yanls)([a-z]*)${SAG}`, (_es, ozgun) => `yanlış${ozgun(1)}`)
  // "doğu" ve "ned" gerçek sözcük de olabilir; yalnız sayıdan hemen sonra etikettir.
  sonuc = golgedeDegistir(sonuc, `(${SAYI})(\\s*'?\\s*)(dogu|ned)${SAG}`, (es, ozgun) =>
    `${ozgun(1)}${ozgun(2) || ' '}${es[3] === 'ned' ? 'net' : 'doğru'}`,
  )
  return sonuc
}

const KISA_ETIKET: Record<string, string> = {
  dogru: 'doğru', dogr: 'doğru', dgru: 'doğru', dgr: 'doğru', dog: 'doğru', dg: 'doğru', d: 'doğru',
  yanlis: 'yanlış', yanl: 'yanlış', ynls: 'yanlış', ynl: 'yanlış', yln: 'yanlış', yan: 'yanlış', yn: 'yanlış', y: 'yanlış',
  bos: 'boş', bs: 'boş', b: 'boş',
}

/** "20D", "20 d", "20d5y2b", "25 dğ 5 yn" → "20 doğru 5 yanlış 2 boş". */
function kisaEtiketleriAc(metin: string): string {
  const kisalar = Object.keys(KISA_ETIKET).sort((a, b) => b.length - a.length)
  // "20d5y"deki 5, bir harfli etiketin hemen ardından başlar; sözcük içi rakam ("tyt2") değildir.
  const bas = "(?:(?<![a-z0-9])|(?<=\\d\\s*[a-z]{1,6}))"
  return golgedeDegistir(metin, `${bas}(\\d+)\\s*'?\\s*(${kisalar.join('|')})(?![a-z])`, (es, ozgun, golge) => {
    const son = es.index + es[0].length
    const ardindanBitisik = /[a-z0-9]/.test(golge[son] ?? '')
    return `${ozgun(1)} ${KISA_ETIKET[es[2]!]!}${ardindanBitisik ? ' ' : ''}`
  })
}

const UZUN_ETIKET: Record<string, string> = { dogru: 'doğru', yanlis: 'yanlış', bos: 'boş', d: 'doğru', y: 'yanlış', b: 'boş' }

/**
 * Etiketin sayıdan önce geldiği yazım: "d: 30 y: 5", "doğrum 30 yanlışım 6",
 * "doğru sayısı 31", "yanlış 5 doğru 30". Etiketten hemen önce henüz bir sonuca
 * bağlanmamış sayı varsa ("30 doğru 5 yanlış") etiket o sayınındır, dokunulmaz.
 */
function onEtiketliSayilar(metin: string): string {
  const golge = golgeCikar(metin)
  const desen = new RegExp(
    `${SOL}(dogru|yanlis|bos|d|y|b)(?:um|im|m|lerim|larim)?(?:\\s+say(?:im|isi|ilari|imiz))?(\\s*:\\s*|\\s+)(\\d+${SAG}|${YAZILI_SAYI})`,
    'gd',
  )
  const degisimler: Degisim[] = []
  let tuketilenSon = -1
  for (const es of golge.matchAll(desen)) {
    const e = es as RegExpExecArray
    const etiket = e[1]!
    const iki_nokta = e[2]!.includes(':')
    if (etiket.length === 1 && !iki_nokta) continue
    // Tek başına "bir" çoğu zaman sayı değil belirteçtir ("doğru bir şekilde").
    if (e[3] === 'bir') continue
    const once = golge.slice(0, e.index)
    const oncekiSozcuk = /([a-z0-9']+)[\s,;]*$/.exec(once)
    // "otuz beşi doğru", "20'si doğru": iyelik ekli sayı da etiketin sahibidir.
    const oncekiSayiMi = oncekiSozcuk && (/^\d/.test(oncekiSozcuk[1]!) || EKLI_SAYI_SOZU.test(oncekiSozcuk[1]!))
    const oncekiSon = oncekiSozcuk ? oncekiSozcuk.index + oncekiSozcuk[1]!.length : -1
    if (oncekiSayiMi && oncekiSon !== tuketilenSon) continue
    // "hepsi doğru", "10 tanesi doğru", "yarısı doğru": etiket zaten bir niceliğe bağlı.
    if (oncekiSozcuk && /^(?:hepsi|hepsini|tamami|tamamini|tumu|tumunu|full?|tane\w*|yarisi\w*|cogu\w*)$/.test(oncekiSozcuk[1]!)) continue
    const son = e.index + e[0].length
    const ardi = golge.slice(son)
    if (new RegExp(`^(?:\\s*'|\\s*[/.-]\\s*\\d|\\s+(?:soru|tane|test|net|dakika|saat|sayfa|sinif|inci|nci))`).test(ardi)) continue
    const sayiAraligi = e.indices![3]!
    degisimler.push({ bas: e.index, son, yeni: `${metin.slice(sayiAraligi[0], sayiAraligi[1])} ${UZUN_ETIKET[etiket]}` })
    tuketilenSon = son
  }
  return degisimleriUygula(metin, degisimler)
}

/** Harf okunuşu: "30 de 6 ye", "yirmi de beş ye", "15 de 3 ye 2 be". Tek "N de" bağlaçtır, dokunulmaz. */
function harfOkunuslari(metin: string): string {
  const ikili = `(${SAYI})\\s+([dyb])[ae]${SAG}`
  return golgedeDegistir(metin, `${ikili}\\s+${ikili}(?:\\s+${ikili})?`, (es, ozgun) => {
    const harfler = [es[2], es[4], es[6]].filter((h): h is string => h !== undefined)
    if (new Set(harfler).size !== harfler.length) return null
    const parcalar = [[1, 2], [3, 4], [5, 6]].filter(([, h]) => es[h!] !== undefined)
    return parcalar.map(([s, h]) => `${ozgun(s!)} ${UZUN_ETIKET[es[h!]!]}`).join(' ')
  })
}

// --- 5. Ayraçlı sonuç ---

const AYRAC_SONRASI_DEGIL = `(?![a-z0-9]|\\s*[/.-]\\s*\\d|\\s*'|${SONRAKI_ETIKET})`

/** "DERS 32/4", "DERS: 18/6", "40 soru 32-6" → doğru/yanlış. Yalnız ders adından ya da soru sayısından sonra. */
function ayracliSonuclar(metin: string): string {
  return golgedeDegistir(
    metin,
    `(${DERS_EKLI}(?:\\s*:)?\\s*|${SOL}\\d+\\s+(?:soru[a-z]*|tane)\\s+)(\\d+)\\s*[/-]\\s*(\\d+)${AYRAC_SONRASI_DEGIL}`,
    (_es, ozgun) => `${ozgun(1)}${/\s$/.test(ozgun(1)) ? '' : ' '}${ozgun(2)} doğru ${ozgun(3)} yanlış`,
  )
}

/**
 * Deneme kipinde "türkçe 32 4" = 32 doğru 4 yanlış (deneme anlatımında öğrenci
 * toplam söylemez). Soru kipinde "matematik 40 32" toplam mı doğru mu belirsiz;
 * orada dokunulmaz.
 */
function ciplakIkiSayi(metin: string): string {
  return golgedeDegistir(
    metin,
    `(${DERS_EKLI}(?:\\s*:)?\\s+)(\\d+)\\s+(\\d+)(?!\\s+\\d)${AYRAC_SONRASI_DEGIL}`,
    (_es, ozgun) => `${ozgun(1)}${ozgun(2)} doğru ${ozgun(3)} yanlış`,
  )
}

// --- 6. Düzeltme ---

type Birim =
  | { tur: 'sayi'; bas: number; son: number; deger: string; etiket: string | null; rakam: boolean }
  | { tur: 'ders'; bas: number; son: number }
  | { tur: 'isaret'; bas: number; son: number; degilMi: boolean; aciklamaMi: boolean }
  | { tur: 'fiil' | 'dolgu' | 'diger'; bas: number; son: number }

const SONUC_ETIKETI = /^(dogru|yanlis|bos|soru|net)/

/** Metni düzeltme çözümü için sayı / ders / düzeltme işareti birimlerine ayırır. */
function birimlereAyir(golge: string): Birim[] {
  const dersAraliklari = [...golge.matchAll(new RegExp(DERS_EKLI, 'g'))].map((es) => ({ bas: es.index, son: es.index + es[0].length }))
  const sozcukler = [...golge.matchAll(/[a-z0-9']+/g)].map((es) => ({ s: es[0], bas: es.index, son: es.index + es[0].length }))
  const birimler: Birim[] = []
  for (let i = 0; i < sozcukler.length; i++) {
    const w = sozcukler[i]!
    const ders = dersAraliklari.find((a) => a.bas <= w.bas && w.son <= a.son)
    if (ders) {
      while (i + 1 < sozcukler.length && sozcukler[i + 1]!.son <= ders.son) i++
      birimler.push({ tur: 'ders', bas: ders.bas, son: ders.son })
      continue
    }
    const sonraki = sozcukler[i + 1]
    if (w.s === 'yanlis' && sonraki && /^(?:soyledim|dedim)$/.test(sonraki.s)) {
      birimler.push({ tur: 'isaret', bas: w.bas, son: sonraki.son, degilMi: false, aciklamaMi: true })
      i++
      continue
    }
    if (w.s === 'ozur' && sonraki?.s === 'dilerim') {
      birimler.push({ tur: 'isaret', bas: w.bas, son: sonraki.son, degilMi: false, aciklamaMi: false })
      i++
      continue
    }
    if (w.s === 'yok' || w.s === 'pardon' || w.s === 'hayir' || w.s === 'degil') {
      let son = w.son
      while (w.s === 'yok' && sozcukler[i + 1]?.s === 'yok') son = sozcukler[++i]!.son
      birimler.push({ tur: 'isaret', bas: w.bas, son, degilMi: w.s === 'degil', aciklamaMi: false })
      continue
    }
    const rakam = /^\d+'?[a-z]*$/.test(w.s)
    if (rakam || SAYI_SOZLERI.includes(w.s)) {
      let son = w.son
      let deger = w.s
      if (!rakam) {
        while (i + 1 < sozcukler.length && SAYI_SOZLERI.includes(sozcukler[i + 1]!.s)) {
          deger += ` ${sozcukler[i + 1]!.s}`
          son = sozcukler[++i]!.son
        }
      }
      let etiket: string | null = null
      let j = i + 1
      if (/^tane/.test(sozcukler[j]?.s ?? '')) j++
      const aday = sozcukler[j]
      const isaretOnu = aday?.s === 'yanlis' && /^(?:soyledim|dedim)$/.test(sozcukler[j + 1]?.s ?? '')
      if (aday && !isaretOnu && SONUC_ETIKETI.test(aday.s)) {
        etiket = SONUC_ETIKETI.exec(aday.s)![1]!
        son = aday.son
        i = j
      }
      birimler.push({ tur: 'sayi', bas: w.bas, son, deger, etiket, rakam })
      continue
    }
    const tur = /^(?:coz|yap|bitir|hallet|bak)/.test(w.s) ? 'fiil' : /^(?:once|aslinda|yani|sey|ya|bi|bir)$/.test(w.s) ? 'dolgu' : 'diger'
    birimler.push({ tur, bas: w.bas, son: w.son })
  }
  return birimler
}

/**
 * Konuşurken düzeltme: "30 doğru yok yok 32 doğru", "28 doğru 7 yanlış pardon
 * 6 yanlış", "40 değil 45 soru", "fizik 30 yok 35", "matematik yok yok önce fen".
 * Düzelen öğe, işaretten sonra gelenle aynı türden son değerdir; işaret bir
 * sayının ya da dersin hemen ardından gelmiyorsa ("yanlışım yok") düzeltme
 * değildir. Eşi bulunamayan düzeltmeye dokunulmaz.
 */
function duzeltmeleriUygula(metin: string): string {
  let sonuc = golgedeDegistir(metin, `${SOL}(?:hepsi|tamami|tumu)\\s+dogru\\s+degil${SAG}[ \\t]*,?`, () => '')
  for (let tur = 0; tur < 8; tur++) {
    const golge = golgeCikar(sonuc)
    const birimler = birimlereAyir(golge)
    let silme: { bas: number; son: number } | null = null
    // "X değil Y" en sıkı bağlı biçim; önce o çözülür.
    const degilMi = (i: number) => {
      const b = birimler[i]!
      return b.tur === 'isaret' && b.degilMi ? 1 : 0
    }
    const sira = [...birimler.keys()].sort((a, b) => degilMi(b) - degilMi(a) || a - b)
    for (const k of sira) {
      const isaret = birimler[k]!
      if (isaret.tur !== 'isaret') continue
      let p = k - 1
      while (p >= 0 && birimler[p]!.tur === 'fiil' && !isaret.degilMi) p--
      const onceki = birimler[p]
      if (!onceki || (onceki.tur !== 'sayi' && onceki.tur !== 'ders')) continue
      if (/[.!?\n]/.test(sonuc.slice(onceki.son, isaret.bas))) continue
      let n = k + 1
      while (n < birimler.length && birimler[n]!.tur === 'dolgu') n++
      const sonraki = birimler[n]
      if (!sonraki) {
        if (isaret.aciklamaMi) silme = { bas: isaret.bas, son: sonuc.length }
        if (silme) break
        continue
      }
      if (sonraki.tur === 'ders' && onceki.tur === 'ders') {
        silme = { bas: onceki.bas, son: sonraki.bas }
        break
      }
      if (sonraki.tur !== 'sayi') continue
      if (onceki.tur === 'sayi' && (onceki.etiket === null || sonraki.etiket === null || onceki.etiket === sonraki.etiket || isaret.degilMi)) {
        silme = { bas: onceki.bas, son: sonraki.bas }
        break
      }
      if (isaret.degilMi || sonraki.etiket === null) continue
      for (let g = p; g >= 0; g--) {
        const b = birimler[g]!
        if (b.tur === 'ders' || /[.!?\n]/.test(sonuc.slice(b.son, isaret.bas))) break
        if (b.tur === 'sayi' && b.etiket === sonraki.etiket) {
          silme = { bas: b.bas, son: sonraki.bas }
          break
        }
      }
      if (silme) break
    }
    if (!silme) break
    sonuc = degisimleriUygula(sonuc, [{ ...silme, yeni: '' }])
  }
  return sonuc
}

/**
 * "30 32 doğru" (araya duraksama girmiş "otuz… otuz iki doğru"): yuvarlak sayı
 * hemen ardından aynı onluktan etiketli bir sayıyla yeniden söylenmişse ilki
 * yarım kalan başlangıçtır.
 */
function rakamYenidenBaslama(metin: string): string {
  const golge = golgeCikar(metin)
  const birimler = birimlereAyir(golge)
  const silinecek: Degisim[] = []
  for (let i = 0; i + 1 < birimler.length; i++) {
    const a = birimler[i]!
    const b = birimler[i + 1]!
    if (a.tur !== 'sayi' || b.tur !== 'sayi' || !a.rakam || !b.rakam || a.etiket !== null) continue
    if (b.etiket !== 'dogru' && b.etiket !== 'yanlis' && b.etiket !== 'bos') continue
    if (!/^[ \t,]*$/.test(metin.slice(a.son, b.bas))) continue
    const n = Number(a.deger)
    const m = Number(/^\d+/.exec(b.deger)![0])
    if (n % 10 === 0 && m - n >= 0 && m - n <= 9) silinecek.push({ bas: a.bas, son: b.bas, yeni: '' })
  }
  return degisimleriUygula(metin, silinecek)
}

// --- Giriş ---

/**
 * Çözücüden önce çalışan yüzey önişlemesi. `kip` yalnız kipe göre anlamı
 * değişen biçim için gerekir (ders + iki çıplak sayı yalnız denemede sonuçtur).
 */
export function sesliOnisle(metin: string, kip?: SesliKip): string {
  if (!metin) return metin
  let m = dolguyuTemizle(metin)
  m = yaziliSayiTekrari(m)
  m = dersSayiBitisikligi(m)
  m = dersKisaltmalariniAc(m)
  m = etiketYazimi(m)
  m = kisaEtiketleriAc(m)
  m = onEtiketliSayilar(m)
  m = harfOkunuslari(m)
  m = ayracliSonuclar(m)
  m = dersTekrari(m)
  m = duzeltmeleriUygula(m)
  m = rakamYenidenBaslama(m)
  if (kip === 'deneme') m = ciplakIkiSayi(m)
  return m.replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/gm, '')
}
