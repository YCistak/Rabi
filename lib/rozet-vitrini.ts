import { ROZETLER, type Rozet } from './rozetler'
import type { KazanilanRozet } from './types'

/** Hesap kartında en çok kaç rozet sergilenir: kart dar, üçten fazlası sıkışıyor. */
export const VITRIN_EN_COK = 3

/**
 * Sergilenecek rozetler: seçim sırasıyla, yalnız hâlâ kazanılmış görünen ve
 * bilinen kimlikler (kaldırılan rozet ya da silinen kazanım sessizce düşer).
 */
export function vitrinRozetleri(secili: readonly string[], kazanilmis: readonly KazanilanRozet[]): Rozet[] {
  const kazanildi = new Set(kazanilmis.map((k) => k.rozetId))
  return vitrindenRozetler(secili.filter((id) => kazanildi.has(id)))
}

/** Arkadaşın kartındaki kimlikler → rozetler; bu sürümün bilmediği kimlik düşer. */
export function vitrindenRozetler(kimlikler: readonly string[]): Rozet[] {
  return kimlikler
    .map((id) => ROZETLER.find((r) => r.id === id))
    .filter((r): r is Rozet => !!r)
    .slice(0, VITRIN_EN_COK)
}

/** Seçiciye dokunuş: seçiliyse çıkar, değilse sona ekle (dolduysa değişmez). */
export function vitrinDegistir(secili: readonly string[], id: string): string[] {
  if (secili.includes(id)) return secili.filter((x) => x !== id)
  if (secili.length >= VITRIN_EN_COK) return [...secili]
  return [...secili, id]
}
