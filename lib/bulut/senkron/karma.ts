/**
 * İçerik karması: değişmeyen belge yeniden gönderilmesin (plan §5.3).
 * Güvenlik amaçlı değil, yalnız eşitlik denetimi: cyrb53 (53 bit, hızlı,
 * bağımlılıksız). Çakışma olasılığı ihmal edilebilir; olursa bir değişiklik
 * bir sonraki değişikliğe kadar gecikir, kaybolmaz (geri yükleme tamamını okur).
 */
export function karma(metin: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < metin.length; i++) {
    const c = metin.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}
