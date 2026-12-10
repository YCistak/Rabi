import { describe, expect, it } from 'vitest'
import { ANAHTARLAR } from './depo'
import { kopyaHazirla, kopyayiUygula } from './geri-yukleme-kopyasi'

function sahteDepo(baslangic: Record<string, string> = {}) {
  const veri = new Map(Object.entries(baslangic))
  return {
    veri,
    getItem: (a: string) => veri.get(a) ?? null,
    setItem: (a: string, d: string) => void veri.set(a, d),
    removeItem: (a: string) => void veri.delete(a),
  }
}

describe('geri yükleme kopyası', () => {
  it('yükleme öncesine döner: değişeni geri yazar, yeni ekleneni siler', () => {
    const depo = sahteDepo({ [ANAHTARLAR.denemeler]: '[1]', [ANAHTARLAR.ayarlar]: '{"ad":"A"}' })
    const kopya = kopyaHazirla(depo, new Date('2026-12-10T12:00:00Z'))
    depo.setItem(ANAHTARLAR.denemeler, '[2]')
    depo.setItem(ANAHTARLAR.hedef, '{"bozuk":true}')
    kopyayiUygula(kopya, depo)
    expect(depo.getItem(ANAHTARLAR.denemeler)).toBe('[1]')
    expect(depo.getItem(ANAHTARLAR.ayarlar)).toBe('{"ad":"A"}')
    expect(depo.getItem(ANAHTARLAR.hedef)).toBeNull()
    expect(kopya.tarih).toBe('2026-12-10T12:00:00.000Z')
  })

  it('bilinmeyen anahtara dokunmaz', () => {
    const depo = sahteDepo({ baska: 'x' })
    kopyayiUygula({ tarih: '', kayitlar: { baska: null, 'rabi-yeni': 'y' } }, depo)
    expect(depo.getItem('baska')).toBe('x')
    expect(depo.getItem('rabi-yeni')).toBeNull()
  })
})
