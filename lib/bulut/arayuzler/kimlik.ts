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
  /** Hesabın açıldığı an (epoch ms), sağlayıcı biliyorsa. */
  olusturma?: number
}

/**
 * Giriş sağlayıcısı soyutlaması. Uygulama kodu yalnız bunu bilir; Firebase
 * (ya da başka bir backend) `lib/bulut/<adapter>/` altında bu arayüzü uygular.
 */
/** `girisYap` için isteğe bağlı ayarlar. */
export interface GirisSecenegi {
  /**
   * Yerli (native) oturum da açılsın. Yalnız hesap silmedeki taze Apple girişi için:
   * Apple token iptali yerli Firebase oturumuna bakar. Normal girişte kapalı kalır
   * (oturumu JS SDK tutar). Yerli oturumu olmayan adapter'lar yok sayar.
   */
  yerliOturumla?: boolean
}

/** Hesap silme başarılı bittiğinde ek bilgi. */
export interface HesapSilmeSonucu {
  /**
   * Apple token iptali başarısız oldu ya da zaman aşımına uğradı; hesap yine de silindi.
   * Kullanıcı bağlantıyı Apple ayarlarından elle kaldırmalı.
   */
  appleBaglantisiKaldirilamadi: boolean
}

export interface KimlikSaglayici {
  mevcut(): Kullanici | null
  /** Oturum değişimini dinler; abonelik iptal işlevi döner. İlk durumu da bildirir. */
  dinle(fn: (k: Kullanici | null) => void): () => void
  girisYap(s: 'google' | 'apple', secenek?: GirisSecenegi): Promise<Sonuc<Kullanici>>
  epostaIleKayit(eposta: string, parola: string): Promise<Sonuc<Kullanici>>
  epostaIleGiris(eposta: string, parola: string): Promise<Sonuc<Kullanici>>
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
   * biriyle). Apple'da `yenidenGiris` `girisYap('apple', { yerliOturumla: true })` olmalı;
   * token iptali adapter'ın işidir. İptal başarısız olursa ya da zaman aşımına uğrarsa
   * hesap yine silinir ve `appleBaglantisiKaldirilamadi` true döner.
   *
   * `onceSil`: taze girişten sonra, hesap silinmeden ÖNCE çalışır (bulut yedek
   * belgeleri; hesap silinince Rules artık izin vermez). Başarısızsa hesap
   * silinmez, hata döner.
   */
  hesabiSil(
    yenidenGiris: () => Promise<void>,
    onceSil?: () => Promise<Sonuc<void>>,
  ): Promise<Sonuc<HesapSilmeSonucu>>
}
