import { describe, expect, it } from 'vitest'
import { bildirimGunuBaslangici, bildirimGunuYenilenmeZamani } from './bildirim-gunu'

describe('günlük bildirim sınırının zamanı', () => {
  it('Türkiye’de takvim değişse de sınır UTC gece yarısına kadar aynı gündedir', () => {
    const gece = new Date('2026-12-07T00:30:00+03:00')
    const gun = bildirimGunuBaslangici(gece)
    expect(new Date(gun).toISOString()).toBe('2026-12-06T00:00:00.000Z')
    expect(bildirimGunuYenilenmeZamani(gun).toISOString()).toBe('2026-12-07T00:00:00.000Z')
  })

  it('UTC gece yarısında gün değişir ve yeni yenilenme zamanı hesaplanır', () => {
    const sinir = new Date('2027-01-01T00:00:00.000Z')
    const gun = bildirimGunuBaslangici(sinir)
    expect(gun).toBe(sinir.getTime())
    expect(bildirimGunuYenilenmeZamani(gun).toISOString()).toBe('2027-01-02T00:00:00.000Z')
  })
})
