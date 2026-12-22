/**
 * Yedek dosyasındaki kayıtların alan alan doğrulanması.
 *
 * Neden ayrı ve neden bu kadar sıkı: yedek dosyası başka birinden gelebilir
 * ("benim yedeğim, yükle"). `yedegiDogrula` eskiden yalnız dış kabuğu
 * denetliyordu; içteki alanlar tipine bakılmadan localStorage'a yazılıyordu.
 * `{"konuIlerleme":{"x":null}}` gibi tek bir değer ana ekranı her açılışta
 * TypeError ile düşürüyor, Ayarlar'a bile ulaşılamıyordu.
 *
 * Kural:
 * - **Kimlik alanları** (kaydın sıralandığı, eşleştiği ya da üstünden
 *   hesap yapıldığı alanlar) zorunlu ve doğru tipte olmalı; değilse kayıt
 *   atılır, bütün yedek değil.
 * - **Diğer alanlar** varsa doğru tipte olmalı; değilse alan düşürülür.
 *   Yoksa yok kalır: eski yedeklerde olmayan alanlar zaten bugüne kadar
 *   böyle okundu, burada yeni bir zorunluluk eklenmiyor.
 * - Sözlük biçimli kayıtlarda (`Record<string, …>`) `__proto__`,
 *   `constructor`, `prototype` anahtarları alınmıyor ve sonuç
 *   prototipsiz nesneye değil, düz nesneye yeniden kuruluyor.
 */
import type { BilinmeyenKart, KonuIlerlemeleri, KonuIlerlemesi } from './konu/ilerleme'
import type { AylikOzet, AylikOzetArsivi } from './ozet'
import type {
  Ayarlar,
  Deneme,
  DersSonuc,
  Devamsizlik,
  GunlukKayit,
  Hedef,
  KazanilanRozet,
  PomodoroSeans,
  PuanTuru,
  Sablon,
  SablonDers,
  SoruKaydi,
  YanlisSoru,
} from './types'

type Ham = Record<string, unknown>

const YASAK_ANAHTARLAR = new Set(['__proto__', 'constructor', 'prototype'])
const PUAN_TURLERI: readonly PuanTuru[] = ['say', 'ea', 'soz', 'dil']
const SABLON_TURLERI: readonly Sablon['tur'][] = ['tyt', 'ayt', 'ydt', 'okul']
const DEVAMSIZLIK_TURLERI: readonly Devamsizlik['tur'][] = ['ozurlu', 'ozursuz']

export function nesneMi(deger: unknown): deger is Ham {
  return typeof deger === 'object' && deger !== null && !Array.isArray(deger)
}

const metinMi = (d: unknown): d is string => typeof d === 'string'
const sayiMi = (d: unknown): d is number => typeof d === 'number' && Number.isFinite(d)
const mantikMi = (d: unknown): d is boolean => typeof d === 'boolean'

/** Kayıttaki isteğe bağlı alanları, tipi tutanları kopyalayarak alır. */
function istege<T extends object>(
  hedef: T,
  kaynak: Ham,
  alanlar: Record<string, (d: unknown) => boolean>,
): T {
  for (const [alan, dogru] of Object.entries(alanlar)) {
    const deger = kaynak[alan]
    if (deger !== undefined && dogru(deger)) (hedef as Ham)[alan] = deger
  }
  return hedef
}

/** Diziden yalnız doğrulanabilen öğeleri alır; dizi değilse boş. */
export function suz<T>(ham: unknown, coz: (oge: unknown) => T | null): T[] {
  if (!Array.isArray(ham)) return []
  const temiz: T[] = []
  for (const oge of ham) {
    const sonuc = coz(oge)
    if (sonuc !== null) temiz.push(sonuc)
  }
  return temiz
}

