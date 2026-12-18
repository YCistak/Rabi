import { describe, expect, it } from 'vitest'
import { CIKIS_PENCERESI_MS, cikisKarari } from './cikis-uyarisi'

describe('cikisKarari', () => {
  it('ilk basışta uyarır', () => {
    expect(cikisKarari(10_000, null)).toBe('uyar')
  })
  it('pencere içindeki ikinci basışta çıkar', () => {
    expect(cikisKarari(10_000 + 500, 10_000)).toBe('cik')
    expect(cikisKarari(10_000 + CIKIS_PENCERESI_MS - 1, 10_000)).toBe('cik')
  })
  it('pencere geçtiyse yeniden uyarır', () => {
    expect(cikisKarari(10_000 + CIKIS_PENCERESI_MS, 10_000)).toBe('uyar')
  })
  it('saat geriye giderse çıkmaz, uyarır', () => {
    expect(cikisKarari(9_000, 10_000)).toBe('uyar')
  })
})
