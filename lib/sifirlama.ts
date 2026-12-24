import { veriSilmeIsleminiHazirla } from './depo'
import { geriYuklemeKopyasiniSil } from './geri-yukleme-kopyasi'
import { tumResimleriSil } from './resim-depo'
import { tumSoruCizimleriniSil } from './soru-bankasi/cizim-depo'

/** Dört deponun temizliği tamamlanmadan başarı bildirme. */
export async function cihazVerisiniSifirla(): Promise<boolean> {
  try {
    const yerelVeriyiSil = veriSilmeIsleminiHazirla()
    // Çizim temizliği başarısızsa fotoğraf kayıtlarının bloblarına dokunma.
    await tumSoruCizimleriniSil()
    await tumResimleriSil()
    // Yedek yüklemeden önce alınan kopya da verinin kendisi; kalmamalı.
    await geriYuklemeKopyasiniSil()
    yerelVeriyiSil()
    return true
  } catch {
    return false
  }
}
