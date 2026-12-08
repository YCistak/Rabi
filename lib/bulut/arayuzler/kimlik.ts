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
  /**
   * Hesabın açıldığı an (epoch ms), sağlayıcı biliyorsa. 13 yaş altı beyanında
   * "az önce açılmış hesap" silinir (`hesap-silme.ts` → `yasReddiniUygula`).
   */
  olusturma?: number
}

/**
 * Giriş sağlayıcısı soyutlaması. Uygulama kodu yalnız bunu bilir; Firebase
 * (ya da başka bir backend) `lib/bulut/<adapter>/` altında bu arayüzü uygular.
 */
/** Tek adımlı e-posta girişinin sonucu: `yeniHesap` doğruysa hesap bu çağrıda açıldı. */
export type EpostaDevamSonucu = { kullanici: Kullanici; yeniHesap: boolean }

export interface KimlikSaglayici {
  mevcut(): Kullanici | null
  /** Oturum değişimini dinler; abonelik iptal işlevi döner. İlk durumu da bildirir. */
  dinle(fn: (k: Kullanici | null) => void): () => void
  girisYap(s: 'google' | 'apple'): Promise<Sonuc<Kullanici>>
  epostaIleKayit(eposta: string, parola: string): Promise<Sonuc<Kullanici>>
  epostaIleGiris(eposta: string, parola: string): Promise<Sonuc<Kullanici>>
  /**
   * Tek adımlı e-posta girişi: önce giriş dener; hesap yoksa (ya da e-posta
   * numaralandırma koruması yüzünden "geçersiz kimlik" geldiyse) hesap açar.
   * Hesap açılırsa doğrulama e-postasını ÇAĞIRAN gönderir (`dogrulamaGonder`).
   * Hesap varsa ve parola yanlışsa `yetki` ("Şifre yanlış") döner.
   */
  epostaIleDevam(eposta: string, parola: string): Promise<Sonuc<EpostaDevamSonucu>>
  dogrulamaGonder(): Promise<Sonuc<void>>
  /**
   * Sunucudan hesabı yeniler ve kimlik jetonunu tazeler (kurallar `email_verified`
   * iddiasını jetondan okur); e-posta doğrulandı mı bilgisini döner.
   */
  dogrulamayiYenile(): Promise<Sonuc<boolean>>
  sifreSifirla(eposta: string): Promise<Sonuc<void>>
  epostaDogrulandiMi(): boolean
  cikisYap(): Promise<Sonuc<void>>
  /**
   * `yenidenGiris` taze giriş yaptırır (aynı adapter'ın giriş işlevlerinden
   * biriyle). Apple'da `yenidenGiris` `girisYap('apple')` olmalı; token iptali adapter'ın işidir; iptal olmazsa hesap silinmez.
   *
   * `onceSil`: taze girişten sonra, hesap silinmeden ÖNCE çalışır (bulut yedek
   * belgeleri; hesap silinince Rules artık izin vermez). Başarısızsa hesap
   * silinmez, hata döner.
   */
  hesabiSil(yenidenGiris: () => Promise<void>, onceSil?: () => Promise<Sonuc<void>>): Promise<Sonuc<void>>
}
