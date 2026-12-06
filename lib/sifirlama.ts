import { tumVeriyiSil } from './depo'
import { tumResimleriSil } from './resim-depo'
import { tumSoruCizimleriniSil } from './soru-bankasi/cizim-depo'

/** İki ayrı IndexedDB deposu da temizlenmeden sıfırlamayı tamamlanmış sayma. */
export async function cihazVerisiniSifirla(): Promise<boolean> {
  const sonuclar = await Promise.allSettled([tumResimleriSil(), tumSoruCizimleriniSil()])
  if (sonuclar.some((sonuc) => sonuc.status === 'rejected')) return false
  tumVeriyiSil()
  return true
}
