/**
 * Profil resimlerini üretir: Rabi'nin pozlarından baş kırpımları.
 *
 *   node scripts/profil-resmi-uret.mjs
 *
 * Kaynak `assets/maskot/*.png` (1254 ya da 2048'lik), çıktı
 * `public/profil/rabi-*.webp`. Üretilen dosyalar depoya giriyor ama **elle
 * düzenlenmemeli**: kırpım değişecekse aşağıdaki listede ayarlanıp betik
 * yeniden çalıştırılmalı. `maskot-uret.mjs` ile aynı gerekçe.
 *
 * ## Neden `public/tavsan-*.png` değil
 *
 * O dosyalar 256'lık tam boy: profil dairesinde (28–96 piksel) gövde bir
 * lekeye dönüşüyor, baş da üç kat büyütmede kumlanıyor. Burada yalnızca baş
 * (ve başın yanındaki eşya) kaynağın kendi çözünürlüğünden kırpılıyor.
 *
 * ## Kırpım
 *
 * Kutu önce saydamlıktan bulunuyor, kırpım o kutuya oranla yazılıyor:
 * `x`, `y` kare kırpımın merkezi (kutunun eni ve boyuna oranla), `boyut`
 * karenin kenarı (kutunun boyuna oranla). Böylece kaynak yeniden kesilse de
 * oranlar geçerli kalıyor.
 *
 * Çıktı 192×192 (96 piksellik en büyük dairenin iki katı), saydam zeminli
 * WebP. Dairenin zemin rengini uygulama veriyor.
 *
 * ## iOS kilit ekranı ve Dynamic Island
 *
 * Canlı etkinliği çizen `KilitSayaci` eklentisi web dosyalarına erişemiyor;
 * aynı kırpım oradaki 24 noktalık daire için küçük PNG olarak eklentinin
 * varlık kataloğuna da yazılıyor (`ios/App/KilitSayaci/ProfilResimleri.xcassets`,
 * 48 ve 72 piksel). Kaynak tek: kırpım değişirse ikisi birlikte yeniden üretilir.
 */

import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

/**
 * Kimlik → kaynak ve kırpım. Kimlikler `lib/profil-resmi.ts` ile aynı olmalı
 * (`profil-resmi.test.ts` dosyaların varlığını denetliyor). Kimlik bir kez
 * yayımlandıktan sonra **değiştirilmez**: arkadaşların cihazında ve bulutta
 * bu kimlik duruyor. Yeni resim sona yeni numarayla eklenir.
 */
const PROFIL_RESIMLERI = [
  { kimlik: 'rabi-01', kaynak: 'kafası gözüken maskot.png', x: 0.5, y: 0.52, boyut: 1.04 },
  { kimlik: 'rabi-02', kaynak: 'selam veren maskot.png', x: 0.5, y: 0.34, boyut: 0.66 },
  { kimlik: 'rabi-03', kaynak: 'kahve içen maskot.png', x: 0.5, y: 0.36, boyut: 0.7 },
  { kimlik: 'rabi-04', kaynak: 'kupa kaldıran maskot.png', x: 0.5, y: 0.34, boyut: 0.7 },
  { kimlik: 'rabi-05', kaynak: 'kitap okuyan maskot.png', x: 0.5, y: 0.38, boyut: 0.72 },
  { kimlik: 'rabi-06', kaynak: 'düşünen maskot.png', x: 0.5, y: 0.34, boyut: 0.66 },
  { kimlik: 'rabi-07', kaynak: 'kahkaha atan.png', x: 0.5, y: 0.36, boyut: 0.7 },
  { kimlik: 'rabi-08', kaynak: 'dürbünle bakan.png', x: 0.5, y: 0.34, boyut: 0.66 },
  { kimlik: 'rabi-09', kaynak: 'fotoğraf çeken.png', x: 0.5, y: 0.34, boyut: 0.66 },
  { kimlik: 'rabi-10', kaynak: 'megafonla konuşan.png', x: 0.5, y: 0.34, boyut: 0.66 },
  { kimlik: 'rabi-11', kaynak: 'büyüteçle inceleyen.png', x: 0.5, y: 0.34, boyut: 0.66 },
  { kimlik: 'rabi-12', kaynak: 'kıvrılıp uyuyan.png', x: 0.5, y: 0.5, boyut: 1.0 },
  // Davetle açılır (`lib/davet-odulu.ts`): kucak açan poz, eller kırpıma girsin diye geniş.
  { kimlik: 'rabi-13', kaynak: 'kucak açan.png', x: 0.5, y: 0.4, boyut: 0.78 },
]

