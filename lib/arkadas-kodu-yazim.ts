import { KOD_UZUNLUGU } from '@/lib/bulut/sozlesme/arkadas-yollar'

/**
 * Kod kutusuna yazarken/yapıştırırken biçimler: büyük harf, yalnız harf ve
 * rakam, en çok 8 karakter ve 4. karakterden sonra tire (`abcd2345` →
 * `ABCD-2345`). Tire yalnız 4'ten fazla karakter varsa konur; böylece silerken
 * "ABCD-" kutuda takılı kalmaz. Geçerlilik (0/O/1/I yok) ayrıca
 * `kodNormallestir`de (`lib/bulut/arkadas/kod.ts`) denetlenir; veri katmanına
 * dokunulmadı.
 */
export function kodYazarkenBicimle(ham: string): string {
  const temiz = ham.toLocaleUpperCase('en-US').replace(/[^A-Z0-9]/g, '').slice(0, KOD_UZUNLUGU)
  const yari = KOD_UZUNLUGU / 2
  return temiz.length > yari ? `${temiz.slice(0, yari)}-${temiz.slice(yari)}` : temiz
}
