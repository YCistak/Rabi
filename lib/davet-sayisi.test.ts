import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { davetSayisiniYaz } from './sosyal-sayac'
import { DAVET_OKUMA_ARALIGI } from './davet-sayisi'

vi.mock('./sosyal-sayac', () => ({ davetSayisiniYaz: vi.fn() }))
const KOD = 'ABCDEFGH23'
const cevap = (govde: unknown, ok = true) => vi.fn(async () => ({ ok, status: ok ? 200 : 503, json: async () => govde }))
let cevrimici = true

/** Okuma aralığı modülde durur; her sınama temiz modülle başlar. */
async function tazele() {
  vi.resetModules()
  return (await import('./davet-sayisi')).davetSayisiniTazele
}

beforeEach(() => {
  cevrimici = true
  vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
  vi.stubGlobal('navigator', { get onLine() { return cevrimici } })
  vi.mocked(davetSayisiniYaz).mockClear()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('davet sayısını okuma', () => {
  it('siteden okur; on dakika dolmadan yeniden sormaz', async () => {
    const f = cevap({ sayi: 6 })
    vi.stubGlobal('fetch', f)
    const t = await tazele()
    await t(KOD, 1000)
    await t(KOD, 1000 + DAVET_OKUMA_ARALIGI - 1)
    expect(f).toHaveBeenCalledTimes(1)
    expect(f).toHaveBeenCalledWith(`https://rabiapp.pages.dev/sayi/${KOD}`, expect.objectContaining({ credentials: 'omit' }))
    await t(KOD, 1000 + DAVET_OKUMA_ARALIGI)
    expect(f).toHaveBeenCalledTimes(2)
  })

  it('bayrak kapalıyken, kod yokken ve çevrimdışında ağa çıkmaz', async () => {
    const f = cevap({ sayi: 6 })
    vi.stubGlobal('fetch', f)
    const t = await tazele()
    await t('')
    cevrimici = false
    await t(KOD)
    cevrimici = true
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '')
    await t(KOD)
    expect(f).not.toHaveBeenCalled()
  })

  it('hata ve bozuk cevap sessiz: son sayı kalır, hata sonrası hemen yeniden denenir', async () => {
    const t = await tazele()
    vi.stubGlobal('fetch', cevap({ sayi: '9' }))
    await t(KOD, 1)
    const kotu = cevap({}, false)
    vi.stubGlobal('fetch', kotu)
    await t('KLMNPQRS45', 1)
    await t('KLMNPQRS45', 2)
    expect(kotu).toHaveBeenCalledTimes(2)
    expect(davetSayisiniYaz).not.toHaveBeenCalled()
  })
})
