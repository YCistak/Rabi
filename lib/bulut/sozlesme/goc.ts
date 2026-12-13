import { basarisiz, tamam, type Sonuc } from '../hata'
import { defterKaydi } from './kayit-defteri'

/**
 * İçerik göç zinciri (plan §8.3). Anahtar başına `sürüm → bir sonraki
 * sürüme çeviren işlev`. Bulut belgesinin `semaSurumu` güncelden küçükse
 * zincir sırayla çalışır; büyükse (yeni uygulamanın yazdığı belge) okuma
 * reddedilir ve yazma durur: eski uygulama yeni belgeyi bozmasın.
 *
 * Şu an bütün anahtarlar sürüm 1; zincir boş. Yeni şema gelince örnek:
 *   GOCLER.denemeler = { 1: (v1) => v2 }  ve defterde semaSurumu: 2.
 */
export type GocZinciri = Record<number, (eski: unknown) => unknown>

export const GOCLER: Partial<Record<string, GocZinciri>> = {}

export function icerigiGocEt(
  anahtar: string,
  semaSurumu: number,
  veri: unknown,
  gocler: Partial<Record<string, GocZinciri>> = GOCLER,
  guncelSurum: number | undefined = defterKaydi(anahtar)?.semaSurumu,
): Sonuc<unknown> {
  if (guncelSurum === undefined) return basarisiz('gecersiz', 'Bilinmeyen yedek anahtarı.')
  if (!Number.isInteger(semaSurumu) || semaSurumu < 1) return basarisiz('sema', 'Yedek belgesinin sürümü okunamadı.')
  if (semaSurumu > guncelSurum) {
    return basarisiz('sema', 'Bulut yedeği uygulamanın daha yeni bir sürümüyle yazılmış. Uygulamayı güncelle.')
  }
  let deger = veri
  for (let s = semaSurumu; s < guncelSurum; s++) {
    const adim = gocler[anahtar]?.[s]
    if (!adim) return basarisiz('sema', `Yedek biçimi ${s} → ${s + 1} çevrilemedi.`)
    deger = adim(deger)
  }
  return tamam(deger)
}
