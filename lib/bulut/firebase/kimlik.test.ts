import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sira: string[] = []
const durum = {
  saglayici: 'apple.com',
  uid: 'u1',
  kod: 'KOD123' as string | undefined,
  revokeHata: false,
  revokeAsili: false,
  silHata: false,
}
const appleSecenekleri: unknown[] = []
const kullanici = () => ({ uid: durum.uid, providerData: [{ providerId: durum.saglayici }], email: 'a@b.c' })

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' },
}))
vi.mock('@capacitor-firebase/authentication', () => ({
  FirebaseAuthentication: {
    signInWithApple: vi.fn(async (secenek?: unknown) => {
      appleSecenekleri.push(secenek)
      sira.push('apple-giris')
      return { credential: { idToken: 'idt', nonce: 'n', authorizationCode: durum.kod } }
    }),
    signInWithGoogle: vi.fn(),
    revokeAccessToken: vi.fn(async ({ token }: { token: string }) => {
      sira.push(`revoke:${token}`)
      if (durum.revokeAsili) return new Promise<void>(() => {})
      if (durum.revokeHata) throw { code: 'permission-denied' }
    }),
    signOut: vi.fn(async () => {
      sira.push('yerli-cikis')
    }),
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

import { APPLE_IPTAL_ZAMAN_ASIMI_MS, firebaseKimlikOlustur } from './kimlik'

describe('FirebaseKimlik.hesabiSil', () => {
  beforeEach(() => {
    sira.length = 0
    appleSecenekleri.length = 0
    Object.assign(durum, { saglayici: 'apple.com', uid: 'u1', kod: 'KOD123', revokeHata: false, revokeAsili: false, silHata: false })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const appleYeniden = (k: ReturnType<typeof firebaseKimlikOlustur>) => async () => {
    await k.girisYap('apple', { yerliOturumla: true })
  }

  it('Apple: giris → iptal → bulut silme → deleteUser → yerli çıkış sırasıyla, uyarı yok', async () => {
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(appleYeniden(k), async () => {
      sira.push('bulut-sil')
      return { tamam: true, deger: undefined }
    })
    expect(s.tamam && s.deger.appleBaglantisiKaldirilamadi).toBe(false)
    expect(sira).toEqual(['apple-giris', 'revoke:KOD123', 'bulut-sil', 'sil', 'yerli-cikis'])
  })

  it('Apple: silmedeki giris yerli oturumla (skipNativeAuth false), normal giris JS ile (true)', async () => {
    const k = firebaseKimlikOlustur()
    await k.girisYap('apple')
    await k.hesabiSil(appleYeniden(k))
    expect(appleSecenekleri).toEqual([{ skipNativeAuth: true }, { skipNativeAuth: false }])
  })

  it('Apple: authorizationCode yoksa iptal atlanır, silme sürer, uyarı döner', async () => {
    durum.kod = undefined
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(appleYeniden(k))
    expect(s.tamam && s.deger.appleBaglantisiKaldirilamadi).toBe(true)
    expect(sira).toEqual(['apple-giris', 'sil', 'yerli-cikis'])
  })

  it('Apple: yeniden giris yapılmadan eski kod kullanılmaz (uyarı döner)', async () => {
    const k = firebaseKimlikOlustur()
    await k.girisYap('apple')
    sira.length = 0
    const s = await k.hesabiSil(async () => {})
    expect(s.tamam && s.deger.appleBaglantisiKaldirilamadi).toBe(true)
    expect(sira).toEqual(['sil', 'yerli-cikis'])
  })

  it('Apple: iptal hata verirse silme yine biter ve uyarı döner', async () => {
    durum.revokeHata = true
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(appleYeniden(k))
    expect(s.tamam && s.deger.appleBaglantisiKaldirilamadi).toBe(true)
    expect(sira).toEqual(['apple-giris', 'revoke:KOD123', 'sil', 'yerli-cikis'])
  })

  it('Apple: iptal asılı kalırsa 15 sn sonra devam eder (sahte zamanlayıcı)', async () => {
    vi.useFakeTimers()
    durum.revokeAsili = true
    const k = firebaseKimlikOlustur()
    let bitti = false
    const is = k.hesabiSil(appleYeniden(k)).then((s) => {
      bitti = true
      return s
    })
    await vi.advanceTimersByTimeAsync(APPLE_IPTAL_ZAMAN_ASIMI_MS - 1)
    expect(bitti).toBe(false)
    expect(sira).toEqual(['apple-giris', 'revoke:KOD123'])
    await vi.advanceTimersByTimeAsync(1)
    const s = await is
    expect(APPLE_IPTAL_ZAMAN_ASIMI_MS).toBe(15_000)
    expect(s.tamam && s.deger.appleBaglantisiKaldirilamadi).toBe(true)
    expect(sira).toEqual(['apple-giris', 'revoke:KOD123', 'sil', 'yerli-cikis'])
  })

  it('Apple: bulut silme ya da deleteUser hatasında da yerli oturum kapanır', async () => {
    durum.silHata = true
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(appleYeniden(k))
    expect(s.tamam).toBe(false)
    expect(sira.at(-1)).toBe('yerli-cikis')
  })

  it('Google: revoke çağrılmaz, doğrudan silinir', async () => {
    durum.saglayici = 'google.com'
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(async () => {})
    expect(s.tamam).toBe(true)
    expect(sira).toEqual(['sil', 'yerli-cikis'])
  })

  it('requires-recent-login → yenidenGirisGerek koduna eşlenir', async () => {
    durum.saglayici = 'google.com'
    durum.silHata = true
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(async () => {})
    expect(!s.tamam && s.hata.kod).toBe('yenidenGirisGerek')
  })
})
