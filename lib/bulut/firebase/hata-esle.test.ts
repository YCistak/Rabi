import { describe, expect, it } from 'vitest'
import { BulutHatasi } from '../hata'
import { firebaseHatasiniEsle } from './hata-esle'

const kodlu = (code: string, message = '') => ({ code, message })

describe('firebaseHatasiniEsle', () => {
  it.each([
    ['auth/network-request-failed', 'cevrimdisi'],
    ['auth/too-many-requests', 'kota'],
    ['auth/popup-closed-by-user', 'iptal'],
    ['auth/requires-recent-login', 'yenidenGirisGerek'],
    ['auth/email-already-in-use', 'cakisma'],
    ['auth/weak-password', 'gecersiz'],
    ['auth/invalid-email', 'gecersiz'],
    ['auth/invalid-credential', 'yetki'],
    ['auth/wrong-password', 'yetki'],
    ['auth/user-not-found', 'yetki'],
    ['auth/rastgele-bilinmeyen', 'bilinmeyen'],
  ])('%s → %s', (code, beklenen) => {
    expect(firebaseHatasiniEsle(kodlu(code)).kod).toBe(beklenen)
  })

  it('weak-password kendi mesajını alır', () => {
    expect(firebaseHatasiniEsle(kodlu('auth/weak-password')).message).toContain('zayıf')
  })

  it('eklentinin iptal kodunu (mesajdan) tanır', () => {
    expect(firebaseHatasiniEsle(kodlu('', 'The user canceled the sign-in flow.')).kod).toBe('iptal')
  })

  it('iOS Apple iptalini (ASAuthorizationError 1001) ve "cancelled" yazımını tanır', () => {
    expect(
      firebaseHatasiniEsle(kodlu('', "The operation couldn't be completed. (com.apple.AuthenticationServices.AuthorizationError error 1001.)")).kod,
    ).toBe('iptal')
    expect(firebaseHatasiniEsle(kodlu('', 'Sign-in cancelled by user')).kod).toBe('iptal')
  })

  it('yanlış parola ile kullanıcı yok aynı mesajı verir (numaralandırma)', () => {
    const a = firebaseHatasiniEsle(kodlu('auth/wrong-password'))
    const b = firebaseHatasiniEsle(kodlu('auth/user-not-found'))
    expect(a.message).toBe(b.message)
  })

  it('BulutHatasi olduğu gibi geçer; garip girdi bilinmeyene düşer', () => {
    const h = new BulutHatasi('sema', 'x')
    expect(firebaseHatasiniEsle(h)).toBe(h)
    expect(firebaseHatasiniEsle(undefined).kod).toBe('bilinmeyen')
    expect(firebaseHatasiniEsle('düz metin').kod).toBe('bilinmeyen')
  })

  it('kullanıcıya giden mesajda e-posta ya da özgün hata metni yok', () => {
    const h = firebaseHatasiniEsle(kodlu('auth/invalid-credential', 'ali@ornek.test yanlış'))
    expect(h.message).not.toContain('ali@ornek.test')
    expect(h.neden).toBeDefined()
  })
})
