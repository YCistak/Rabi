/**
 * Defter sayfası: sorunun altında boş kareli kâğıt — saf hesap.
 *
 * Sayfa tek yüzeydir ama çizgi iki bölgeden birine bağlanır (`yuzey`):
 * - `soru` (yoksa): sorunun üstü; noktalar sayfanın başına göre.
 * - `karalama`: alttaki boş kâğıt; noktalar kâğıdın başına (`kagitBasi`) göre.
 *
 * Cevap bandı ya da çözüm kartı açılınca kâğıt aşağı iner; kâğıda yazılan
 * işlem de onunla birlikte iner, kartın üstünde kalmaz. Eski iki bölmeli
 * ekranın karalama paneli çizgileri (`yuzey: 'karalama'`, panelin başına göre)
 * aynı biçimde olduğundan kâğıdın başına oturur; kayıt biçimi değişmedi.
 */
import type { SayfaCizgisi, SayfaNoktasi } from '@/lib/cizim'

/** Çizginin çizilirken kaydırılacağı dikey pay (içerik pikseli). */
export function cizgiPayi(cizgi: SayfaCizgisi, kagitBasi: number): number {
  return cizgi.yuzey === 'karalama' ? kagitBasi : 0
}

/**
 * Sayfa koordinatında biten çizgiyi bölgesine bağlar: ilk noktası kâğıttaysa
 * `karalama` olur ve noktaları kâğıdın başına göre yazılır. Bölge ilk noktaya
 * göre seçilir (bütün çizgi bir yerde kalır, ikiye bölünmez).
 */
export function cizgiyiYerlestir(cizgi: SayfaCizgisi, kagitBasi: number | null): SayfaCizgisi {
  const yalin: SayfaCizgisi = { arac: cizgi.arac, renk: cizgi.renk, kalinlik: cizgi.kalinlik, noktalar: cizgi.noktalar }
  if (kagitBasi === null || cizgi.noktalar.length === 0 || cizgi.noktalar[0][1] < kagitBasi) return yalin
  return {
    ...yalin,
    yuzey: 'karalama',
    noktalar: cizgi.noktalar.map(([x, y]) => [x, y - kagitBasi] as SayfaNoktasi),
  }
}

/** Kâğıtta yazılı en alt nokta (kâğıdın başından, kalınlık dahil); boşsa 0. */
export function kagitDolulugu(cizgiler: readonly SayfaCizgisi[]): number {
  let alt = 0
  for (const cizgi of cizgiler) {
    if (cizgi.yuzey !== 'karalama' || cizgi.arac === 'silgi') continue
    for (const [, y] of cizgi.noktalar) alt = Math.max(alt, y + cizgi.kalinlik / 2)
  }
  return Math.ceil(alt)
}