const kok = join(dirname(fileURLToPath(import.meta.url)), '..')
const kaynakKlasoru = join(kok, 'assets/maskot')
const cikisKlasoru = join(kok, 'public/profil')

const CIKTI = 192
const katalogKlasoru = join(kok, 'ios/App/KilitSayaci/ProfilResimleri.xcassets')
/** Canlı etkinlikteki daire 24 nokta: @2x ve @3x. */
const IOS_OLCEKLER = [
  { olcek: '2x', piksel: 48 },
  { olcek: '3x', piksel: 72 },
]
const KUTU_ALFA = 8

function kutuBul(rgba, en, boy) {
  let [sol, ust, sag, alt] = [en, boy, -1, -1]
  for (let y = 0; y < boy; y++) {
    for (let x = 0; x < en; x++) {
      if (rgba[(y * en + x) * 4 + 3] < KUTU_ALFA) continue
      if (x < sol) sol = x
      if (x > sag) sag = x
      if (y < ust) ust = y
      if (y > alt) alt = y
    }
  }
  return { sol, ust, en: sag - sol + 1, boy: alt - ust + 1 }
}

async function uret({ kimlik, kaynak, x, y, boyut }) {
  const yol = join(kaynakKlasoru, kaynak)
  const { data, info } = await sharp(yol).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const kutu = kutuBul(data, info.width, info.height)

  const kenar = Math.round(kutu.boy * boyut)
  const merkezX = kutu.sol + kutu.en * x
  const merkezY = kutu.ust + kutu.boy * y
  const sol = Math.round(merkezX - kenar / 2)
  const ust = Math.round(merkezY - kenar / 2)

  // Kare kaynağın dışına taşarsa taşan kısım saydam pay olarak ekleniyor:
  // `extract` taşmayı kabul etmiyor, sola/yukarı itmek de başı kaydırırdı.
  const pay = {
    top: Math.max(0, -ust),
    left: Math.max(0, -sol),
    bottom: Math.max(0, ust + kenar - info.height),
    right: Math.max(0, sol + kenar - info.width),
  }
  const genis = await sharp(yol)
    .ensureAlpha()
    .extend({ ...pay, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer()

  const kare = await sharp(genis)
    .extract({ left: sol + pay.left, top: ust + pay.top, width: kenar, height: kenar })
    .toBuffer()

  const cikis = join(cikisKlasoru, `${kimlik}.webp`)
  await sharp(kare)
    .resize(CIKTI, CIKTI, { kernel: 'lanczos3' })
    .webp({ quality: 82, alphaQuality: 90, effort: 6 })
    .toFile(cikis)

  // iOS eklentisinin kataloğu: aynı kare, küçük PNG.
  const kume = join(katalogKlasoru, `${kimlik}.imageset`)
  await mkdir(kume, { recursive: true })
  const images = [{ idiom: 'universal', scale: '1x' }]
  for (const { olcek, piksel } of IOS_OLCEKLER) {
    const ad = `${kimlik}@${olcek}.png`
    await sharp(kare)
      .resize(piksel, piksel, { kernel: 'lanczos3' })
      .png({ palette: true, quality: 90, compressionLevel: 9, effort: 10 })
      .toFile(join(kume, ad))
    images.push({ filename: ad, idiom: 'universal', scale: olcek })
  }
  await writeFile(join(kume, 'Contents.json'), JSON.stringify({ images, info: { author: 'xcode', version: 1 } }, null, 2) + '\n')
  return cikis
}

await mkdir(cikisKlasoru, { recursive: true })
await mkdir(katalogKlasoru, { recursive: true })
await writeFile(join(katalogKlasoru, 'Contents.json'), JSON.stringify({ info: { author: 'xcode', version: 1 } }, null, 2) + '\n')
for (const resim of PROFIL_RESIMLERI) {
  console.log(await uret(resim))
}