/** Sözlükten yalnız güvenli anahtarlı, doğrulanabilen değerleri alır. */
function sozlukSuz<T>(ham: unknown, coz: (deger: unknown, anahtar: string) => T | null): Record<string, T> {
  const temiz: Record<string, T> = {}
  if (!nesneMi(ham)) return temiz
  for (const [anahtar, deger] of Object.entries(ham)) {
    if (YASAK_ANAHTARLAR.has(anahtar)) continue
    const sonuc = coz(deger, anahtar)
    if (sonuc !== null) temiz[anahtar] = sonuc
  }
  return temiz
}

// ---------------------------------------------------------------------------
// Denemeler ve şablonlar
// ---------------------------------------------------------------------------

function dersSonucuCoz(ham: unknown): DersSonuc | null {
  if (!nesneMi(ham) || !metinMi(ham.dersId) || !sayiMi(ham.dogru) || !sayiMi(ham.yanlis)) return null
  return { dersId: ham.dersId, dogru: ham.dogru, yanlis: ham.yanlis }
}

export function denemeCoz(ham: unknown): Deneme | null {
  if (!nesneMi(ham) || !metinMi(ham.id) || !metinMi(ham.sablonId) || !metinMi(ham.tarih)) return null
  if (!Array.isArray(ham.sonuclar)) return null
  const deneme: Deneme = {
    id: ham.id,
    sablonId: ham.sablonId,
    ad: metinMi(ham.ad) ? ham.ad : '',
    tarih: ham.tarih,
    sonuclar: suz(ham.sonuclar, dersSonucuCoz),
  }
  // `toplu` satırlarını `denemeleriNormalize` şablona göre ayrıca süzüyor;
  // burada yalnız dizi olması şart.
  if (Array.isArray(ham.toplu)) deneme.toplu = ham.toplu.filter(nesneMi) as Deneme['toplu']
  return istege(deneme, ham, { not: metinMi })
}

function sablonDersiCoz(ham: unknown): SablonDers | null {
  if (!nesneMi(ham) || !metinMi(ham.id) || !sayiMi(ham.soruSayisi)) return null
  const ders: SablonDers = { id: ham.id, ad: metinMi(ham.ad) ? ham.ad : '', soruSayisi: ham.soruSayisi }
  return istege(ders, ham, { osymTesti: metinMi })
}

export function sablonCoz(ham: unknown): Sablon | null {
  if (!nesneMi(ham) || !metinMi(ham.id) || !Array.isArray(ham.dersler)) return null
  const sablon = {
    id: ham.id,
    ad: metinMi(ham.ad) ? ham.ad : '',
    dersler: suz(ham.dersler, sablonDersiCoz),
  } as Sablon
  istege(sablon, ham, {
    tur: (d) => SABLON_TURLERI.includes(d as Sablon['tur']),
    // 0 geçerli: `hesap.ts` → `net` onu "yanlış net düşürmez" sayıyor.
    yanlisKatsayi: (d) => sayiMi(d) && d >= 0,
    hazir: mantikMi,
  })
  if (nesneMi(ham.seviye) && sayiMi(ham.seviye.sinif)) {
    const seviye: NonNullable<Sablon['seviye']> = { sinif: ham.seviye.sinif }
    istege(seviye, ham.seviye, {
      alan: (d) => PUAN_TURLERI.includes(d as PuanTuru),
      eski: mantikMi,
    })
    sablon.seviye = seviye
  }
  return sablon
}

// ---------------------------------------------------------------------------
// Günlük kayıtlar, devamsızlık, rozetler, yanlış sorular, pomodoro
// ---------------------------------------------------------------------------

function soruKaydiCoz(ham: unknown): SoruKaydi | null {
  if (!nesneMi(ham) || !metinMi(ham.ders)) return null
  if (!sayiMi(ham.toplam) || !sayiMi(ham.dogru) || !sayiMi(ham.yanlis)) return null
  return { ders: ham.ders, toplam: ham.toplam, dogru: ham.dogru, yanlis: ham.yanlis }
}

