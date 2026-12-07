import { describe, expect, it } from 'vitest'
import { depoHatasiniEsle } from './depo'

describe('Firestore depo hata eşleme', () => {
  it('kota, çevrimdışı, yetki ve çekişme kodlara çevrilir', () => {
    expect(depoHatasiniEsle({ code: 'resource-exhausted' }).kod).toBe('kota')
    expect(depoHatasiniEsle({ code: 'unavailable' }).kod).toBe('cevrimdisi')
    expect(depoHatasiniEsle({ code: 'deadline-exceeded' }).kod).toBe('cevrimdisi')
    expect(depoHatasiniEsle({ code: 'permission-denied' }).kod).toBe('yetki')
    expect(depoHatasiniEsle({ code: 'aborted' }).kod).toBe('cakisma')
    expect(depoHatasiniEsle({ code: 'garip' }).kod).toBe('bilinmeyen')
  })
})
