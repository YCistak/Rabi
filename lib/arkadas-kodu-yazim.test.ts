import { describe, expect, it } from 'vitest'
import { kodNormallestir } from '@/lib/bulut/arkadas/kod'
import { kodYazarkenBicimle } from './arkadas-kodu-yazim'

describe('arkadaş kodu yazarken biçimleme', () => {
  it('harfleri büyütür, 4. karakterden sonra tire koyar', () => {
    expect(kodYazarkenBicimle('abc')).toBe('ABC')
    expect(kodYazarkenBicimle('abcd')).toBe('ABCD')
    expect(kodYazarkenBicimle('abcd2')).toBe('ABCD-2')
    expect(kodYazarkenBicimle('abcd2345')).toBe('ABCD-2345')
  })
  it('yapıştırmada boşluk, tire ve fazlalığı temizler', () => {
    expect(kodYazarkenBicimle(' abcd 2345 ')).toBe('ABCD-2345')
    expect(kodYazarkenBicimle('ABCD-2345-9999')).toBe('ABCD-2345')
    expect(kodYazarkenBicimle('ab-cd-23-45')).toBe('ABCD-2345')
  })
  it('silerken tire kutuda takılı kalmaz', () => {
    expect(kodYazarkenBicimle('ABCD-')).toBe('ABCD')
  })
  it('biçimlenen tam kod geçerli sayılır', () => {
    expect(kodNormallestir(kodYazarkenBicimle('abcd2345'))).toBe('ABCD2345')
  })
  it('Türkçe i/ı büyütmesi bozmaz (en-US)', () => {
    expect(kodYazarkenBicimle('ıi')).toBe('II')
  })
})
