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

import { SESLI_AD_TABLOSU, SESLI_IPUCU_ADLARI, SESLI_KONU_ADLARI } from './sesli-adlar'
import type { SesliKip } from './sesli-giris'

// --- Gölge metin: aynı uzunlukta, küçük harfli, Türkçe harfleri sadeleşmiş ---

const GOLGE_HARF: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' }

/**
 * Desenler gölgede aranır, değişiklik özgün metne uygulanır. Uzunluk birebir
 * korunur (UTF-16 birimi başına bir karakter) ki eşleşme konumları özgün
 * metinde de geçerli olsun ve dokunulmayan yerlerin yazımı aynen kalsın.
 */
function golgeCikar(metin: string): string {
  // Önişleme aynı metnin gölgesini art arda onlarca kez ister (değişmeyen her
  // adımda girdi aynı kalır); son sonucu saklamak bu tekrarları bedavaya indirir.
  if (metin === sonGolgeGirdisi) return sonGolge
  let golge = ''
  for (let i = 0; i < metin.length; i++) golge += golgeKarakteri(metin[i]!)
  sonGolgeGirdisi = metin
  sonGolge = golge
  return golge
}

let sonGolgeGirdisi: string | null = null
let sonGolge = ''

/**
 * Gölge karakter yalnız özgün karaktere bağlıdır; `toLocaleLowerCase('tr-TR')`
 * her çağrıda ICU'ya gittiği için sonuç karakter başına bir kez hesaplanır.
 */
const golgeKarakterOnbellegi = new Map<string, string>()