export function gunlukKayitCoz(ham: unknown): GunlukKayit | null {
  if (!nesneMi(ham) || !metinMi(ham.tarih) || !Array.isArray(ham.kayitlar)) return null
  return { tarih: ham.tarih, kayitlar: suz(ham.kayitlar, soruKaydiCoz) }
}

export function devamsizlikCoz(ham: unknown): Devamsizlik | null {
  if (!nesneMi(ham) || !metinMi(ham.id) || !metinMi(ham.tarih)) return null
  const kayit = {
    id: ham.id,
    tarih: ham.tarih,
    tur: DEVAMSIZLIK_TURLERI.includes(ham.tur as Devamsizlik['tur']) ? ham.tur : 'ozursuz',
    yarimGun: ham.yarimGun === true,
  } as Devamsizlik
  return istege(kayit, ham, { not: metinMi })
}

export function rozetCoz(ham: unknown): KazanilanRozet | null {
  if (!nesneMi(ham) || !metinMi(ham.rozetId) || !metinMi(ham.tarih)) return null
  return { rozetId: ham.rozetId, tarih: ham.tarih }
}

export function yanlisSoruCoz(ham: unknown): YanlisSoru | null {
  if (!nesneMi(ham) || !metinMi(ham.id) || !metinMi(ham.resimId) || !metinMi(ham.tarih)) return null
  const soru: YanlisSoru = {
    id: ham.id,
    ders: metinMi(ham.ders) ? ham.ders : '',
    tarih: ham.tarih,
    resimId: ham.resimId,
    cozuldu: ham.cozuldu === true,
  }
  istege(soru, ham, {
    konu: metinMi,
    not: metinMi,
    cozulmeTarihi: metinMi,
    // İkinci fotoğraf (çözüm): atılırsa geri yüklemede çözüm fotoğrafı kaybolur.
    cozumResimId: (d) => metinMi(d) && d !== '',
  })
  if (ham.yalnizCozum === true) soru.yalnizCozum = true
  // Deneme bağlantısı: `kayitliSoruDenemesi` ile aynı koşul (id, ad, tarih metin).
  if (nesneMi(ham.deneme) && metinMi(ham.deneme.id) && ham.deneme.id !== '' && metinMi(ham.deneme.ad) && metinMi(ham.deneme.tarih)) {
    soru.deneme = { id: ham.deneme.id, ad: ham.deneme.ad, tarih: ham.deneme.tarih }
  }
  return soru
}

export function pomodoroSeansCoz(ham: unknown): PomodoroSeans | null {
  if (!nesneMi(ham) || !metinMi(ham.id) || !metinMi(ham.baslangic) || !sayiMi(ham.dakika)) return null
  const seans: PomodoroSeans = { id: ham.id, baslangic: ham.baslangic, dakika: ham.dakika }
  istege(seans, ham, { ders: metinMi, kisi: sayiMi })
  if (ham.kilitli === true) seans.kilitli = true
  return seans
}

// ---------------------------------------------------------------------------
// Konu ilerlemesi, bilinmeyen kartlar, aylık özetler
// ---------------------------------------------------------------------------

function konuIlerlemesiCoz(ham: unknown): KonuIlerlemesi | null {
  if (!nesneMi(ham)) return null
  // `tarih` eski kayıtlarda da var (tipte zorunlu); yoksa boş metin ki
  // karşılaştırmalar `undefined` üzerinde çalışmasın.
  const kayit = { bitti: ham.bitti === true, tarih: metinMi(ham.tarih) ? ham.tarih : '' } as KonuIlerlemesi
  // Eski kayıtlardaki `bilinen`/`bilinmeyen` sayıları da korunuyor.
  return istege(kayit, ham, {
    okunan: sayiMi,
    dogru: sayiMi,
    acildi: mantikMi,
    bitisTarihi: metinMi,
    bilinen: sayiMi,
    bilinmeyen: sayiMi,
  })
}

