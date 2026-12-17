import type { HaritaTur } from './tip'

export const OTURUM_UZUNLUGU = 10

/** Metin değil kısa kimlik saklanır. Havuz güncellemelerinde değişmeyen görevler tanınır. */
export function gorevKimligi(tur: HaritaTur): string {
  if (tur.kimlik) return tur.kimlik
  const { zorluk: _zorluk, ...icerik } = tur
  let hash = 2166136261
  const metin = JSON.stringify(icerik)
  for (let i = 0; i < metin.length; i++) hash = Math.imul(hash ^ metin.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(36)
}

export function gorevGoruldu(gecmis: readonly string[], kimlik: string, sinir: number): string[] {
  return [...gecmis.filter((id) => id !== kimlik), kimlik].slice(-Math.max(1, sinir))
}

/**
 * Önce hiç görülmeyenlerden seç; onlar bitince, en eskileri öne al.
 * Güçlük sadece tura alınmış soruların sırasını belirler, tekrarları artırmaz.
 */
export function oturumHazirla(
  havuz: readonly HaritaTur[], gecmis: readonly string[], rastgele: () => number = Math.random,
): HaritaTur[] {
  const gorulmeSirasi = new Map(gecmis.map((id, i) => [id, i]))
  const havuzSirasi = new Map<string, { tur: HaritaTur; yakinlik: number; esitlik: number }>()
  for (const tur of havuz) {
    const id = gorevKimligi(tur)
    if (!havuzSirasi.has(id)) havuzSirasi.set(id, { tur, yakinlik: gorulmeSirasi.get(id) ?? -1, esitlik: rastgele() })
  }
  const adaylar = [...havuzSirasi.values()]
    .sort((a, b) => a.yakinlik - b.yakinlik || a.esitlik - b.esitlik)
    .slice(0, OTURUM_UZUNLUGU)
  return adaylar
    .sort((a, b) => (a.tur.zorluk ?? 2) - (b.tur.zorluk ?? 2) || a.esitlik - b.esitlik)
    .map(({ tur }) => tur)
}
