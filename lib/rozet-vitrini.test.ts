import { describe, expect, it } from 'vitest'
import { VITRIN_EN_COK, vitrinDegistir, vitrinRozetleri } from './rozet-vitrini'

const k = (rozetId: string) => ({ rozetId, tarih: '2026-12-01' })

describe('vitrinRozetleri', () => {
  it('seçim sırasını korur, kazanılmamışı ve bilinmeyeni atar', () => {
    const r = vitrinRozetleri(['seri-7', 'yok', 'seri-3', 'seri-30'], [k('seri-3'), k('seri-7')])
    expect(r.map((x) => x.id)).toEqual(['seri-7', 'seri-3'])
  })
})

describe('vitrinDegistir', () => {
  it('ekler, çıkarır, doluyken eklemez', () => {
    expect(vitrinDegistir([], 'a')).toEqual(['a'])
    expect(vitrinDegistir(['a', 'b'], 'a')).toEqual(['b'])
    const dolu = Array.from({ length: VITRIN_EN_COK }, (_, i) => `r${i}`)
    expect(vitrinDegistir(dolu, 'x')).toEqual(dolu)
  })
})
