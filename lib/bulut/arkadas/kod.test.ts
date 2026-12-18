import { describe, expect, it } from 'vitest'
import { KOD_ALFABESI, KOD_UZUNLUGU } from '../sozlesme/arkadas-yollar'
import { kodGoster, kodNormallestir, kodUret } from './kod'

describe('arkadaş kodu', () => {
  it('8 karakter, yalnız karışmayan alfabeden üretir', () => {
    for (let i = 0; i < 200; i++) {
      const k = kodUret()
      expect(k).toHaveLength(KOD_UZUNLUGU)
      for (const h of k) expect(KOD_ALFABESI).toContain(h)
    }
    for (const yasak of '01OI') expect(KOD_ALFABESI).not.toContain(yasak)
    expect(KOD_ALFABESI).toHaveLength(32)
  })

  it('rastgele kaynağı kullanır (belirli baytlar, belirli kod)', () => {
    expect(kodUret(() => new Uint8Array(8))).toBe('AAAAAAAA')
    expect(kodUret(() => new Uint8Array([0, 1, 2, 3, 4, 5, 6, 255]))).toBe('ABCDEFGH'.slice(0, 7) + '9')
  })

  it('XXXX-XXXX gösterir ve yazılanı normalleştirir', () => {
    expect(kodGoster('ABCD2345')).toBe('ABCD-2345')
    expect(kodNormallestir('abcd-2345')).toBe('ABCD2345')
    expect(kodNormallestir(' abcd 2345 ')).toBe('ABCD2345')
  })

  it('yanlış uzunluk ya da alfabe dışı karakteri reddeder', () => {
    expect(kodNormallestir('ABCD')).toBeNull()
    expect(kodNormallestir('ABCD-2340')).toBeNull() // 0 alfabede yok
    expect(kodNormallestir('ABCD-234I')).toBeNull()
    expect(kodNormallestir('')).toBeNull()
  })
})
