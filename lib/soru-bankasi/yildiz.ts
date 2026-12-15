/**
 * Yıldızlı sorular (`rabi-soru-bankasi-yildizlar`) — saf hesap.
 *
 * Konu kimliği → konudaki soru sıraları. Soru sırası kalıcı kayıt dizinine
 * dayanır (sorular yalnız sona eklenir), yıldız bu yüzden testten bağımsız
 * yaşar: çözerken yıldızlanan soru "Yıldızlılar" listesinde kalır. Okurken
 * bozuk değer atılır; sıralar küçükten büyüğe, tekrarsız tutulur.
 */
export type SoruBankasiYildizlari = Record<string, number[]>

function siraMi(deger: unknown): deger is number {
  return typeof deger === 'number' && Number.isInteger(deger) && deger >= 0 && deger < 10000
}

export function yildizlariCoz(ham: unknown): SoruBankasiYildizlari {
  if (typeof ham !== 'object' || ham === null || Array.isArray(ham)) return {}
  const temiz: SoruBankasiYildizlari = {}
  for (const [konu, siralar] of Object.entries(ham)) {
    if (!Array.isArray(siralar)) continue
    const liste = [...new Set(siralar.filter(siraMi))].sort((a, b) => a - b)
    if (liste.length > 0) temiz[konu] = liste
  }
  return temiz
}

export function yildizliMi(kayit: SoruBankasiYildizlari, konu: string, sira: number): boolean {
  return kayit[konu]?.includes(sira) ?? false
}

export function yildizSiralari(kayit: SoruBankasiYildizlari, konu: string): number[] {
  return kayit[konu] ?? []
}

/** Yıldızı ekler ya da kaldırır; değişiklik yoksa aynı nesneyi döndürür. */
export function yildizDegistir(
  kayit: SoruBankasiYildizlari,
  konu: string,
  sira: number,
  yildizli: boolean,
): SoruBankasiYildizlari {
  if (yildizliMi(kayit, konu, sira) === yildizli) return kayit
  const liste = yildizli
    ? [...(kayit[konu] ?? []), sira].sort((a, b) => a - b)
    : (kayit[konu] ?? []).filter((s) => s !== sira)
  const yeni = { ...kayit }
  if (liste.length > 0) yeni[konu] = liste
  else delete yeni[konu]
  return yeni
}
