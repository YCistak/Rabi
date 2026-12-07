type Sonuc =
  | { tur: 'iptal' | 'secim-hatasi' | 'okuma-hatasi' }
  | { tur: 'hazir'; blob: Blob }

/** İptal edilen veya yalnızca eski pencereye ait bir seçim hata göstermez. */
export async function ocrFotografiniAl(
  sec: () => Promise<{ webPath?: string }>,
  guncel: () => boolean,
  getir: (adres: string) => Promise<Pick<Response, 'ok' | 'blob'>>,
): Promise<Sonuc> {
  let fotograf: { webPath?: string }
  try {
    fotograf = await sec()
  } catch (hata) {
    const mesaj = typeof hata === 'object' && hata !== null && 'message' in hata ? hata.message : hata
    return {
      tur: !guncel() || mesaj === 'User cancelled photos app' ? 'iptal' : 'secim-hatasi',
    }
  }

  if (!guncel()) return { tur: 'iptal' }
  if (!fotograf.webPath) return { tur: 'okuma-hatasi' }
  try {
    const cevap = await getir(fotograf.webPath)
    if (!guncel()) return { tur: 'iptal' }
    if (!cevap.ok) return { tur: 'okuma-hatasi' }
    const blob = await cevap.blob()
    if (!guncel()) return { tur: 'iptal' }
    return blob.size > 0 ? { tur: 'hazir', blob } : { tur: 'okuma-hatasi' }
  } catch {
    return { tur: guncel() ? 'okuma-hatasi' : 'iptal' }
  }
}
