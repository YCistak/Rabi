import { describe, expect, it } from 'vitest'
import { BellekKimlik } from './kimlik'
import type { Kullanici } from '../arayuzler/kimlik'

describe('BellekKimlik — kimlik akışı', () => {
  it('e-posta ile kayıt oturum açar, doğrulanmamış başlar, doğrulama gönderilir', async () => {
    const k = new BellekKimlik()
    const s = await k.epostaIleKayit('Ali@Ornek.test', 'gizli-parola')
    expect(s.tamam).toBe(true)
    expect(k.mevcut()?.saglayici).toBe('eposta')
    expect(k.epostaDogrulandiMi()).toBe(false)

    expect((await k.dogrulamaGonder()).tamam).toBe(true)
    expect(k.gonderilenler).toEqual([{ tur: 'dogrulama', eposta: 'ali@ornek.test' }])

    // Bağlantıya tıklanmadan yenileme hâlâ doğrulanmamış der.
    expect(await k.dogrulamayiYenile()).toEqual({ tamam: true, deger: false })
    k.dogrulamaBaglantisinaTikla('ali@ornek.test')
    expect(await k.dogrulamayiYenile()).toEqual({ tamam: true, deger: true })
    expect(k.epostaDogrulandiMi()).toBe(true)
  })

  it('kayıtta geçersiz e-posta, kısa parola ve çift kayıt reddedilir', async () => {
    const k = new BellekKimlik()
    const kotu = await k.epostaIleKayit('eposta-degil', 'gizli-parola')
    expect(!kotu.tamam && kotu.hata.kod).toBe('gecersiz')
    const kisa = await k.epostaIleKayit('a@b.test', '1234567')
    expect(!kisa.tamam && kisa.hata.kod).toBe('gecersiz')
    await k.epostaIleKayit('a@b.test', 'gizli-parola')
    const cift = await k.epostaIleKayit('A@b.test', 'baska-parola')
    expect(!cift.tamam && cift.hata.kod).toBe('cakisma')
  })

  it('yanlış parola ile var olmayan hesap aynı hatayı verir', async () => {
    const k = new BellekKimlik()
    await k.epostaIleKayit('a@b.test', 'gizli-parola')
    await k.cikisYap()
    const yanlis = await k.epostaIleGiris('a@b.test', 'yanlis-parola')
    const yok = await k.epostaIleGiris('yok@b.test', 'gizli-parola')
    expect(!yanlis.tamam && yanlis.hata.kod).toBe('yetki')
    expect(!yok.tamam && yok.hata.kod).toBe('yetki')
    expect(k.mevcut()).toBeNull()
    expect((await k.epostaIleGiris('a@b.test', 'gizli-parola')).tamam).toBe(true)
  })

  it('Google ve Apple girişi doğrulanmış hesapla açılır', async () => {
    const k = new BellekKimlik()
    const g = await k.girisYap('google')
    expect(g.tamam && g.deger.saglayici).toBe('google')
    expect(k.epostaDogrulandiMi()).toBe(true)
    await k.girisYap('apple')
    expect(k.mevcut()?.saglayici).toBe('apple')
  })

  it('dinleyici ilk durumu ve değişimleri bildirir, abonelik iptal edilir', async () => {
    const k = new BellekKimlik()
    const goruldu: Array<Kullanici | null> = []
    const iptal = k.dinle((u) => goruldu.push(u))
    await k.girisYap('google')
    await k.cikisYap()
    iptal()
    await k.girisYap('apple')
    expect(goruldu.map((u) => u?.uid ?? null)).toEqual([null, 'google-1', null])
  })

  it('şifre sıfırlama hesap olmasa da başarılı döner', async () => {
    const k = new BellekKimlik()
    expect((await k.sifreSifirla('yok@b.test')).tamam).toBe(true)
    expect(k.gonderilenler[0]).toEqual({ tur: 'sifirlama', eposta: 'yok@b.test' })
  })

  it('enjekte edilen hata bir işlemi düşürür, sonraki işlem normal çalışır', async () => {
    const k = new BellekKimlik()
    k.siradakiHata = 'cevrimdisi'
    const s = await k.girisYap('google')
    expect(!s.tamam && s.hata.kod).toBe('cevrimdisi')
    expect(k.mevcut()).toBeNull()
    expect((await k.girisYap('google')).tamam).toBe(true)
  })

  it('hesap silme yeniden giriş ister ve hesabı kaldırır', async () => {
    const k = new BellekKimlik()
    await k.epostaIleKayit('a@b.test', 'gizli-parola')
    let yenidenGirisCagrildi = false
    const s = await k.hesabiSil(async () => {
      yenidenGirisCagrildi = true
      await k.epostaIleGiris('a@b.test', 'gizli-parola')
    })
    expect(s.tamam).toBe(true)
    expect(yenidenGirisCagrildi).toBe(true)
    expect(k.mevcut()).toBeNull()
    const tekrar = await k.epostaIleGiris('a@b.test', 'gizli-parola')
    expect(tekrar.tamam).toBe(false)
  })

  it('yeniden giriş başka hesapla yapılırsa silme durur', async () => {
    const k = new BellekKimlik()
    await k.epostaIleKayit('a@b.test', 'gizli-parola')
    await k.epostaIleKayit('c@d.test', 'gizli-parola')
    await k.cikisYap()
    await k.epostaIleGiris('a@b.test', 'gizli-parola')
    const s = await k.hesabiSil(async () => {
      await k.epostaIleGiris('c@d.test', 'gizli-parola')
    })
    expect(s.tamam).toBe(false)
    expect(k.mevcut()?.eposta).toBe('c@d.test')
  })

  it('oturum yokken oturum isteyen işlemler yetki hatası verir', async () => {
    const k = new BellekKimlik()
    const a = await k.dogrulamaGonder()
    const b = await k.hesabiSil(async () => {})
    expect(!a.tamam && a.hata.kod).toBe('yetki')
    expect(!b.tamam && b.hata.kod).toBe('yetki')
  })

  describe('epostaIleDevam (tek adımlı giriş)', () => {
    it('hesap yoksa açar (yeniHesap), doğrulanmamış başlar', async () => {
      const k = new BellekKimlik()
      const s = await k.epostaIleDevam('Yeni@Ornek.test', 'gizli-parola')
      expect(s.tamam && s.deger.yeniHesap).toBe(true)
      expect(k.mevcut()?.eposta).toBe('yeni@ornek.test')
      expect(k.epostaDogrulandiMi()).toBe(false)
    })

    it('hesap varsa doğru parolayla girer (yeniHesap yok)', async () => {
      const k = new BellekKimlik()
      await k.epostaIleKayit('a@b.test', 'gizli-parola')
      await k.cikisYap()
      const s = await k.epostaIleDevam('a@b.test', 'gizli-parola')
      expect(s.tamam && s.deger.yeniHesap).toBe(false)
      expect(k.mevcut()?.eposta).toBe('a@b.test')
    })

    it('hesap varsa yanlış parolayla "Şifre yanlış" verir, yeni hesap açmaz', async () => {
      const k = new BellekKimlik()
      await k.epostaIleKayit('a@b.test', 'gizli-parola')
      await k.cikisYap()
      const s = await k.epostaIleDevam('a@b.test', 'yanlis-parola')
      expect(!s.tamam && s.hata.kod).toBe('yetki')
      expect(!s.tamam && s.hata.message).toContain('Şifre yanlış')
      expect(k.mevcut()).toBeNull()
    })

    it('kısa parola hesap açmayı reddeder', async () => {
      const k = new BellekKimlik()
      const s = await k.epostaIleDevam('a@b.test', '123')
      expect(!s.tamam && s.hata.kod).toBe('gecersiz')
      expect(k.mevcut()).toBeNull()
    })
  })
})
