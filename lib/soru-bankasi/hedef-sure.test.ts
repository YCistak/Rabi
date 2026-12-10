import { describe, expect, it } from 'vitest'
import { BANKA_DERSLERI } from './ders'
import { hedefSure, sureGrafigi } from './hedef-sure'

describe('hedef süre', () => {
  it('her dersin hedefi var', () => {
    for (const ders of BANKA_DERSLERI) expect(hedefSure(ders.id)).toBeGreaterThan(0)
    expect(hedefSure('matematik')).toBe(90)
    expect(hedefSure('fizik')).toBe(75)
    expect(hedefSure('kimya')).toBe(70)
  })

  it('hedefi aşan sütun işaretlenir, ölçek en uzuna göre', () => {
    const { sutunlar, hedefOrani } = sureGrafigi([45, 120, 90], 90)
    expect(sutunlar.map((s) => s.asti)).toEqual([false, true, false])
    expect(sutunlar[1].oran).toBeCloseTo(1 / 1.06)
    expect(hedefOrani).toBeCloseTo(90 / (120 * 1.06))
  })

  it('kısa testte hedef çizgisi grafiğin içinde kalır', () => {
    const { hedefOrani, sutunlar } = sureGrafigi([10, 20], 90)
    expect(hedefOrani).toBeLessThan(1)
    expect(sutunlar[0].oran).toBeCloseTo(10 / (90 * 1.06))
  })

  it('süresiz ya da bozuk değer ince çizgi olur', () => {
    const { sutunlar } = sureGrafigi([0, Number.NaN, -3], 60)
    for (const s of sutunlar) {
      expect(s.sure).toBe(0)
      expect(s.oran).toBeGreaterThan(0)
      expect(s.asti).toBe(false)
    }
  })
})
