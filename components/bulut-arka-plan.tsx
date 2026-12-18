'use client'

import { useBulutArkaPlan } from '@/lib/bulut/yedek-kolu'
import { useOzetYayini } from '@/lib/bulut/arkadas-arka-plan'
import { useModerasyonOkuyucu } from '@/lib/bulut/moderasyon-arka-plan'

/**
 * Bulut yedeğinin ve arkadaş özetinin arka plan başlatıcısı: hiçbir şey
 * çizmez. AppShell yalnız `NEXT_PUBLIC_BULUT_ACIK=1` derlemede çizer; kapalı
 * derlemede dal ve bu dosya çıktıdan ayıklanır. Son oturumda senkron açık
 * değilse ve profil yoksa hiçbir şey yüklemez (Firebase dahil).
 *
 * `kurulumTamam`: yedek senkronu kurulum bitmeden başlamaz (otomatik birleştirme sayfayı yeniler).
 */
export function BulutArkaPlan({ kurulumTamam }: { kurulumTamam: boolean }) {
  useBulutArkaPlan(kurulumTamam)
  useModerasyonOkuyucu(kurulumTamam)
  useOzetYayini()
  return null
}
