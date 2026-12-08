import type { Sonuc } from '../hata'

export type Saglayici = 'google' | 'apple' | 'eposta'

export interface Kullanici {
  uid: string
  saglayici: Saglayici
  /**
   * Yalnızca kullanıcının kendi ekranında gösterilir; kimlik olarak kullanılmaz
   * ve arkadaşa görünmez (plan §6). Apple "e-postamı gizle" rölesi olabilir.
   */
  eposta?: string
  kullaniciAdi?: string
}

/**
 * Giriş sağlayıcısı soyutlaması. Uygulama kodu yalnız bunu bilir; Firebase
 * (ya da başka bir backend) `lib/bulut/<adapter>/` altında bu arayüzü uygular.
 */
export interface KimlikSaglayici {
  mevcut(): Kullanici | null
  /** Oturum değişimini dinler; abonelik iptal işlevi döner. İlk durumu da bildirir. */
  dinle(fn: (k: Kullanici | null) => void): () => void
  girisYap(s: 'google' | 'apple'): Promise<Sonuc<Kullanici>>
  epostaIleKayit(eposta: string, parola: string): Promise<Sonuc<Kullanici>>
  epostaIleGiris(eposta: string, parola: string): Promise<Sonuc<Kullanici>>
  dogrulamaGonder(): Promise<Sonuc<void>>
  /** Sunucudan hesabı yeniler; e-posta doğrulandı mı bilgisini döner. */
  dogrulamayiYenile(): Promise<Sonuc<boolean>>
  sifreSifirla(eposta: string): Promise<Sonuc<void>>
  epostaDogrulandiMi(): boolean
  cikisYap(): Promise<Sonuc<void>>
  /**
   * `yenidenGiris` taze giriş yaptırır (aynı adapter'ın giriş işlevlerinden
   * biriyle). Apple'da `yenidenGiris` `girisYap('apple')` olmalı; token iptali adapter'ın işidir; iptal olmazsa hesap silinmez.
   */
  hesabiSil(yenidenGiris: () => Promise<void>): Promise<Sonuc<void>>
}
