import { describe, expect, it } from 'vitest'
import { EN_COK_NOKTA, hedefYolu, yolKonumu } from './hedef-yolu'

describe('yol konumu', () => {
  it('ilk deneme solda, hedef sağda, arası doğrusal', () => {
    expect(yolKonumu(30_000, 30_000, 2_000)).toBe(0)
    expect(yolKonumu(2_000, 30_000, 2_000)).toBe(1)
    expect(yolKonumu(16_000, 30_000, 2_000)).toBeCloseTo(0.5)
  })

  it('uçlardan taşmaz', () => {
    expect(yolKonumu(40_000, 30_000, 2_000)).toBe(0)
    expect(yolKonumu(1_000, 30_000, 2_000)).toBe(1)
  })

  it('ilk deneme hedefin içindeyse bayrakta', () => {
    expect(yolKonumu(1_500, 1_800, 2_000)).toBe(1)
  })
})

describe('hedef yolu', () => {
  it('geçmiş ya da hedef sırası yoksa yol yok', () => {
    expect(hedefYolu([], 2_000)).toBeNull()
    expect(hedefYolu([20_000], null)).toBeNull()
  })

  it('kalan ve yükseliş ilk ve son denemeden', () => {
    const yol = hedefYolu([31_400, 24_000, 14_800], 1_950)!
    expect(yol.kalan).toBe(12_850)
    expect(yol.yukselis).toBe(16_600)
    expect(yol.noktalar).toHaveLength(2)
    expect(yol.noktalar[0]).toBe(0)
  })

  it('çok denemede yalnız son noktalar çiziliyor', () => {
    const gecmis = Array.from({ length: 20 }, (_, i) => 40_000 - i * 1_000)
    expect(hedefYolu(gecmis, 5_000)!.noktalar).toHaveLength(EN_COK_NOKTA)
  })
})
