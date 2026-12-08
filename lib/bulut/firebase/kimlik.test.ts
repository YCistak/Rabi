import { beforeEach, describe, expect, it, vi } from 'vitest'

const sira: string[] = []
const durum = { saglayici: 'apple.com', uid: 'u1', kod: 'KOD123' as string | undefined, revokeHata: false, silHata: false }
const kullanici = () => ({ uid: durum.uid, providerData: [{ providerId: durum.saglayici }], email: 'a@b.c' })

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' },
}))
vi.mock('@capacitor-firebase/authentication', () => ({
  FirebaseAuthentication: {
    signInWithApple: vi.fn(async () => {
      sira.push('apple-giris')
      return { credential: { idToken: 'idt', nonce: 'n', authorizationCode: durum.kod } }
    }),
    signInWithGoogle: vi.fn(),
    revokeAccessToken: vi.fn(async ({ token }: { token: string }) => {
      sira.push(`revoke:${token}`)
      if (durum.revokeHata) throw { code: 'permission-denied' }
    }),
    signOut: vi.fn(async () => undefined),
  },
}))
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: { credential: vi.fn() },
  OAuthProvider: class { credential() { return {} } },
  createUserWithEmailAndPassword: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  sendEmailVerification: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  onAuthStateChanged: vi.fn(),
  signOut: vi.fn(),
  signInWithCredential: vi.fn(async () => ({ user: kullanici() })),
  deleteUser: vi.fn(async () => {
    sira.push('sil')
    if (durum.silHata) throw { code: 'auth/requires-recent-login' }
  }),
}))
vi.mock('./baslat', () => ({ kimlikAl: () => ({ currentUser: kullanici() }) }))

import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { firebaseKimlikOlustur } from './kimlik'

describe('FirebaseKimlik.hesabiSil', () => {
  beforeEach(() => {
    sira.length = 0
    Object.assign(durum, { saglayici: 'apple.com', uid: 'u1', kod: 'KOD123', revokeHata: false, silHata: false })
  })

  it('Apple: yeniden giriş → revoke(authorizationCode) → sil sırasıyla', async () => {
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(async () => { await k.girisYap('apple') })
    expect(s.tamam).toBe(true)
    expect(sira).toEqual(['apple-giris', 'revoke:KOD123', 'sil'])
  })

  it('Apple: authorizationCode yoksa hata verir, hesap silinmez', async () => {
    durum.kod = undefined
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(async () => { await k.girisYap('apple') })
    expect(s.tamam).toBe(false)
    expect(sira).toEqual(['apple-giris'])
  })

  it('Apple: yeniden giriş yapılmadan eski kod kullanılmaz', async () => {
    const k = firebaseKimlikOlustur()
    await k.girisYap('apple')
    sira.length = 0
    const s = await k.hesabiSil(async () => {})
    expect(s.tamam).toBe(false)
    expect(sira).toEqual([])
  })

  it('Apple: revoke başarısızsa silme yapılmaz', async () => {
    durum.revokeHata = true
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(async () => { await k.girisYap('apple') })
    expect(s.tamam).toBe(false)
    expect(sira).toEqual(['apple-giris', 'revoke:KOD123'])
  })

  it('Google: revoke çağrılmaz, doğrudan silinir', async () => {
    durum.saglayici = 'google.com'
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(async () => {})
    expect(s.tamam).toBe(true)
    expect(sira).toEqual(['sil'])
  })

  it('requires-recent-login → yenidenGirisGerek koduna eşlenir', async () => {
    durum.saglayici = 'google.com'
    durum.silHata = true
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(async () => {})
    expect(!s.tamam && s.hata.kod).toBe('yenidenGirisGerek')
  })
})

describe('FirebaseKimlik.epostaIleDevam', () => {
  const giris = vi.mocked(signInWithEmailAndPassword)
  const kayit = vi.mocked(createUserWithEmailAndPassword)
  const hata = (code: string) => Object.assign(new Error(code), { code })
  const basari = { user: { uid: 'e1', providerData: [{ providerId: 'password' }], email: 'a@b.c' } } as never

  beforeEach(() => {
    giris.mockReset()
    kayit.mockReset()
  })

  it('giriş başarılıysa hesap açmaz', async () => {
    giris.mockResolvedValueOnce(basari)
    const s = await firebaseKimlikOlustur().epostaIleDevam(' a@b.c ', 'parola123')
    expect(s.tamam && s.deger.yeniHesap).toBe(false)
    expect(kayit).not.toHaveBeenCalled()
    expect(giris.mock.calls[0]?.[1]).toBe('a@b.c')
  })

  it.each(['auth/invalid-credential', 'auth/user-not-found'])('%s gelirse hesap açar', async (kod) => {
    giris.mockRejectedValueOnce(hata(kod))
    kayit.mockResolvedValueOnce(basari)
    const s = await firebaseKimlikOlustur().epostaIleDevam('a@b.c', 'parola123')
    expect(s.tamam && s.deger.yeniHesap).toBe(true)
  })

  it('kayıt email-already-in-use verirse "Şifre yanlış" (yetki)', async () => {
    giris.mockRejectedValueOnce(hata('auth/invalid-credential'))
    kayit.mockRejectedValueOnce(hata('auth/email-already-in-use'))
    const s = await firebaseKimlikOlustur().epostaIleDevam('a@b.c', 'yanlis')
    expect(!s.tamam && s.hata.kod).toBe('yetki')
    expect(!s.tamam && s.hata.message).toContain('Şifre yanlış')
  })

  it('doğrudan wrong-password da "Şifre yanlış"; hesap açılmaz', async () => {
    giris.mockRejectedValueOnce(hata('auth/wrong-password'))
    const s = await firebaseKimlikOlustur().epostaIleDevam('a@b.c', 'yanlis')
    expect(!s.tamam && s.hata.message).toContain('Şifre yanlış')
    expect(kayit).not.toHaveBeenCalled()
  })

  it('weak-password anlaşılır Türkçe mesaj verir', async () => {
    giris.mockRejectedValueOnce(hata('auth/invalid-credential'))
    kayit.mockRejectedValueOnce(hata('auth/weak-password'))
    const s = await firebaseKimlikOlustur().epostaIleDevam('a@b.c', 'zayif')
    expect(!s.tamam && s.hata.kod).toBe('gecersiz')
    expect(!s.tamam && s.hata.message).toContain('zayıf')
  })

  it('ağ hatası ve çok deneme hesap açmayı denemeden döner', async () => {
    giris.mockRejectedValueOnce(hata('auth/network-request-failed'))
    const s = await firebaseKimlikOlustur().epostaIleDevam('a@b.c', 'parola123')
    expect(!s.tamam && s.hata.kod).toBe('cevrimdisi')
    expect(kayit).not.toHaveBeenCalled()
  })
})
