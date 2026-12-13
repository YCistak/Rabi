import { describe, expect, it } from 'vitest'
import { molaSuresi, sureMetni, sureParcalari, sureSayiBirim } from './bicim'

describe('süre biçimi', () => {
  it('60 sn altı saniye, üstü dakika.saniye yazılır', () => {
    expect(sureMetni(48)).toBe('48 sn.')
    expect(sureMetni(0)).toBe('0 sn.')
    expect(sureMetni(59.4)).toBe('59 sn.')
    expect(sureMetni(60)).toBe('1.00 dk.')
    expect(sureMetni(65)).toBe('1.05 dk.')
    expect(sureMetni(998)).toBe('16.38 dk.')
  })

  it('yuvarlama dakikayı taşır', () => {
    expect(sureMetni(59.6)).toBe('1.00 dk.')
  })

  it('bozuk değer sıfır sayılır', () => {
    expect(sureMetni(-5)).toBe('0 sn.')
    expect(sureMetni(Number.NaN)).toBe('0 sn.')
    expect(sureParcalari(Number.POSITIVE_INFINITY)).toEqual({ dakika: 0, saniye: 0 })
  })

  it('sütun tepesi için sayı ve birim ayrı', () => {
    expect(sureSayiBirim(83)).toEqual({ sayi: '1.23', birim: 'dk.' })
    expect(sureSayiBirim(48)).toEqual({ sayi: '48', birim: 'sn.' })
  })

  it('mola birimsiz yazılır', () => {
    expect(molaSuresi(286)).toBe('4.46')
    expect(molaSuresi(48)).toBe('0.48')
  })
})
