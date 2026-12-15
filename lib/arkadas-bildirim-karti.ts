import type { BildirimIzniDurumu } from './bildirim'

/** "Şimdi değil"den sonra kart bu kadar gün gösterilmez. */
export const ERTELEME_GUN = 7

const GUN_MS = 86_400_000

export function ertelemeKaydi(simdi: number): string {
  return JSON.stringify({ erteleMs: simdi + ERTELEME_GUN * GUN_MS })
}

function erteleOku(ham: string | null): number {
  if (!ham) return 0
  try {
    const v: unknown = JSON.parse(ham)
    const ms = typeof v === 'object' && v !== null ? (v as { erteleMs?: unknown }).erteleMs : null
    return typeof ms === 'number' && Number.isFinite(ms) ? ms : 0
  } catch {
    return 0
  }
}

/**
 * Arkadaşlar ekranında bildirim izni kartı gösterilsin mi: yalnız çevrimiçiyken,
 * izin henüz sorulabilir durumdayken ve ertelenmemişse. Verilmiş izinde ya da
 * kalıcı retde (ve eklenti yokken) hiç gösterilmez.
 */
export function bildirimKartiGosterilsin(d: { cevrimici: boolean; izin: BildirimIzniDurumu; kayit: string | null; simdi: number }): boolean {
  if (!d.cevrimici || d.izin !== 'sorulabilir') return false
  return d.simdi >= erteleOku(d.kayit)
}
