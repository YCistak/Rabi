import { describe, expect, it } from 'vitest'
import { kaydiriciDegeri, kaydiriciOrani, kaydiriciSinirla, kaydiriciTusu } from './kaydirici'

describe('kaydırıcı', () => {
  it('değer 1 ile en çok arasında tam sayı', () => {
    expect(kaydiriciSinirla(0, 10)).toBe(1)
    expect(kaydiriciSinirla(12.6, 10)).toBe(10)
    expect(kaydiriciSinirla(4.4, 10)).toBe(4)
    expect(kaydiriciSinirla(Number.NaN, 10)).toBe(1)
  })

  it('raydaki konum değere çevrilir', () => {
    expect(kaydiriciDegeri(0, 23)).toBe(1)
    expect(kaydiriciDegeri(1, 23)).toBe(23)
    expect(kaydiriciDegeri(0.5, 23)).toBe(12)
    expect(kaydiriciDegeri(-0.3, 23)).toBe(1)
    expect(kaydiriciDegeri(1.4, 23)).toBe(23)
  })

  it('değer raydaki konuma çevrilir; tek seçenekte sıfır', () => {
    expect(kaydiriciOrani(1, 11)).toBe(0)
    expect(kaydiriciOrani(11, 11)).toBe(1)
    expect(kaydiriciOrani(6, 11)).toBeCloseTo(0.5)
    expect(kaydiriciOrani(1, 1)).toBe(0)
  })

  it('klavye adımları sınırda durur', () => {
    expect(kaydiriciTusu(5, 'ArrowRight', 10)).toBe(6)
    expect(kaydiriciTusu(5, 'ArrowDown', 10)).toBe(4)
    expect(kaydiriciTusu(8, 'PageUp', 10)).toBe(10)
    expect(kaydiriciTusu(3, 'PageDown', 10)).toBe(1)
    expect(kaydiriciTusu(5, 'Home', 10)).toBe(1)
    expect(kaydiriciTusu(5, 'End', 10)).toBe(10)
    expect(kaydiriciTusu(5, 'a', 10)).toBeNull()
  })
})
