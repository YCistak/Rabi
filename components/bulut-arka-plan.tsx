'use client'

import { useBulutArkaPlan } from '@/lib/bulut/yedek-kolu'
import { useOzetYayini, useSoruSayaci } from '@/lib/bulut/arkadas-arka-plan'
import type { SoruBankasiKaydi } from '@/lib/soru-bankasi/tip'

/**
 * Bulut yedeğinin ve arkadaş özetinin arka plan başlatıcısı: hiçbir şey
 * çizmez. AppShell yalnız `NEXT_PUBLIC_BULUT_ACIK=1` derlemede çizer; kapalı
 * derlemede dal ve bu dosya çıktıdan ayıklanır. Son oturumda senkron açık
 * değilse ve profil yoksa hiçbir şey yüklemez (Firebase dahil).
 *
 * `kurulumTamam`: yedek senkronu kurulum bitmeden başlamaz (otomatik birleştirme sayfayı yeniler).
 *
 * `soruBankasi`: Soru Bankası günlük sayacı için (kayıt tarih tutmadığından
 * değişim buradan izlenir; `hazir` ilk yüklemeyi "geçmiş" sayıp atlar).
 */
export function BulutArkaPlan({ soruBankasi, soruBankasiHazir, kurulumTamam }: { soruBankasi: SoruBankasiKaydi; soruBankasiHazir: boolean; kurulumTamam: boolean }) {
  useBulutArkaPlan(kurulumTamam)
  useSoruSayaci(soruBankasi, soruBankasiHazir)
  useOzetYayini()
  return null
}
