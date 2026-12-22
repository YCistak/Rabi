import { SITE_ADRESI } from './davet-linki'
import { davetSayisiniYaz } from './sosyal-sayac'

/**
 * Davet linkini kaç kişinin açtığını siteden okur ve cihaza yazar. Giden tek
 * şey davet kodudur. Sayfam ve Başarımlar açılınca çağrılır, en çok on dakikada
 * bir ağa çıkar; çevrimdışında ve hatada sessizdir, son bilinen sayı kalır.
 */

export const DAVET_OKUMA_ARALIGI = 10 * 60_000
const ZAMAN_ASIMI = 8_000

let son: { kod: string; zaman: number } | null = null

export async function davetSayisiniTazele(kod: string, simdi = Date.now()): Promise<void> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return
  // Link hiç paylaşılmadıysa sorulacak bir şey yok.
  if (!kod || !navigator.onLine) return
  if (son?.kod === kod && simdi - son.zaman < DAVET_OKUMA_ARALIGI) return
  son = { kod, zaman: simdi }
  const denetci = new AbortController()
  const t = setTimeout(() => denetci.abort(), ZAMAN_ASIMI)
  try {
    const y = await fetch(`${SITE_ADRESI}/sayi/${kod}`, { signal: denetci.signal, credentials: 'omit' })
    if (!y.ok) throw new Error(String(y.status))
    const { sayi } = (await y.json()) as { sayi?: unknown }
    if (typeof sayi === 'number' && Number.isInteger(sayi) && sayi >= 0) davetSayisiniYaz(sayi)
  } catch {
    // Başarısız okuma aralığı doldurmasın: ekran yeniden açılınca denenir.
    son = null
  } finally {
    clearTimeout(t)
  }
}
