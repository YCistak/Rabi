import { OYUNLAR } from '../../oyunlar/tanim'
import type { OyunRekoru } from '../arayuzler/arkadas'

/**
 * Arkadaş kartındaki rekor satırları, oyun adıyla. Adı bilinmeyen kimlik
 * (daha yeni sürümün oyunu, elle yazılmış ya da bozuk belge; kural yalnız
 * `^[a-z-]{3,20}$` biçimine bakıyor) satır olarak gösterilmez: eskiden ham
 * kimlik ad yerine yazılıyordu ("tarih", 2026-12-10).
 */
export function adliRekorlar(rekorlar: readonly OyunRekoru[]): { oyun: string; ad: string; dogru: number }[] {
  const sonuc: { oyun: string; ad: string; dogru: number }[] = []
  for (const r of rekorlar) {
    const ad = OYUNLAR.find((o) => o.id === r.oyun)?.ad
    if (ad) sonuc.push({ oyun: r.oyun, ad, dogru: r.dogru })
  }
  return sonuc
}
