import type { BankaSorusu, SvgGorseli } from './tip'

/*
  Hazır SVG şekillerin (`public/soru-bankasi/…`) koyu temadaki hâli.

  Dosyalar `<img>` ile çiziliyor (içlerindeki hiçbir şey sayfada çalışmasın
  diye); tema değişkenleri içlerine ulaşmıyor. Koyu temada beyaz kâğıt sayfada
  parlak bir delik gibi duruyordu. Çözüm çizim aşamasında: koyuda görüntü
  ters çevrilip renk çemberinde yarım tur döndürülür (`globals.css` →
  `.sekil-cevrilir`). Beyaz zemin koyu, koyu mürekkep açık olur; renk tonu
  (mavi, kırmızı, yeşil, turuncu) yerinde kalır, yalnız açıklığı döner.

  Açıklığın kendisi anlam taşıyorsa çevrilmez: soru "siyah katı", "beyaz
  madde", "koyu renkli bölge", "ampulün parlaklığı" diyorsa ters çevrilmiş
  şekil yanlış olur. O şekiller koyuda da açık kâğıtta kalır.
*/

const ACIKLIK_ANLAMLI = /(?<![a-zçğıöşü])(siyah|beyaz|koyu(?!n)|koyulaş|açık renk|açık ton|parlak|soluk renk)/i

/** Bu SVG şekli koyu temada ters çevrilebilir mi? (Açıklığı anlam taşımıyorsa evet.) */
export function svgKoyudaCevrilir(gorsel: SvgGorseli, soru?: Pick<BankaSorusu, 'soru' | 'siklar' | 'cozum' | 'onculler'>): boolean {
  const metinler = [gorsel.aciklama, soru?.soru, soru?.cozum, ...(soru?.siklar ?? []), ...(soru?.onculler ?? [])]
  return !metinler.some((m) => m && ACIKLIK_ANLAMLI.test(m.toLocaleLowerCase('tr')))
}
