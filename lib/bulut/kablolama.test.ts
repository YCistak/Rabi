import { afterEach, describe, expect, it, vi } from 'vitest'
import { kimlikSaglayiciAl } from './kablolama'

afterEach(() => vi.unstubAllEnvs())

describe('kablolama', () => {
  it('bayrak kapalıyken hiçbir adapter yüklenmez (Firebase import edilmez)', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '0')
    expect(await kimlikSaglayiciAl()).toBeNull()
  })

  it('bayrak tanımsızken de kapalı sayılır', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '')
    expect(await kimlikSaglayiciAl()).toBeNull()
  })
})

describe('kablolama — bulut deposu ve olay kancası', () => {
  it('bayrak kapalıyken bulut deposu yüklenmez', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '0')
    const { bulutDepoAl } = await import('./kablolama')
    expect(await bulutDepoAl('u1')).toBeNull()
  })

  it('bayrak kapalıyken arkadaş servisi yüklenmez', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '0')
    const { arkadasServisiAl } = await import('./kablolama')
    expect(await arkadasServisiAl('u1', () => true)).toBeNull()
  })

  it('bayrak kapalıyken oda servisi yüklenmez', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '0')
    const { odaServisiAl } = await import('./kablolama')
    expect(await odaServisiAl('u1', 'ayse', () => true)).toBeNull()
  })

  it('bayrak kapalıyken depoDegisti hiçbir dinleyiciyi çağırmaz (no-op)', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '0')
    const { depoDegisti, depoDinleyicisiKur } = await import('./senkron/olay')
    let sayac = 0
    const birak = depoDinleyicisiKur(() => (sayac += 1))
    depoDegisti('rabi-denemeler')
    birak()
    expect(sayac).toBe(0)
  })

  it('bayrak açıkken depoDegisti dinleyiciye iletir; dinleyici hatası yerel yazmayı bozmaz', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
    const { depoDegisti, depoDinleyicisiKur } = await import('./senkron/olay')
    const gelen: string[] = []
    const birak = depoDinleyicisiKur((a) => {
      gelen.push(a)
      throw new Error('senkron hatası')
    })
    expect(() => depoDegisti('rabi-denemeler')).not.toThrow()
    birak()
    depoDegisti('rabi-hedef')
    expect(gelen).toEqual(['rabi-denemeler'])
  })

  it('ek dinleyiciler senkron dinleyicisiyle birlikte çağrılır ve ayrı bırakılır', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
    const { depoDegisti, depoDinleyicisiKur, depoDegisiminiIzle } = await import('./senkron/olay')
    const senkron: string[] = []
    const ek: string[] = []
    const birakS = depoDinleyicisiKur((a) => senkron.push(a))
    const birakE = depoDegisiminiIzle((a) => {
      ek.push(a)
      throw new Error('ek hata')
    })
    expect(() => depoDegisti('rabi-ayarlar')).not.toThrow()
    birakE()
    depoDegisti('rabi-hedef')
    birakS()
    expect(senkron).toEqual(['rabi-ayarlar', 'rabi-hedef'])
    expect(ek).toEqual(['rabi-ayarlar'])
  })

  it('arkadaşlık isteği bildirimi: bayrak kapalıyken ya da Worker adresi yokken yüklenmez', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '0')
    const { istekBildirimiAl, istekJetonunuSil } = await import('./kablolama')
    expect(await istekBildirimiAl()).toBeNull()
    await expect(istekJetonunuSil('u1')).resolves.toBeUndefined()
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
    vi.stubEnv('NEXT_PUBLIC_ODA_BILDIRIM_ADRESI', '')
    expect(await istekBildirimiAl()).toBeNull()
  })
})
