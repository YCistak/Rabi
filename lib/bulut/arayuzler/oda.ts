import type { Sonuc } from '../hata'

/** TASLAK (Faz 4): ortak oda / presence sözleşmesi. Faz 0'da uygulanmaz. */
export type OdaDurumu = 'calisiyor' | 'mola'

export interface OdaUyesi {
  uid: string
  kullaniciAdi: string
  durum: OdaDurumu
}

export interface OdaServisi {
  katil(odaKodu: string, durum: OdaDurumu): Promise<Sonuc<void>>
  durumGuncelle(d: OdaDurumu): Promise<Sonuc<void>>
  uyeleriDinle(odaKodu: string, fn: (u: OdaUyesi[]) => void): () => void
  ayril(): Promise<Sonuc<void>>
}
