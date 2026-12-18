import { beforeEach, describe, expect, it } from 'vitest'
import { ISTEK_TAZELIK_MS, isle, type Ortam } from './index'
import { _anahtarOnbelleginiSifirla, _erisimOnbelleginiSifirla, b64urlYaz } from './jeton'
import { istekIletisi, odaIletileri, type HamOda } from './mesaj'

const PROJE = 'rabi-test'
const T = 1_800_000_000_000
const KOD = 'ABCDEFGH23'

const oda = (o: Partial<HamOda> = {}): HamOda => ({
  sahip: 'A',
  izinli: { u0: 'A', u1: 'B', u2: 'C', u3: 'D' },
  uyeler: { A: { ad: 'ayse' }, B: { ad: 'burak' } },
  sayac: { durum: 'duraklatildi', asama: 'calisma', toplam_sn: 1500, kalan_sn: 900, baslangic: T - 1000, tur_baslangic: T - 600_000, surum: 3 },
  resim: { B: 'rabi-07', C: 'kotu' },
  ...o,
})
const jetonlar = {
  A: { platform: 'ios', fcm: 'fA', ad: 'ayse' },
  B: { platform: 'ios', fcm: 'fB', etkinlik: 'ab12', ad: 'burak' },
  C: { platform: 'android', fcm: 'fC', ad: 'can' },
  X: { platform: 'android', fcm: 'fX', ad: 'xx' },
}

describe('FCM iletileri', () => {
  it('gönderene ve izni olmayana gitmez; iOS iki ileti, Android bir veri iletisi', () => {
    const i = odaIletileri(KOD, oda(), jetonlar, 'A', T)
    expect(i.map((x) => x.uid)).toEqual(['B', 'B', 'C'])
    const [uyari, kart, android] = i.map((x) => x.message as Record<string, any>)
    expect(uyari.apns.payload.aps.alert.body).toBe('@ayse sayacı duraklattı')
    expect(uyari.apns.payload.aps['mutable-content']).toBe(1)
    expect(uyari.data).toEqual({ rabi: 'oda', kod: KOD, tur: `${KOD}:3`, durum: 'duraklatildi', bitis: '0', mola: '0' })
    expect(android).toEqual({ token: 'fC', data: uyari.data, android: { priority: 'HIGH', ttl: '600s' } })
    expect(kart.apns.live_activity_token).toBe('ab12')
    const durum = kart.apns.payload.aps['content-state']
    expect(durum).toMatchObject({ bitis: null, donukKalan: 900, toplam: 1500, asama: 'Çalışma', mola: false })
    // Alıcı önde; adı bilinmeyen (D) sayılmaz; bozuk resim boş.
    expect(durum.oda).toEqual({ tur: `${KOD}:3`, sahip: false, kisi: 3, harfler: ['B', 'A', 'C'], resimler: ['rabi-07', '', ''] })
  })

  it('sürdürme, yeni tur ve mola metinleri; işleyen turda bitiş Apple dönemiyle', () => {
    const surdur = odaIletileri(KOD, oda({ sayac: { ...oda().sayac, durum: 'calisiyor', baslangic: T } }), jetonlar, 'A', T)
    expect((surdur[0]!.message as any).apns.payload.aps.alert.body).toBe('@ayse sayacı sürdürdü')
    const bitisMs = T + 900_000
    expect((surdur[0]!.message as any).data.bitis).toBe(String(bitisMs))
    expect((surdur[1]!.message as any).apns.payload.aps['content-state'].bitis).toBe(bitisMs / 1000 - 978_307_200)
    expect((surdur[1]!.message as any).apns.payload.aps['stale-date']).toBe(bitisMs / 1000)
    const yeni = odaIletileri(KOD, oda({ sayac: { ...oda().sayac, durum: 'calisiyor', baslangic: T, tur_baslangic: T } }), jetonlar, 'A', T)
    expect((yeni[0]!.message as any).apns.payload.aps.alert.body).toBe('@ayse yeni tur başlattı')
    const mola = odaIletileri(KOD, oda({ sayac: { ...oda().sayac, durum: 'calisiyor', asama: 'mola', baslangic: T, tur_baslangic: T } }), jetonlar, 'A', T)
    expect((mola[0]!.message as any).data.mola).toBe('1')
  })

  it('biten turda, sayaçsız odada ya da jeton yokken ileti yok', () => {
    expect(odaIletileri(KOD, oda({ sayac: { ...oda().sayac, durum: 'calisiyor', baslangic: T - 2_000_000 } }), jetonlar, 'A', T)).toEqual([])
    expect(odaIletileri(KOD, oda({ sayac: undefined }), jetonlar, 'A', T)).toEqual([])
    expect(odaIletileri(KOD, oda(), null, 'A', T)).toEqual([])
  })
})

