import { describe, expect, it } from 'vitest'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'

describe('cevrimiciKullanilabilirMi', () => {
  it('oturum yoksa kapalı', () => {
    expect(cevrimiciKullanilabilirMi(null, true)).toBe(false)
  })
  it('doğrulanmamış e-posta hesabı kapalı, doğrulanmış açık', () => {
    expect(cevrimiciKullanilabilirMi({ saglayici: 'eposta' }, false)).toBe(false)
    expect(cevrimiciKullanilabilirMi({ saglayici: 'eposta' }, true)).toBe(true)
  })
  it('Google ve Apple doğrulama bayrağından bağımsız açık', () => {
    expect(cevrimiciKullanilabilirMi({ saglayici: 'google' }, false)).toBe(true)
    expect(cevrimiciKullanilabilirMi({ saglayici: 'apple' }, false)).toBe(true)
  })
})
