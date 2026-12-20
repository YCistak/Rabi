import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ARKADAS = 'https://rabiapp.pages.dev/a/ABCD2345'
let olay: (o: { url: string }) => void
let acilis: string | undefined
vi.mock('@capacitor/app', () => ({
  App: {
    addListener: async (_: string, fn: typeof olay) => void (olay = fn),
    getLaunchUrl: async () => (acilis ? { url: acilis } : undefined),
  },
}))

const oturum = new Map<string, string>()
async function taze() {
  vi.resetModules()
  return (await import('./uygulama-linki')).linkDinle
}
const bekle = () => new Promise((c) => setTimeout(c, 0))

beforeEach(() => {
  acilis = undefined
  oturum.clear()
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => oturum.get(k) ?? null, setItem: (k: string, v: string) => void oturum.set(k, v) })
})
afterEach(() => vi.unstubAllGlobals())

describe('uygulamayı açan link', () => {
  it('Android soğuk açılış: olay gelmez, açılış adresi işlenir; WebView yenilenince yeniden işlenmez', async () => {
    acilis = ARKADAS
    const gelen: string[] = []
    const al = (a: string) => gelen.push(a) > 0
    ;(await taze())(al)
    await bekle()
    ;(await taze())(al)
    await bekle()
    expect(gelen).toEqual([ARKADAS])
  })

  it('iOS soğuk açılış: olay ve açılış adresi birlikte gelir, bir kez işlenir (iki sırada da)', async () => {
    for (const olayOnce of [true, false]) {
      oturum.clear()
      acilis = ARKADAS
      const gelen: string[] = []
      ;(await taze())((a) => gelen.push(a) > 0)
      if (olayOnce) olay({ url: ARKADAS })
      await bekle()
      if (!olayOnce) olay({ url: ARKADAS })
      expect(gelen).toEqual([ARKADAS])
    }
  })

  it('açıkken aynı linke yeniden dokunmak yeniden işlenir', async () => {
    const gelen: string[] = []
    ;(await taze())((a) => gelen.push(a) > 0)
    await bekle()
    olay({ url: ARKADAS })
    olay({ url: ARKADAS })
    expect(gelen).toHaveLength(2)
  })

  it('her tüketici kendi adresini alır; sahibi henüz yokken gelen adres bekler', async () => {
    const linkDinle = await taze()
    const oda: string[] = []
    linkDinle((a) => a.startsWith('rabi://') && oda.push(a) > 0)
    olay({ url: ARKADAS })
    const link: string[] = []
    linkDinle((a) => a.startsWith('https://') && link.push(a) > 0)
    olay({ url: 'rabi://oda/ayril?tur=A:1' })
    expect(link).toEqual([ARKADAS])
    expect(oda).toEqual(['rabi://oda/ayril?tur=A:1'])
  })

  it('açılış adresindeki oda komutu işlenmez (eski "Ayrıl" yinelenmesin)', async () => {
    acilis = 'rabi://oda/ayril?tur=A:1'
    const al = vi.fn(() => true)
    ;(await taze())(al)
    await bekle()
    expect(al).not.toHaveBeenCalled()
  })
})
