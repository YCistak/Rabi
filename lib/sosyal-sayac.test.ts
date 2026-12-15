import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from './depo'
import { davetResmiYereldeAcikMi, sosyalSayaciCoz, sosyalSayaciHesapla, sosyalSayaciOku, sosyalSayaciYaz } from './sosyal-sayac'
import { DAVET_ODULU, davetPenceresiAcikMi, davetResmiMi } from './davet-odulu'

function sahteDepo(veri: Record<string, unknown> = {}) {
  const depo = new Map(Object.entries(veri).map(([k, v]) => [k, JSON.stringify(v)]))
  vi.stubGlobal('window', {})
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => depo.get(k) ?? null,
    setItem: (k: string, v: string) => void depo.set(k, v),
    removeItem: (k: string) => void depo.delete(k),
  })
  return depo
}
afterEach(() => vi.unstubAllGlobals())

describe('sosyal sayaç', () => {
  it('listeden arkadaş ve davet sayısı', () => {
    expect(sosyalSayaciHesapla([{}, { davet: true }, { davet: false }])).toEqual({ arkadas: 3, davet: 1 })
  })
  it('bozuk kayıt sıfır', () => {
    expect(sosyalSayaciCoz({ arkadas: -1, davet: 'x' })).toEqual({ arkadas: 0, davet: 0 })
    expect(sosyalSayaciCoz(null)).toEqual({ arkadas: 0, davet: 0 })
  })
  it('yazar ve okur', () => {
    sahteDepo()
    sosyalSayaciYaz({ arkadas: 2, davet: 1 })
    expect(sosyalSayaciOku()).toEqual({ arkadas: 2, davet: 1 })
  })
  it('davet resmi yalnız resmi açan rozet kazanılınca açık', () => {
    sahteDepo({ [ANAHTARLAR.rozetler]: [{ rozetId: 'seri-3', tarih: '2026-12-01' }] })
    expect(davetResmiYereldeAcikMi()).toBe(false)
    sahteDepo({ [ANAHTARLAR.rozetler]: [{ rozetId: DAVET_ODULU.resmiAcanRozet, tarih: '2026-12-01' }] })
    expect(davetResmiYereldeAcikMi()).toBe(true)
    expect(davetResmiMi('rabi-13')).toBe(true)
  })
})

describe('davet penceresi', () => {
  const GUN = 86_400_000
  it('profil açılışından itibaren 7 gün; eski profil (olusturma yok) hiç', () => {
    expect(davetPenceresiAcikMi(1000, 1000 + 7 * GUN - 1)).toBe(true)
    expect(davetPenceresiAcikMi(1000, 1000 + 7 * GUN)).toBe(false)
    expect(davetPenceresiAcikMi(undefined, 0)).toBe(false)
  })
})
