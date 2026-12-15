/**
 * Soru Bankası'nda süre yazısı — saf hesap.
 *
 * Tek kural (kullanıcı onayladı, taslak 2026-12): süre hiçbir yerde saat
 * biçiminde (13:05) yazılmaz. 60 sn ve üstü "1.05 dk.", altı "48 sn.";
 * saniye hep iki hane. Mola kartı yalnız sayıyı gösterir ("4.46"): kartın
 * başlığı zaten "Süre durdu" diyor.
 */

export type SureParcalari = { dakika: number; saniye: number }

/** Saniye → dakika + saniye; eksi ve kesirli değer yuvarlanır. */
export function sureParcalari(saniye: number): SureParcalari {
  const toplam = Number.isFinite(saniye) ? Math.max(0, Math.round(saniye)) : 0
  return { dakika: Math.floor(toplam / 60), saniye: toplam % 60 }
}

const ikiHane = (deger: number) => String(deger).padStart(2, '0')

/** Sayı ve birim ayrı: sütun tepesinde birim sayının altına küçük yazılıyor. */
export function sureSayiBirim(saniye: number): { sayi: string; birim: 'dk.' | 'sn.' } {
  const { dakika, saniye: sn } = sureParcalari(saniye)
  return dakika > 0 ? { sayi: `${dakika}.${ikiHane(sn)}`, birim: 'dk.' } : { sayi: String(sn), birim: 'sn.' }
}

/** "1.05 dk." / "48 sn." */
export function sureMetni(saniye: number): string {
  const { sayi, birim } = sureSayiBirim(saniye)
  return `${sayi} ${birim}`
}

/** Mola kartındaki birimsiz süre: "4.46" (dakika yoksa "0.48"). */
export function molaSuresi(saniye: number): string {
  const { dakika, saniye: sn } = sureParcalari(saniye)
  return `${dakika}.${ikiHane(sn)}`
}
