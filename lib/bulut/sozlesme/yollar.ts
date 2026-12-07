/**
 * Bulut yolları, alan adları ve sınırlar — TEK kaynak.
 *
 * `firestore.rules` bu adları ve sınırları birebir tekrarlar; biri değişince
 * öbürü de değişmeli (`yollar.test.ts` kural dosyasını metin olarak okuyup
 * denetler, mevcut `formVerisi()` geleneği).
 */

export const KULLANICILAR_KOLEKSIYONU = 'kullanicilar'
export const BELGELER_KOLEKSIYONU = 'belgeler'

/** Firestore belgesindeki alan adları (zarf DTO'su, `dto.ts`). */
export const ZARF_ALANLARI = [
  'anahtar',
  'yil',
  'sema_surumu',
  'surum',
  'icerik',
  'boyut',
  'guncelleme',
  'riza_surumu',
] as const

/**
 * İçerik için üst sınır (UTF-8 bayt). Firestore belgesi en çok 1 MiB
 * (1.048.576 bayt, alan adları ve belge yolu dahil); güvenlik payı bırakıldı.
 * Rules aynı sayıyı karakter olarak denetler (karakter ≤ bayt, yani istemci
 * sınırına uyan her içerik kuraldan da geçer).
 */
export const BELGE_EN_COK = 900_000

/** Bu boyu geçen belge için "bölünmesi gerekecek" uyarısı (plan §3.3). */
export const BELGE_UYARI = 800_000

/** Anahtar adı biçimi (`ANAHTARLAR` alan adları camelCase). */
export const ANAHTAR_DESENI = /^[a-zA-Z]{1,40}$/

/** Yıl alanının sınırları (0 = tarihsiz kova). */
export const YIL_EN_COK = 9999

/** Belge kimliği: bölünmeyen anahtarda anahtarın kendisi, bölünende `anahtar-yıl`. */
export function belgeKimligi(anahtar: string, yil?: number): string {
  return yil === undefined ? anahtar : `${anahtar}-${yil}`
}

/** UTF-8 bayt boyu (TextEncoder her ortamda var: tarayıcı, WebView, Node). */
export function baytBoyu(metin: string): number {
  return new TextEncoder().encode(metin).length
}