export function konuIlerlemeleriniCoz(ham: unknown): KonuIlerlemeleri | undefined {
  // Nesne değilse (null dahil) "kayıt yok" say: boş sözlük döndürmek
  // `yedegiUygula`da mevcut konu ilerlemesinin üstüne boş kayıt yazdırırdı.
  if (!nesneMi(ham)) return undefined
  return sozlukSuz(ham, konuIlerlemesiCoz)
}

function bilinmeyenKartCoz(ham: unknown): BilinmeyenKart | null {
  if (!nesneMi(ham)) return null
  const alanlar = ['id', 'konuId', 'konuAdi', 'ders', 'sinif', 'baslik', 'metin', 'tarih'] as const
  if (!alanlar.every((alan) => alan === 'sinif' ? metinMi(ham[alan]) || sayiMi(ham[alan]) : metinMi(ham[alan]))) {
    return null
  }
  const kart = {} as Ham
  for (const alan of alanlar) kart[alan] = ham[alan]
  return kart as BilinmeyenKart
}

export function bilinmeyenKartlariCoz(ham: unknown): BilinmeyenKart[] | undefined {
  return Array.isArray(ham) ? suz(ham, bilinmeyenKartCoz) : undefined
}

const AY_ANAHTARI = /^\d{4}-\d{2}$/

/**
 * Aylık özetler arşivden yeniden üretilebiliyor: bozuk bir ay atılırsa
 * `arsivdeEksikAylar` onu kayıtlardan baştan hesaplıyor. Bu yüzden burada sıkı
 * olunuyor — şekli tam tutmayan ay alınmıyor.
 */
function aylikOzetCoz(ham: unknown, anahtar: string): AylikOzet | null {
  if (!AY_ANAHTARI.test(anahtar) || !nesneMi(ham)) return null
  const ay = ham.ay
  if (!nesneMi(ay) || ay.anahtar !== anahtar || !sayiMi(ay.yil) || !sayiMi(ay.ay)) return null
  for (const [alan, deger] of Object.entries(ham)) {
    if (alan === 'ay') continue
    if (deger === null || metinMi(deger) || sayiMi(deger) || mantikMi(deger)) continue
    if (Array.isArray(deger)) {
      if (!deger.every((oge) => nesneMi(oge) && Object.values(oge).every((d) => d === null || metinMi(d) || sayiMi(d)))) {
        return null
      }
      continue
    }
    if (nesneMi(deger) && Object.values(deger).every((d) => d === null || metinMi(d) || sayiMi(d))) continue
    return null
  }
  // Ekranın doğrudan okuduğu sayılar eksikse ay yeniden hesaplanmaya bırakılıyor.
  const sayilar = ['calisilanGun', 'toplamSoru', 'okunanKonu', 'denemeSayisi'] as const
  if (!sayilar.every((alan) => sayiMi(ham[alan]))) return null
  if (!Array.isArray(ham.haftalar) || !Array.isArray(ham.enCokOynananlar) || !Array.isArray(ham.ilkUcDers)) return null
  return ham as unknown as AylikOzet
}

export function aylikOzetleriCoz(ham: unknown): AylikOzetArsivi | undefined {
  if (ham === undefined) return undefined
  return sozlukSuz(ham, aylikOzetCoz)
}

// ---------------------------------------------------------------------------
// Hedef ve ayarlar
// ---------------------------------------------------------------------------

export function hedefCoz(ham: unknown): Hedef | null {
  if (!nesneMi(ham) || !metinMi(ham.universite) || !metinMi(ham.bolum)) return null
  if (!PUAN_TURLERI.includes(ham.puanTuru as PuanTuru)) return null
  const sayiYaDaBos = (d: unknown) => (sayiMi(d) ? d : null)
  return {
    universite: ham.universite,
    bolum: ham.bolum,
    puanTuru: ham.puanTuru as PuanTuru,
    tabanPuan: sayiYaDaBos(ham.tabanPuan),
    basariSirasi: sayiYaDaBos(ham.basariSirasi),
  }
}

