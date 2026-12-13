'use client'

/**
 * Soru Bankası günlük sayacı: kayıttaki yeni cevapları günlüğe yazar (Soru
 * Bankası tarih tutmuyor). Yalnız cihazda, ağ yok. Bulut bayrağından bağımsız:
 * Sayfam'daki hafta kartı bu sayıyı hesapsız kullanıcıya da gösteriyor.
 */

import { useEffect, useRef } from 'react'
import { sayaciArtir, sayaciCoz, soruBankasiFarki } from './bulut/arkadas/soru-sayaci'
import { ANAHTARLAR, depo } from './depo'
import type { SoruBankasiKaydi } from './soru-bankasi/tip'
import { bugun } from './utils'

/**
 * Tek değişiklikte sayılabilecek en çok yeni soru. Bir test onlarca soru; bunun
 * çok üstü yedek dosyasından geri yükleme gibi toplu bir değişimdir ve günlüğe
 * sayılmaz (sıralamayı şişirmesin).
 */
export const TEK_DEGISIKLIK_EN_COK = 500

export function useSoruSayaci(soruBankasi: SoruBankasiKaydi, hazir: boolean): void {
  const onceki = useRef<SoruBankasiKaydi | null>(null)
  useEffect(() => {
    if (!hazir) return
    if (onceki.current === null) {
      onceki.current = soruBankasi // ilk yükleme taban çizgisi: geçmiş sayılmaz
      return
    }
    const fark = soruBankasiFarki(onceki.current, soruBankasi)
    onceki.current = soruBankasi
    if (fark <= 0 || fark > TEK_DEGISIKLIK_EN_COK) return
    depo.yaz(ANAHTARLAR.soruSayaci, sayaciArtir(sayaciCoz(depo.oku<unknown>(ANAHTARLAR.soruSayaci, {})), bugun(), fark))
  }, [soruBankasi, hazir])
}
