import { describe, expect, it, vi } from 'vitest'
import { agGeriGeldiginde, GeriBildirimDenemeSaati, GeriBildirimIslemSirasi } from './geri-bildirim-tekrar'

describe('bekleyen geri bildirimleri yeniden deneme', () => {
  it('bağlantı geri geldiğinde az önceki başarısız denemeyi beklemez', () => {
    const saat = new GeriBildirimDenemeSaati()
    saat.elleGonderildi(100)
    expect(saat.baslat('gorunur', 500)).toBe(false)
    expect(saat.baslat('baglanti', 500)).toBe(true)
  })

  it('peş peşe online olayları ve görünürlük değişimleri yeni deneme açmaz', () => {
    const saat = new GeriBildirimDenemeSaati()
    expect(saat.baslat('baglanti', 1_000)).toBe(true)
    expect(saat.baslat('baglanti', 35_000)).toBe(false)
    expect(saat.baslat('gorunur', 60_999)).toBe(false)
    expect(saat.baslat('baglanti', 61_000)).toBe(true)
  })

  it('yalnız online olayını dinler ve dinleyiciyi kaldırabilir', () => {
    const hedef = new EventTarget()
    const dene = vi.fn()
    const ayir = agGeriGeldiginde(hedef, dene)
    hedef.dispatchEvent(new Event('offline'))
    hedef.dispatchEvent(new Event('online'))
    ayir()
    hedef.dispatchEvent(new Event('online'))
    expect(dene).toHaveBeenCalledOnce()
  })
})

describe('geri bildirim işlem sırası', () => {
  it.each([true, false])('önceki deneme sürerken online olayını bir kez sıraya alır (başarı: %s)', async (basarili) => {
    const sira = new GeriBildirimIslemSirasi()
    const gonder = vi.fn(async (_kimlik: string) => {})
    let bekliyor = true
    let bitir!: () => void
    const bekle = new Promise<void>((coz) => { bitir = coz })
    const elle = sira.sirayaAl(async () => {
      await gonder('a')
      await bekle
      if (basarili) bekliyor = false
    })
    await Promise.resolve()
    const dene = async () => { if (bekliyor) await gonder('a') }
    const baglandi = sira.yenidenDene('baglanti', dene)
    const tekrar = sira.yenidenDene('baglanti', dene)
    expect(gonder).toHaveBeenCalledOnce()
    bitir()
    await Promise.all([elle, baglandi, tekrar])
    expect(gonder).toHaveBeenCalledTimes(basarili ? 1 : 2)
  })

  it('reddedilen işlem daha sonra sıradaki gönderimi engellemez', async () => {
    const sira = new GeriBildirimIslemSirasi()
    const hata = sira.sirayaAl(async () => { throw new Error('Ağ hatası') })
    const sonraki = sira.sirayaAl(async () => 'gönderildi')
    await expect(hata).rejects.toThrow('Ağ hatası')
    await expect(sonraki).resolves.toBe('gönderildi')
  })
})