/**
 * Ayarlardaki her alanı varsayılanın tipine göre süzer: tipi tutmayan alan
 * düşürülür, `ayarlariNormalize` onu varsayılanla doldurur. Varsayılanı
 * `null` olan alanlar (`puanTuru`, `elleObp`, `profilResmi`) kendi kurallarıyla
 * denetleniyor; bilinmeyen alanlar alınmıyor.
 */
export function ayarlariSuz(ham: Ham, varsayilan: Ayarlar): Partial<Ayarlar> {
  const temiz: Ham = {}
  for (const [alan, ornek] of Object.entries(varsayilan)) {
    const deger = ham[alan]
    if (deger === undefined) continue
    if (alan === 'puanTuru') {
      if (deger === null || PUAN_TURLERI.includes(deger as PuanTuru)) temiz[alan] = deger
      continue
    }
    if (alan === 'profilResmi') {
      if (deger === null || metinMi(deger)) temiz[alan] = deger
      continue
    }
    if (alan === 'elleObp') {
      if (deger === null || sayiMi(deger)) temiz[alan] = deger
      continue
    }
    if (ornek !== null && typeof deger === typeof ornek) temiz[alan] = deger
  }
  return temiz as Partial<Ayarlar>
}

// ---------------------------------------------------------------------------
// Fotoğraflar
// ---------------------------------------------------------------------------

/** Tek bir fotoğrafın en büyük boyu (data URL karakteri). */
export const YEDEK_RESIM_EN_BUYUK = 20 * 1024 * 1024

/** Yedek dosyasının en büyük boyu, bayt. Fotoğraflı yedekler büyük olabiliyor. */
export const YEDEK_DOSYA_EN_BUYUK = 200 * 1024 * 1024

const DATA_URL = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/]{16})/i

/** Bildirilen türü bu olan fotoğraflar alınabilir; tür içerikten ayrıca doğrulanıyor. */
const KABUL_EDILEN_TURLER = new Set([
  'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif',
  'image/heic', 'image/heif', 'image/avif',
  // Bazı WebView'lar türü boş blob'u bu türle yazıyor; içerik yine taranıyor.
  'application/octet-stream',
])

const HEIF_MARKALARI = new Set(['heic', 'heix', 'hevc', 'heim', 'heis', 'mif1', 'msf1', 'avif', 'avis'])

/**
 * Yedekteki fotoğrafın gerçek türünü ilk baytlarından bulur.
 *
 * Bildirilen MIME türüne güvenilmiyor: `data:text/html` ya da betik
 * taşıyabilen `image/svg+xml` bugün yalnız `<img>` içinde gösterildiği için
 * zararsız, ama IndexedDB'ye o türle giren bir Blob ileride başka bir yolda
 * (paylaşma, yeni sekmede açma) belge olarak yorumlanabilir. Yalnız bilinen
 * raster biçimler kabul ediliyor ve Blob içerikten bulunan türle yazılıyor.
 */
export function yedekResimTuru(deger: unknown): string | null {
  if (!metinMi(deger) || deger.length > YEDEK_RESIM_EN_BUYUK) return null
  const eslesme = DATA_URL.exec(deger)
  if (!eslesme || !KABUL_EDILEN_TURLER.has(eslesme[1].toLowerCase())) return null
  let bas: string
  try {
    bas = atob(eslesme[2])
  } catch {
    return null
  }
  const b = (i: number) => bas.charCodeAt(i)
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return 'image/jpeg'
  if (bas.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png'
  if (bas.startsWith('GIF8')) return 'image/gif'
  if (bas.startsWith('RIFF') && bas.slice(8, 12) === 'WEBP') return 'image/webp'
  if (bas.slice(4, 8) === 'ftyp' && HEIF_MARKALARI.has(bas.slice(8, 12))) {
    return bas.slice(8, 12).startsWith('avi') ? 'image/avif' : 'image/heic'
  }
  return null
}
