import { describe, expect, it } from 'vitest'
import { SAYAC_GUN_SAYISI, sayaciArtir, sayaciCoz, soruBankasiFarki } from './soru-sayaci'
import { gunKaydir } from '../../utils'

describe('Soru Bankası günlük sayacı', () => {
  it('yeni cevaplanan soruları sayar', () => {
    expect(soruBankasiFarki({}, { mat: 'dy-' })).toBe(2)
    expect(soruBankasiFarki({ mat: 'd--' }, { mat: 'dyd' })).toBe(2)
  })

  it('yanlıştan doğruya düzeltmeyi (tekrar) yeni soru saymaz', () => {
    expect(soruBankasiFarki({ mat: 'y' }, { mat: 'd' })).toBe(0)
  })

  it('kayıt küçülürse ya da değişmezse 0; bozuk değer cevaplanmış sayılmaz', () => {
    expect(soruBankasiFarki({ mat: 'ddd' }, { mat: 'd' })).toBe(0)
    expect(soruBankasiFarki({ mat: 'dy' }, { mat: 'dy' })).toBe(0)
    expect(soruBankasiFarki({}, { mat: 'x?-' })).toBe(0)
  })

  it('sayaç günü artırır ve eski günleri budar', () => {
    let s = sayaciArtir({}, '2026-12-01', 3)
    s = sayaciArtir(s, '2026-12-01', 2)
    expect(s).toEqual({ '2026-12-01': 5 })
    expect(sayaciArtir(s, '2026-12-02', 0)).toBe(s)
    let uzun = {}
    for (let g = 0; g < SAYAC_GUN_SAYISI + 7; g++) uzun = sayaciArtir(uzun, gunKaydir('2026-10-01', g), 1)
    expect(Object.keys(uzun)).toHaveLength(SAYAC_GUN_SAYISI)
    expect(Object.keys(uzun)[0]).toBe('2026-10-08')
  })

  it('bozuk depoyu süzer', () => {
    expect(sayaciCoz(null)).toEqual({})
    expect(sayaciCoz([1])).toEqual({})
    expect(sayaciCoz({ '2026-12-01': 4.7, kotu: 3, '2026-12-02': -1, '2026-12-03': 'x' })).toEqual({ '2026-12-01': 4 })
  })
})
