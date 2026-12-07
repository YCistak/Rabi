'use client'

import { useBulutArkaPlan } from '@/lib/bulut/yedek-kolu'

/**
 * Bulut yedeğinin arka plan başlatıcısı: hiçbir şey çizmez. AppShell yalnız
 * `NEXT_PUBLIC_BULUT_ACIK=1` derlemede çizer; kapalı derlemede dal ve bu
 * dosya çıktıdan ayıklanır. Son oturumda senkron açık değilse hiçbir şey
 * yüklemez (Firebase dahil).
 */
export function BulutArkaPlan() {
  useBulutArkaPlan()
  return null
}
