/**
 * "Kaç soru?" kaydırıcısının değer hesapları — saf hesap.
 *
 * Kaydırıcı elle yazılıyor: Android WebView'de `input type=range` dokunuşla
 * bozuk çalışıyor (bkz. `components/soru-cizimi.tsx` → DikeyCubuk). Değer
 * her zaman 1 ile `enCok` arasında tam sayı.
 */

export function kaydiriciSinirla(deger: number, enCok: number): number {
  const ust = Math.max(1, Math.floor(enCok))
  if (!Number.isFinite(deger)) return 1
  return Math.min(ust, Math.max(1, Math.round(deger)))
}

/** Raydaki konum (0–1) → değer. */
export function kaydiriciDegeri(oran: number, enCok: number): number {
  const o = Number.isFinite(oran) ? Math.min(1, Math.max(0, oran)) : 0
  return kaydiriciSinirla(1 + o * (Math.max(1, enCok) - 1), enCok)
}

/** Değer → raydaki konum (0–1); tek seçenekte 0. */
export function kaydiriciOrani(deger: number, enCok: number): number {
  if (enCok <= 1) return 0
  return (kaydiriciSinirla(deger, enCok) - 1) / (enCok - 1)
}

/**
 * Klavye: oklar birer, PageUp/PageDown beşer, Home/End uçlara (WAI-ARIA
 * slider kalıbı). Tanınmayan tuş için null: olay tarayıcıya kalsın.
 */
export function kaydiriciTusu(deger: number, tus: string, enCok: number): number | null {
  const yeni: Record<string, number> = {
    ArrowRight: deger + 1,
    ArrowUp: deger + 1,
    ArrowLeft: deger - 1,
    ArrowDown: deger - 1,
    PageUp: deger + 5,
    PageDown: deger - 5,
    Home: 1,
    End: enCok,
  }
  return tus in yeni ? kaydiriciSinirla(yeni[tus], enCok) : null
}
