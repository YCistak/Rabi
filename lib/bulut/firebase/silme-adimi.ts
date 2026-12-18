import { BulutHatasi } from '../hata'
import { zamanAsimli } from '../zaman-asimi'

/**
 * Hesap silmedeki tek bir Firestore okuma/yazması için sınır (ms). Firestore
 * yazması bağlantı yokken hata vermez, süresiz bekler. iOS WebKit'te yanıt 30 sn'ye
 * kadar gecikebildiğinden (`baslat.ts`) daha kısa tutulmadı.
 */
export const SILME_ADIMI_ZAMAN_ASIMI_MS = 30_000

/** Süre dolarsa silme bu adımda durur: sonraki adımlar ve hesap silme çalışmaz. */
export function silmeAdimi<T>(is: Promise<T>): Promise<T> {
  return zamanAsimli(
    is,
    SILME_ADIMI_ZAMAN_ASIMI_MS,
    () =>
      new BulutHatasi(
        'cevrimdisi',
        'Hesap silinemedi: sunucu zamanında yanıt vermedi. Hesabın duruyor ama çevrimiçi verilerinin bir kısmı silinmiş olabilir. Bağlantını kontrol edip tekrar dene.',
      ),
  )
}
