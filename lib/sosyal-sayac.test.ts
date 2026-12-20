import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from './depo'
import { arkadasSayisiniYaz, davetResmiYereldeAcikMi, davetSayisiniYaz, sosyalSayaciCoz, sosyalSayaciOku } from './sosyal-sayac'
import { davetResmiMi } from './davet-odulu'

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
  it('bozuk kayıt sıfır', () => {
    expect(sosyalSayaciCoz({ arkadas: -1, linkAcilis: 'x' })).toEqual({ arkadas: 0, davet: 0 })
    expect(sosyalSayaciCoz(null)).toEqual({ arkadas: 0, davet: 0 })
  })
  it('iki sayı birbirini ezmez', () => {
    sahteDepo()
    arkadasSayisiniYaz(2)
    davetSayisiniYaz(7)
    arkadasSayisiniYaz(3)
    expect(sosyalSayaciOku()).toEqual({ arkadas: 3, davet: 7 })
  })
  it('arkadaş koduyla sayılmış eski davet yeni eşiklere karışmaz', () => {
    sahteDepo({ [ANAHTARLAR.sosyalSayac]: { arkadas: 6, davet: 5 } })
    expect(sosyalSayaciOku()).toEqual({ arkadas: 6, davet: 0 })
  })
  it.each([
    ['seri-3', false],
    ['davet-linki-10', false],
    ['davet-linki-15', true],
    ['davetci-1', true],
  ])('davet resmi: %s kazanılmışsa %s', (rozetId, acik) => {
    sahteDepo({ [ANAHTARLAR.rozetler]: [{ rozetId, tarih: '2026-12-01' }] })
    expect(davetResmiYereldeAcikMi()).toBe(acik)
    expect(davetResmiMi('rabi-13')).toBe(true)
  })
})
