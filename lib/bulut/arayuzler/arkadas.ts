import type { Sonuc } from '../hata'

/** TASLAK (Faz 2-3): arkadaş ve haftalık özet sözleşmesi. Faz 0'da uygulanmaz. */
export interface ArkadasKarti {
  uid: string
  kullaniciAdi: string
  rozetSayisi: number
}

export interface GunOzeti {
  /** Faz 3'te belirlenecek; şimdilik yalnız yer tutucu alanlar. */
  soruSayisi: number
  odakDakika: number
}

export interface HaftalikOzet {
  uid: string
  haftaKodu: string
  gunler: GunOzeti[]
  /** Epoch ms. */
  guncelleme: number
}

export interface ArkadasServisi {
  kodum(): Promise<Sonuc<string>>
  kodlaIstekGonder(kod: string): Promise<Sonuc<void>>
  gelenIstekler(): Promise<Sonuc<ArkadasKarti[]>>
  istegiYanitla(uid: string, kabul: boolean): Promise<Sonuc<void>>
  arkadaslar(): Promise<Sonuc<ArkadasKarti[]>>
  engelle(uid: string): Promise<Sonuc<void>>
  sikayetEt(uid: string, sebep: 'rahatsiz' | 'sahte' | 'diger'): Promise<Sonuc<void>>
  ozetYaz(o: Omit<HaftalikOzet, 'guncelleme'>): Promise<Sonuc<void>>
  /** Yalnız arkadaşlar, önbellekli. */
  siralamaOku(haftaKodu: string): Promise<Sonuc<HaftalikOzet[]>>
}