function golgeKarakteri(c: string): string {
  let sade = golgeKarakterOnbellegi.get(c)
  if (sade !== undefined) return sade
  // Satır sonu korunur: liste ve ✅/❌ satırları satır satır okunur.
  if (c === '\n') sade = '\n'
  else if (/\s/.test(c)) sade = ' '
  else if (c === '’' || c === '‘' || c === '`') sade = "'"
  else {
    const kucuk = c.toLocaleLowerCase('tr-TR')
    sade = kucuk.length === 1 ? (GOLGE_HARF[kucuk] ?? kucuk) : c
  }
  golgeKarakterOnbellegi.set(c, sade)
  return sade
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

// --- 1b. Klavye (WhatsApp) yazımı ---

/**
 * Hızlı yazışmanın herkesçe bilinen kısaltmaları (17. tur): "bgn" bugün, "kdr" kadar,
 * "tmm" tamam. Yalnız Türkçede sözcük olmayan biçimler girer; çözücü ve sohbet
 * kuralları ("bugün … dün", "bu kadar", "çözmedim") tek yazıma baksın diye açılır.
 */
export const KLAVYE_KISALTMALARI: Record<string, string> = {
  bgn: 'bugün', bgnluk: 'bugünlük', bgnlk: 'bugünlük', kdr: 'kadar', tmm: 'tamam', tmam: 'tamam',
  slm: 'selam', slmm: 'selam', mrb: 'merhaba', mrhb: 'merhaba', knk: 'kanka', nbr: 'naber',
  evt: 'evet', bise: 'bir şey', bisey: 'bir şey', bisi: 'bir şey', ckti: 'çıktı',
  dgl: 'değil', dgil: 'değil',
}

/** Son ünlüye göre dar ünlü (büyük ünlü uyumu): yap → ı, gel → i, çöz → ü, oku → u. */
function darUnlu(kok: string): string {
  const unluler = kok.toLocaleLowerCase('tr-TR').match(/[aeıioöuü]/g)
  const son = unluler?.at(-1)
  return son === 'a' || son === 'ı' ? 'ı' : son === 'o' || son === 'u' ? 'u' : son === 'ö' || son === 'ü' ? 'ü' : 'i'
}

/**
 * Ünlüsü düşmüş geçmiş zaman eki ("yaptm", "çözmedm", "bakmadm", "çalıştm") ve
 * "-yo" şimdiki zamanı ("gelmiyo", "duyuyo musun"). Türkçede ünsüz + `dm/tm` ile
 * biten sözcük yoktur; `-iyo` için önde en az üç harf aranır ki "biyo" (biyoloji) girmesin.
 */
function klavyeFiilEkleri(metin: string): string {
  let sonuc = golgedeDegistir(metin, `${SOL}([a-z]*[aeiou][a-z]*[a-z])([dt])m${SAG}`, (es, ozgun) =>
    es[1]!.length < 2 ? null : `${ozgun(1)}${ozgun(2)}${darUnlu(ozgun(1))}m`,
  )
  // "-yon" eklenmez: "fonksiyon", "milyon" gerçek sözcüktür.
  sonuc = golgedeDegistir(sonuc, `${SOL}([a-z]{3,}[iu]yo)(m)?${SAG}`, (es, ozgun) => `${ozgun(1)}r${es[2] ? 'um' : ''}`)
  return sonuc
}

/** Kısaltmaları ve düşük ünlülü fiil eklerini açar (gölge üzerinde). */
function klavyeYazimi(metin: string): string {
  let sonuc = golgedeDegistir(metin, `${SOL}(${Object.keys(KLAVYE_KISALTMALARI).join('|')})${SAG}`, (es) => KLAVYE_KISALTMALARI[es[1]!] ?? null)
  // "sf 44-59", "syf. 120": yalnız ardından sayı gelen sayfa kısaltması (sayfa tuzağına girsin).
  sonuc = golgedeDegistir(sonuc, `${SOL}(?:sf|syf|sayf)\\.?(?=\\s*\\d)`, () => 'sayfa')
  return klavyeFiilEkleri(sonuc)
}

const TABLO_BASLIGI = new Map<string, string>(Object.entries({
  soru: 'soru', s: 'soru', dogru: 'doğru', d: 'doğru', yanlis: 'yanlış', y: 'yanlış', bos: 'boş', b: 'boş', net: 'net',
}))

/**
 * Başlık satırlı tablo (17. tur): "DERS SORU DOGRU YANLIS" satırının altındaki
 * "turkce 40 35 3" satırları, sayı adedi başlıktaki sütun adedine eşitse
 * "turkce 40 soru 35 doğru 3 yanlış" olur; başlık satırı düşer. Sütun adedi tutmayan
 * satıra dokunulmaz (eksik sütunu tahmin etmek uydurma olur).
 */
function baslikliTablo(metin: string): string {
  if (!metin.includes('\n')) return metin
  const satirlar = metin.split('\n')
  const sonuc: string[] = []
  let sutunlar: string[] | null = null
  for (const satir of satirlar) {
    const golge = golgeCikar(satir).trim()
    const sozler = golge.split(/[\s|:;,/-]+/).filter(Boolean)
    const baslikMi = sozler.length >= 2 && !/\d/.test(golge) && sozler.every((x) => x === 'ders' || TABLO_BASLIGI.has(x))
    if (baslikMi && sozler.filter((x) => TABLO_BASLIGI.has(x)).length >= 2) {
      sutunlar = sozler.filter((x) => TABLO_BASLIGI.has(x)).map((x) => TABLO_BASLIGI.get(x)!)
      continue
    }
    if (sutunlar) {
      const es = /^([^\d|]*?)[\s|:]+((?:\d+[\s|]+)*\d+)[\s|]*$/.exec(satir.trim())
      const sayilar = es?.[2]!.split(/[\s|]+/) ?? []
      if (es && es[1]!.trim() && sayilar.length === sutunlar.length) {
        sonuc.push(`${es[1]!.trim()} ${sayilar.map((n, i) => `${n} ${sutunlar![i]}`).join(' ')}`)
        continue
      }
      if (golge) sutunlar = null
    }
    sonuc.push(satir)
  }
  return sonuc.join('\n')
}

/** Sohbet kurallarının sadeleştirilmiş (ASCII) metni için aynı açılım. */
export function klavyeYazimiSade(sade: string): string {
  return golgeCikar(klavyeYazimi(sade))
}

/**
 * Uzatılmış harfleri ("matematiiik", "soruuu", "yanlışşş") teke indirir.
 * "ss/ll/nn/tt" gibi gerçek ikiz harfler ve "III" Romen rakamı korunur.
 */
function uzatilmisHarfleriIndir(metin: string): string {
  const indirilmis = metin.replace(/(?!III)([a-zçğıöşüA-ZÇĞİÖŞÜ])\1{2,}/g, '$1')
  // Sondaki ikiz harf ("türkçee", "beşş") yalnız tekli hâli bilinen bir ders adı, sayı
  // ya da sonuç sözüyse uzatmadır; başka sözcüğün gerçek ikizine dokunulmaz.
  return indirilmis.replace(/(?<![a-zçğıöşüA-ZÇĞİÖŞÜ])([a-zçğıöşüA-ZÇĞİÖŞÜ]+?)([a-zçğıöşüA-ZÇĞİÖŞÜ])\2(?![a-zçğıöşüA-ZÇĞİÖŞÜ0-9])/g, (tum, kok: string, harf: string) =>
    UZATMA_TABANI.has(golgeCikar(kok + harf)) ? kok + harf : tum,
  )
}
const UZATMA_TABANI = new Set<string>([...SESLI_AD_TABLOSU.map((a) => a.ad), ...SAYI_SOZLERI, 'dogru', 'yanlis', 'bos', 'soru', 'net'])

// --- 2. Kekeleme ve tekrar ---

const BIRLER_SOZLERI = ['bir', 'iki', 'uc', 'dort', 'bes', 'alti', 'yedi', 'sekiz', 'dokuz']

/** "ondokuz", "yirmibeş", "yüzelli": bitişik yazılmış sayı sözleri ayrılır ki rakama çevrilsin. */
function bitisikSayilar(metin: string): string {
  return golgedeDegistir(
    metin,
    `${SOL}(${ONLAR_SOZLERI.join('|')})(${[...BIRLER_SOZLERI, ...ONLAR_SOZLERI.slice(0, -1)].join('|')})(?=[a-z']*${SAG})`,
    (es, ozgun) => {
      // Yalnız "yüz" onluk alır ("yüzelli"); "onyirmi" sayı değildir.
      if (es[1] !== 'yuz' && ONLAR_SOZLERI.includes(es[2]!)) return null
      return `${ozgun(1)} ${ozgun(2)}`
    },
  )
}

/** "otuz otuz iki" → "otuz iki": aynı onluk sözcüğün hemen tekrarı yeniden başlamadır. */
function yaziliSayiTekrari(metin: string): string {
  return golgedeDegistir(metin, `${SOL}(${ONLAR_SOZLERI.join('|')})\\s+(?=\\1${SAG})`, () => '')
}

const ONLUK_DEGERI: Record<string, number> = {
  on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90,
}
/** Sadeleşmeden önceki gerçek yazım: gölgede "ön" de "on" olur, o sayı değildir. */
const ONLUK_YAZIMLARI = new Set([
  'on', 'yirmi', 'otuz', 'kırk', 'kirk', 'elli', 'altmış', 'altmis', 'yetmiş', 'yetmis', 'seksen', 'doksan',
])
const KARISIK_SAYI_DESENI = `${SOL}(${Object.keys(ONLUK_DEGERI).join('|')})[ \\t]+([1-9])(?![0-9]|[.,]\\d)`

/**
 * "otuz 2" → 32, "on 2" → 12: telefon dikte "otuz iki"nin ikinci yarısını rakamla
 * yazar. Onluk sözcüğü + tek basamaklı rakam tek sayıdır. İki rakam ("30 2")
 * birleşmez: orada sayının bölünmüş mü iki ayrı sayı mı olduğu bilinmez (çözücü sorar).
 */
function karisikSayilar(metin: string): string {
  return golgedeDegistir(metin, KARISIK_SAYI_DESENI, (es, ozgun, golge) => {
    if (!ONLUK_YAZIMLARI.has(ozgun(1).toLocaleLowerCase('tr-TR'))) return null
    // "yüz otuz 2" tek sayıdır ama yüzlük ayrı okunur; birleştirmek 100 ile 32'yi ayırırdı.
    if (/(?:yuz|bin)\s+$/.test(golge.slice(0, es.index))) return null
    return String(ONLUK_DEGERI[es[1]!]! + Number(es[2]))
  })
}

// "bir" çoğu zaman belirteçtir ("20 bir soru daha"), birleştirilmez.
const RAKAM_ONLUK_SOZ_BIRLIK_DESENI = `${SOL}([1-9]0)[ \\t]+(${BIRLER_SOZLERI.slice(1).join('|')})(?=\\s+(?:soru|tane)\\w*${SAG})`

/**
 * Tersi de olur: "20 iki soru" → 22, "kimya 20 beş soru" → 25. Yalnız ardından `soru/tane`
 * geldiğinde: "20 iki yanlış" 20 soru 2 yanlış da olabilir, dokunulmaz.
 */
function rakamOnlukSozBirlik(metin: string): string {
  return golgedeDegistir(metin, RAKAM_ONLUK_SOZ_BIRLIK_DESENI, (es) => String(Number(es[1]) + BIRLER_SOZLERI.indexOf(es[2]!) + 1))
}

/** "fizik fizik 20", "Matematik Matematik" → tek ad. */
function dersTekrari(metin: string): string {
  return golgedeDegistir(metin, `(${DERS_YALIN})\\s+(?=\\1${SAG})`, () => '')
}

// --- 3. Ders adı biçimleri ---

/**
 * Hızlı yazışmada sesli harfleri düşmüş ders adları: "trkce", "mtmtk", "tarh",
 * "felsfe", "cgrf". Söz, bir ders adının yalnız sesli harfleri atılmış hâli
 * (harfleri sırasıyla adın içinde, ünsüz iskeleti adınkiyle aynı) ya da en az
 * dört ünsüzlü iskeleti adın iskeletinin başıysa ("cgrf" → coğrafya) o adın
 * kendisidir. Kaynak adlar en az beş harfli, tek sözcüklü, yanlış duyma ya da
 * yabancı olmayan adlardır; iki ayrı derse (ya da gruba) açılan iskelette
 * eşleme yapılmaz. Ünsüzleri değişmiş gerçek sözcükler ("terk", "çağır") bu
 * yüzden ad sayılmaz.
 */
const iskelet = (soz: string) => soz.replace(/[aeiou]/g, '')

function altDiziMi(kisa: string, uzun: string): boolean {
  let j = 0
  for (let i = 0; i < uzun.length && j < kisa.length; i++) if (uzun[i] === kisa[j]) j++
  return j === kisa.length
}

const ISKELET_KAYNAKLARI = (() => {
  const ipucu = new Set(SESLI_IPUCU_ADLARI)
  return SESLI_AD_TABLOSU.filter((a) => ipucu.has(a.ad) && /^[a-z]{5,}$/.test(a.ad)).map((a) => ({
    ad: a.ad,
    iskelet: iskelet(a.ad),
    aile: a.soruDersi ?? a.grup ?? a.ad,
  }))
})()
const BILINEN_ADLAR = new Set(SESLI_AD_TABLOSU.map((a) => a.ad))
const iskeletOnbellegi = new Map<string, string | null>()
const ISKELET_EKLERI = ['nden', 'ndan', 'den', 'dan', 'ten', 'tan', 'nde', 'nda', 'de', 'da', 'te', 'ta']

function iskeletleAdBul(soz: string): string | null {
  const onbellekte = iskeletOnbellegi.get(soz)
  if (onbellekte !== undefined) return onbellekte
  let sonuc: string | null = null
  const sozIskeleti = iskelet(soz)
  if (!BILINEN_ADLAR.has(soz) && sozIskeleti.length >= 3) {
    const uyanlar = (tam: boolean) =>
      ISKELET_KAYNAKLARI.filter(
        (k) =>
          k.ad !== soz &&
          (tam ? k.iskelet === sozIskeleti : sozIskeleti.length >= 4 && k.iskelet.startsWith(sozIskeleti)) &&
          altDiziMi(soz, k.ad),
      )
    const tamlar = uyanlar(true)
    const adaylar = tamlar.length > 0 ? tamlar : uyanlar(false)
    // Aynı derse giden birden çok ad sorun değildir; en kısası yazılır.
    if (adaylar.length > 0 && new Set(adaylar.map((k) => k.aile)).size === 1) {
      sonuc = [...adaylar].sort((a, b) => a.ad.length - b.ad.length)[0]!.ad
    }
  }
  // Ekli iskelet ("fzikten", "trhte", "cgrfdan"): kök kendi başına iskeletse ek korunur (17. tur).
  if (sonuc === null) {
    for (const ek of ISKELET_EKLERI) {
      // Yalnız kısa kök: uzun kökün tek harf hatasını ("cografyda") harf hatası kuralı çözer.
      if (!soz.endsWith(ek) || soz.length - ek.length < 3 || soz.length - ek.length > 5) continue
      const kok = iskeletleAdBul(soz.slice(0, soz.length - ek.length))
      if (kok) {
        sonuc = kok + ek
        break
      }
    }
  }
  iskeletOnbellegi.set(soz, sonuc)
  return sonuc
}

const SESLI_HARFSIZ_SOZ = "(?<![a-z'])[a-z]{3,}(?![a-z])"

function sesliHarfsizAdlar(metin: string): string {
  return golgedeDegistir(metin, SESLI_HARFSIZ_SOZ, (es) => iskeletleAdBul(es[0]))
}

/**
 * Hızlı yazarken tek harfi kayan uzun ders adları: "biyolij" (harf düştü),
 * "cografyda" (coğrafyada, harf düştü + ek), "matematk", "felsfee" (yer değişti).
 * Söz, en az yedi harfli tek sözcüklü bir ad ile arasında tek düzeltme (düşen,
 * eklenen, değişen ya da yer değiştiren bir harf) olan bir kök + isteğe bağlı
 * ayrılma/bulunma ekidir. Yalnız ardından sayı gelirse ad sayılır ("biyolij 28",
 * "cografyda 25 soru"); ilk harf korunmuş olmalı ve aday tek derse açılmalıdır.
 * Kısa adlar ("fizik", "kimya") girmez: tek harf farkıyla gerçek sözcüğe değerler.
 * Tek harf farkıyla gerçek sözcük olanlar (`felsefi`) ad sayılmaz.
 */
const HARF_HATASI_KAYNAKLARI = (() => {
  const ipucu = new Set(SESLI_IPUCU_ADLARI)
  return SESLI_AD_TABLOSU.filter((a) => ipucu.has(a.ad) && /^[a-z]{7,}$/.test(a.ad)).map((a) => ({
    ad: a.ad,
    aile: a.soruDersi ?? a.grup ?? a.ad,
  }))
})()
const HARF_HATASI_GERCEK_SOZCUKLER = new Set(['felsefi'])
const HARF_HATASI_EKLERI = ['', 'nden', 'ndan', 'den', 'dan', 'ten', 'tan', 'nde', 'nda', 'de', 'da', 'te', 'ta']

/** İki söz arasında tam bir düzeltme (düşme, ekleme, değişme, komşu yer değiştirme) var mı. */
function tekHarfFarkiMi(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  const kuyruk = (x: number, y: number) => a.slice(x) === b.slice(y)
  if (a.length === b.length) return kuyruk(i + 1, i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && kuyruk(i + 2, i + 2))
  return a.length > b.length ? kuyruk(i + 1, i) : kuyruk(i, i + 1)
}

const BES_HARFLI_BILINEN_ADLAR = [...BILINEN_ADLAR].filter((ad) => /^[a-z]{5,}$/.test(ad))
const harfHatasiOnbellegi = new Map<string, string | null>()

function harfHatasiAdBul(soz: string): string | null {
  const onbellekte = harfHatasiOnbellegi.get(soz)
  if (onbellekte !== undefined) return onbellekte
  let sonuc: string | null = null
  // Bilinen bir adın çekimli hâli ("edebiyatı", "matematiği") harf hatası değildir.
  const bilinenEkli = BES_HARFLI_BILINEN_ADLAR.some((ad) => soz.startsWith(ad))
  if (!bilinenEkli) {
    for (const ek of HARF_HATASI_EKLERI) {
      if (!soz.endsWith(ek)) continue
      const kok = soz.slice(0, soz.length - ek.length)
      if (kok.length < 6 || HARF_HATASI_GERCEK_SOZCUKLER.has(kok)) continue
      const adaylar = HARF_HATASI_KAYNAKLARI.filter((k) => k.ad[0] === kok[0] && tekHarfFarkiMi(kok, k.ad))
      if (adaylar.length > 0 && new Set(adaylar.map((k) => k.aile)).size === 1) {
        sonuc = [...adaylar].sort((a, b) => a.ad.length - b.ad.length)[0]!.ad + ek
        break
      }
    }
  }
  harfHatasiOnbellegi.set(soz, sonuc)
  return sonuc
}

function harfHatasiAdlari(metin: string): string {
  return golgedeDegistir(metin, `(?<![a-z'])[a-z]{6,}(?=[ \\t]*:?[ \\t]*(?:\\d|${SAYI_SOZU}))`, (es) => harfHatasiAdBul(es[0]))
}

/**
 * "türkçe32d4y", "tarih1" → ders adıyla sayı arasına boşluk. Soru kipinde
 * numaralı test yoktur: "tar22d3y", "cog16d1y" Tarih 22 / Coğrafya 16'dır,
 * numaralı ad ("tar2", "cog1") bitişik sayının ilk rakamını almaz.
 */
function dersSayiBitisikligi(metin: string, kip?: SesliKip): string {
  const adlar = [...DERS_ADLARI.filter((ad) => !ad.includes(' ') && !(kip === 'soru' && /\d$/.test(ad))), ...Object.keys(DERS_KISALTMALARI)]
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
  // "coğrafi" gerçek sıfattır ("coğrafi keşifler"); yalnız ardından sayı gelirse
  // telefonun "coğrafya"yı kesik duyuşudur.
  sonuc = golgedeDegistir(sonuc, `${SOL}cografi(?=\\s+${SAYI})`, () => 'coğrafya')
  return sonuc
}

/**
 * Dikte "kimya"yı iki gerçek sözcüğe ("kimi ya"), "fizik"i sıfata ("fiziki"),
 * "edebiyat"ı sıfata ("edebi") böler, "tarih"i "tarif" duyar. Gerçek sözcük oldukları için ad tablosuna
 * girmezler; yalnız ardından (dikte noktasıyla da) sayı gelirse ("kimi ya 25 soru",
 * "Kimi ya. Yirmi dört", "edebi 28/4") ya da ders düzeltmesinde "değil" + ders adı gelirse
 * ("fiziki değil kimi ya") ders adıdır. Bozuk sayılar ("kimi ya meş doğru")
 * çevrildikten sonra çalışır.
 */
function gercekSozcukDersAdlari(metin: string): string {
  // Ders düzeltmesinde ("fiziki değil kimi ya 22 soru") ardından "değil" + ders adı da gelir.
  // Yalın "bir" tanımlıktır ("edebi bir dili var"); sayı sayılmaz.
  const ardindaSayi = `(?=[.,]?\\s+(?:(?!bir${SAG})${SAYI}|degil\\s+(?:${DERS_ADI}|fiziki|edebi|kimi\\s+ya|tarif)${SAG}))`
  let sonuc = golgedeDegistir(metin, `${SOL}kimi\\s+ya${ardindaSayi}`, () => 'kimya')
  sonuc = golgedeDegistir(sonuc, `${SOL}fiziki${ardindaSayi}`, () => 'fizik')
  // "tarif" (h → f kayması) gerçek sözcüktür; yalnız ardından sayı gelirse "tarih"tir.
  // "tarif bir 8 doğru": ardında başka sayı olan "bir" AYT test numarasıdır.
  const ardindaNumaraliSayi = `(?=[.,]?\\s+(?:bir\\s+${SAYI}|(?!bir${SAG})${SAYI}|degil\\s+${DERS_ADI}${SAG}))`
  sonuc = golgedeDegistir(sonuc, `${SOL}tarif(te|ten)?${ardindaNumaraliSayi}`, (es) => `tarih${es[1] ?? ''}`)
  return golgedeDegistir(sonuc, `${SOL}edebi${ardindaSayi}`, () => 'edebiyat')
}

/**
 * Satır veya liste başındaki madde imlerini ("1)", "a)", "1. türkçe") siler.
 * Açık parantezin içindeki "y)" imi değildir: "(20 d 5 y)" yanlış kısaltmasıdır.
 * AYT numaralı tarih/coğrafya adları ("1. tarih", "2. coğrafya") korunur ki
 * çözücü bunları Tarih-1 / Tarih-2'ye bağlayabilsin.
 */
function maddeImleriniTemizle(metin: string): string {
  let sonuc = golgedeDegistir(metin, `(?:^|(?<=\\s))(?:\\d+|[a-z])\\)(?=\\s+[a-z])`, (es) =>
    acikParantezVarMi(metin, es.index) ? null : '',
  )
  sonuc = golgedeDegistir(
    sonuc,
    `(?:^|(?<=\\s))(\\d+)\\.\\s+(?=(${DERS_ADLARI.map((ad) => kacisla(ad).replace(/ /g, '\\s+')).join('|')})${DERS_EKI}${SAG})`,
    (es) => {
      if ((es[1] === '1' || es[1] === '2') && /^(?:tarih|tar|cografya|cog)$/.test(es[2]!)) {
        return null
      }
      return ''
    },
  )
  return sonuc
}

/**
 * Karnedeki Roma rakamlı numaralı test ("Tarih-II", "Coğrafya-I") rakama çevrilir.
 * Ad tablosuna konmaz: "tarih-i" ile "tarih-" + belirtme eki "i" aynı yazılır.
 */
const ROMA_NUMARALI_AD_DESENI = `${SOL}(tarih|tar|cografya|cog)\\s*-\\s*(ii|i)${SAG}`
function romaNumaraliAdlar(metin: string): string {
  if (!/-\s*[iI]/.test(metin)) return metin
  return golgedeDegistir(metin, ROMA_NUMARALI_AD_DESENI, (es, ozgun) => `${ozgun(1)}-${es[2] === 'ii' ? 2 : 1}`)
}

/** Denemede ders adından hemen sonra gelen "(40)" / "(40 soru)" toplam bilgisini siler. */
function parantezSoruSayisiSil(metin: string): string {
  return golgedeDegistir(
    metin,
    `(${DERS_EKLI})\\s*\\(\\s*\\d+(?:\\s+soru\\w*)?\\s*\\)`,
    (_es, ozgun) => ozgun(1),
  )
}

/**
 * "sınıf ortalaması 62 net benimki 71" gibi öncesinde net geçen "benimki N"ye net ekler.
 * Ondalık bütün kalır: "benimki 73,5 net" "73 net,5 net" yazılıp 73 okunuyordu (11. tur).
 */
function benimkiNetiAc(metin: string): string {
  return golgedeDegistir(
    metin,
    `${SOL}(benimki(?:nde|si)?)(\\s+)(\\d+(?:[.,]\\d+)?(?:\\s+bucuk)?)(?![.,]?\\d)(?!\\s*(?:net|dogru|yanlis|bos|puan|soru|tane|[dyb](?![a-z0-9])))${SAG}`,
    (es, ozgun, golge) => {
      if (!/\bnet\w*\b/.test(golge.slice(0, es.index))) return null
      return `${ozgun(1)}${ozgun(2)}${ozgun(3)} net`
    },
  )
}

const DERS_EKLI_DESENI = new RegExp(DERS_EKLI)
/** Ardından gelince çıplak sayıyı güncel net yapabilen yüklemler ya da cümle sonu. */
const NET_YUKLEMI_ONU = `(?=\\s*(?:$|[.,;!?\\n]|(?:yap|cik|gel|ol|al|kal|getir|tut)\\w*${SAG}))`
/**
 * Kıyas neti ("hedefim 90 netti", "arkadaşım 90 net yapmış", "sınıf birincisi 98 net
 * yaptı", "geçen ayt 41 netti") ardından ders adı geçmeden gelen çıplak sayı aynı
 * birimdedir: öğrencinin kendi netidir ("ben 77", "bu sefer 47,5", "82,75 yaptım").
 */
const KIYAS_NET_DEVAMI_DESENI = new RegExp(
  `${SOL}(?:hedef\\w*|gecen|onceki|evvelki|ortalama\\w*|arkadas\\w*|kankam\\w*|kardes\\w*|birincisi\\w*|ikincisi\\w*)` +
    `(?:\\s+[a-z]+){0,2}?\\s+\\d+(?:[.,]\\d+)?\\s*'?\\s*net\\w*((?:\\s+[a-z]+){0,3}?)\\s+(\\d+(?:[.,]\\d+)?)${SAG}(?![.,/]\\d)${NET_YUKLEMI_ONU}`,
  'gd',
)
/** Net sözü olmadan söylenen ondalık sayı ("72,25", "toplam 61,25"). */
const CIPLAK_ONDALIK_DESENI = /(?<![a-z0-9.,/:])(\d{1,3}[.,]\d{1,2})(?![a-z0-9]|[.,/:]\d)/g
/**
 * Dikte küsuratı yazıyla bırakır ("altmış üç virgül yirmi beş"). Net çeyreklidir
 * (4 yanlış 1 doğru götürür), küsurat yalnız 25/5/50/75 olabilir; "30 virgül 5 yanlış"
 * gibi sayı ayıran söylenmiş virgül sonuç etiketiyle elenir.
 */
const VIRGULLU_ONDALIK_DESENI = new RegExp(
  `(?:${SOL}\\d{1,3}${SAG}|${YAZILI_SAYI})\\s+(?:virgul|nokta)\\s+(?:25|5|50|75|yirmi\\s+bes|bes|elli|yetmis\\s+bes)${SAG}`,
  'g',
)
/** Ondalığı net olmaktan çıkaran ard sözler: birim, sonuç etiketi, ek. */
const ONDALIK_ARDI_BASKA_DESENI = new RegExp(`^\\s*(?:'|%|(?:net|saat|dakika|dk|puan|bucuk|soru|tane|bin|dogru|yanlis|bos)|[dyb]${SAG})`)
/** Ondalığın hemen önündeyse onu puan, yüzdelik, sıralama ya da saat yapan sözler. */
const ONDALIK_ONU_BIRIM_DESENI = /(?<![a-z0-9])(?:net\w*|puan\w*|yuzde|binde|siralama\w*|saat)\s*[:=]?\s*$|%\s*$/
/** Ondalığın birkaç söz önünde olsa da onu kıyas sayısı yapan sözler ("önceki denemede 64.5"). */
const ONDALIK_ONU_KIYAS_DESENI =
  /(?<![a-z0-9])(?:hedef\w*|gecen|onceki|evvelki|ortalama\w*|rekor\w*|dun\w*|puan\w*)(?:\s+[a-z]+){0,2}\s*[:=]?\s*$/
/** Ondalığın hemen önündeyse onu denemenin toplam neti yapan sözler. */
const ONDALIK_TOPLAM_ONU_DESENI =
  /(?<![a-z0-9])(?:toplam\w*|genel|tyt\w*|ayt\w*|ydt\w*|yds\w*|deneme\w*|sinav\w*|sefer|ben|bense|benimki\w*|simdi|sonuc\w*)\s*:?\s*$/
/** "netlerim türkçe 32 …", "karnede sadece netler var …": ardından gelen sayılar nettir. */
const NETLER_BASLIGI_DESENI = /(?<![a-z0-9])net(?:ler|leri|lerim|lerimiz)(?![a-z0-9])/g
/** Netler bölgesinin sonu: cümle sonu ("30.75"teki nokta değil) ya da sonuç etiketi. */
const NETLER_SINIRI_DESENI = /[!?\n]|\.(?!\d)|(?<![a-z0-9])(?:dogru|yanlis|bos)\w*/
const NETLER_SAYISI_DESENI = /(?<![a-z0-9.,])(\d+(?:[.,]\d+)?)(?![a-z0-9]|[.,/]\d)/g
const NETLER_SAYI_ONU_DESENI = new RegExp(`(?:${DERS_ADI}${DERS_EKI}|${SOL}(?:toplam\\w*|genel))${SAG}\\s*:?\\s*$`)

/**
 * Deneme kipinde net sözü düşmüş netleri "N net" yapar (sesli-konusma-kaliplari.md →
 * DENEME SONUCU YUVALARI, "net sözsüz net"):
 * - kıyas netinin ardındaki çıplak sayı öğrencinin netidir (`KIYAS_NET_DEVAMI_DESENI`);
 * - "netlerim/netler" başlığından sonra ders ya da toplam ardındaki sayılar nettir;
 * - doğru/yanlış ondalık olamaz: ondalık sayı ders adına bağlı değilse (mesajda ders adı
 *   yok ya da hemen önünde toplam/sınav adı var) denemenin toplam netidir. Ders adının
 *   ardındaki ondalık dokunulmaz; ders neti olduğu için sorulur.
 */
function netSozsuzNetleriAc(metin: string): string {
  if (!/\d|virg[uü]l|nokta/i.test(metin)) return metin
  const golge = golgeCikar(metin)
  const ekler = new Map<number, string>()
  // "sözel toplam altmış üç virgül yirmi beş": yalnız toplam/sınav sözünün hemen ardında nettir.
  for (const es of golge.matchAll(VIRGULLU_ONDALIK_DESENI)) {
    const bas = es.index ?? 0
    const son = bas + es[0].length
    if (ONDALIK_ARDI_BASKA_DESENI.test(golge.slice(son))) continue
    if (ONDALIK_TOPLAM_ONU_DESENI.test(golge.slice(Math.max(0, bas - 40), bas))) ekler.set(son, ' net')
  }
  for (const es of golge.matchAll(KIYAS_NET_DEVAMI_DESENI)) {
    if (DERS_EKLI_DESENI.test(es[1] ?? '')) continue
    const son = (es as RegExpExecArray).indices?.[2]?.[1]
    if (son !== undefined) ekler.set(son, ' net')
  }
  for (const baslik of golge.matchAll(NETLER_BASLIGI_DESENI)) {
    const bas = (baslik.index ?? 0) + baslik[0].length
    const sinir = NETLER_SINIRI_DESENI.exec(golge.slice(bas))
    const bolge = golge.slice(bas, sinir?.index !== undefined ? bas + sinir.index : golge.length)
    for (const es of bolge.matchAll(NETLER_SAYISI_DESENI)) {
      const sayiBas = bas + (es.index ?? 0)
      const sayiSon = sayiBas + es[0].length
      if (!NETLER_SAYI_ONU_DESENI.test(golge.slice(Math.max(0, sayiBas - 40), sayiBas))) continue
      if (ONDALIK_ARDI_BASKA_DESENI.test(golge.slice(sayiSon))) continue
      ekler.set(sayiSon, ' net')
    }
  }
  if (/\d[.,]\d/.test(golge)) {
    const dersVar = DERS_EKLI_DESENI.test(golge)
    for (const es of golge.matchAll(CIPLAK_ONDALIK_DESENI)) {
      const bas = es.index ?? 0
      const son = bas + es[0].length
      if (ekler.has(son)) continue
      if (Number(es[1]!.replace(',', '.')) > 200) continue
      if (ONDALIK_ARDI_BASKA_DESENI.test(golge.slice(son))) continue
      const once = golge.slice(Math.max(0, bas - 40), bas)
      if (ONDALIK_ONU_KIYAS_DESENI.test(once) || ONDALIK_ONU_BIRIM_DESENI.test(once)) continue
      if (dersVar && !ONDALIK_TOPLAM_ONU_DESENI.test(once)) continue
      ekler.set(son, ' net')
    }
  }
  if (ekler.size === 0) return metin
  let sonuc = ''
  let imlec = 0
  for (const konum of [...ekler.keys()].sort((a, b) => a - b)) {
    sonuc += metin.slice(imlec, konum) + ekler.get(konum)!
    imlec = konum
  }
  return sonuc + metin.slice(imlec)
}

// --- 4. Sonuç etiketlerinin yazımı ---

/** Q klavyede komşu tuşlar (yalnız harfler; gölge alfabesi). */
const KOMSU_TUSLAR: Record<string, string> = {
  q: 'wa', w: 'qeas', e: 'wrsd', r: 'etdf', t: 'ryfg', y: 'tugh', u: 'yihj', i: 'uojk', o: 'ipkl', p: 'ol',
  a: 'qwsz', s: 'awedxz', d: 'serfcx', f: 'drtgvc', g: 'ftyhbv', h: 'gyujnb', j: 'huikmn', k: 'jiolm', l: 'kop',
  z: 'asx', x: 'zsdc', c: 'xdfv', v: 'cfgb', b: 'vghn', n: 'bhjm', m: 'njk',
}

/**
 * Bir sözcüğün tek klavye hatalı biçimleri: komşu tuş, komşu iki harfin yer değiştirmesi,
 * ilk harften sonra bir harfin düşmesi. İlk harf korunur (yer değiştirme hariç).
 */
function klavyeHatalari(soz: string): Set<string> {
  const sonuc = new Set<string>()
  for (let i = 0; i < soz.length; i++) {
    for (const k of KOMSU_TUSLAR[soz[i]!] ?? '') sonuc.add(soz.slice(0, i) + k + soz.slice(i + 1))
    if (i > 0) sonuc.add(soz.slice(0, i) + soz.slice(i + 1))
    if (i + 1 < soz.length) sonuc.add(soz.slice(0, i) + soz[i + 1] + soz[i] + soz.slice(i + 2))
  }
  sonuc.delete(soz)
  return sonuc
}

// Gerçek sözcükler ve başka kuralın (eksiz "yalış", sayıdan sonra "yanlız/doğu") işlediği biçimler.
const KLAVYE_ETIKET_DISI = new Set(['dogur', 'dogdu', 'doru', 'dogu', 'dogr', 'yanli', 'yalis', 'yanliz', 'yanis', 'yanls', 'yalnis', 'yanils', 'dolu'])
const KLAVYE_DOGRU_HATALARI = new Set([...klavyeHatalari('dogru')].filter((s) => !KLAVYE_ETIKET_DISI.has(s)))
const KLAVYE_YANLIS_HATALARI = new Set([...klavyeHatalari('yanlis')].filter((s) => !KLAVYE_ETIKET_DISI.has(s)))
export const KLAVYE_ETIKET_HATALARI_LISTESI = () => [...KLAVYE_DOGRU_HATALARI, ...KLAVYE_YANLIS_HATALARI]
const KLAVYE_ETIKET_HATALARI = [...KLAVYE_DOGRU_HATALARI, ...KLAVYE_YANLIS_HATALARI].sort((a, b) => b.length - a.length).join('|')

/** Yutulmuş harfli yazımlar: "doru", "yanış", "yalnış", "yanlş", "dgr", "ynlş". */
function etiketYazimi(metin: string): string {
  let sonuc = golgedeDegistir(metin, `${SOL}doru(?![kg])([a-z]*)${SAG}`, (_es, ozgun) => `doğru${ozgun(1)}`)
  sonuc = golgedeDegistir(sonuc, `${SOL}(?:yanis|yalnis|yanls|yanils)([a-z]*)${SAG}`, (_es, ozgun) => `yanlış${ozgun(1)}`)
  // "yalış" eksiz düzeltilir: ekli gölgesi "yalısı" (yalı) ile çakışır.
  sonuc = golgedeDegistir(sonuc, `${SOL}yalis${SAG}`, () => 'yanlış')
  // "toğru": d→t ötümsüzleşmesi; Türkçe sözcük değildir.
  sonuc = golgedeDegistir(sonuc, `${SOL}togru([a-z]*)${SAG}`, (_es, ozgun) => `doğru${ozgun(1)}`)
  // Kısaltmalar sayıdan bağımsız da geçebilir ("hepsi dgr").
  sonuc = golgedeDegistir(sonuc, `${SOL}(?:dgr|dgru|dogr)${SAG}`, () => 'doğru')
  sonuc = golgedeDegistir(sonuc, `${SOL}(?:ynls|ynl|yln)${SAG}`, () => 'yanlış')
  // Klavyede komşu tuşa kayan, yer değiştiren ya da düşen tek harf ("dpgru", "dorgu",
  // "yanlsi", "yamlış"); gerçek sözcükler (doğur-, doğdu, yanlı) üretilmez (17. tur).
  sonuc = golgedeDegistir(sonuc, `${SOL}(${KLAVYE_ETIKET_HATALARI})([a-z]{0,5})${SAG}`, (es, ozgun) => {
    const dogru = KLAVYE_DOGRU_HATALARI.has(es[1]!)
    // Ek ile gerçek sözcük oluşabilir ("doğurdu" gibi); ekli biçim yalnız ekin kendisi tanıdıksa.
    if (es[2] && !/^(?:m|um|im|lar|ler|lari|leri|larim|lerim|s[iu]|y[iu]|d[iu]r|t[iu]r)$/.test(es[2])) return null
    return `${dogru ? 'doğru' : 'yanlış'}${ozgun(2)}`
  })
  // "sru", "srudan": sesli harfi düşmüş "soru" (iki ünsüzlü iskelet ders adı eşlemesine girmez).
  sonuc = golgedeDegistir(sonuc, `${SOL}sru([a-z]*)${SAG}`, (_es, ozgun) => `soru${ozgun(1)}`)
  sonuc = golgedeDegistir(sonuc, `(${SOL}(?:hepsi(?:ni)?|tamami(?:ni)?|tumu(?:nu)?)\\s+)dg${SAG}`, (_es, ozgun) => `${ozgun(1)}doğru`)
  sonuc = sayiArdiBozukEtiket(sonuc)
  // "doğum", "dolu" gerçek sözcüktür; yalnız sayıdan sonra ve ardından başka bir
  // sonuç geldiğinde ("16 doğum 4 yanlış") telefonun "doğru"yu duyuşudur.
  sonuc = golgedeDegistir(sonuc, DOGRU_BOZULMASI_DESENI, (_es, ozgun) => `${ozgun(1)}${ozgun(2) || ' '}doğru`)
  // Telefonun noktası sayı ile etiketin arasına girer: "Türkçe 29. Doğru. 6 yanlış.", "Üç. Yanlış."
  sonuc = golgedeDegistir(sonuc, `(${SOL}\\d+|${YAZILI_SAYI})\\s*\\.\\s+(?=(?:dogru|yanlis|bos)${SAG})`, (_es, ozgun) => `${ozgun(1)} `)
  // Aynı bölünme adette de olur: "Matematik 32. Soru. Altı. Yanlış." Sıralı soru ("5. soru
  // yanlış", "10. soruyu") ayrılmaz: yalnız ardından cümle sonu gelen yalın "soru" adettir.
  sonuc = golgedeDegistir(sonuc, `(${SOL}\\d+|${YAZILI_SAYI})\\s*\\.\\s+(?=soru\\s*[.!?](?:\\s|$))`, (_es, ozgun) => `${ozgun(1)} `)
  return sonuc
}

/**
 * "doğu", "ned", "yalnız", "doğrul" gerçek sözcük de olabilir; yalnız sayıdan hemen
 * sonra etikettir ("5 yalnız" telefonun "5 yanlış"ı duyuşudur). Bozuk sayı
 * ("dürt yalnız") sayıya çevrildikten sonra da yeniden uygulanır.
 */
function sayiArdiBozukEtiket(metin: string): string {
  // "yanlız" da "yalnız"ın yaygın yanlış yazımıdır; aynı koşulla etikettir.
  let sonuc = golgedeDegistir(metin, `(${SAYI})(\\s*'?\\s*)(dogu|ned|neet|yalniz|yanliz|dogrul)${SAG}`, (es, ozgun) =>
    `${ozgun(1)}${ozgun(2) || ' '}${es[3] === 'ned' || es[3] === 'neet' ? 'net' : es[3] === 'yalniz' || es[3] === 'yanliz' ? 'yanlış' : 'doğru'}`,
  )
  // "seksen iki buçuk neet": yalnız net buçuklu olabilir.
  sonuc = golgedeDegistir(sonuc, `(${SAYI}\\s+bucuk\\s+)(?:ned|neet)${SAG}`, (_es, ozgun) => `${ozgun(1)}net`)
  // İyelikli sayıdan sonra da: "dördü yalnız", "6'sı yalnız". "onu/biri yalnız" zamir de
  // olabildiği için yalnız metinde daha önce bir sayı (soru adedi) geçmişse etikettir.
  return golgedeDegistir(sonuc, `(${IYELIKLI_SAYI})(\\s+)yalniz${SAG}`, (es, ozgun, golge) =>
    ONCEKI_SAYI_DESENI.test(golge.slice(0, es.index)) ? `${ozgun(1)}${ozgun(2)}yanlış` : null,
  )
}
const IYELIKLI_SAYI = `(?:${SOL}\\d+\\s*'?\\s*s?[iu]|(?:${SAYI_SOZU}\\s+)*${SOL}(?:bir|iki|uc|dord|bes|alti|yedi|sekiz|dokuz|on|yirmi|otuz|kirk|elli|altmis|yetmis|seksen|doksan)s?[iu])${SAG}`

// Ardındaki yanlış sayısı da bozuk duyulmuş olabilir ("yirmi dolu dürt yalnız"): bozuk
// sayılar ve "yalnız" bu adımdan sonra çevrildiği için ileri bakış onları da kabul eder.
// Öndeki sayı da bozuk duyulmuş olabilir ("dürt doğum iki yanlış", 13. tur); dürt/meş sonra çevrilir.
const DOGRU_BOZULMASI_DESENI = `(${SAYI}|${SOL}(?:durt|mes))(\\s*'?\\s*)(?:dogum|dolu)(?=\\s*,?\\s+(?:\\d+|${YAZILI_SAYI}|durt|mes)\\s+(?:yanlis|bos|yalniz)${SAG})`
/** Gölgede sayı biçimi ("dört", "beş") olmayan, telefonun sonuç etiketinden önce bozduğu sayılar. */
const BOZUK_SAYI_SOZLERI: Record<string, string> = { durt: 'dört', mes: 'beş' }
const SONUC_ETIKETI_ONU = `(?=\\s+(?:d[ea]\\s+)?(?:dogru|yanlis|bos)[a-z]*${SAG})`
// Bozuk sayıdan sonra etiket de bozuk duyulabilir: "dürt yalnız" (dört yanlış).
// Dikte noktası arada da olabilir ("Dürt. Yanlış."): nokta sayıyla birlikte silinir.
const BOZUK_SAYI_DESENI = `${SOL}(${Object.keys(BOZUK_SAYI_SOZLERI).join('|')})(?:\\s*\\.)?(?=\\s+(?:d[ea]\\s+)?(?:dogru|yanlis|bos|yalniz)[a-z]*${SAG})`
const ONU_DESENI = `${SOL}onu${SONUC_ETIKETI_ONU}`
// "bi doğru dürüst", "bir doğru şekilde": sonuç değil, niteleme.
const BI_DESENI = `${SOL}bi${SONUC_ETIKETI_ONU}(?!\\s+(?:d[ea]\\s+)?(?:dogru|yanlis|bos)[a-z]*\\s+(?:duzgun|durust|dur|sekil|bicim|duzen|cevap|yol)\\w*)`
const ONCEKI_SAYI_DESENI = new RegExp(`\\d|${SAYI_SOZU}`)

/**
 * Sonuç etiketinden hemen önce bozulmuş sayılar: "dürt yanlış" (dört), "meş yanlış"
 * (beş), "onu doğru onu yanlış" (10'u), "bi yanlış bi boş" (1). "onu" zamir, "bi"
 * belirteç de olabildiği için yalnız etiketten önce ve metinde daha önce bir sayı
 * (soru adedi ya da başka sonuç) geçmişse sayıdır: sayı geçmeyen "onu doğru yaptım"
 * sonucu bilinen bir soru kümesine bağlanamaz.
 */
function bozukSayilar(metin: string): string {
  let sonuc = golgedeDegistir(metin, BOZUK_SAYI_DESENI, (es) => BOZUK_SAYI_SOZLERI[es[1]!]!)
  const onundeSayiVar = (golge: string, bas: number) => ONCEKI_SAYI_DESENI.test(golge.slice(0, bas))
  sonuc = golgedeDegistir(sonuc, ONU_DESENI, (es, ozgun, golge) =>
    // "önü doğru" gölgede "onu"dur; yalnız gerçek "onu" sayı okunur.
    ozgun(0).toLocaleLowerCase('tr-TR') === 'onu' && onundeSayiVar(golge, es.index) ? "10'u" : null,
  )
  sonuc = golgedeDegistir(sonuc, BI_DESENI, (es, _ozgun, golge) => (onundeSayiVar(golge, es.index) ? '1' : null))
  return sayiArdiBozukEtiket(sonuc)
}

const KISA_ETIKET: Record<string, string> = {
  dogru: 'doğru', dogr: 'doğru', dgru: 'doğru', dgr: 'doğru', dog: 'doğru', dg: 'doğru', d: 'doğru',
  yanlis: 'yanlış', yanl: 'yanlış', ynls: 'yanlış', ynl: 'yanlış', yln: 'yanlış', yan: 'yanlış', yn: 'yanlış', y: 'yanlış',
  bos: 'boş', bs: 'boş', b: 'boş',
}

/** Satır başında kapanmamış `(` varsa imin liste maddesi değil parantez sonu olduğunu bildirir. */
function acikParantezVarMi(metin: string, indeks: number): boolean {
  const satirBasi = metin.lastIndexOf('\n', indeks) + 1
  const once = metin.slice(satirBasi, indeks)
  return (once.match(/\(/g)?.length ?? 0) > (once.match(/\)/g)?.length ?? 0)
}

const ONDE_BITISIK_HARF_DIZISI = `${SOL}[dyb]\\d+(?:[ \\t]+[dyb]\\d+)*${SAG}`
const ONDE_BITISIK_HARF_HARFI: Record<string, string> = { d: 'doğru', y: 'yanlış', b: 'boş' }

/**
 * Harf önde, sayıya bitişik: "türkçe 40 d36 y3 b1", "biyo 15 d15". Dizide farklı
 * harfler yan yana ya da hemen önde bir sayı (toplam) varsa sonuçtur; tek başına
 * "d36" bir kod olabilir, dokunulmaz.
 */
function ondeBitisikHarfler(metin: string): string {
  return golgedeDegistir(metin, ONDE_BITISIK_HARF_DIZISI, (es, _ozgun, golge) => {
    const ogeler = es[0].split(/[ \t]+/).map((o) => ({ harf: o[0]!, sayi: o.slice(1) }))
    const farkli = new Set(ogeler.map((o) => o.harf)).size === ogeler.length
    if (!farkli) return null
    if (ogeler.length === 1 && !/(?<![a-z0-9])\d+[ \t]+$/.test(golge.slice(0, es.index))) return null
    return ogeler.map((o) => `${o.sayi} ${ONDE_BITISIK_HARF_HARFI[o.harf]}`).join(' ')
  })
}

/** "20D", "20 d", "20d5y2b", "25 dğ 5 yn" → "20 doğru 5 yanlış 2 boş". */
function kisaEtiketleriAc(metin: string): string {
  const kisalar = Object.keys(KISA_ETIKET).sort((a, b) => b.length - a.length)
  // "20d5y"deki 5, bir harfli etiketin hemen ardından başlar; sözcük içi rakam ("tyt2") değildir.
  const bas = "(?:(?<![a-z0-9])|(?<=\\d\\s*[a-z]{1,6}))"
  // Tuzak taraması pahalıdır; yalnız eşleşme olunca yapılır.
  let tuzakOnbellek: TuzakAraligi[] | null = null
  const tuzaklar = () => (tuzakOnbellek ??= tuzakSayiAraliklari(golgeCikar(metin)))
  return golgedeDegistir(metin, `${bas}(\\d+)\\s*'?\\s*(${kisalar.join('|')})(?![a-z])`, (es, ozgun, golge) => {
    const son = es.index + es[0].length
    if (golge[son] === ')' && !acikParantezVarMi(golge, es.index)) return null
    // "mat:40 d:33 y:7": iki noktalı etiket ardındaki sayınındır, öndeki 40'ın değil.
    if (/^\s*:\s*\d/.test(golge.slice(son))) return null
    // "dğ 20 yn 5": etiket sayıdan önce geliyor; "20 yn"deki yn sonraki sayınındır.
    // ("30 doğ 6 yan 4"te doğ 30'a bağlıdır; orada sıradan sonek biçimidir.)
    const oncesi = /(?:^|([a-z0-9']+)\s+)([a-z]+)\s*:?\s*$/.exec(golge.slice(0, es.index))
    const onEtiketMi = oncesi && ON_ETIKET_KISALARI.has(oncesi[2]!) && !/^\d/.test(oncesi[1] ?? '')
    if (onEtiketMi && /^\s*:?\s*\d/.test(golge.slice(son))) return null
    // "3D yayınları", "3D matematik": yayın adıdır, 3 doğru değil.
    if (tuzakCakisirMi(tuzaklar(), es.index, son)) return null
    const ardindanBitisik = /[a-z0-9]/.test(golge[son] ?? '')
    return `${ozgun(1)} ${KISA_ETIKET[es[2]!]!}${ardindanBitisik ? ' ' : ''}`
  })
}

const UZUN_ETIKET: Record<string, string> = {
  dogru: 'doğru', yanlis: 'yanlış', bos: 'boş', d: 'doğru', y: 'yanlış', b: 'boş',
  dgr: 'doğru', dog: 'doğru', dg: 'doğru', ynl: 'yanlış', yn: 'yanlış', bs: 'boş',
}
/** Sayının ardından gelen ve cümleyi/dersi kapatan etiket: o sayı bu etiketindir. */
const SAHIPLI_SAYI_ARDI = new RegExp(`^\\s+(?:dogru|yanlis|bos)(?:um|im|m)?(?:\\s*(?:[.,;!?]|$)|\\s+${DERS_ADI}${DERS_EKI}${SAG})`)
/** Sayıdan önce gelebilen etiket yazımları ("dğ 20", "yn 5"). */
const ON_ETIKET_KISALARI = new Set(Object.keys(UZUN_ETIKET))

// --- İç konuşma: öğrencinin kendine sorup cevapladığı söyleyiş ---

const IC_SONUC = '(dogru|yanlis|bos)\\w*'
const IC_SAYI_ARDI_SONUC_DEGIL = `(?!\\s+(?:soru|tane|m[iu])${SAG})(?!\\s+(?:dogru|yanlis|bos)\\w*(?!\\s+kac${SAG}))`
/** "50 mi 55 mi 55 (tamam)": seçenek sorusu; ardından seçilen sayı gelir. */
const IC_SECENEK_SAYI = `${SOL}(\\d+)\\s+m[iu]\\s+(\\d+)\\s+m[iu]\\s+(\\d+)${SAG}(?:\\s+(?:tamam|evet|oydu|olmustu|evet\\s+o))?`
/** "kaç yanlış vardı 8", "kaçı yanlış 6'sı": soru ardından gelen sayı o etiketindir. */
const IC_KAC_ETIKET = `${SOL}kac(?:i|ini|inda)?\\s+${IC_SONUC}(?:\\s+(?:vardi|var|yaptim|yapmistim|cikti|oldu|olmustu))?\\s+(\\d+)(?:\\s*'?\\s*(?:si|su|i|u))?${SAG}${IC_SAYI_ARDI_SONUC_DEGIL}`
/** "yanlış kaç 4", "boş kaç 1". */
const IC_ETIKET_KAC = `${SOL}${IC_SONUC}\\s+kac(?:\\s+tane)?\\s+(\\d+)${SAG}${IC_SAYI_ARDI_SONUC_DEGIL}`
/** "kaç tane 40", "kaç soru 25": toplam. */
const IC_KAC_SORU = `${SOL}kac\\s+(?:tane|soru)(?:\\s+(?:cozdum|yaptim|vardi|olmustu))?\\s+(\\d+)${SAG}${IC_SAYI_ARDI_SONUC_DEGIL}`
/** "boş var mı yok": sorulan sonuç yok. */
const IC_VAR_MI = `${SOL}${IC_SONUC}\\s+var\\s+m[iu]\\s*\\??\\s+yok${SAG}`
/** "hepsi doğru muydu? yok …" / "… evet". */
const IC_HEPSI_DOGRU_MU = `${SOL}(?:hepsi|tamami|tumu)(?:\\s+d[ea])?\\s+dogru\\w*\\s+m[iu]\\w*\\s*\\??(?:\\s*(evet|he|hee|aynen)|\\s*(?:yok|hayir)\\w*)?${SAG}`
/** "fizik mi kimya mı önce yapsam": seçenek, veri değil. */
const IC_SECENEK_DERS = `${DERS_EKLI}\\s+m[iu]\\s+(?:yoksa\\s+)?${DERS_EKLI}\\s+m[iu]${SAG}`

/**
 * Öğrenci kendine sorup cevaplar: "kaç yanlış vardı 8 galiba", "kaçı yanlış 6",
 * "yanlış kaç 4 boş kaç 1", "kaç tane 40", "50 mi 55 mi 55 tamam", "hepsi doğru
 * muydu? yok 2 yanlış". Cevap sayısı sorulan etikete bağlanır, soru kısmı düşer.
 */
function icKonusmaSorulari(metin: string): string {
  if (!/(?<![a-z])(?:kac|m[iu])(?![a-z])|m[iu]ydu/.test(golgeCikar(metin))) return metin
  let m = golgedeDegistir(metin, IC_SECENEK_SAYI, (es, _ozgun, golge) => {
    if (es[3] !== es[1] && es[3] !== es[2]) return null
    const tekrar = new RegExp(`^\\s+${es[3]}${SAG}`).test(golge.slice(es.index + es[0].length))
    return tekrar ? '' : es[3]!
  })
  const etiketli = (es: RegExpExecArray, ozgun: (g: number) => string) => `${ozgun(2)} ${UZUN_ETIKET[es[1]!]!}`
  m = golgedeDegistir(m, IC_KAC_ETIKET, etiketli)
  m = golgedeDegistir(m, IC_ETIKET_KAC, etiketli)
  m = golgedeDegistir(m, IC_KAC_SORU, (_es, ozgun) => `${ozgun(1)} soru`)
  m = golgedeDegistir(m, IC_VAR_MI, (es) => `${UZUN_ETIKET[es[1]!]!} yok`)
  // "din 5 doğru hepsi doğru muydu yok 4 doğru 1 yanlış": önce bir doğru sayısı söylenmişse
  // "yok" cevabı o sayıyı düzeltir; işaret kalır ki düzeltme "5 doğru"yu geri alsın.
  m = golgedeDegistir(m, IC_HEPSI_DOGRU_MU, (es, _ozgun, golge) => {
    if (es[1]) return 'hepsi doğru'
    const cevapVar = /(?:yok|hayir)\w*$/.test(es[0])
    return cevapVar && /(?<![a-z0-9])\d+\s+dogru\w*\s*$/.test(golge.slice(0, es.index)) ? 'yok' : ''
  })
  m = golgedeDegistir(m, IC_SECENEK_DERS, () => '')
  return m
}

/**
 * Etiketin sayıdan önce geldiği yazım: "d: 30 y: 5", "doğrum 30 yanlışım 6",
 * "doğru sayısı 31", "yanlış 5 doğru 30". Etiketten hemen önce henüz bir sonuca
 * bağlanmamış sayı varsa ("30 doğru 5 yanlış") etiket o sayınındır, dokunulmaz.
 */
function onEtiketliSayilar(metin: string): string {
  const golge = golgeCikar(metin)
  const desen = new RegExp(
    `${SOL}(dogru|yanlis|bos|dgr|dog|dg|ynl|yn|bs|d|y|b)(?:um|im|m|lerim|larim)?(?:\\s+say(?:im|isi|ilari|imiz))?(\\s*:\\s*|\\s+)(\\d+${SAG}|${YAZILI_SAYI})(\\s+tane)?`,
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
    // İki nokta etiketi yönünü kesinleştirir: "mat:40 d:33"te d, 40'ın değil 33'ündür.
    if (oncekiSayiMi && oncekiSon !== tuketilenSon && !iki_nokta) continue
    // "hepsi doğru", "10 tanesi doğru", "yarısı doğru": etiket zaten bir niceliğe bağlı.
    if (oncekiSozcuk && /^(?:hepsi|hepsini|tamami|tamamini|tumu|tumunu|full?|tane\w*|yarisi\w*|cogu\w*)$/.test(oncekiSozcuk[1]!)) continue
    const son = e.index + e[0].length
    const ardi = golge.slice(son)
    if (/^(?:\s*'|\s*[/.-]\s*\d|\s+(?:soru|test|net|dakika|saat|sayfa|sinif|inci|nci))/.test(ardi)) continue
    if (e[4] && /^\s+(?:coz|yap|bitir|bak)\w*/.test(ardi)) continue
    // "Türkçe doğru 4 yanlış": sayının ardında kendi etiketi var, öndeki etiketin
    // sayısı dikteden düşmüş. Yer değiştirmek "4 doğru" uydururdu; çözücü sorar.
    if (SAHIPLI_SAYI_ARDI.test(ardi)) continue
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
    if (new Set(harfler).size !== harfler.length) {
      // "18 de 2 ye bir de coğrafya": üçüncü "bir de" bağlaçtır; ilk ikisi yine açılır (15. tur).
      if (harfler.length !== 3 || es[2] === es[4] || es[5] === undefined || !es.indices?.[5]) return null
      const kalan = ozgun(0).slice(es.indices[5][0] - es.index)
      return `${ozgun(1)} ${UZUN_ETIKET[es[2]!]} ${ozgun(3)} ${UZUN_ETIKET[es[4]!]} ${kalan}`
    }
    const parcalar = [[1, 2], [3, 4], [5, 6]].filter(([, h]) => es[h!] !== undefined)
    return parcalar.map(([s, h]) => `${ozgun(s!)} ${UZUN_ETIKET[es[h!]!]}`).join(' ')
  })
}

// --- 5. Ayraçlı sonuç ---

const AYRAC_SONRASI_DEGIL = `(?![a-z0-9]|\\s*[/.-]\\s*\\d|\\s*'|${SONRAKI_ETIKET})`
// "sos 15 2 boş 3"te "boş" 2'nin değil 3'ün ön-etiketidir; ardından çıplak sayı gelen
// etiket önceki iki sayının doğru/yanlışa açılmasını engellemez.
const CIPLAK_SONRAKI_ETIKET = `(?:\\s+(?:(?:dogru|yanlis|bos)(?!\\s+\\d+(?!\\s*(?:dogru|yanlis|bos|[dyb]${SAG})))|net|soru|tane|test|dakika|saat|sayfa)|\\s+[dyb]${SAG})`
// "tarih 1 7,5 net": virgüllü/buçuklu ikinci sayı ondalığın parçasıdır, yanlış sayısı değil.
const CIPLAK_SONRASI_DEGIL = `(?![a-z0-9]|\\s*[/.-]\\s*\\d|\\s*'|,\\d|\\s+(?:bucuk|virgul|nokta)(?![a-z])|${CIPLAK_SONRAKI_ETIKET})`

/**
 * "DERS 32/4", "DERS: 18/6", "DERS 27/9/4", "40 soru 32-6" → doğru/yanlış(/boş).
 * Soru kipinde toplam söylenmeden yazılan "mat 40/32" iki türlü okunur: 40 doğru 32
 * yanlış ya da 40 sorudan 32 doğru. İkinci sayı birinciden küçük ama yarısından
 * büyükse doğru/yanlış okuması üçte birden fazla yanlış demektir; iki okuma da
 * olağandır, uydurmamak için dokunulmaz ve çözücü parçayı sorar. "32/8" gibi küçük
 * ikinci sayı herkesçe doğru/yanlıştır.
 */
function ayracliSonuclar(metin: string, kip?: SesliKip): string {
  // Tuzak taraması pahalıdır; yalnız eşleşme olunca yapılır. Önbellek her geçişin kendi
  // metnine aittir: ilk geçiş metni uzattığı için eski konumlar ikinci geçişte kayıyor,
  // "ydt 64/10 değil 68/7 çıktı puanım 475"teki 68/7 puan tuzağıyla çakışmış sanılıyordu (15. tur).
  const ac = (oncu: string) => (sonuc: string) => {
    let tuzakOnbellek: TuzakAraligi[] | null = null
    const tuzaklar = () => (tuzakOnbellek ??= tuzakSayiAraliklari(golgeCikar(sonuc)))
    return golgedeDegistir(
      sonuc,
      `(${oncu})(\\d+)\\s*([/-])\\s*(\\d+)(?:\\s*\\3\\s*(\\d+))?${AYRAC_SONRASI_DEGIL}`,
      (es, ozgun) => {
        if (tuzakCakisirMi(tuzaklar(), es.index, es.index + es[0].length)) return null
        if (kip === 'soru' && es[5] === undefined && !/\d/.test(es[1]!)) {
          const birinci = Number(es[2])
          const ikinci = Number(es[4])
          if (ikinci < birinci && ikinci * 2 > birinci) return null
        }
        const on = `${ozgun(1)}${/\s$/.test(ozgun(1)) ? '' : ' '}`
        const temel = `${ozgun(2)} doğru ${ozgun(4)} yanlış`
        return es[5] !== undefined ? `${on}${temel} ${ozgun(5)} boş` : `${on}${temel}`
      },
    )
  }
  const ilk = ac(`${DERS_EKLI}(?:\\s*:)?\\s*|${SOL}\\d+\\s+(?:soru[a-z]*|tane)\\s+`)(metin)
  // "ydt 62/10 değil 65/8": düzeltme işaretinden sonra yeniden söylenen ayraç, açılmış
  // ayraçlı sonucun yerine geçer; aynı biçimde açılır ki düzeltme iki diziyi eşleyebilsin.
  return ac(`${SOL}\\d+\\s+dogru\\s+\\d+\\s+yanlis(?:\\s+\\d+\\s+bos)?\\s*,?\\s+(?:degil|yok(?:\\s+yok)?|pardon|hayir)[ \\t,]+`)(ilk)
}

/**
 * Soru kipinde "20/20" (eşit iki sayı) "20'de 20"dir: 20 soru, hepsi doğru. Doğru ve
 * yanlış aynı sayı olsaydı toplam 40 olurdu; günlük anlatımda öğrenci bunu böyle
 * yazmaz. Önde "full"/"hepsi doğru" varsa yalnız toplam bırakılır.
 */
function esitAyrac(metin: string): string {
  return golgedeDegistir(metin, `(${SOL}(?:full?|hepsi\\s+dogru)\\s+)?${SOL}(\\d+)\\s*/\\s*(\\d+)${SAG}(?![/.-]\\d)`, (es, ozgun) => {
    if (es[2] !== es[3]) return null
    return es[1] ? `${ozgun(1)}${ozgun(2)} soru` : `${ozgun(2)} soru hepsi doğru`
  })
}

/**
 * "40'ta 35", "biyoloji 13te 13", "fizik 20den 18", "biyoloji 30 üstünden 27":
 * N soruda M doğru. Soru kipinde toplam da yazılır; denemede dersin soru sayısı
 * şablondan bilindiği için yalnız doğru kalır. M'nin ardında yanlış/boş etiketi
 * varsa ("32 de 5 yanlış") ya da M > N ise dokunulmaz; ayrık "N de M" yalnız
 * N = M iken okunur ("de" bağlaç da olabilir).
 */
function bolumluSonuc(metin: string, kip?: SesliKip): string {
  let tuzakOnbellek: TuzakAraligi[] | null = null
  const tuzaklar = () => (tuzakOnbellek ??= tuzakSayiAraliklari(golgeCikar(metin)))
  return golgedeDegistir(
    metin,
    `${SOL}(\\d+)(\\s*'?\\s*|\\s+)(de|da|te|ta|den|dan|ten|tan|ustunden|uzerinden)\\s+(\\d+)${SAG}(?!\\s*'|\\s*[/.-]\\s*\\d)`,
    (es, ozgun, golge) => {
      const toplam = Number(es[1])
      const ek = es[3]!
      const dogru = Number(es[4])
      if (dogru > toplam || toplam < 2) return null
      if (toplam <= 2 && /(?:tarih|tar|cografya|cog)\s*$/.test(golge.slice(0, es.index))) return null
      if ((ek === 'de' || ek === 'da' || ek === 'te' || ek === 'ta') && /^\s+$/.test(es[2]!) && toplam !== dogru) return null
      if (tuzakCakisirMi(tuzaklar(), es.index, es.index + es[0].length)) return null
      const ardi = golge.slice(es.index + es[0].length)
      // "yanlışlarım" çoğul liste başlığıdır, M'nin etiketi değil ("fizik 14te 10 yanlışlarım biyo 1 …").
      if (/^\s+(?:yanlis(?!lar)|bos(?!lar)|net|soru|tane|[yb](?![a-z0-9]))/.test(ardi)) return null
      // "5te 1 i yanlış" (beşte biri), "40ta 35 i doğru": iyelikli M kendi sonucunu taşır; çözücü okur.
      if (/^\s+(?:s?[iu]|[iu]n[iu]|s[iu]n[iu])\s+(?:d[ea]\s+)?(?:dogru|yanlis|bos)/.test(ardi)) return null
      const etiketli = /^\s+dogru/.test(ardi)
      const sonuc = `${ozgun(4)}${etiketli ? '' : ' doğru'}`
      return kip === 'soru' ? `${ozgun(1)} soru ${sonuc}` : sonuc
    },
  )
}

/**
 * Dikte baştan tekrarı: "matematikten 30 soru çözdüm matematikten 30 soru çözdüm 25
 * doğru". Sayı içeren en az üç sözlük bir dizi hemen aynen yineleniyorsa ilki
 * yarım kalan başlangıçtır (iki ayrı 30 soru değil).
 */
function tekrarlananBaslangic(metin: string): string {
  let sonuc = metin
  for (let tur = 0; tur < 3; tur++) {
    const golge = golgeCikar(sonuc)
    const sozler = [...golge.matchAll(/[a-z0-9']+/g)].map((es) => ({ s: es[0], bas: es.index, son: es.index + es[0].length }))
    let silme: Degisim | null = null
    for (let uzunluk = Math.floor(sozler.length / 2); uzunluk >= 3 && !silme; uzunluk--) {
      for (let i = 0; i + 2 * uzunluk <= sozler.length; i++) {
        const a = sozler.slice(i, i + uzunluk)
        const b = sozler.slice(i + uzunluk, i + 2 * uzunluk)
        if (!a.every((w, k) => w.s === b[k]!.s) || !a.some((w) => /\d/.test(w.s))) continue
        silme = { bas: a[0]!.bas, son: b[0]!.bas, yeni: '' }
        break
      }
    }
    if (!silme) break
    sonuc = degisimleriUygula(sonuc, [silme])
  }
  return sonuc
}

const DERS_KOKLU_DESENI = new RegExp(
  `${SOL}(${DERS_ADLARI.map((ad) => kacisla(ad).replace(/ /g, '\\s+')).join('|')})${DERS_EKI}${SAG}`,
  'g',
)
/** Yarım kalan söyleyişin sonunda kalabilen, bilgi taşımayan sözler ("Matematik 20. Tamam."). */
const YARIM_DOLGU_SOZLERI = new Set(['tamam', 'yani', 'sey', 'hani', 'evet', 'neyse', 'ee', 'aa', 'ok', 'okey'])
type DersBirimi = { s: string; bas: number; son: number; ders: boolean }

/**
 * Yarım kalan ders söyleyişi: aynı ders, hemen ardından aynı başlangıçla yeniden
 * söylenmişse önceki parça yarım kalandır ve atılır. Android'in kısmi sonuçları
 * da böyle birikir: "Türkçe 32 Türkçe 32 doğru Türkçe 32 doğru 4 yanlış" → tek
 * "Türkçe 32 doğru 4 yanlış"; "fizik 20 fizik 20 soru 4 yanlış" → tek 20 soru.
 * Önceki parça sonrakinin öneki olmalıdır (sonunda yalnız "tamam" gibi dolgu
 * kalabilir); son sayısı yuvarlaksa sonrakinin aynı onluktan sayısı da olur
 * ("Matematik 20. Tamam. Matematik 24 doğru"). Araya "sonra", "bir de", "yine"
 * girerse ya da sonraki parça "daha" ile sürerse ayrı çalışmadır, dokunulmaz.
 */
function yarimKalanDersSoyleyisi(metin: string): string {
  let sonuc = metin
  for (let tur = 0; tur < 6; tur++) {
    const golge = golgeCikar(sonuc)
    const dersler = [...golge.matchAll(DERS_KOKLU_DESENI)].map((es) => ({ kok: es[1]!.replace(/\s+/g, ' '), bas: es.index, son: es.index + es[0].length }))
    if (dersler.length < 2) break
    const birimler: DersBirimi[] = []
    for (const es of golge.matchAll(/[a-z0-9']+/g)) {
      const bas = es.index
      const ders = dersler.find((d) => d.bas <= bas && bas < d.son)
      if (ders) {
        if (birimler[birimler.length - 1]?.bas !== ders.bas) birimler.push({ s: ders.kok, bas: ders.bas, son: ders.son, ders: true })
        continue
      }
      birimler.push({ s: es[0], bas, son: bas + es[0].length, ders: false })
    }
    let silme: Degisim | null = null
    for (let i = 0; i < birimler.length && !silme; i++) {
      if (!birimler[i]!.ders) continue
      const j = birimler.findIndex((b, k) => k > i && b.ders && b.s === birimler[i]!.s)
      if (j < 0) continue
      let sonA = j
      while (sonA > i + 1 && YARIM_DOLGU_SOZLERI.has(birimler[sonA - 1]!.s)) sonA--
      const a = birimler.slice(i, sonA)
      const b = birimler.slice(j, j + a.length)
      if (b.length < a.length) continue
      const esit = a.every((x, k) => {
        const y = b[k]!
        if (x.ders !== y.ders) return false
        if (x.s === y.s) return true
        // Yarım kalan son sayı: "20" → "24 doğru".
        if (k !== a.length - 1 || !/^\d+$/.test(x.s) || !/^\d+$/.test(y.s)) return false
        const n = Number(x.s)
        const m = Number(y.s)
        return n % 10 === 0 && m - n >= 0 && m - n <= 9
      })
      if (!esit) continue
      if (birimler[j + a.length]?.s === 'daha') continue
      silme = { bas: birimler[i]!.bas, son: birimler[j]!.bas, yeni: '' }
    }
    if (!silme) break
    sonuc = degisimleriUygula(sonuc, [silme])
  }
  return sonuc
}
const ONDE_DOGRU_ISARETI = /(^|[ \t])(?:✔️|✔|✅|☑️|☑)️?(\d+)(?![\d✔✅☑❌✖✗✘❎])/gm
const ONDE_YANLIS_ISARETI = /(^|[ \t])(?:❌|✖️|✖|✗|✘|❎)️?(\d+)(?![\d✔✅☑❌✖✗✘❎])/gm

/**
 * Yazışmada sonuç işareti: "32✔️ 8❌" → "32 doğru 8 yanlış"; işaret sayıdan
 * önce ve ona bitişikse ("✅34 ❌4") de aynıdır.
 * Satır başındaki ✅/❌ ise satıra aittir, önceki satırın sayısına yapışmaz;
 * sayısız satır başındaki ❌ dersin yapılmadığını bildirir ("❌ fizik" → "hiç fizik");
 * sonucu tamamlanmış sayının ardındaki satır içi ❌ de öyledir ("kim 5/2 ❌ biyoloji").
 */
function isaretliSonuclar(metin: string): string {
  // "türkçe ✅34 ❌4": boşluktan sonra gelip sayıya bitişen işaret o sayının önündeki etikettir.
  const onde = metin
    .replace(ONDE_DOGRU_ISARETI, '$1$2 doğru')
    .replace(ONDE_YANLIS_ISARETI, '$1$2 yanlış')
  const satir = onde
    .replace(/(^|\n)[ \t]*(?:❌|✖️|✖|✗|✘|❎)\uFE0F?[ \t]*(?=[^\n\d]*[a-zçğıöşüA-ZÇĞİÖŞÜ][^\n\d]*(?:\n|$))/g, '$1hiç ')
    .replace(/(^|\n)[ \t]*(?:✔️|✔|✅|☑️|☑)\uFE0F?[ \t]*/g, '$1')
    // "kim 5/2 ❌ biyoloji": sonucu tamamlanmış sayıdan sonra gelip ardında yalnız ad kalan
    // ❌ önceki sayının etiketi değil, sonraki dersin satır içi imidir (o ders yapılmadı).
    .replace(
      /(\d+[ \t]*\/[ \t]*\d+|(?:doğru|dogru|yanlış|yanlis|boş|bos)[a-zçğıöşü]*)[ \t]+(?:❌|✖️|✖|✗|✘|❎)\uFE0F?[ \t]*(?=[^\n\d]*[a-zçğıöşüA-ZÇĞİÖŞÜ][^\n\d]*(?:\n|$))/g,
      '$1 hiç ',
    )
  return satir
    .replace(/(\d+)[ \t]*(?:✔️|✔|✅|☑️|☑)\uFE0F?/g, '$1 doğru ')
    .replace(/(\d+)[ \t]*(?:❌|✖️|✖|✗|✘|❎)\uFE0F?/g, '$1 yanlış ')
}

const SORU_LISTESI_DEVAMI = '(?:[ \\t]*(?:,|ve|ile)?[ \\t]*\\d+[ \\t]*\\.)+[ \\t]*soru'

/**
 * Satır başındaki liste imlerini ("1)", "1.", "1-", "a)", "b)") temizler;
 * "1. soru" sıralı sorudur, "1. deneme" sıra tuzağıdır, denemede "1. tarih" test
 * numarasıdır — bunlara dokunulmaz.
 */
function listeImleriniTemizle(metin: string, kip?: SesliKip): string {
  let sonuc = golgedeDegistir(metin, '(?:(?<=^|\\n)|(?<=\\s))\\d{1,2}[ \\t]*\\)(?=[ \\t]+)', (es) =>
    acikParantezVarMi(metin, es.index) ? null : '',
  )
  sonuc = sonuc.replace(/(?<=^|\n)[ \t]*\d{1,2}[ \t]*[-–](?=[ \t]+)/g, '')
  sonuc = golgedeDegistir(sonuc, '(?:(?<=^|\\n)|(?<=\\s))[a-z][ \\t]*\\)(?=[ \\t]+)', (es) =>
    acikParantezVarMi(sonuc, es.index) ? null : '',
  )
  if (kip !== 'deneme') {
    const haric = kip === 'soru'
      ? 'soru|deneme|test|foy|fasikul|sinif|unite|adim|konu|bolum|sayfa|hafta|gun'
      : 'soru|deneme|test|foy|fasikul|sinif|unite|adim|konu|bolum|sayfa|hafta|gun|tarih|tar|cografya|cog'
    // "13. ve 27. sorular yanlış": numaralı soru listesinin başı da im değildir.
    sonuc = golgedeDegistir(
      sonuc,
      `(?<=^|\\n)[ \\t]*\\d{1,2}[ \\t]*\\.(?=[ \\t]+(?!${haric})(?![a-z0-9]*\\d))(?!${SORU_LISTESI_DEVAMI})`,
      () => '',
    )
  }
  return sonuc
}

/**
 * Deneme kipinde "türkçe 32 4" = 32 doğru 4 yanlış (deneme anlatımında öğrenci
 * toplam söylemez). Soru kipinde "matematik 40 32" toplam mı doğru mu belirsiz;
 * orada dokunulmaz.
 */
function ciplakIkiSayi(metin: string): string {
  // Tuzak taraması pahalıdır; yalnız eşleşme olunca yapılır.
  let tuzakOnbellek: TuzakAraligi[] | null = null
  const tuzaklar = () => (tuzakOnbellek ??= tuzakSayiAraliklari(golgeCikar(metin)))
  return golgedeDegistir(
    metin,
    `(${DERS_EKLI}(?:\\s*:)?\\s+)(\\d+)\\s+(\\d+)(?!\\s+\\d)${CIPLAK_SONRASI_DEGIL}`,
    // "mat 15 2. deneme": ikinci sayı sıra numarasıdır, yanlış sayısı değil.
    // "matematikte 31 32 ve 40ıncı soruları": soru numarası listesidir, sonuç değil.
    (es, ozgun, golge) => {
      if (tuzakCakisirMi(tuzaklar(), es.index, es.index + es[0].length)) return null
      const ardi = golge.slice(es.index + es[0].length)
      if (/^\s*(?:(?:,|ve|ile)\s*)?(?:\d+\s*(?:(?:\.|'?(?:inci|nci|unci|uncu|ncu))\s*)?(?:(?:,|ve|ile)\s*)?)*soru/.test(ardi)) return null
      return `${ozgun(1)}${ozgun(2)} doğru ${ozgun(3)} yanlış`
    },
  )
}

// --- 6. Düzeltme ---

type Birim =
  | { tur: 'sayi'; bas: number; son: number; deger: string; etiket: string | null; rakam: boolean }
  | { tur: 'ders'; bas: number; son: number }
  | {
      tur: 'isaret'
      bas: number
      son: number
      degilMi: boolean
      aciklamaMi: boolean
      esitEtiketZorunlu?: boolean
      /** "doğrusu": yalnız iki yanı da sonuç etiketli sayıyken düzeltmedir ("20 soru doğrusu 15" doğru sayısı olabilir). */
      sonucZorunlu?: boolean
    }
  | { tur: 'fiil' | 'dolgu' | 'diger'; bas: number; son: number }

const SONUC_ETIKETI = /^(dogru|yanlis|bos|soru|net)/
// Belirtme/yönelme hâlli ad da düzeltmede söyleyiştir ("fizik değil kimyayı 25 soru"); sonu k
// olan ad ünlüden önce yumuşar (fiziği → fizigi). Yalnız düzeltme birimlerinde kullanılır (16. tur).
const DERS_HALLI = `${SOL}(?:${DERS_ADLARI.filter((ad) => ad.length >= 4).map((ad) => {
  const k = kacisla(ad).replace(/ /g, '\\s+')
  return ad.endsWith('k') ? `${k.slice(0, -1)}g|${k}` : k
}).join('|')})y?(?:i|u|e|a)${SAG}`
const KONU_EKLI = `${SOL}(?:${[...SESLI_KONU_ADLARI.map((a) => a.ad)].sort((a, b) => b.length - a.length).map((ad) => kacisla(ad).replace(/ /g, '\\s+')).join('|')})${DERS_EKI}${SAG}`

/** Metni düzeltme çözümü için sayı / ders / düzeltme işareti birimlerine ayırır. */
function birimlereAyir(golge: string): Birim[] {
  // "optik 20 soru yok hayır elektrik 20 soru": konu adı da düzeltmede ders gibi söyleyiştir.
  const dersAraliklari = [
    ...golge.matchAll(new RegExp(DERS_EKLI, 'g')),
    ...golge.matchAll(new RegExp(DERS_HALLI, 'g')),
    ...golge.matchAll(new RegExp(KONU_EKLI, 'g')),
  ].map((es) => {
    // "tarih 2 doğru": ardından sonuç etiketi gelen numara adın değil sonucun parçasıdır.
    const numara = /[\s-]*(?:\d+|bir|iki)$/.exec(es[0])
    const son = es.index + es[0].length
    if (numara && numara.index > 0 && /^\s+(?:dogru|yanlis|bos)/.test(golge.slice(son))) return { bas: es.index, son: son - numara[0].length }
    return { bas: es.index, son }
  })
  // Ondalık ("79,5") tek sayıdır; parçalanırsa "79,5 yok yok 82,25" düzeltmesi 79,82 bırakıyordu.
  const sozcukler = [...golge.matchAll(/\d+[.,]\d+(?![.,]?\d)|[a-z0-9']+/g)].map((es) => ({ s: es[0], bas: es.index, son: es.index + es[0].length }))
  const hamBirimler: Birim[] = []
  for (let i = 0; i < sozcukler.length; i++) {
    const w = sozcukler[i]!
    const ders = dersAraliklari.find((a) => a.bas <= w.bas && w.son <= a.son)
    if (ders) {
      while (i + 1 < sozcukler.length && sozcukler[i + 1]!.son <= ders.son) i++
      hamBirimler.push({ tur: 'ders', bas: ders.bas, son: ders.son })
      continue
    }
    const sonraki = sozcukler[i + 1]
    // "4 yanlış dedim ama 2 yanlış": "ama" ile süren "dedim" sayının etiketinden sonra gelir.
    const dedimAma = (j: number) => sozcukler[j]?.s === 'dedim' && /^(?:ama|fakat)$/.test(sozcukler[j + 1]?.s ?? '')
    if (w.s === 'yanlis' && sonraki && /^(?:soyledim|dedim)$/.test(sonraki.s) && !(dedimAma(i + 1) && /^\d/.test(sozcukler[i - 1]?.s ?? ''))) {
      hamBirimler.push({ tur: 'isaret', bas: w.bas, son: sonraki.son, degilMi: false, aciklamaMi: true })
      i++
      continue
    }
    if (/^(?:dedim|soyledim|demisim|yazmisim)$/.test(w.s)) {
      const amaVar = sonraki && /^(?:ama|fakat)$/.test(sonraki.s)
      const adaySon = amaVar ? sozcukler[i + 2] : sonraki
      const duzeltmeBaglami =
        amaVar ||
        w.s === 'demisim' ||
        w.s === 'yazmisim' ||
        adaySon?.s === 'aslinda' ||
        /^\d+'?(?:mis|mus)$/.test(adaySon?.s ?? '')
      if (duzeltmeBaglami) {
        const son = amaVar ? sonraki.son : w.son
        if (amaVar) i++
        hamBirimler.push({ tur: 'isaret', bas: w.bas, son, degilMi: false, aciklamaMi: false, esitEtiketZorunlu: true })
        continue
      }
    }
    // "10 yanlış doğrusu 7 yanlış": etiket olarak bir sayıya bağlanmamış "doğrusu" düzeltmedir.
    if (w.s === 'dogrusu') {
      hamBirimler.push({ tur: 'isaret', bas: w.bas, son: w.son, degilMi: false, aciklamaMi: false, sonucZorunlu: true })
      continue
    }
    if (w.s === 'ozur' && sonraki?.s === 'dilerim') {
      hamBirimler.push({ tur: 'isaret', bas: w.bas, son: sonraki.son, degilMi: false, aciklamaMi: false })
      i++
      continue
    }
    if (w.s === 'yok' || w.s === 'pardon' || w.s === 'hayir' || w.s === 'degil') {
      let son = w.son
      while (w.s === 'yok' && sozcukler[i + 1]?.s === 'yok') son = sozcukler[++i]!.son
      hamBirimler.push({ tur: 'isaret', bas: w.bas, son, degilMi: w.s === 'degil', aciklamaMi: false })
      continue
    }
    const rakam = /^\d+(?:[.,]\d+)?'?[a-z]*$/.test(w.s)
    if (rakam || SAYI_SOZLERI.includes(w.s)) {
      let son = w.son
      let deger = w.s
      if (!rakam) {
        while (i + 1 < sozcukler.length && SAYI_SOZLERI.includes(sozcukler[i + 1]!.s)) {
          deger += ` ${sozcukler[i + 1]!.s}`
          son = sozcukler[++i]!.son
        }
      }
      // "60 buçuk değil 63 buçuk net": buçuk sayının parçasıdır (ondalık gibi tek sayı).
      if (sozcukler[i + 1]?.s === 'bucuk') {
        deger += ' bucuk'
        son = sozcukler[++i]!.son
      }
      let etiket: string | null = null
      let j = i + 1
      if (/^tane/.test(sozcukler[j]?.s ?? '')) j++
      const aday = sozcukler[j]
      const isaretOnu = aday?.s === 'yanlis' && /^(?:soyledim|dedim)$/.test(sozcukler[j + 1]?.s ?? '') && !(rakam && dedimAma(j + 1))
      if (aday && !isaretOnu && SONUC_ETIKETI.test(aday.s)) {
        etiket = SONUC_ETIKETI.exec(aday.s)![1]!
        son = aday.son
        i = j
      }
      hamBirimler.push({ tur: 'sayi', bas: w.bas, son, deger, etiket, rakam })
      continue
    }
    const tur = /^(?:coz|yap|bitir|hallet|bak)/.test(w.s) ? 'fiil' : /^(?:once|aslinda|yani|sey|ya|bi|bir)$/.test(w.s) ? 'dolgu' : 'diger'
    hamBirimler.push({ tur, bas: w.bas, son: w.son })
  }
  // Ardışık düzeltme işaretlerini ("yok yanlış söyledim", "değil pardon") tek işarette birleştirir;
  // "değil pardon" iki işaret kalınca hiçbiri sayıya bitişmiyor, düzeltme soruluyordu (19. tur).
  const birimler: Birim[] = []
  for (const b of hamBirimler) {
    const son = birimler[birimler.length - 1]
    if (b.tur === 'isaret' && !b.degilMi && son?.tur === 'isaret') {
      birimler[birimler.length - 1] = {
        tur: 'isaret',
        bas: son.bas,
        son: b.son,
        degilMi: son.degilMi,
        aciklamaMi: son.aciklamaMi || b.aciklamaMi,
        esitEtiketZorunlu: b.esitEtiketZorunlu,
        sonucZorunlu: son.sonucZorunlu || b.sonucZorunlu,
      }
    } else {
      birimler.push(b)
    }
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
type SayiBirimi = Extract<Birim, { tur: 'sayi' }>

/** `i`den başlayıp `yon` yönünde arada başka birim olmadan dizilen sayı birimleri. */
function ardisikSayilar(birimler: readonly Birim[], i: number, yon: 1 | -1): SayiBirimi[] {
  const dizi: SayiBirimi[] = []
  for (let k = i; k >= 0 && k < birimler.length; k += yon) {
    const b = birimler[k]!
    if (b.tur !== 'sayi') break
    dizi.push(b)
  }
  return dizi
}

const YENIDEN_SOYLEME = /^(?:diyeyim|diyelim|diyim|deyim)$/

/**
 * "paragraf 35 soru 3 yanlış (hepsi doğru muydu yok) 32 doğru 3 yanlış": aynı sonuç aynı
 * sayıyla, arada yalnız başka etiketli sonuçlar varken yeniden söylenir; iki ayrı kayıt
 * değil eksiği tamamlanan tek söyleyiştir, öndeki silinir. Arada soru adedi varsa
 * ("20 soru 3 yanlış akşam 20 soru 3 yanlış") iki çalışmadır, dokunulmaz.
 */
const TEKRARLANAN_SONUC_DESENI = `${SOL}(\\d+)\\s+(dogru|yanlis|bos)[a-z]*(?:\\s+(?:yok|hayir))?((?:\\s+\\d+\\s+(?:dogru|yanlis|bos)[a-z]*)+?)\\s+(\\d+)\\s+(dogru|yanlis|bos)[a-z]*${SAG}`
function tekrarlananSonuc(metin: string): string {
  if (!/\d/.test(metin)) return metin
  return golgedeDegistir(metin, TEKRARLANAN_SONUC_DESENI, (es, ozgun) => {
    if (es[1] !== es[4] || es[2] !== es[5]) return null
    const aradakiler = [...es[3]!.matchAll(/(dogru|yanlis|bos)/g)].map((e) => e[1])
    if (aradakiler.includes(es[2])) return null
    const bas = es[0].indexOf(es[3]!)
    return ozgun(0).slice(bas).trimStart()
  })
}

/**
 * "fizik 20 küsur soru çözdüm 20 soru diyeyim 15 doğru": "N diyeyim" yaklaşık
 * söylenen önceki sayıyı yuvarlayarak yeniden söyler; ikinci bir kayıt değildir.
 * Aynı türden önceki sayı (arada ders adı ya da cümle sonu yoksa) silinir, yeniden
 * söylenen kalır. Önceki sayı yoksa yalnız "diyeyim" sözü düşer.
 */
function yenidenSoylenenSayi(metin: string): string {
  if (!/diy|dey/.test(metin)) return metin
  const golge = golgeCikar(metin)
  const birimler = birimlereAyir(golge)
  for (let k = 1; k < birimler.length; k++) {
    const isaret = birimler[k]!
    const yeni = birimler[k - 1]!
    if (isaret.tur !== 'diger' || yeni.tur !== 'sayi' || !YENIDEN_SOYLEME.test(golge.slice(isaret.bas, isaret.son))) continue
    const ayniTur = (b: SayiBirimi) => (b.etiket ?? 'soru') === (yeni.etiket ?? 'soru')
    let eski: SayiBirimi | null = null
    for (let g = k - 2; g >= 0; g--) {
      const b = birimler[g]!
      if (b.tur === 'ders' || /[.!?\n]/.test(metin.slice(b.son, yeni.bas))) break
      if (b.tur === 'sayi') {
        if (ayniTur(b)) eski = b
        break
      }
    }
    const kiSon = /^\s+ki(?![a-z0-9])/.exec(golge.slice(isaret.son))?.[0].length ?? 0
    const degisimler: Degisim[] = [{ bas: isaret.bas, son: isaret.son + kiSon, yeni: '' }]
    if (eski) degisimler.unshift({ bas: eski.bas, son: yeni.bas, yeni: '' })
    return yenidenSoylenenSayi(degisimleriUygula(metin, degisimler))
  }
  return metin
}

const AD_SORU_DERSI = new Map(SESLI_AD_TABLOSU.map((a) => [a.ad, a.soruDersi]))
/** İki ders kökü aynı derse mi gider ("felsefe" / "sosyoloji" → Felsefe)? */
function ayniDersMi(a: string, b: string): boolean {
  if (a === b) return true
  const da = AD_SORU_DERSI.get(a)
  return da !== undefined && da !== null && da === AD_SORU_DERSI.get(b)
}

/** Ders sözünün eksiz kökü; "geometri" ile "geometriden" aynı derstir. */
function dersKoku(soz: string): string {
  return new RegExp(DERS_KOKLU_DESENI.source).exec(soz)?.[1]?.replace(/\s+/g, ' ') ?? soz
}

const ETIKET_SOZU: Record<string, string> = { dogru: 'doğru', yanlis: 'yanlış', bos: 'boş' }

function duzeltmeleriUygula(metin: string): string {
  let sonuc = golgedeDegistir(metin, `${SOL}(?:hepsi|tamami|tumu)\\s+dogru\\s+degil${SAG}[ \\t]*,?`, () => '')
  for (let tur = 0; tur < 8; tur++) {
    const golge = golgeCikar(sonuc)
    const birimler = birimlereAyir(golge)
    let silme: { bas: number; son: number } | null = null
    let etiketEki: { yer: number; etiket: string } | null = null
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
      // Araya cümle sonu girdiyse düzeltme değildir; ama yeni cümle doğrudan işaretle
      // başlıyorsa ("Fizik 20 soru. Yok, 25 soru.") önceki cümleyi düzeltir.
      const ara = sonuc.slice(onceki.son, isaret.bas)
      if (/[.!?\n]/.test(ara) && !/^[\s.!?,]*$/.test(ara)) continue
      let n = k + 1
      while (n < birimler.length && birimler[n]!.tur === 'dolgu') n++
      const sonraki = birimler[n]
      if (!sonraki) {
        if (isaret.aciklamaMi) silme = { bas: isaret.bas, son: sonuc.length }
        if (silme) break
        continue
      }
      if (sonraki.tur === 'ders' && onceki.tur === 'ders') {
        // "…, pardon fizik değil biyoloji 5 doğru": öndeki işaret bu ders düzeltmesinindir;
        // geride kalırsa önceki dersin ("coğrafya 4 doğru") söyleyişini geri aldırıyordu.
        let o = p - 1
        while (o >= 0 && birimler[o]!.tur === 'dolgu') o--
        const ondekiIsaret = birimler[o]
        // Öndeki ders düzeltilen adla aynıysa ("fizik 24 soru yok yok fizik değil kimya") işaret
        // o söyleyişi geri alır; olduğu gibi bırakılır.
        const isaretOncesiDers = birimler.slice(0, Math.max(o, 0)).reverse().find((b) => b.tur === 'ders')
        const ayniAdGeriAlinir =
          isaretOncesiDers !== undefined &&
          ayniDersMi(dersKoku(golge.slice(isaretOncesiDers.bas, isaretOncesiDers.son)), dersKoku(golge.slice(onceki.bas, onceki.son)))
        const isaretinki =
          ondekiIsaret?.tur === 'isaret' && !ondekiIsaret.degilMi && !ayniAdGeriAlinir && /^[\s,]*$/.test(sonuc.slice(ondekiIsaret.son, onceki.bas))
        silme = { bas: isaretinki ? ondekiIsaret.bas : onceki.bas, son: sonraki.bas }
        break
      }
      // "fel 15/12 değil fel 12/3": değil'den sonra aynı ders yeniden söylenmişse
      // önceki dersin bütün söylenişi düzeltilir.
      if (sonraki.tur === 'ders' && onceki.tur === 'sayi' && isaret.degilMi) {
        const oncekiDers = birimler.slice(0, p).reverse().find((b) => b.tur === 'ders')
        if (oncekiDers && golge.slice(oncekiDers.bas, oncekiDers.son) === golge.slice(sonraki.bas, sonraki.son)) {
          silme = { bas: oncekiDers.bas, son: sonraki.bas }
          break
        }
      }
      // "geometri 20. yok ya, geometri 26 soru", "felsefe 15 soru özür dilerim din 15 soru",
      // "fizik 24 soru 6 yanlış yok yok kimya 24 soru": sayıdan hemen sonraki işaretin ardından
      // yeni bir ders sayıyla söyleniyorsa önceki dersin bütün söyleyişi geri alınmıştır. Tek
      // "yok" ya da "değil" yalnız aynı ders yeniden söylenince böyle okunur; başka derse geçen
      // tek "yok" ("5 yanlış yok kimya …") ya da "değil" belirsizdir, dokunulmaz.
      if (sonraki.tur === 'ders' && onceki.tur === 'sayi' && !isaret.sonucZorunlu) {
        const dersIndeks = birimler.slice(0, p).map((b) => b.tur).lastIndexOf('ders')
        const oncekiDers = birimler[dersIndeks]
        const yeniSayiVar = (() => {
          for (let g = n + 1; g < birimler.length; g++) {
            if (birimler[g]!.tur === 'sayi') return true
            if (birimler[g]!.tur === 'ders' || birimler[g]!.tur === 'isaret') return false
          }
          return false
        })()
        // "…18 yanlış söyledim, felsefeden de 20 soru": "de/da" ile gelen ders eklemedir, düzeltme değil.
        const eklemeMi = /^\s+(?:de|da)(?![a-z0-9])/.test(golge.slice(sonraki.son))
        if (eklemeMi && isaret.aciklamaMi) {
          // Önceki söyleyiş kalır; "yanlış söyledim" yalnız açıklamadır, "18 yanlış" diye okunmaz.
          silme = { bas: isaret.bas, son: isaret.son }
          break
        }
        if (oncekiDers && yeniSayiVar && !eklemeMi && !/[.!?\n]/.test(sonuc.slice(oncekiDers.son, onceki.bas))) {
          const ayniDers = dersKoku(golge.slice(oncekiDers.bas, oncekiDers.son)) === dersKoku(golge.slice(sonraki.bas, sonraki.son))
          const guclu = !isaret.degilMi && golge.slice(isaret.bas, isaret.son) !== 'yok'
          if (ayniDers ? !isaret.degilMi : guclu) {
            silme = { bas: oncekiDers.bas, son: sonraki.bas }
            break
          }
        }
      }
      if (sonraki.tur !== 'sayi') continue
      const sonucEtiketi = (e: string | null) => e === 'dogru' || e === 'yanlis' || e === 'bos'
      if (isaret.sonucZorunlu && (onceki.tur !== 'sayi' || !sonucEtiketi(onceki.etiket) || !sonucEtiketi(sonraki.etiket))) continue
      // "30 34 doğru 6 yanlış değil 30 24 doğru 6 yanlış": değil'in ardında aynı etiket
      // dizilişiyle birden çok sayı yeniden söylenmişse düzelen tek sayı değil bütün dizidir.
      if (isaret.degilMi && onceki.tur === 'sayi') {
        const yeniDizi = ardisikSayilar(birimler, n, 1)
        const eskiDizi = ardisikSayilar(birimler, p, -1).slice(0, yeniDizi.length).reverse()
        if (yeniDizi.length >= 2 && eskiDizi.length === yeniDizi.length && eskiDizi.every((b, i) => b.etiket === yeniDizi[i]!.etiket)) {
          silme = { bas: eskiDizi[0]!.bas, son: sonraki.bas }
          break
        }
        // "35 doğru 3 yanlış değil 34 doğru 4 yanlış 2 boş": yeni dizi eskinin aynı etiketli
        // devamıdır (boş eklenmiş); düzelen yine bütün eski dizidir. Eski dizi yalnız sonuç
        // etiketli sayılardır: "mat 40 soru 34 doğru 6 yanlış değil 32 doğru 5 yanlış 3 boş"te
        // önceki "40 soru" toplamdır, düzeltilmez.
        const eskiSonuclar: SayiBirimi[] = []
        for (const b of ardisikSayilar(birimler, p, -1)) {
          if (!sonucEtiketi(b.etiket)) break
          eskiSonuclar.push(b)
        }
        const eskiTam = eskiSonuclar.reverse()
        if (
          eskiTam.length >= 2 &&
          yeniDizi.length > eskiTam.length &&
          eskiTam.every((b, i) => b.etiket !== null && b.etiket === yeniDizi[i]!.etiket) &&
          yeniDizi.slice(eskiTam.length).every((b) => b.etiket !== null && !eskiTam.some((e) => e.etiket === b.etiket))
        ) {
          silme = { bas: eskiTam[0]!.bas, son: sonraki.bas }
          break
        }
      }
      // "14 doğru 4 yanlış dedim ama aslında 16 doğru 2 yanlış", "… pardon 34 doğru 4 yanlış":
      // değil dışındaki işarette de, iki yanda aynı sonuç etiketi dizilişiyle (hepsi etiketli)
      // en az iki sayı varsa düzelen bütün dizidir.
      if (!isaret.degilMi && onceki.tur === 'sayi') {
        const yeniDizi = ardisikSayilar(birimler, n, 1)
        const eskiDizi = ardisikSayilar(birimler, p, -1).reverse()
        if (
          yeniDizi.length >= 2 &&
          eskiDizi.length === yeniDizi.length &&
          eskiDizi.every((b, i) => sonucEtiketi(b.etiket) && b.etiket === yeniDizi[i]!.etiket)
        ) {
          silme = { bas: eskiDizi[0]!.bas, son: sonraki.bas }
          break
        }
      }
      const uyumluEtiket = isaret.esitEtiketZorunlu
        ? onceki.tur === 'sayi' &&
          (onceki.etiket === null || onceki.etiket === 'soru'
            ? sonraki.etiket === null || sonraki.etiket === 'soru'
            : onceki.etiket === sonraki.etiket)
        : onceki.tur === 'sayi' &&
          (onceki.etiket === null ||
            sonraki.etiket === null ||
            onceki.etiket === sonraki.etiket ||
            isaret.degilMi ||
            // "5 yanlış pardon 5 boş": aynı sayının etiketi düzeltilmiştir.
            (onceki.deger === sonraki.deger && sonucEtiketi(onceki.etiket) && sonucEtiketi(sonraki.etiket)))
      if (uyumluEtiket) {
        // "7 yanlış yok yanlış 7 değil 4", "5 yanlış pardon 3": etiketsiz yeni sayı eskinin
        // etiketini devralır; etiket silinince "4" çıplak kalıp sonraki derse ya da toplama
        // kayıyordu (19. tur, sessiz yanlış veri).
        if (onceki.tur === 'sayi' && sonucEtiketi(onceki.etiket) && sonraki.etiket === null) {
          etiketEki = { yer: sonraki.son, etiket: ETIKET_SOZU[onceki.etiket!]! }
        }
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
    const ekler = etiketEki ? [{ bas: etiketEki.yer, son: etiketEki.yer, yeni: ` ${etiketEki.etiket}` }] : []
    sonuc = degisimleriUygula(sonuc, [{ ...silme, yeni: '' }, ...ekler])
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
    // Çoğul etiket ("doğrular 31 12 10 11 yanlışlar 5 …") sayının etiketi değil, sonraki
    // listenin başlığıdır; 10 yarım kalmış sayı sayılıp siliniyordu (20. tur).
    if (/^\d+\s*'?\s*(?:dogru|yanlis|bos)l[ae]r/.test(golge.slice(b.bas))) continue
    // Dikte duraksamayı nokta yazabilir: "20. 24 doğru".
    if (!/^[ \t,.]*$/.test(metin.slice(a.son, b.bas))) continue
    const n = Number(a.deger)
    const m = Number(/^\d+/.exec(b.deger)![0])
    if (n % 10 === 0 && m - n >= 0 && m - n <= 9) silinecek.push({ bas: a.bas, son: b.bas, yeni: '' })
  }
  return degisimleriUygula(metin, silinecek)
}

// --- 7. Tuzak sayılar: sayı gibi görünen ama soru/sonuç olmayan ifadeler ---

/**
 * Yayın adındaki sayı ("345", "3D", "7 iklim", "1001"), saat, tarih, sıra numarası
 * ("12. föy", "2. deneme"), sıralama ("50 bin"), hedef ve geçmiş sayı ("geçen
 * sefer 62ydi") soru adedi ya da sonuç değildir. Önişleme bu aralıklara kısaltma
 * açmaz ("3D" → "3 doğru" olmaz); çözücü de aynı aralıkları boşlukla maskeler.
 * Hem gölgede (yazıyla sayı) hem çözücünün sadeleşmiş metninde (rakam) çalışır.
 */
// `yorum`: öğrencinin durumu anlattığı sayı ("son 10 soruya yetişemedim"); adet değildir.
export type TuzakTuru = 'yayin' | 'saat' | 'tarih' | 'sira' | 'siralama' | 'hedef' | 'gecmis' | 'ondalik' | 'puan' | 'yuzdelik' | 'yorum'
export type TuzakAraligi = { bas: number; son: number; tur: TuzakTuru; anlasilmayanMi: boolean }

/** Herkesçe bilinen yayın adları; ardından ders/sınav/yayın sözü gelince ad sayılır ("karekök fizik"). */
const YAYIN_ADLARI = [
  'karekok', 'bilgi sarmal', 'bilgisarmal', 'apotemi', 'palme', 'tonguc', 'orijinal', 'endemik', 'acil',
  'hiz ve renk', 'okyanus', 'ozdebir', 'limit', 'aydin', 'miray', 'supara', 'yayin denizi', 'benim hocam',
  'kafa dengi', 'fdd', 'esen', 'cap', 'yediiklim', 'eis',
]
const SORU_ADLARI_DESENI = [...new Set([...DERS_ADLARI, ...SESLI_KONU_ADLARI.map((a) => a.ad)])]
  .sort((a, b) => b.length - a.length)
  .map((ad) => kacisla(ad).replace(/ /g, '\\s+'))
  .join('|')
const SORU_ADI_SOZU = new RegExp(`^(?:${SORU_ADLARI_DESENI})\\w*$`)
const DERS_ADI_SOZU = new RegExp(`^(?:${DERS_ADLARI.map(kacisla).join('|')})$`)
/** Yayın adından sonra gelince onu kesin ad yapan sözler. */
// `tg` Türkiye geneli kısaltmasıdır ("3D TG-5", 13. tur).
const YAYIN_GUCLU_ARDI = '(?:yayin\\w*|deneme\\w*|turkiye\\s+genel\\w*|tg(?![a-z])|soru\\s+banka\\w*|fasikul\\w*|kitab\\w*|kitap\\w*|foy\\w*)'
const YAYIN_ZAYIF_ARDI = `(?:tyt|ayt|ydt|${SORU_ADLARI_DESENI})\\w*`
/** Deneme adındaki sınav ve alan adı: "tyt", "ayt sayısal", "ayt eşit ağırlık". */
const DENEME_SINAV_ADI = '(?:tyt|ayt|ydt|yds)\\w*(?:\\s+(?:sayisal|sozel|esit|agirlik|ea|dil|ingilizce)\\w*){0,2}'
const YAYIN_EKI = "(?:'?(?:nin|un|in|ten|den|tan|dan|i|u|e|a|te|de|ta|da|le|la|ler\\w*|lar\\w*)|\\s+(?:ten|den|tan|dan)(?![a-z0-9]))?"
const AYLAR = 'ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik'
/** Sıra numarası alan sözler; "N. soru" sonuç taşıyabildiği için çözücüde ayrıca ele alınır. */
const SIRA_ADLARI = '(?:sayfa|test|fasikul|foy|kitap|kitab|gun|deneme|sinif|unite|konu|bolum|hafta|sinav|kitapcik|cilt|kisim|set|ders|tur|kamp|yazili|donem|odev|quiz|etut)\\w*'
const SIRA_SOZLERI = 'birinci|ikinci|ucuncu|dorduncu|besinci|altinci|yedinci|sekizinci|dokuzuncu|onuncu|yirminci|otuzuncu'
const KUCUK_SAYI_SOZLERI = SAYI_SOZLERI.slice(1, 13).join('|')

/** Tuzak sayı aralıklarını konum sırasıyla döndürür; çakışanlar ayrı tutulur. */
// Desenler ders adı listesini içerdiğinden büyüktür; her çağrıda yeniden derlemek
// çözücüyü yavaşlatıyordu.
const DESEN_ONBELLEGI = new Map<string, RegExp>()
function derle(kaynak: string, bayrak = ''): RegExp {
  const anahtar = `${bayrak}/${kaynak}`
  let desen = DESEN_ONBELLEGI.get(anahtar)
  if (!desen) {
    desen = new RegExp(kaynak, bayrak)
    DESEN_ONBELLEGI.set(anahtar, desen)
  }
  desen.lastIndex = 0
  return desen
}

export function tuzakSayiAraliklari(golge: string): TuzakAraligi[] {
  const araliklar: TuzakAraligi[] = []
  const ekle = (desen: string, tur: TuzakTuru, kosul?: (es: RegExpExecArray) => boolean, anlasilmayanMi = false) => {
    for (const es of golge.matchAll(derle(desen, 'g'))) {
      const e = es as RegExpExecArray
      if (kosul && !kosul(e)) continue
      araliklar.push({ bas: e.index, son: e.index + e[0].length, tur, anlasilmayanMi })
    }
  }
  // Önceki söz ders adı ya da sayıysa ("türkçe 3d 5y", "coğrafya 3 4 5") sayı sonuçtur.
  const oncesiSonucBaglamiMi = (bas: number) => {
    const once = /([a-z0-9']+)[\s,:]*$/.exec(golge.slice(0, bas))?.[1] ?? ''
    // Ekli sayı ("akşam 9da") saat/yerdir, "10 aralık 2026 tarihinde" tarihtir; ikisi de sonuç bağlamı değildir.
    if (/^\d+'?[a-z]+$/.test(once) || /^tarih(?:inde|li|li[a-z]+)$/.test(once)) return false
    return /^\d/.test(once) || SORU_ADI_SOZU.test(once) || SAYI_SOZLERI.includes(once)
  }
  const ardi = (es: RegExpExecArray, desen: string) => derle(`^\\s+${desen}`).test(golge.slice(es.index + es[0].length))

  // Yayın adları. "345" tek başına sayı olarak neredeyse hiç söylenmez; ardından
  // soru/sonuç sözü gelmedikçe addır ("345 soru bankası" yine ad).
  ekle(`${SOL}345${YAYIN_EKI}${SAG}`, 'yayin', (es) => !ardi(es, `(?:tane|soru(?!\\s+banka)|dogru|yanlis|bos|net|[dyb]${SAG})`))
  ekle(`${SOL}(?:3\\s+4\\s+5|uc\\s+dort\\s+bes)${YAYIN_EKI}${SAG}`, 'yayin', (es) =>
    !oncesiSonucBaglamiMi(es.index) && (/[a-z]$/.test(es[0]) || ardi(es, `(?:${YAYIN_GUCLU_ARDI}|${YAYIN_ZAYIF_ARDI})`)),
  )
  ekle(`${SOL}3\\s*d${YAYIN_EKI}${SAG}`, 'yayin', (es) => {
    if (/[0-9][/-]\s*$/.test(golge.slice(0, es.index))) return false
    if (/^3\s*din$/i.test(es[0])) return false
    const ardiMetin = golge.slice(es.index + es[0].length)
    const ciplak3D = /^3d(?:'|$)/i.test(es[0])
    return (
      ardi(es, YAYIN_GUCLU_ARDI) ||
      // "3Dden 30 soru", "3D'den 40 soru": ayrılma/tamlayan ekli 3D sonuç olamaz ("3 doğrudan"
      // denmez), yayın adıdır; ardından soru adedi gelir (18. tur).
      (/^3\s*d'?(?:den|dan|ten|tan|nin|in)$/i.test(es[0]) && !oncesiSonucBaglamiMi(es.index) && ardi(es, `\\d+\\s+(?:soru|tane)`)) ||
      // "ydt 3D 6. deneme": ardından sıra sayılı deneme/fasikül gelen 3D yayındır.
      ardi(es, `\\d+\\s*(?:\\.|'?\\s*(?:inci|nci|uncu|ncu))\\s*${YAYIN_GUCLU_ARDI}`) ||
      // "3D 4. tyt denemesine", "3D 3. ayt eşit ağırlık denemesinde": sıra sayısı ile deneme
      // arasında sınav (ve alan) adı da olabilir (15. tur).
      ardi(es, `\\d+\\s*(?:\\.|'?\\s*(?:inci|nci|uncu|ncu))\\s*${DENEME_SINAV_ADI}\\s+deneme\\w*`) ||
      (ciplak3D &&
        (/^\s*:\s*\d/.test(ardiMetin) ||
          /^\s*:?\s*\d+\s*(?:d(?:ogru)?|dogr|dg)(?![a-z0-9])/.test(ardiMetin))) ||
      (!oncesiSonucBaglamiMi(es.index) && ardi(es, YAYIN_ZAYIF_ARDI) && !ardi(es, `${YAYIN_ZAYIF_ARDI}\\s*:?\\s*\\d+\\s*(?:[dyb]${SAG}|dogru|yanlis)`))
    )
  })
  ekle(`${SOL}(?:7|yedi)\\s*iklim\\w*`, 'yayin')
  ekle(`${SOL}(?:1001|bin\\s+bir)(?:\\s+soru\\w*)?${SAG}`, 'yayin')
  ekle(`${SOL}(?:${YAYIN_ADLARI.map((a) => a.replace(/ /g, '\\s+')).join('|')})${YAYIN_EKI}${SAG}`, 'yayin', (es) =>
    ardi(es, `(?:${YAYIN_GUCLU_ARDI}|${YAYIN_ZAYIF_ARDI})`),
  )
  // "eis 12 mat", "acil 11 kimya": yayın adının ardındaki 9–12 sınıftır, soru adedi değil.
  ekle(`${SOL}(?:${YAYIN_ADLARI.map((a) => a.replace(/ /g, '\\s+')).join('|')})\\s+(?:9|10|11|12)(?:\\s*(?:\\.|'?\\s*(?:inci|nci|uncu|ncu)))?(?=\\s+(?:${YAYIN_GUCLU_ARDI}|${YAYIN_ZAYIF_ARDI}))`, 'yayin')
  // "X yayınları": ders adı değilse önceki söz yayının adıdır ("limit yayınlarından").
  ekle(`${SOL}([a-z0-9]+)\\s+yayin\\w*`, 'yayin', (es) => !DERS_ADI_SOZU.test(es[1]!))

  // Saat ve tarih.
  const saatMi = (deger: string) => Number(deger) <= 24
  // "2 saat 11. sınıf": önce sayı gelen "saat" süredir, ardındaki sayı saat değil.
  ekle(`${SOL}(?<!\\d\\s*)saat\\s+(?:\\d{1,2}|${KUCUK_SAYI_SOZLERI})(?!\\s*\\.\\s*[a-z])(?:\\s*[:.]\\s*\\d{2})?(?:'?[a-z]+|\\s+(?:gibi|civari|sularinda|oldu|kadar|de|da|te|ta))?${SAG}`, 'saat')
  ekle(`${SOL}\\d{1,2}:[0-5]\\d${SAG}`, 'saat', (es) => {
    const ardiMetin = golge.slice(es.index + es[0].length)
    return !oncesiSonucBaglamiMi(es.index) && !/^\s*[/-]\s*\d|^\s*(?:dogru|yanlis|bos|[dyb](?![a-z0-9]))/.test(ardiMetin)
  })
  // Hâl eki almış "12:45te", "10:15'ten": sonuç sayısı ek almaz, bu kesin saattir.
  ekle(`${SOL}(\\d{1,2}):[0-5]\\d'?(?:d[ae]n?|t[ae]n?|y?[ae]|deki|teki)${SAG}`, 'saat', (es) => saatMi(es[1]!))
  ekle(`${SOL}(?:sabah|aksam|gece|ogle\\w*|ikindi)\\s+(?:saat\\s+)?(\\d{1,2})(?:\\s*'?\\s*(?:de|da|te|ta|den|dan|ten|tan|e|a|ye|ya)|\\s+(?:gibi|civari|sularinda|oldu|kadar))${SAG}`, 'saat', (es) => saatMi(es[1]!))
  ekle(`${SOL}(\\d{1,2})\\s*'?\\s*(?:den|dan|ten|tan)\\s+(?:beri|itibaren)${SAG}`, 'saat', (es) => saatMi(es[1]!))
  ekle(`${SOL}(\\d{1,2})\\s*'?\\s*(?:den|dan|ten|tan)\\s+(\\d{1,2})\\s*'?\\s*(?:e|a|ye|ya)\\s+kadar${SAG}`, 'saat', (es) => saatMi(es[1]!) && saatMi(es[2]!))
  ekle(`${SOL}(\\d{1,2})\\s*'?\\s*(?:e|a|ye|ya)\\s+kadar${SAG}`, 'saat', (es) => saatMi(es[1]!))
  ekle(`${SOL}(\\d{1,2})\\s*'?\\s*(?:de|da|te|ta)\\s+(?:basla|otur|kalk|uyu|yat|uyan)\\w*`, 'saat', (es) => saatMi(es[1]!))
  // "2de biyolojiye geçtim": ders adı arada kalabilir; yalnız saat maskelenir, ad yerinde kalır.
  ekle(`${SOL}(\\d{1,2})\\s*'?\\s*(?:de|da|te|ta)(?=\\s+(?:[a-z]+\\s+)?(?:basla|otur|kalk|uyan|gec(?:ti|tik|mis)|ara\\s+ver)\\w*)`, 'saat', (es) =>
    saatMi(es[1]!) && !oncesiSonucBaglamiMi(es.index),
  )
  // Dakikalı saat: "8.30 da oturdum", "10.30 a kadar", "sabah 8.30", "09:00-10:30". Hâl eki,
  // "kadar" ya da önde saat sözü olmayan "31.25" ondalıktır (aşağıda sorulur).
  ekle(`${SOL}(\\d{1,2})[.:][0-5]\\d\\s*'?\\s*(?:da|de|ta|te|dan|den|tan|ten|a|e|ya|ye)${SAG}(?:\\s+(?:kadar|gibi|civari))?`, 'saat', (es) =>
    saatMi(es[1]!) && !oncesiSonucBaglamiMi(es.index),
  )
  ekle(`${SOL}(?:sabah|aksam|gece|ogle\\w*|ikindi|saat)\\s+(\\d{1,2})[.:][0-5]\\d${SAG}`, 'saat', (es) => saatMi(es[1]!))
  ekle(`${SOL}(\\d{1,2})[.:][0-5]\\d\\s*[-–]\\s*(\\d{1,2})[.:][0-5]\\d${SAG}`, 'saat', (es) => saatMi(es[1]!) && saatMi(es[2]!))
  // "7 buçukta başladım", "9 buçuğa kadar": saat. "1 buçuk saat" süredir (çözücü sorar).
  ekle(`${SOL}(\\d{1,2})\\s+bucu(?:kta|ktan|ga)${SAG}`, 'saat', (es) => saatMi(es[1]!))
  // Saat aralığı: "akşam 6 ile 9 arası", "10-12 mat 50 soru / 13-15 fizik". Ardından
  // soru/sonuç gelen aralık ("30 ile 40 arası soru", "8 10 arası yanlış") miktardır, dokunulmaz.
  ekle(`${SOL}(\\d{1,2})\\s+(?:ile|ve)\\s+(\\d{1,2})\\s+aras\\w*${SAG}(?!\\s+(?:soru|tane|test|dogru|yanlis|bos)\\w*)`, 'saat', (es) =>
    saatMi(es[1]!) && saatMi(es[2]!) && Number(es[1]) < Number(es[2]),
  )
  ekle(`${SOL}(\\d{1,2})\\s*[-–]\\s*(\\d{1,2})(?=\\s+(?:${SORU_ADLARI_DESENI})\\w*${SAG})`, 'saat', (es) => {
    const [n, m] = [Number(es[1]), Number(es[2])]
    if (!(saatMi(es[1]!) && saatMi(es[2]!) && n < m && m - n <= 6)) return false
    // Yalnız satır/ayraç başında ya da saat sözünden sonra: "fizik 20-4 kimya"daki 20-4 sonuçtur.
    return /(?:^|[/,;.\n]\s*|(?:sabah|aksam|gece|ogle\w*|ikindi|saat)\s+)$/.test(golge.slice(0, es.index))
  })
  // Noktalı saat ancak hâl eki ve başlama/bitme yüklemiyle saattir ("12.55te bitti");
  // ondalık net ek almaz ve ardından böyle bir yüklem gelmez.
  ekle(`${SOL}(\\d{1,2})\\.[0-5]\\d'?(?:d[ae]|t[ae])\\s+(?:basla|bit|kalk|cik|gir|otur|teslim|ver|tamamla)\\w*`, 'saat', (es) => saatMi(es[1]!))
  ekle(`${SOL}\\d{1,2}\\s+(?:${AYLAR})\\w*${SAG}`, 'tarih')
  ekle(`${SOL}\\d{1,2}\\s*([./])\\s*\\d{1,2}\\s*\\1\\s*(?:19|20)\\d{2}${SAG}`, 'tarih')
  // Tarihten hemen sonraki "tarihinde/tarihli" ders adı değildir: "14 kasım 2026 tarihinde".
  ekle(`(?<=(?:(?:${AYLAR})[a-z]*|(?:19|20)\\d{2}|\\d{1,2}\\s*[./]\\s*\\d{1,2})\\s+)tarih(?:inde\\w*|li\\w*|te\\w*|ine|inden|i\\s+itibar\\w*)${SAG}`, 'tarih')
  // Duygu sözü sayı değildir: "moralim sıfır", "motivasyonum 0".
  ekle(`${SOL}(?:moral|motivasyon|enerji|keyf|heves|umud|umut)[a-z]*\\s+(?:(?:de|da|resmen|tam)\\s+)?0${SAG}`, 'sira')
  // Sıklık sayısı adet değildir: "matematiğe iki kez oturdum", "ikişer kez döndüm". Ardından
  // sayı gelen "2 kere 15 soru" çarpım olabilir; dokunulmaz (sayılar olduğu gibi okunur).
  ekle(`${SOL}\\d+(?:\\s*'?\\s*(?:ser|sar|er|ar))?\\s+(?:kez|kere|defa)${SAG}(?!\\s+\\d)`, 'sira')
  // Yıl ("2026 YKS", "2026 baskısı"): soru adedi olamayacak kadar büyük, sorulmaz da.
  ekle(`${SOL}(?:19|20)\\d{2}(?:'?[a-z]+)?${SAG}(?!\\s+(?:tane|soru|dogru|yanlis|bos|net)${SAG})`, 'tarih')

  // Öğrencinin sınıfı ("12. sınıf çok yorucu geçti", "on birinci sınıfım") bir durum sözüdür:
  // kayıt dışıdır ama "345'i bitirdim" gibi kaç soru çözüldüğünü sordurmaz (20. tur; önce
  // verisiz sohbet mesajı bütünüyle soruluyordu). Okunuşu: 9–12 ya da dokuzuncu…on ikinci.
  const SINIF_SEVIYESI = `(?:(?:9|10|11|12)\\s*(?:\\.|'?\\s*(?:uncu|ncu|inci|nci|unci))|dokuzuncu|onuncu|(?:on|10)\\s+(?:birinci|ikinci))\\s*(?=sinif\\w*${SAG})`
  ekle(`${SOL}${SINIF_SEVIYESI}`, 'yorum')
  const sinifSeviyesiMi = (es: RegExpExecArray) => derle(`^${SINIF_SEVIYESI}`).test(golge.slice(es.index))
  // Sıra numarası: "12. föy", "2. deneme", "10 numaralı test".
  ekle(`${SOL}\\d+\\s*(?:\\.|'?\\s*(?:inci|nci|unci|uncu|ncu))\\s*(?=${SIRA_ADLARI})`, 'sira', (es) => !sinifSeviyesiMi(es))
  // Sıra sözünün önündeki sayı yalnız onluk olabilir ("on birinci" = 11.); "32 4 ikinci
  // test"teki 4 önceki dersin yanlış sayısıdır, sıra numarasına katılmaz.
  ekle(`${SOL}(?:(?:\\d*0|${KUCUK_SAYI_SOZLERI})\\s+)?(?:${SIRA_SOZLERI})\\s+(?=${SIRA_ADLARI})`, 'sira', (es) => !sinifSeviyesiMi(es))
  ekle(`${SOL}\\d+\\s+numara\\w*`, 'sira')
  // "föy 5ten", "fasikül 3 te": numara addan sonra söylenmiş; ardından soru/sonuç gelirse adettir.
  ekle(`${SOL}(?:foy|fasikul)u?\\s+\\d+(?:\\s*'?\\s*(?:ten|den|tan|dan|te|de|ta|da|i|u|e|a))?${SAG}(?!\\s+(?:tane|soru|test|dogru|yanlis|bos|net)\\w*)`, 'sira')
  // Sınav adından önceki sıra sayısı denemenin numarasıdır: "limit 2. ayt denemesi",
  // "töder 6. tyt denemesinde"; önündeki yayın adı ("limit", "bilgi sarmal") konu adı sayılmaz.
  const DENEME_ADI_ARDI = `(?:tyt|ayt|ydt|yds)\\w*(?:\\s+(?:sayisal|sozel|esit|agirlik|ea|dil|ingilizce)\\w*){0,2}\\s+deneme\\w*${SAG}`
  ekle(`${SOL}\\d+\\s*(?:\\.|'?\\s*(?:inci|nci|unci|uncu|ncu))\\s+(?=${DENEME_ADI_ARDI})`, 'sira')
  ekle(`${SOL}(?:${YAYIN_ADLARI.map((a) => a.replace(/ /g, '\\s+')).join('|')})(?=\\s+\\d+\\s*(?:\\.|'?\\s*(?:inci|nci|unci|uncu|ncu))\\s+(?:${DENEME_ADI_ARDI}|deneme\\w*${SAG}))`, 'yayin')
  // Türkiye geneli deneme kodu: "özdebir tg-9", "TG 11".
  ekle(`${SOL}tg\\s*-?\\s*\\d+${SAG}`, 'sira')
  // Sınav adından sonra "deneme"den önce gelen sayı denemenin numarasıdır ("limit ydt 3 deneme 58 12").
  ekle(`(?<=${SOL}(?:tyt|ayt|ydt|yds)\\s+)\\d+(?=\\s+deneme\\w*${SAG})`, 'sira')
  // Sayfa numarası: "sayfa 45 46 47", "sayfa 23teki" (ardından soru/sonuç sözü gelen sayı alınmaz).
  ekle(`${SOL}\\d+\\s*[-–]\\s*\\d+\\s+aras\\w*(?!\\s+(?:dogru|yanlis|bos)\\w*${SAG})`, 'sira')
  ekle(`${SOL}sayfa\\w*\\s+\\d+\\s+(?:ile|ve)\\s+\\d+\\s+aras\\w*${SAG}`, 'sira')
  ekle(`${SOL}sayfa\\w*(?:\\s+\\d+(?:\\s*[-–]\\s*\\d+)?(?:'?[a-z]+)?${SAG}(?!\\s+(?:tane|soru|test|dogru|yanlis|bos|net)|\\s+[dyb]${SAG}))+`, 'sira')
  // Yaş ve okul sınavı adedi soru sayısı değildir.
  ekle(`${SOL}\\d+\\s+yas(?:i|inda\\w*|in\\w*|im\\w*)?${SAG}`, 'sira')
  // "fen 12-4 sınav 165 dakika sürdü": ayraçlı sonucun ikinci sayısı sınav adedi değildir (15. tur).
  ekle(`${SOL}(?<![0-9]\\s*[-/]\\s*)\\d+\\s+(?:sinav|yazili)\\w*${SAG}(?!\\s+(?:tane|soru|dogru|yanlis|bos|net)${SAG})`, 'sira')

  // Sıralama, puan, hedef ve geçmiş kıyas.
  ekle(`${SOL}(?:siralama\\w*\\s+(?:(?:da|de|ise|olarak|tahmin\\w*)\\s+)?)?\\d+(?:[.,]\\d+)?\\s*(?:bin|1000|k)${SAG}`, 'siralama')
  ekle(`${SOL}siralama\\w*(?:\\s*[:=])?\\s+\\d+(?:[.,]\\d+)?(?:\\s*\\/\\s*\\d+)?${SAG}`, 'siralama')
  // "TG-11 puanım 425,5": ardından sayı gelen "N puanım"daki N puan değildir; eşleşme "puanım 425,5"i yutmasın (16. tur).
  ekle(`${SOL}(?:puan\\w*(?:\\s*[:=]|\\s+(?:da|de|ise|olarak|tahmini|yaklasik|en\\s+az))?\\s+\\d+(?:[.,]\\d+)?(?:\\s+puan\\w*)?|\\d+(?:[.,]\\d+)?\\s+puan\\w*(?!\\s*[:=]?\\s*\\d))${SAG}`, 'puan')
  ekle(`${SOL}binde\\s+\\d+(?:[.,]\\d+)?(?:\\s*'?\\s*(?:e|a|de|da|te|ta|den|dan|l[iu]k\\w*))?${SAG}`, 'yuzdelik')
  ekle(
    `(?:%|${SOL}yuzde)\\s*\\d+(?:[.,]\\d+)?(?:\\s*'?\\s*(?:e|a|ye|ya|de|da|te|ta|den|dan|l[iu]k\\w*))?${SAG}`,
    'yuzdelik',
    (es) => {
      const ardiMetin = golge.slice(es.index + es[0].length)
      if (/^\s*(?:'?(?:s?[iu]|n[iu])?\s+)?(?:tane\w*\s+|soru\w*\s+)?(?:d[ea]\s+)?(?:dogru|yanlis|bos|[dyb](?![a-z0-9]))/.test(ardiMetin)) {
        return false
      }
      return /[.,]\d|(?:'?(?:e|a|ye|ya|l[iu]k)\b)|\s+(?:dilim\w*|gir\w*|sirala\w*)/.test(es[0] + ardiMetin)
    },
  )
  // "yarın 65 net yapacağım", "70 net yapsam yeter mi", "70 net hedefliyorum": gelecek ya da
  // varsayım kipindeki net hedeftir, bugünün sonucu değil. Araya en çok bir söz girer; o söz
  // geçmiş zamanlı fiil olamaz ("30 net yaptım sonra bakacağım" bugünündür) (18. tur).
  ekle(
    `${SOL}\\d+(?:[.,]\\d+)?\\s*'?\\s*net\\w*(?:\\s+(?![a-z]+(?:d[iu]m|t[iu]m|d[iu]k|t[iu]k|d[iu]|t[iu])${SAG})[a-z]+)?\\s+(?:[a-z]+(?:[ae]c[ae]k|[ae]c[ae]g|[ae]c[ae]m|[iu]c[ae]m|s[ae]m|s[ae]ydi)[a-z]*|hedefl[a-z]*)${SAG}`,
    'hedef',
  )
  // "neti doğru hesapladın mı", "doğru almış mısın": fiilden önceki "doğru" zarftır, sonuç etiketi
  // değil; önünde sayı varsa ("30 doğru aldım") etikettir (18. tur).
  ekle(`${SOL}dogru(?=\\s+(?:hesapla|al|yaz|kaydet|anla|duy|ekle|isle|oku)[a-z]*(?:d[iu]n|m[iu]s|iyor|abil|r\\s+m[iu])[a-z]*${SAG})`, 'yorum', (es) =>
    !/(?:\d|hepsi\w*|tamami\w*|full)\s*$/.test(golge.slice(0, es.index)),
  )
  ekle(`${SOL}hedef\\w*\\s+(?:(?:bugun|gunluk|olarak)\\s+)?\\d+(?:'?[a-z]+)?(?:\\s+(?:soru|tane|net)[a-z]*)?`, 'hedef')
  // Geçmişteki sayı bugünün kaydı değildir: "geçen sefer 62ydi", "geçen hafta 300 soru", "dün 34 tü", "rekorum 120 soruydu".
  // Ondalık geçmiş net bütün alınır ("geçen deneme 62,5 netti"; yalnız 62 maskelenince ",5 netti"
  // toplam net 5 oluyordu); sınav adı da geçmiş çerçevesidir ("geçen ydt 62,5 netti") (19. tur).
  ekle(`${SOL}gecen\\s+(?:sefer\\w*|hafta\\w*|ay|ayki|sene\\w*|yil\\w*|gun\\w*|deneme\\w*|(?:tyt|ayt|ydt)\\w*)\\s+\\d+(?:[.,]\\d+)?(?:'?[a-z]+)?(?:\\s+(?:y?d[iu]|net\\w*|soru\\w*|tane))?${SAG}`, 'gecmis')
  ekle(`${SOL}(?:dun(?:ku)?|evvelsi\\s+gun|onceki\\s+(?:gun|sefer))\\s+(?:[a-z]+\\s+){0,2}\\d+(?:\\s*'?(?:y?[dt][iu]|idi)(?:\\s+(?:soru\\w*|tane|net\\w*))?|\\s+(?:soru|tane|net)(?:y?[dt][iu]|idi))${SAG}`, 'gecmis')
  // "dün 8 yanlıştı", "dün 7 yanlış yapmıştım", "dün fizikte 3 boştu": dünkü sonuç geçmiş kipte.
  ekle(`${SOL}(?:dun(?:ku)?|evvelsi\\s+gun|onceki\\s+(?:gun|sefer))\\s+(?:[a-z]+\\s+){0,2}\\d+(?:'?[a-z]+)?\\s+(?:(?:soru\\w*|tane)\\s+)?(?:dogru|yanlis|bos)(?:y?[dt][iu](?:m|k)?|\\w*\\s+[a-z]+m[iu]st[iu]\\w*)${SAG}`, 'gecmis')
  // "dün 50 soru çözmüştüm": dersi söylenmemiş dünkü adet, -mıştı kipinde anlatılan geçmiştir
  // (bugünkü sonuca arka plan). Ders adı arada ya da hemen ardında ise ("dün 50 fizik
  // çözmüştüm", "dün 50 soru çözmüştüm matematikten") kayıttır: dün kayıt gününü değiştirmez.
  // "dün de 50 soru çözmüştüm" de aynıdır; ardından geçmiş kipte gelen dersi söylenmemiş sonuç
  // ("dün 40 soru çözmüştüm 6 yanlıştı") da o dünkü çalışmanındır, bugünün sorusu değil (19. tur).
  ekle(`${SOL}(?:dun(?:ku)?|evvelsi\\s+gun|onceki\\s+(?:gun|sefer))(?:\\s+d[ea])?\\s+\\d+(?:'?[a-z]+)?\\s+(?:(?:soru|tane|test)\\w*\\s+)?[a-z]+m[iu]st[iu]\\w*(?:\\s+\\d+(?:'?[a-z]+)?\\s+(?:dogru|yanlis|bos)(?:y?[dt][iu])(?:m|k)?)*${SAG}`, 'gecmis', (es) =>
    !ardi(es, `(?:${SORU_ADLARI_DESENI})`),
  )
  // "son 10 soruya yetişemedim", "son 6 soruya (hiç) bakamadım": testin son N sorusu çözülen adet
  // değildir; ardından yetişme/vakit sözü gelince kayıt dışıdır (sorulmaz). Sınavın son
  // N dakikası da öyle ("son 15 dakika zor yetiştirdim"): süre sorusu değil, yorum.
  ekle(`${SOL}son\\s+(?:\\d+|${KUCUK_SAYI_SOZLERI}|on\\s+[a-z]+|[a-z]+)\\s+(?:soru|dakika|dk|saniye)\\w*(?:\\s+hic(?=\\s))?(?=(?:\\s+[a-z]+){0,2}\\s+(?:yetis\\w*|yetistir\\w*|bakama\\w*|vakit\\w*|vakt\\w*|zaman\\w*|acele\\w*|telas\\w*|sure(?:m|yi|si)?\\w*\\s+(?:kalmadi|yetmedi|bitti)))`, 'yorum')
  // "bir de 25 soru çözdüm ama hangi dersti hatırlamıyorum", "20 soru daha yaptım dersini
  // unuttum": öğrenci dersi bilmediğini söylüyor; sayı önceki derse eklenmez, sorulur (15. tur).
  ekle(
    `${SOL}\\d+\\s+(?:soru|tane)\\w*((?:\\s+[a-z]+){0,4}?)\\s+(?:hangi\\s+ders\\w*|ders(?:i|ini)|ne\\s+dersi\\w*)(?:\\s+[a-z]+){0,3}?\\s+(?:hatirla\\w*|unut\\w*|bilmiyor\\w*|emin\\s+degil\\w*)${SAG}`,
    'yorum',
    (es) => !(es[1] ?? '').trim().split(/\s+/).some((s) => s && SORU_ADI_SOZU.test(s)),
    true,
  )
  // "rekoru kırdım bugün 130": rekoru geçen sayı bugünündür, geçmiş değil.
  ekle(`${SOL}rekor\\w*\\s+(?:(?!(?:bugun|simdi|ama|fakat|kir|gec|ast)\\w*\\s)[a-z]+\\s+){0,2}\\d+(?:'?[a-z]+)?(?:\\s+(?:soru\\w*|tane|net\\w*))?${SAG}`, 'gecmis')

  // Ondalık sayı ("31,25", "22.5") soru adedi ya da doğru/yanlış olamaz; net
  // olduğu söylenmemişse ne olduğu sorulur (puan/yüzdelik gibi tuzaklarla çakışmıyorsa).
  ekle(
    `${SOL}(?<![0-9][.,/])(?<!net\\w*\\s*:?\\s*)\\d+[.,]\\d+${SAG}(?![.,/]\\d)(?!\\s*(?:net|saat|dakika|dk|puan|bucuk))`,
    'ondalik',
    (es) => !tuzakCakisirMi(araliklar, es.index, es.index + es[0].length),
    true,
  )

  return araliklar.sort((a, b) => a.bas - b.bas)
}

/** Aralık bir tuzak aralığıyla çakışıyor mu? */
function tuzakCakisirMi(tuzaklar: TuzakAraligi[], bas: number, son: number): boolean {
  return tuzaklar.some((t) => t.bas < son && bas < t.son)
}

// --- Giriş ---

/**
 * Çözücüden önce çalışan yüzey önişlemesi. `kip` yalnız kipe göre anlamı
 * değişen biçim için gerekir (ders + iki çıplak sayı yalnız denemede sonuçtur).
 */
export function sesliOnisle(metin: string, kip?: SesliKip): string {
  if (!metin) return metin
  let m = klavyeYazimi(metin)
  m = baslikliTablo(m)
  m = dolguyuTemizle(m)
  m = uzatilmisHarfleriIndir(m)
  m = bitisikSayilar(m)
  m = yaziliSayiTekrari(m)
  m = karisikSayilar(m)
  m = rakamOnlukSozBirlik(m)
  m = sesliHarfsizAdlar(m)
  m = harfHatasiAdlari(m)
  m = dersSayiBitisikligi(m, kip)
  m = dersKisaltmalariniAc(m)
  m = romaNumaraliAdlar(m)
  m = maddeImleriniTemizle(m)
  if (kip === 'deneme') {
    m = parantezSoruSayisiSil(m)
    m = benimkiNetiAc(m)
    m = netSozsuzNetleriAc(m)
  }
  m = isaretliSonuclar(m)
  m = listeImleriniTemizle(m, kip)
  m = etiketYazimi(m)
  m = bozukSayilar(m)
  m = gercekSozcukDersAdlari(m)
  m = ondeBitisikHarfler(m)
  m = kisaEtiketleriAc(m)
  m = icKonusmaSorulari(m)
  m = tekrarlananSonuc(m)
  m = onEtiketliSayilar(m)
  m = harfOkunuslari(m)
  m = bolumluSonuc(m, kip)
  if (kip === 'soru') m = esitAyrac(m)
  m = ayracliSonuclar(m, kip)
  m = dersTekrari(m)
  m = tekrarlananBaslangic(m)
  m = yarimKalanDersSoyleyisi(m)
  m = yenidenSoylenenSayi(m)
  m = duzeltmeleriUygula(m)
  m = rakamYenidenBaslama(m)
  if (kip === 'deneme') {
    m = ciplakIkiSayi(m)
    // Çıplak sayılar açıldıktan sonra geride kalan "boş 3" gibi ön-etiketli sayılar da kanonikleşsin.
    m = onEtiketliSayilar(m)
  }
  m = bilinmeyenKisaltmaSatiri(m)
  return m.replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/gm, '')
}

/**
 * Ünlüsüz, hiçbir derse açılmamış kısaltmayla başlayan liste satırı ("kmz 20/2",
 * "flz 15 soru 2 yanlış") önündeki satır sonuna `;` alır: çözücü satır sonunu
 * boşluğa indirdiği için satır sınırı yalnız böyle korunur ve o satır öteki
 * satırlardan ayrı sorulur (17. tur).
 */
function bilinmeyenKisaltmaSatiri(metin: string): string {
  return golgedeDegistir(metin, `([^;,\\n])([ \\t]*\\n[ \\t]*)([bcdfghjklmnprstvyzqwx]{2,5})(?=[ \\t]*:?[ \\t]*\\d)`, (es, ozgun) =>
    tanidikKisaltmaMi(es[3]!) ? null : `${ozgun(1)};${ozgun(2)}${ozgun(3)}`,
  )
}

/** Ünlüsüz söz bilinen bir ad, ders kısaltması ya da birim/sınav kısaltması mı. */
export function tanidikKisaltmaMi(soz: string): boolean {
  return BILINEN_ADLAR.has(soz) || KISALTMA_SATIRI_DISI.has(soz) || soz in DERS_KISALTMALARI || iskeletleAdBul(soz) !== null
}
const KISALTMA_SATIRI_DISI = new Set(['tyt', 'ayt', 'ydt', 'yds', 'ygs', 'lys', 'lgs', 'kpss', 'dk', 'sn', 'tg', 'tl', 'kg', 'km', 'cm', 'mm', 'pdf'])
