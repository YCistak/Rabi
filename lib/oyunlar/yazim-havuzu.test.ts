import { describe, expect, it } from 'vitest'
import { HAVUZ_BOYUTU, KURAL_ACIKLAMASI, KURAL_ADI, YAZIM_HAVUZU } from './yazim-havuzu'
import { NOKTALAMA_HAVUZU } from './noktalama-havuzu'

describe('yazım havuzu — kural ve zorluk', () => {
  it('her sorunun kuralının adı ve açıklaması var', () => {
    for (const s of YAZIM_HAVUZU) {
      expect(KURAL_ADI[s.kural], s.dogru).toBeTruthy()
      expect(KURAL_ACIKLAMASI[s.kural], s.dogru).toBeTruthy()
    }
  })

  it('büyük harf kuralından soru var ve zor soru da içeriyor', () => {
    const buyuk = YAZIM_HAVUZU.filter((s) => s.kural === 'buyuk-harf')
    expect(buyuk.length).toBeGreaterThanOrEqual(10)
    expect(buyuk.some((s) => s.zorluk === 'zor')).toBe(true)
  })

  it('de/da, ki ve mi kurallarında zor soru var (zorluk ilerleyince gelecek)', () => {
    for (const kural of ['de-da', 'ki', 'soru-eki'] as const) {
      const zor = YAZIM_HAVUZU.filter((s) => s.kural === kural && s.zorluk === 'zor')
      expect(zor.length, kural).toBeGreaterThanOrEqual(8)
    }
  })

  it('zor soru sayısı yeterli: yazımda ve noktalamada', () => {
    expect(YAZIM_HAVUZU.filter((s) => s.zorluk === 'zor').length).toBeGreaterThanOrEqual(150)
    expect(NOKTALAMA_HAVUZU.filter((s) => s.zorluk === 'zor').length).toBeGreaterThanOrEqual(70)
  })

  it('havuz boyutu soru sayısına eşit', () => {
    expect(HAVUZ_BOYUTU).toBe(YAZIM_HAVUZU.length)
  })
})
