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
