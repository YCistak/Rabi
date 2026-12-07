/** Eksik katman boş olabilir, okunamayan katman ise boş kabul edilmemeli. */
export async function cizimTabaniniOku<T>(
  oku: () => Promise<Blob | undefined>,
  resmiAc: (blob: Blob) => Promise<T | null>,
): Promise<T | null> {
  const blob = await oku()
  if (!blob) return null
  const resim = await resmiAc(blob)
  if (resim === null) throw new Error('Çizim katmanı okunamadı.')
  return resim
}
