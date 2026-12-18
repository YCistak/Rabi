import { describe, expect, it } from 'vitest'
import { ANLAT_POZLARI, sonrakiAnlatSirasi } from './anlat-pozu'

describe('sonrakiAnlatSirasi', () => {
  it('her açılışta başka poz, hepsi bitince başa döner', () => {
    const gorulen: number[] = []
    let kayit: string | null = null
    for (let i = 0; i < ANLAT_POZLARI.length; i++) {
      const sira = sonrakiAnlatSirasi(kayit)
      gorulen.push(sira)
      kayit = String(sira)
    }
    expect(new Set(gorulen).size).toBe(ANLAT_POZLARI.length)
    expect(sonrakiAnlatSirasi(kayit)).toBe(gorulen[0])
  })

  it('bozuk kayıtta baştan başlar', () => {
    for (const k of ['', 'abc', '-3', '1.5']) expect(sonrakiAnlatSirasi(k)).toBe(0)
    expect(sonrakiAnlatSirasi('99')).toBeLessThan(ANLAT_POZLARI.length)
  })
})
