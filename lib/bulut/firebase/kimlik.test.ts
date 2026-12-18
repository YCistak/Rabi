import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const sira: string[] = []
const durum = {
  saglayici: 'apple.com',
  uid: 'u1',
  kod: 'KOD123' as string | undefined,
  revokeHata: false,
  revokeAsili: false,
  silHata: false,
  silAsili: false,
  cikisAsili: false,
}
const appleSecenekleri: unknown[] = []
const kullanici = () => ({
  uid: durum.uid,
  providerData: [{ providerId: durum.saglayici }],
  email: 'a@b.c',
  getIdToken: async () => 'TAZE-JETON',
})

/** `revokeToken` REST ucunun sahtesi; asılı istek yalnız `abort` ile biter. */
const istekler: Array<{ adres: string; secenek: RequestInit }> = []
const sahteFetch = vi.fn(async (adres: string, secenek: RequestInit) => {
  istekler.push({ adres, secenek })
  sira.push(`revoke:${JSON.parse(String(secenek.body)).token}`)
  if (durum.revokeAsili) {
    return new Promise<Response>((_, reddet) => {
      secenek.signal?.addEventListener('abort', () => {
        sira.push('revoke-iptal')
        reddet(new DOMException('aborted', 'AbortError'))
      })
    })
  }
  return { ok: !durum.revokeHata, status: durum.revokeHata ? 400 : 200 } as Response
})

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
    signOut: vi.fn(async () => {
      sira.push('yerli-cikis')
      if (durum.cikisAsili) return new Promise<void>(() => {})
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
    if (durum.silAsili) return new Promise<void>(() => {})
    if (durum.silHata) throw { code: 'auth/requires-recent-login' }
  }),
}))
vi.mock('./baslat', () => ({ kimlikAl: () => ({ currentUser: kullanici(), config: { apiKey: 'ANAHTAR' } }) }))

import { basarisiz } from '../hata'
import { APPLE_IPTAL_ZAMAN_ASIMI_MS, HESAP_SILME_ZAMAN_ASIMI_MS, firebaseKimlikOlustur } from './kimlik'

describe('FirebaseKimlik.hesabiSil', () => {
  beforeEach(() => {
    sira.length = 0
    appleSecenekleri.length = 0
    istekler.length = 0
    vi.stubGlobal('fetch', sahteFetch)
    Object.assign(durum, { saglayici: 'apple.com', uid: 'u1', kod: 'KOD123', revokeHata: false, revokeAsili: false, silHata: false, silAsili: false, cikisAsili: false })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  const appleYeniden = (k: ReturnType<typeof firebaseKimlikOlustur>) => async () => {
    await k.girisYap('apple')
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

  it('Apple: normal giriş de silmedeki giriş de skipNativeAuth true (kimlik bilgisi tek kullanımlık)', async () => {
    const k = firebaseKimlikOlustur()
    await k.girisYap('apple')
    await k.hesabiSil(appleYeniden(k))
    expect(appleSecenekleri).toEqual([{ skipNativeAuth: true }, { skipNativeAuth: true }])
  })

  it('Apple: iptal isteği yetki kodunu ve taze JS oturumunun jetonunu yollar', async () => {
    const k = firebaseKimlikOlustur()
    await k.hesabiSil(appleYeniden(k))
    expect(istekler).toHaveLength(1)
    expect(istekler[0].adres).toBe('https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=ANAHTAR')
    expect(istekler[0].secenek.method).toBe('POST')
    expect(JSON.parse(String(istekler[0].secenek.body))).toEqual({
      providerId: 'apple.com',
      tokenType: '3',
      token: 'KOD123',
      idToken: 'TAZE-JETON',
    })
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
    expect(sira).toEqual(['apple-giris', 'revoke:KOD123', 'revoke-iptal', 'sil', 'yerli-cikis'])
  })

  it('Apple: bulut silme ya da deleteUser hatasında da yerli oturum kapanır', async () => {
    durum.silHata = true
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(appleYeniden(k))
    expect(s.tamam).toBe(false)
    expect(sira.at(-1)).toBe('yerli-cikis')
  })

  it('çevrimiçi veri silinemezse deleteUser hiç çağrılmaz', async () => {
    const k = firebaseKimlikOlustur()
    const s = await k.hesabiSil(appleYeniden(k), async () => basarisiz('cevrimdisi', 'yanıt yok'))
    expect(!s.tamam && s.hata.message).toBe('yanıt yok')
    expect(sira).not.toContain('sil')
  })

  it('deleteUser asılı kalırsa hata döner, ekran meşgulde kalmaz', async () => {
    vi.useFakeTimers()
    durum.saglayici = 'google.com'
    durum.silAsili = true
    const is = firebaseKimlikOlustur().hesabiSil(async () => {})
    await vi.advanceTimersByTimeAsync(HESAP_SILME_ZAMAN_ASIMI_MS)
    const s = await is
    expect(!s.tamam && s.hata.kod).toBe('cevrimdisi')
  })

  it('yerli çıkış asılı kalırsa silme yine biter', async () => {
    vi.useFakeTimers()
    durum.saglayici = 'google.com'
    durum.cikisAsili = true
    const is = firebaseKimlikOlustur().hesabiSil(async () => {})
    await vi.advanceTimersByTimeAsync(5_000)
    expect((await is).tamam).toBe(true)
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
