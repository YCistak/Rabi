import { describe, expect, it } from 'vitest'
import { cevrimdisiPenceresiAcilsin } from './cevrimici'

describe('çevrimdışı penceresi', () => {
  it('uygulama çevrimdışı açılırsa bir kez açılır', () => {
    expect(cevrimdisiPenceresiAcilsin(null, false)).toBe(true)
  })
  it('çevrimiçiyken açılmaz', () => {
    expect(cevrimdisiPenceresiAcilsin(null, true)).toBe(false)
    expect(cevrimdisiPenceresiAcilsin(false, true)).toBe(false)
  })
  it('bağlantı gidince açılır', () => {
    expect(cevrimdisiPenceresiAcilsin(true, false)).toBe(true)
  })
  it('aynı çevrimdışı dönemde tekrar açılmaz', () => {
    expect(cevrimdisiPenceresiAcilsin(false, false)).toBe(false)
  })
  it('bağlantı gelip yeniden gidince bir kez daha açılır', () => {
    expect(cevrimdisiPenceresiAcilsin(false, true)).toBe(false)
    expect(cevrimdisiPenceresiAcilsin(true, false)).toBe(true)
  })
})
