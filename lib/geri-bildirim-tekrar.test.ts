import { describe, expect, it, vi } from 'vitest'
import { agGeriGeldiginde, GeriBildirimDenemeSaati } from './geri-bildirim-tekrar'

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
