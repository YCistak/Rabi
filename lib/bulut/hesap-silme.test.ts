import { describe, expect, it } from 'vitest'
import { BellekKimlik } from './bellek/kimlik'
import { BellekRizaDeposu } from './bellek/riza'
import { hesabiSilVeTemizle, yenidenGirisIslevi } from './hesap-silme'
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
