import { BulutHatasi, basarisiz, tamam, tamamBos, type BulutHataKodu, type Sonuc } from '../hata'
import type { EpostaDevamSonucu, KimlikSaglayici, Kullanici, Saglayici } from '../arayuzler/kimlik'

type Hesap = { uid: string; eposta: string; parola: string | null; saglayici: Saglayici; dogrulandi: boolean; olusturma: number }

/**
 * Bellek içi sahte kimlik sağlayıcı — testler ve ön izleme için.
 *
 * Gerçek adapter'ın gözlemlenebilir davranışını taklit eder (e-posta doğrulama
 * durumu, yanlış parola, çift kayıt, çıkış sonrası dinleyiciler) ve arızaları
 * enjekte etmeye izin verir. Hiçbir ağ çağrısı yapmaz; `cagriSayisi` ise
 * "rıza/bayrak yokken hiç çağrı olmadı" testlerinin sayacıdır.
 */
export class BellekKimlik implements KimlikSaglayici {
  /** Dışarıdan yapılan her işlem çağrısı (sorgular hariç) bir artar. */
  cagriSayisi = 0
  /** Dolu ise bir sonraki işlem bu hatayla biter ve alan sıfırlanır. */
  siradakiHata: BulutHataKodu | null = null
  /** `girisYap('google'|'apple')` bu hesabı döndürür; testler değiştirebilir. */
  sosyalHesaplar: Record<'google' | 'apple', { uid: string; eposta: string }> = {
    google: { uid: 'google-1', eposta: 'google@ornek.test' },
    apple: { uid: 'apple-1', eposta: 'apple@ornek.test' },
  }
  /** Gönderilen e-postaların günlüğü (doğrulama / sıfırlama). */
  readonly gonderilenler: Array<{ tur: 'dogrulama' | 'sifirlama'; eposta: string }> = []

  private hesaplar = new Map<string, Hesap>()
  private oturum: Hesap | null = null
  private dinleyiciler = new Set<(k: Kullanici | null) => void>()
  private sayac = 0

  /** Hesap açılış zamanı için saat; testler ileri sarabilir. */
  saat: () => number = () => Date.now()

  private kullanici(h: Hesap | null): Kullanici | null {
    return h ? { uid: h.uid, saglayici: h.saglayici, eposta: h.eposta, olusturma: h.olusturma } : null
  }

  private bildir() {
    const k = this.kullanici(this.oturum)
    for (const fn of this.dinleyiciler) fn(k)
  }

  /** İşlemin başında: sayacı artırır, enjekte hata varsa döndürür. */
  private basla(): Sonuc<never> | null {
    this.cagriSayisi += 1
    if (this.siradakiHata) {
      const kod = this.siradakiHata
      this.siradakiHata = null
      return basarisiz(kod, 'Sahte hata')
    }
    return null
  }

  mevcut(): Kullanici | null {
    return this.kullanici(this.oturum)
  }

  dinle(fn: (k: Kullanici | null) => void): () => void {
    this.dinleyiciler.add(fn)
    fn(this.mevcut())
    return () => {
      this.dinleyiciler.delete(fn)
    }
  }

  async girisYap(s: 'google' | 'apple'): Promise<Sonuc<Kullanici>> {
    const hata = this.basla()
    if (hata) return hata
    const bilgi = this.sosyalHesaplar[s]
    const onceki = this.hesaplar.get(bilgi.uid)
    const hesap: Hesap = { ...bilgi, parola: null, saglayici: s, dogrulandi: true, olusturma: onceki?.olusturma ?? this.saat() }
    this.hesaplar.set(hesap.uid, hesap)
    this.oturum = hesap
    this.bildir()
    return tamam(this.kullanici(hesap) as Kullanici)
  }

  async epostaIleKayit(eposta: string, parola: string): Promise<Sonuc<Kullanici>> {
    const hata = this.basla()
    if (hata) return hata
    const e = eposta.trim().toLowerCase()
    if (!e.includes('@')) return basarisiz('gecersiz', 'E-posta adresi geçersiz.')
    if (parola.length < 8) return basarisiz('gecersiz', 'Parola en az 8 karakter olmalı.')
    if (this.eposta(e)) return basarisiz('cakisma', 'Bu e-posta ile hesap var.')
    this.sayac += 1
    const hesap: Hesap = { uid: `eposta-${this.sayac}`, eposta: e, parola, saglayici: 'eposta', dogrulandi: false, olusturma: this.saat() }
    this.hesaplar.set(hesap.uid, hesap)
    this.oturum = hesap
    this.bildir()
    return tamam(this.kullanici(hesap) as Kullanici)
  }

