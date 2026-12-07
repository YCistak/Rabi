import { veriSilmeIsleminiHazirla } from './depo'
import { tumResimleriSil } from './resim-depo'
import { tumSoruCizimleriniSil } from './soru-bankasi/cizim-depo'

/** Üç deponun temizliği tamamlanmadan başarı bildirme. */
export async function cihazVerisiniSifirla(): Promise<boolean> {
  try {
    const yerelVeriyiSil = veriSilmeIsleminiHazirla()
    // Çizim temizliği başarısızsa fotoğraf kayıtlarının bloblarına dokunma.
    await tumSoruCizimleriniSil()
    await tumResimleriSil()
    yerelVeriyiSil()
    return true
  } catch {
    return false
  }
}
