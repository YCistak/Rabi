import { describe, expect, it } from 'vitest'
import { BellekKimlik } from './bellek/kimlik'
import { BellekRizaDeposu } from './bellek/riza'
import { hesabiSilVeTemizle, yasReddiniUygula, yenidenGirisIslevi } from './hesap-silme'
import { silmeHataMetni } from './kimlik-kolu'
import { rizaVer } from './riza'

async function hazirla() {
  const kimlik = new BellekKimlik()
  const depo = new BellekRizaDeposu()
  const giris = await kimlik.girisYap('apple')
  if (!giris.tamam) throw giris.hata
  rizaVer(depo, giris.deger.uid, { yas: '18+', veliOnayi: false, kvkkOnayi: true })
  return { kimlik, depo, uid: giris.deger.uid }
}

describe('hesap silme sırası', () => {
  it('Apple: önce yeniden giriş, sonra silme, en son yerel rıza temizliği', async () => {
    const { kimlik, depo, uid } = await hazirla()
    const sira: string[] = []
    const sonuc = await hesabiSilVeTemizle(kimlik, depo, async () => {
      sira.push(`giris:${depo.oku(uid) ? 'riza-var' : 'riza-yok'}`)
      await yenidenGirisIslevi(kimlik, 'apple')!()
    })
    expect(sonuc.tamam).toBe(true)
    expect(sira).toEqual(['giris:riza-var']) // silme anında rıza daha duruyordu
    expect(kimlik.mevcut()).toBeNull()
    expect(depo.oku(uid)).toBeNull()
  })

  it('silme başarısızsa rıza yerinde kalır; yenidenGirisGerek koduyla döner', async () => {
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

describe('13 yaş altı beyanı', () => {
  it('az önce açılmış e-posta hesabı silinir', async () => {
    const kimlik = new BellekKimlik()
    const depo = new BellekRizaDeposu()
    await kimlik.epostaIleKayit('genc@ornek.test', 'parola123')
    expect(await yasReddiniUygula(kimlik, depo)).toBe('silindi')
    expect(kimlik.mevcut()).toBeNull()
    // Aynı e-postayla yeniden giriş yapılamaz: hesap gerçekten silindi.
    expect((await kimlik.epostaIleGiris('genc@ornek.test', 'parola123')).tamam).toBe(false)
  })

  it('silinemezse çıkış yapılır ve "silinemedi" döner', async () => {
    const kimlik = new BellekKimlik()
    const depo = new BellekRizaDeposu()
    await kimlik.epostaIleKayit('genc@ornek.test', 'parola123')
    kimlik.siradakiHata = 'cevrimdisi'
    expect(await yasReddiniUygula(kimlik, depo)).toBe('silinemedi')
    expect(kimlik.mevcut()).toBeNull()
  })

  it('eskiden açılmış hesapta yalnız çıkış (başka cihazdaki yedeği silinmez)', async () => {
    const kimlik = new BellekKimlik()
    const depo = new BellekRizaDeposu()
    kimlik.saat = () => Date.parse('2026-01-01T00:00:00Z')
    await kimlik.girisYap('google')
    expect(await yasReddiniUygula(kimlik, depo, Date.parse('2026-06-01T00:00:00Z'))).toBe('cikis')
    expect(kimlik.mevcut()).toBeNull()
    expect((await kimlik.girisYap('google')).tamam).toBe(true)
  })

  it('Apple’da yeni hesap için taze Apple girişiyle silinir', async () => {
    const kimlik = new BellekKimlik()
    const depo = new BellekRizaDeposu()
    await kimlik.girisYap('apple')
    const once = kimlik.cagriSayisi
    expect(await yasReddiniUygula(kimlik, depo)).toBe('silindi')
    // hesabiSil + yeniden girisYap('apple')
    expect(kimlik.cagriSayisi - once).toBe(2)
  })
})