  async epostaIleGiris(eposta: string, parola: string): Promise<Sonuc<Kullanici>> {
    const hata = this.basla()
    if (hata) return hata
    const hesap = this.eposta(eposta.trim().toLowerCase())
    // Hesap yok ile parola yanlış aynı hata: e-posta numaralandırmasını sızdırmaz.
    if (!hesap || hesap.parola === null || hesap.parola !== parola) {
      return basarisiz('yetki', 'E-posta ya da parola yanlış.')
    }
    this.oturum = hesap
    this.bildir()
    return tamam(this.kullanici(hesap) as Kullanici)
  }

  async epostaIleDevam(eposta: string, parola: string): Promise<Sonuc<EpostaDevamSonucu>> {
    const e = eposta.trim().toLowerCase()
    const hesap = this.eposta(e)
    // Gerçek adapter gibi: önce giriş; olmazsa (hesap yok ya da yanlış parola) kayıt dener.
    if (hesap && hesap.parola !== null && hesap.parola === parola) {
      const g = await this.epostaIleGiris(eposta, parola)
      return g.tamam ? tamam({ kullanici: g.deger, yeniHesap: false }) : g
    }
    if (hesap) {
      const hata = this.basla()
      return hata ?? basarisiz('yetki', 'Şifre yanlış.')
    }
    const k = await this.epostaIleKayit(eposta, parola)
    return k.tamam ? tamam({ kullanici: k.deger, yeniHesap: true }) : k
  }

  async dogrulamaGonder(): Promise<Sonuc<void>> {
    const hata = this.basla()
    if (hata) return hata
    if (!this.oturum) return basarisiz('yetki', 'Oturum yok.')
    this.gonderilenler.push({ tur: 'dogrulama', eposta: this.oturum.eposta })
    return tamamBos()
  }

  async dogrulamayiYenile(): Promise<Sonuc<boolean>> {
    const hata = this.basla()
    if (hata) return hata
    if (!this.oturum) return basarisiz('yetki', 'Oturum yok.')
    return tamam(this.oturum.dogrulandi)
  }

  async sifreSifirla(eposta: string): Promise<Sonuc<void>> {
    const hata = this.basla()
    if (hata) return hata
    // Hesap olsun olmasın başarılı döner (numaralandırma koruması).
    this.gonderilenler.push({ tur: 'sifirlama', eposta: eposta.trim().toLowerCase() })
    return tamamBos()
  }

  epostaDogrulandiMi(): boolean {
    return this.oturum?.dogrulandi ?? false
  }

  async cikisYap(): Promise<Sonuc<void>> {
    const hata = this.basla()
    if (hata) return hata
    this.oturum = null
    this.bildir()
    return tamamBos()
  }

  async hesabiSil(yenidenGiris: () => Promise<void>, onceSil?: () => Promise<Sonuc<void>>): Promise<Sonuc<void>> {
    const hata = this.basla()
    if (hata) return hata
    if (!this.oturum) return basarisiz('yetki', 'Oturum yok.')
    const silinecek = this.oturum.uid
    try {
      await yenidenGiris()
    } catch (e) {
      // Gerçek adapter gibi: yeniden girişin hatası sonuç olarak döner.
      return basarisiz(e instanceof BulutHatasi ? e.kod : 'bilinmeyen', e instanceof Error ? e.message : 'Yeniden giriş başarısız.')
    }
    // Yeniden giriş başka hesaba geçtiyse silme durur: yanlış hesap silinmez.
    if (this.oturum?.uid !== silinecek) return basarisiz('yetki', 'Yeniden giriş aynı hesapla yapılmadı.')
    if (onceSil) {
      const temizlik = await onceSil()
      if (!temizlik.tamam) return temizlik
    }
    this.hesaplar.delete(silinecek)
    this.oturum = null
    this.bildir()
    return tamamBos()
  }

  /** Test yardımcısı: e-posta doğrulama bağlantısına tıklanmış gibi davranır. */
  dogrulamaBaglantisinaTikla(eposta: string): void {
    const h = this.eposta(eposta.trim().toLowerCase())
    if (h) h.dogrulandi = true
  }

  private eposta(e: string): Hesap | undefined {
    for (const h of this.hesaplar.values()) if (h.eposta === e && h.saglayici === 'eposta') return h
    return undefined
  }
}
