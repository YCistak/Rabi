import { describe, expect, it } from 'vitest'
import { yildizDegistir, yildizliMi, yildizlariCoz, yildizSiralari } from './yildiz'

describe('yıldızlı sorular', () => {
  it('bozuk kayıt süzülür, sıralar düzenlenir', () => {
    expect(yildizlariCoz(null)).toEqual({})
    expect(yildizlariCoz([1, 2])).toEqual({})
    expect(yildizlariCoz({ a: [3, 1, 3, -1, 2.5, 'x'], b: 'x', c: [] })).toEqual({ a: [1, 3] })
  })

  it('ekler ve kaldırır; boş konu düşer', () => {
    let k = yildizDegistir({}, 'mat9-a', 4, true)
    k = yildizDegistir(k, 'mat9-a', 1, true)
    expect(yildizSiralari(k, 'mat9-a')).toEqual([1, 4])
    expect(yildizliMi(k, 'mat9-a', 4)).toBe(true)
    k = yildizDegistir(k, 'mat9-a', 4, false)
    k = yildizDegistir(k, 'mat9-a', 1, false)
    expect(k).toEqual({})
  })

  it('değişiklik yoksa aynı nesne döner', () => {
    const k = { a: [2] }
    expect(yildizDegistir(k, 'a', 2, true)).toBe(k)
    expect(yildizDegistir(k, 'a', 5, false)).toBe(k)
  })
})
