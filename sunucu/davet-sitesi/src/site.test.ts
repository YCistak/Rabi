import { describe, expect, it } from 'vitest'
import { istegiKarsila, magazaBul, SAYI_SINIRI, type Ortam } from './site'
import { eksikler, YAPILANDIRMA } from './yapilandirma'

const SITE = 'https://rabiapp.pages.dev'
const KOD = 'ABCDEFGH23'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'

/** D1 sahtesi: iki sorgunun davranışı (SQL'in kendisi `wrangler pages dev` ile sınanır). */
function sahteD1() {
  const satirlar = new Map<string, { sayi: number; tarih: string }>()
  const ortam: Ortam = {
    DAVETLER: {
      prepare: (sorgu) => ({
        bind: (...d) => ({
          run: async () => {
            const [kod, tarih] = d as [string, string]
            const sayi = satirlar.get(kod)?.sayi ?? 0
            if (sayi < SAYI_SINIRI) satirlar.set(kod, { sayi: sayi + 1, tarih })
          },
          first: async <T,>() => {
            expect(sorgu).toContain('SELECT sayi')
            return (satirlar.get(d[0] as string) ?? null) as T | null
          },
        }),
      }),
    },
  }
  return { satirlar, ortam }
}

const al = (yol: string, ua = IPHONE, ortam: Ortam = {}, y = YAPILANDIRMA) => istegiKarsila(new Request(SITE + yol, { headers: { 'user-agent': ua } }), ortam, y)
const gonder = (yol: string, ortam: Ortam, basliklar: Record<string, string> = {}) =>
  istegiKarsila(new Request(SITE + yol, { method: 'POST', headers: { origin: SITE, 'user-agent': IPHONE, ...basliklar } }), ortam)

describe('sayfalar', () => {
  it.each([
    [IPHONE, 'ios'],
    [ANDROID, 'android'],
    [MAC, ''],
  ])('davet sayfası mağazayı kendiliğinden açar ve sayımı betikle gönderir (%s)', async (ua, magaza) => {
    const r = await al(`/d/${KOD}`, ua)
    const html = await r.text()
    expect(r.status).toBe(200)
    expect(html).toContain(`data-magaza="${magaza}"`)
    expect(html).toContain('data-say="1"')
    expect(html).toContain('https://apps.apple.com/tr/app/id6818211715')
    expect(html).toContain('location.replace')
    const nonce = /nonce-([0-9a-f]{32})/.exec(r.headers.get('content-security-policy') ?? '')?.[1]
    expect(html).toContain(`<script nonce="${nonce}">`)
    expect(r.headers.get('cache-control')).toBe('no-store')
  })

  it('arkadaş sayfası sayım istemez, linke yeniden dokunmayı söyler', async () => {
    const html = await (await al('/a/ABCD2345')).text()
    expect(html).not.toContain('data-say')
    expect(html).toContain('bu linke bir kez daha dokun')
  })

  it.each(['/d/abcdefgh23', '/d/ABCDEFGH2', '/d/ABCDEFGH20', '/a/ABCD23456', '/d/%3Cscript%3E', '/d/', '/', '/baska', `/d/${KOD}/`])(
    'geçersiz yol 404: betik, mağaza ve yol yankısı yok (%s)',
    async (yol) => {
      const r = await al(yol)
      const html = await r.text()
      expect(r.status).toBe(404)
      expect(html).not.toMatch(/<script|data-ios|%3C/)
      expect(r.headers.get('set-cookie')).toBeNull()
    },
  )

  it('mağaza yalnız telefon tarayıcısında bilinir', () => {
    expect([IPHONE, ANDROID, MAC].map(magazaBul)).toEqual(['ios', 'android', null])
  })
})