describe('Worker isteği', () => {
  let anahtar: CryptoKeyPair
  let jwk: JsonWebKey
  let hizmetPem: string
  const ortam = (): Ortam => ({
    FIREBASE_PROJE: PROJE,
    VERITABANI_ADRESI: 'https://db.test',
    IZINLI_KOKENLER: 'capacitor://localhost',
    FIREBASE_HIZMET_HESABI: JSON.stringify({ client_email: 'oda@test', private_key: hizmetPem }),
  })
  const rsa = () =>
    crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])

  beforeEach(async () => {
    _anahtarOnbelleginiSifirla()
    _erisimOnbelleginiSifirla()
    anahtar = await rsa()
    jwk = { ...(await crypto.subtle.exportKey('jwk', anahtar.publicKey)), kid: 'k1' } as JsonWebKey
    const hizmet = await rsa()
    const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', hizmet.privateKey))
    hizmetPem = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...der))}\n-----END PRIVATE KEY-----\n`
  })

  async function kimlikJetonu(yuk: Record<string, unknown>): Promise<string> {
    const govde = `${b64urlYaz(JSON.stringify({ alg: 'RS256', kid: 'k1' }))}.${b64urlYaz(
      JSON.stringify({ aud: PROJE, iss: `https://securetoken.google.com/${PROJE}`, iat: T / 1000 - 10, exp: T / 1000 + 3000, email_verified: true, ...yuk }),
    )}`
    const imza = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', anahtar.privateKey, new TextEncoder().encode(govde))
    return `${govde}.${b64urlYaz(new Uint8Array(imza))}`
  }

  function sahteAg(veri: { oda: HamOda | null; istek?: { ad: string; zaman: number } | null; cihaz?: unknown; fcm404?: boolean }) {
    const istekler: Array<{ url: string; yontem: string; govde?: string }> = []
    const ag = (async (girdi: RequestInfo | URL, secenek?: RequestInit) => {
      const url = String(girdi)
      istekler.push({ url, yontem: secenek?.method ?? 'GET', govde: secenek?.body as string | undefined })
      const json = (v: unknown, durum = 200) => new Response(JSON.stringify(v), { status: durum, headers: { 'cache-control': 'max-age=100' } })
      if (url.includes('/jwk/')) return json({ keys: [jwk] })
      if (url.includes('oauth2')) return json({ access_token: 'erisim', expires_in: 3600 })
      if (url.endsWith(`odalar/${KOD}.json`)) return json(veri.oda)
      if (url.includes('firestore.googleapis.com')) {
        if (!veri.istek) return json({ error: {} }, 404)
        return json({ fields: { gonderen_adi: { stringValue: veri.istek.ad }, olusturma: { timestampValue: new Date(veri.istek.zaman).toISOString() } } })
      }
      if (url.includes('cihazJetonlari/') && !secenek?.method) return json(veri.cihaz ?? null)
      if (url.includes('fcm.googleapis.com') && veri.fcm404 !== undefined) return veri.fcm404 ? json({}, 404) : json({ name: 'm' })
      if (url.endsWith(`odaJetonlari/${KOD}.json`) && !secenek?.method) return json(jetonlar)
      if (url.includes('fcm.googleapis.com')) return JSON.parse(secenek!.body as string).message.token === 'fC' ? json({}, 404) : json({ name: 'm' })
      return json(null)
    }) as typeof fetch
    return { ag, istekler }
  }

  const istek = (jeton: string | null, govde: unknown = { kod: KOD }) =>
    new Request('https://w.test/oda-degisti', {
      method: 'POST',
      headers: { origin: 'capacitor://localhost', ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
      body: JSON.stringify(govde),
    })

  it('sağlık ve CORS ön isteği', async () => {
    const { ag } = sahteAg({ oda: null })
    expect(await (await isle(new Request('https://w.test/saglik'), ortam(), ag)).text()).toBe('tamam')
    const on = await isle(new Request('https://w.test/oda-degisti', { method: 'OPTIONS', headers: { origin: 'capacitor://localhost' } }), ortam(), ag)
    expect(on.headers.get('access-control-allow-origin')).toBe('capacitor://localhost')
    const yabanci = await isle(new Request('https://w.test/saglik', { headers: { origin: 'https://kotu.example' } }), ortam(), ag)
    expect(yabanci.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('jetonsuz, sahte imzalı, başka projeli ya da doğrulanmamış e-postalı istek 401', async () => {
    const { ag } = sahteAg({ oda: oda() })
    expect((await isle(istek(null), ortam(), ag, () => T)).status).toBe(401)
    expect((await isle(istek('a.b.c'), ortam(), ag, () => T)).status).toBe(401)
    expect((await isle(istek(await kimlikJetonu({ sub: 'A', aud: 'baska' })), ortam(), ag, () => T)).status).toBe(401)
    expect((await isle(istek(await kimlikJetonu({ sub: 'A', email_verified: false })), ortam(), ag, () => T)).status).toBe(401)
    expect((await isle(istek(await kimlikJetonu({ sub: 'A', exp: T / 1000 - 1 })), ortam(), ag, () => T)).status).toBe(401)
    // Google girişi doğrulamasız da kabul.
    const g = await kimlikJetonu({ sub: 'A', email_verified: false, firebase: { sign_in_provider: 'google.com' } })
    expect((await isle(istek(g), ortam(), ag, () => T)).status).toBe(200)
  })

  it('sahip olmayan 403; bozuk kod 400; oda yoksa jetonlar silinir, 404', async () => {
    const { ag, istekler } = sahteAg({ oda: oda() })
    expect((await isle(istek(await kimlikJetonu({ sub: 'B' })), ortam(), ag, () => T)).status).toBe(403)
    expect((await isle(istek(await kimlikJetonu({ sub: 'A' }), { kod: 'kisa' }), ortam(), ag, () => T)).status).toBe(400)
    const yok = sahteAg({ oda: null })
    expect((await isle(istek(await kimlikJetonu({ sub: 'A' })), ortam(), yok.ag, () => T)).status).toBe(404)
    expect(yok.istekler.some((i) => i.yontem === 'DELETE' && i.url.endsWith(`odaJetonlari/${KOD}.json`))).toBe(true)
    expect(istekler.some((i) => i.url.includes('fcm'))).toBe(false)
  })

  it('sahip: üyelere gönderir, geçersiz jetonu siler, aynı değişikliği ikinci kez göndermez', async () => {
    const o = oda({ sayac: { ...oda().sayac, surum: 99 } })
    const { ag, istekler } = sahteAg({ oda: o })
    const y = await isle(istek(await kimlikJetonu({ sub: 'A' })), ortam(), ag, () => T)
    expect(await y.json()).toEqual({ gonderilen: 2 })
    expect(istekler.filter((i) => i.url.includes('fcm'))).toHaveLength(3)
    expect(istekler.some((i) => i.yontem === 'DELETE' && i.url.endsWith(`odaJetonlari/${KOD}/C.json`))).toBe(true)
    const ikinci = await isle(istek(await kimlikJetonu({ sub: 'A' })), ortam(), ag, () => T + 1000)
    expect(await ikinci.json()).toEqual({ gonderilen: 0, tekrar: true })
  })

  const istekIstegi = (jeton: string | null, govde: unknown = { hedef: 'B' }) =>
    new Request('https://w.test/istek-gonderildi', {
      method: 'POST',
      headers: { origin: 'capacitor://localhost', ...(jeton ? { authorization: `Bearer ${jeton}` } : {}) },
      body: JSON.stringify(govde),
    })

  it('arkadaşlık isteği: belge gönderenin jetonuyla okunur, alıcıya bir kez bildirilir', async () => {
    const { ag, istekler } = sahteAg({ oda: null, istek: { ad: 'ayse', zaman: T - 5000 }, cihaz: { platform: 'android', fcm: 'fB' }, fcm404: false })
    const j = await kimlikJetonu({ sub: 'A' })
    const y = await isle(istekIstegi(j), ortam(), ag, () => T)
    expect(await y.json()).toEqual({ gonderilen: 1 })
    const belge = istekler.find((i) => i.url.includes('firestore.googleapis.com'))!
    expect(belge.url).toContain(`projects/${PROJE}/databases/(default)/documents/istekler/B/gelen/A`)
    const fcm = istekler.filter((i) => i.url.includes('fcm'))
    expect(fcm).toHaveLength(1)
    expect(JSON.parse(fcm[0]!.govde!).message.notification.body).toBe('@ayse seni arkadaş olarak eklemek istiyor')
    const ikinci = await isle(istekIstegi(j), ortam(), ag, () => T + 1000)
    expect(await ikinci.json()).toEqual({ gonderilen: 0, tekrar: true })
  })

  it('arkadaşlık isteği: belge yok 404, eski istek 409, kendine ya da bozuk hedef 400, jetonsuz 401', async () => {
    const j = await kimlikJetonu({ sub: 'A' })
    expect((await isle(istekIstegi(j), ortam(), sahteAg({ oda: null, istek: null }).ag, () => T)).status).toBe(404)
    const eski = sahteAg({ oda: null, istek: { ad: 'ayse', zaman: T - ISTEK_TAZELIK_MS - 1 }, cihaz: { platform: 'ios', fcm: 'f' } })
    expect((await isle(istekIstegi(j), ortam(), eski.ag, () => T)).status).toBe(409)
    expect(eski.istekler.some((i) => i.url.includes('fcm'))).toBe(false)
    const ag = sahteAg({ oda: null }).ag
    expect((await isle(istekIstegi(j, { hedef: 'A' }), ortam(), ag, () => T)).status).toBe(400)
    expect((await isle(istekIstegi(j, { hedef: '../x' }), ortam(), ag, () => T)).status).toBe(400)
    expect((await isle(istekIstegi(null), ortam(), ag, () => T)).status).toBe(401)
  })

  it('arkadaşlık isteği: alıcının jetonu yoksa gönderilmez; geçersiz jeton silinir', async () => {
    const j = await kimlikJetonu({ sub: 'A' })
    const yok = sahteAg({ oda: null, istek: { ad: 'ayse', zaman: T - 100 }, cihaz: null })
    expect(await (await isle(istekIstegi(j), ortam(), yok.ag, () => T)).json()).toEqual({ gonderilen: 0 })
    const gecersiz = sahteAg({ oda: null, istek: { ad: 'ayse', zaman: T - 200 }, cihaz: { platform: 'ios', fcm: 'fB' }, fcm404: true })
    expect(await (await isle(istekIstegi(j), ortam(), gecersiz.ag, () => T)).json()).toEqual({ gonderilen: 0 })
    expect(gecersiz.istekler.some((i) => i.yontem === 'DELETE' && i.url.endsWith('cihazJetonlari/B.json'))).toBe(true)
  })
})

describe('arkadaşlık isteği iletisi', () => {
  it('iOS görünür uyarı, Android bildirim + veri; bozuk ad ya da platformda yok', () => {
    const ios = istekIletisi({ platform: 'ios', fcm: 'f1' }, 'ayse') as Record<string, any>
    expect(ios.apns.payload.aps.alert).toEqual({ title: 'Rabi', body: '@ayse seni arkadaş olarak eklemek istiyor' })
    expect(ios.data).toEqual({ rabi: 'istek' })
    expect(ios.apns.payload.aps['mutable-content']).toBeUndefined()
    const android = istekIletisi({ platform: 'android', fcm: 'f2' }, 'ayse') as Record<string, any>
    expect(android).toMatchObject({ token: 'f2', notification: { title: 'Rabi' }, android: { priority: 'HIGH' } })
    expect(istekIletisi({ platform: 'web', fcm: 'f' }, 'ayse')).toBeNull()
    expect(istekIletisi({ platform: 'ios', fcm: 'f' }, 'Büyük Ad')).toBeNull()
    expect(istekIletisi(null, 'ayse')).toBeNull()
  })
})
