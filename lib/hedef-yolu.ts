/**
 * Hedefim'deki yol çizgisinin hesabı: ilk denemeden hedefe giden çizgide
 * öğrencinin nerede durduğu.
 *
 * Çizginin solu ilk denemenin tahmini sırası, sağı hedefin başarı sırası.
 * Sıra küçüldükçe sağa gidiliyor. Ölçek doğrusal: logaritmik ölçek ilk
 * binlerdeki ilerlemeyi büyütüp sondaki zor kısmı küçültürdü, öğrenci de
 * yolu "neredeyse bitti" diye okurdu.
 *
 * Saf ve React'ten bağımsız.
 */

/** Çizgide en fazla kaç geçmiş deneme noktası: daha fazlası çizgiyi tespihe çeviriyor. */
export const EN_COK_NOKTA = 8

export type HedefYolu = {
  /** İlk denemenin tahmini sırası — çizginin sol ucu. */
  ilk: number
  /** Son denemenin tahmini sırası — "Sen" işareti. */
  simdi: number
  hedef: number
  /** Hedefe kalan sıra; 0 ya da eksiyse sıra yetiyor. */
  kalan: number
  /** İlk denemeden bu yana kazanılan sıra; geriye gidildiyse eksi. */
  yukselis: number
  /** "Sen" işaretinin çizgideki yeri, 0 (sol uç) ile 1 (bayrak) arasında. */
  konum: number
  /** Önceki denemelerin çizgideki yerleri (son deneme hariç), en eski önde. */
  noktalar: number[]
}

/** Bir sıranın çizgideki yeri: 0 ilk deneme, 1 hedef; dışarı taşan uca yapışıyor. */
export function yolKonumu(sira: number, ilk: number, hedef: number): number {
  // İlk deneme zaten hedefin içindeyse çizgi yok: herkes bayrağın dibinde.
  if (ilk <= hedef) return 1
  const oran = (ilk - sira) / (ilk - hedef)
  return Math.min(1, Math.max(0, oran))
}

/**
 * Deneme geçmişinden yol. Geçmiş boşsa ya da hedefin sırası bilinmiyorsa
 * `null`: çizecek iki uç yok.
 */
export function hedefYolu(gecmis: readonly number[], hedef: number | null): HedefYolu | null {
  if (hedef === null || gecmis.length === 0) return null
  const ilk = gecmis[0]
  const simdi = gecmis[gecmis.length - 1]
  const oncekiler = gecmis.slice(0, -1).slice(-EN_COK_NOKTA)
  return {
    ilk,
    simdi,
    hedef,
    kalan: simdi - hedef,
    yukselis: ilk - simdi,
    konum: yolKonumu(simdi, ilk, hedef),
    noktalar: oncekiler.map((s) => yolKonumu(s, ilk, hedef)),
  }
}