describe('sayım', () => {
  it('GET saymaz: link önizlemesi sayıyı artırmaz', async () => {
    const { ortam, satirlar } = sahteD1()
    await al(`/d/${KOD}`, 'WhatsApp/2.24', ortam)
    await al(`/d/${KOD}`, IPHONE, ortam)
    expect(satirlar.size).toBe(0)
  })

  it('POST bir kez sayar, çerezi yalnız o linke yazar; aynı tarayıcı yeniden sayılmaz', async () => {
    const { ortam, satirlar } = sahteD1()
    const r = await gonder(`/d/${KOD}`, ortam)
    const cerez = r.headers.get('set-cookie') ?? ''
    expect(r.status).toBe(204)
    expect(cerez).toMatch(new RegExp(`^__Secure-rabi-davet=[0-9a-f]{32}; Path=/d/${KOD}; Max-Age=\\d+; HttpOnly; Secure; SameSite=Lax$`))
    await gonder(`/d/${KOD}`, ortam, { cookie: cerez.split(';')[0] })
    expect(satirlar.get(KOD)?.sayi).toBe(1)
    expect(satirlar.get(KOD)?.tarih).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    await gonder(`/d/${KOD}`, ortam)
    expect(satirlar.get(KOD)?.sayi).toBe(2)
  })

  it('başka köken, köken başlığı olmayan istek ve botlar sayılmaz', async () => {
    const { ortam, satirlar } = sahteD1()
    expect((await gonder(`/d/${KOD}`, ortam, { origin: 'https://kotu.example' })).status).toBe(403)
    expect((await istegiKarsila(new Request(`${SITE}/d/${KOD}`, { method: 'POST' }), ortam)).status).toBe(403)
    await gonder(`/d/${KOD}`, ortam, { 'user-agent': 'Mozilla/5.0 (Macintosh) facebookexternalhit/1.1 Facebot Twitterbot/1.0' })
    expect(satirlar.size).toBe(0)
  })

  it('geçersiz kod ve arkadaş linki sayılmaz', async () => {
    const { ortam, satirlar } = sahteD1()
    expect((await gonder('/d/kisa', ortam)).status).toBe(405)
    expect((await gonder('/a/ABCD2345', ortam)).status).toBe(405)
    expect(satirlar.size).toBe(0)
  })

  it('veritabanı yoksa ya da hata verirse çerez yazılmaz, sonraki açılış yeniden dener', async () => {
    const r = await gonder(`/d/${KOD}`, {})
    expect(r.status).toBe(503)
    expect(r.headers.get('set-cookie')).toBeNull()
  })
})

describe('sayıyı okuma', () => {
  const oku = (ortam: Ortam, origin?: string) => istegiKarsila(new Request(`${SITE}/sayi/${KOD}`, { headers: origin ? { origin } : {} }), ortam)

  it('hiç açılmamış kod 0, açılmış kod sayısı; CORS yalnız uygulamaya', async () => {
    const { ortam } = sahteD1()
    expect(await (await oku(ortam)).json()).toEqual({ sayi: 0 })
    await gonder(`/d/${KOD}`, ortam)
    for (const k of ['capacitor://localhost', 'https://localhost']) {
      const r = await oku(ortam, k)
      expect(await r.json()).toEqual({ sayi: 1 })
      expect(r.headers.get('access-control-allow-origin')).toBe(k)
    }
    expect((await oku(ortam, 'https://kotu.example')).headers.get('access-control-allow-origin')).toBeNull()
  })
})

describe('uygulama bağlantısı dosyaları', () => {
  const tam = { ...YAPILANDIRMA, appleEkipKimligi: 'ABCDE12345', androidImzalari: [Array(32).fill('AB').join(':')] }

  it('değerler varken JSON döner', async () => {
    const elma = await al('/.well-known/apple-app-site-association', IPHONE, {}, tam)
    expect(elma.headers.get('content-type')).toBe('application/json')
    expect(await elma.json()).toEqual({
      applinks: { details: [{ appIDs: ['ABCDE12345.com.fluxifyinteractive.rabi'], components: [{ '/': '/d/*' }, { '/': '/a/*' }] }] },
    })
    const android = await al('/.well-known/assetlinks.json', ANDROID, {}, tam)
    expect(android.headers.get('content-type')).toBe('application/json')
    expect(JSON.stringify(await android.json())).toContain(tam.androidImzalari[0])
  })

  it('depodaki Team ID ile Apple dosyası dolu ve doğru uygulamayı gösterir', async () => {
    const r = await al('/.well-known/apple-app-site-association')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('application/json')
    expect(JSON.stringify(await r.json())).toContain('"appIDs":["5BQT82FB78.com.fluxifyinteractive.rabi"]')
  })

  it('değer yokken uydurma içerik yerine 404', async () => {
    const bos = { ...YAPILANDIRMA, appleEkipKimligi: null, androidImzalari: [] }
    expect((await al('/.well-known/apple-app-site-association', IPHONE, {}, bos)).status).toBe(404)
    expect((await al('/.well-known/assetlinks.json', ANDROID, {}, bos)).status).toBe(404)
  })

  it('yapılandırmadaki eksikler uyarı verir, yazılmış değer bozuksa test düşer', () => {
    for (const e of eksikler(YAPILANDIRMA)) {
      if (!e.includes('boş')) throw new Error(e)
      console.warn(`UYARI (sunucu/davet-sitesi/yapilandirma.json): ${e}`)
    }
    expect(eksikler(tam)).toEqual([])
    expect(eksikler({ ...tam, appleEkipKimligi: 'kisa', androidImzalari: ['AB'] })).toHaveLength(2)
  })
})
