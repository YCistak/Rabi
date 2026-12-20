import { KOD_ALFABESI, KOD_UZUNLUGU } from '../sozlesme/arkadas-yollar'

/**
 * Arkadaş kodu: 8 karakter, `XXXX-XXXX` biçiminde gösterilir, belge kimliği
 * olarak tireyle ve büyük harfle (`XXXXXXXX`) saklanır. Alfabede 0/O, 1/I yok.
 * Rakamsal rastgelelik `crypto.getRandomValues`tan gelir (`Math.random` değil:
 * kod tahmin edilebilir olmasın, 18 altı yalnız kodla eklendiği için).
 */

export type RastgeleKaynagi = (n: number) => Uint8Array

const varsayilanKaynak: RastgeleKaynagi = (n) => crypto.getRandomValues(new Uint8Array(n))

/** Önyargısız seçim: alfabe 32 harf, bayt 256 → `% 32` düzgün dağılır. */
export function kodUret(kaynak: RastgeleKaynagi = varsayilanKaynak, uzunluk = KOD_UZUNLUGU): string {
  const bayt = kaynak(uzunluk)
  let kod = ''
  for (let i = 0; i < uzunluk; i++) kod += KOD_ALFABESI[bayt[i] % KOD_ALFABESI.length]
  return kod
}

/** `ABCD2345` → `ABCD-2345`. */
export function kodGoster(kod: string): string {
  return `${kod.slice(0, KOD_UZUNLUGU / 2)}-${kod.slice(KOD_UZUNLUGU / 2)}`
}

/**
 * Kullanıcının yazdığını saklanan biçime çevirir: boşluk ve tire atılır, büyük
 * harfe çevrilir. Alfabede olmayan karakter (0, O, 1, I) varsa geçersizdir
 * (`null`); kodun hiçbir yerinde bunlar bulunmaz.
 */
export function kodNormallestir(ham: string): string | null {
  const kod = ham.replace(/[\s-]+/g, '').toLocaleUpperCase('en-US')
  if (kod.length !== KOD_UZUNLUGU) return null
  for (const h of kod) if (!KOD_ALFABESI.includes(h)) return null
  return kod
}
