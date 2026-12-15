import { describe, expect, it, vi } from 'vitest'
import { BellekKimlik } from './bellek/kimlik'
import { BellekRizaDeposu } from './bellek/riza'
import { hesabiSilVeTemizle, yenidenGirisAciklamasi, yenidenGirisIslevi } from './hesap-silme'
import { silmeHataMetni } from './kimlik-kolu'
import { kabulKaydet } from './riza'

async function hazirla() {
  const kimlik = new BellekKimlik()
  const depo = new BellekRizaDeposu()
  const giris = await kimlik.girisYap('apple')
  if (!giris.tamam) throw giris.hata
  kabulKaydet(depo, giris.deger.uid)
  return { kimlik, depo, uid: giris.deger.uid }
}

describe('hesap silme sırası', () => {
  it('Apple: önce yeniden giriş, sonra silme, en son yerel kabul kaydı temizliği', async () => {
    const { kimlik, depo, uid } = await hazirla()
    const sira: string[] = []
    const sonuc = await hesabiSilVeTemizle(kimlik, depo, async () => {
      sira.push(`giris:${depo.oku(uid) ? 'kayit-var' : 'kayit-yok'}`)
      await yenidenGirisIslevi(kimlik, 'apple')!()
    })
    expect(sonuc.tamam).toBe(true)
    expect(sira).toEqual(['giris:kayit-var']) // silme anında kayıt daha duruyordu
    expect(kimlik.mevcut()).toBeNull()
    expect(depo.oku(uid)).toBeNull()
  })

  it('silme başarısızsa kayıt yerinde kalır; yenidenGirisGerek koduyla döner', async () => {
    const { kimlik, depo, uid } = await hazirla()
    kimlik.siradakiHata = 'yenidenGirisGerek'
    const sonuc = await hesabiSilVeTemizle(kimlik, depo, async () => {})
    expect(!sonuc.tamam && sonuc.hata.kod).toBe('yenidenGirisGerek')
    expect(depo.oku(uid)).not.toBeNull()
    expect(kimlik.mevcut()).not.toBeNull()
  })

  it('yeniden giriş hatası sonuç olarak döner ve hesap silinmez', async () => {
    const { kimlik, depo, uid } = await hazirla()
    const yeniden = yenidenGirisIslevi(kimlik, 'apple')!
    kimlik.siradakiHata = null
    const sonuc = await hesabiSilVeTemizle(kimlik, depo, async () => {
      kimlik.siradakiHata = 'iptal'
      await yeniden()
    })
    expect(!sonuc.tamam && sonuc.hata.kod).toBe('iptal')
    expect(kimlik.mevcut()?.uid).toBe(uid)
    expect(depo.oku(uid)).not.toBeNull()
  })

  it('oturum yokken silinecek bir şey yoktur', async () => {
    const kimlik = new BellekKimlik()
    const sonuc = await hesabiSilVeTemizle(kimlik, new BellekRizaDeposu(), async () => {})
    expect(!sonuc.tamam && sonuc.hata.kod).toBe('yetki')
  })

  it('yeniden giriş yalnız Apple için yerli oturum ister', async () => {
    const kimlik = new BellekKimlik()
    const girisYap = vi.spyOn(kimlik, 'girisYap')
    await yenidenGirisIslevi(kimlik, 'apple')!()
    await yenidenGirisIslevi(kimlik, 'google')!()
    expect(girisYap).toHaveBeenNthCalledWith(1, 'apple', { yerliOturumla: true })
    expect(girisYap).toHaveBeenNthCalledWith(2, 'google', { yerliOturumla: false })
  })

  it('e-posta hesabında yeniden giriş işlevi yoktur; Türkçe hata metinleri', () => {
    expect(yenidenGirisIslevi(new BellekKimlik(), 'eposta')).toBeNull()
    expect(silmeHataMetni('yenidenGirisGerek', 'x')).toContain('yeniden giriş')
    expect(silmeHataMetni('gecersiz', 'x')).toContain('Hesap silinemedi')
    expect(silmeHataMetni('cevrimdisi', 'Bağlantı yok.')).toBe('Bağlantı yok.')
  })
})

describe('hesap silmede bulut yedeği', () => {
  it('bulut yedeği taze girişten sonra, hesaptan önce silinir', async () => {
    const { kimlik, depo } = await hazirla()
    const { BellekDepo } = await import('./bellek/depo')
    const bulut = new BellekDepo()
    bulut.disaridanYaz('ayarlar', '{}')
    const sira: string[] = []
    const sonuc = await hesabiSilVeTemizle(
      kimlik,
      depo,
      async () => {
        sira.push('giris')
        await yenidenGirisIslevi(kimlik, 'apple')!()
      },
      async () => {
        sira.push(`bulut:${kimlik.mevcut() ? 'hesap-var' : 'hesap-yok'}`)
        return bulut.tumunuSil()
      },
    )
    expect(sonuc.tamam).toBe(true)
    expect(sira).toEqual(['giris', 'bulut:hesap-var'])
    expect(bulut.belgeSayisi).toBe(0)
  })

  it('bulut yedeği silinemezse hesap da silinmez', async () => {
    const { kimlik, depo, uid } = await hazirla()
    const sonuc = await hesabiSilVeTemizle(kimlik, depo, async () => {}, async () => ({
      tamam: false,
      hata: new (await import('./hata')).BulutHatasi('cevrimdisi', 'yok'),
    }))
    expect(sonuc.tamam).toBe(false)
    expect(kimlik.mevcut()?.uid).toBe(uid)
    expect(depo.oku(uid)).not.toBeNull()
  })
})

describe('yeniden giriş açıklaması', () => {
  it('Apple ve Google için aynı metin, sağlayıcı adı farklı', () => {
    const a = yenidenGirisAciklamasi('apple')
    const g = yenidenGirisAciklamasi('google')
    expect(a?.baslik).toBe('Hesap silinsin mi?')
    expect(a?.aciklama).toBe('Hesabın ve tüm verilerin kalıcı olarak hemen silinecek. Bunun sen olduğunu doğrulamak için Apple ile bir kez daha giriş yapacaksın.')
    expect(g?.aciklama).toBe(a?.aciklama.replace('Apple', 'Google'))
    expect(a?.onayMetni).toBe('Sil')
  })

  it('e-posta hesabında pencere yok; mevcut akış bozulmaz', () => {
    expect(yenidenGirisAciklamasi('eposta')).toBeNull()
  })
})
