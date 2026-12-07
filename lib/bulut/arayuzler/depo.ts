import type { Sonuc } from '../hata'

/**
 * TASLAK (Faz 1'de doldurulacak): bulut yedeği için belge zarfı. Faz 0'da
 * hiçbir adapter bunu uygulamaz; yalnız sözleşmenin yeri ayrılıyor.
 */
export interface BelgeZarfi {
  anahtar: string
  yil?: number
  semaSurumu: number
  surum: number
  icerik: string
  boyut: number
  /** Epoch ms. */
  guncelleme: number
}

export interface BulutDepo {
  oku(anahtar: string, yil?: number): Promise<Sonuc<BelgeZarfi | null>>
  /** `cakisma` dönebilir (beklenen sürüm tutmadıysa). */
  yazToplu(
    yazimlar: Array<{ zarf: Omit<BelgeZarfi, 'guncelleme'>; beklenenSurum: number | null }>,
  ): Promise<Sonuc<void>>
  listele(): Promise<Sonuc<Array<Pick<BelgeZarfi, 'anahtar' | 'yil' | 'surum' | 'boyut'>>>>
  tumunuSil(): Promise<Sonuc<void>>
}
