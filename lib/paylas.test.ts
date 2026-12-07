import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dosyayiPaylas } from './paylas'

const yerli = vi.hoisted(() => ({
  yaz: vi.fn<(secenek: { path: string }) => Promise<{ uri: string }>>(),
  listele: vi.fn<() => Promise<{ files: { name: string; type: string }[] }>>(),
  sil: vi.fn(),
  paylas: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }))
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: { writeFile: yerli.yaz, readdir: yerli.listele, rmdir: yerli.sil },
}))
vi.mock('@capacitor/share', () => ({ Share: { share: yerli.paylas } }))

const SIMDI = Date.parse('2026-12-06T12:00:00Z')
const GUN = 86_400_000
const DOSYA = new Blob(['{}'], { type: 'application/json' })
const AD = 'rabi-yedek-2026-12-06.json'

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(Date, 'now').mockReturnValue(SIMDI)
  let sira = 0
  vi.stubGlobal('crypto', { getRandomValues: (dizi: Uint8Array) => dizi.fill(++sira) })
  vi.stubGlobal('FileReader', class {
    result = 'data:application/json;base64,e30='
    onload: (() => void) | null = null
    readAsDataURL() { this.onload?.() }
  })
  yerli.listele.mockResolvedValue({ files: [] })
  yerli.yaz.mockImplementation(async ({ path }) => ({ uri: `file:///${path}` }))
  yerli.sil.mockResolvedValue(undefined)
  yerli.paylas.mockResolvedValue({})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('cihazda dosya paylaşımı', () => {
  it('aynı görünen dosya adıyla iki ayrı geçici adres üretir', async () => {
    expect(await dosyayiPaylas(DOSYA, AD, 'Yedek')).toBe('paylasildi')
    expect(await dosyayiPaylas(DOSYA, AD, 'Yedek')).toBe('paylasildi')
    const [a, b] = yerli.yaz.mock.calls.map(([secenek]) => secenek.path)
    expect(a).not.toBe(b)
    expect(a.split('/').at(-1)).toBe(AD)
    expect(b.split('/').at(-1)).toBe(AD)
    expect(yerli.paylas.mock.calls.map(([secenek]) => secenek.files)).toEqual([[`file:///${a}`], [`file:///${b}`]])
    expect(yerli.sil).not.toHaveBeenCalled()
  })

  it('yalnız kendi eski paylaşım klasörlerini temizler', async () => {
    const eski = `${SIMDI - 8 * GUN}-${'a'.repeat(32)}`
    const taze = `${SIMDI - GUN}-${'b'.repeat(32)}`
    yerli.listele.mockResolvedValue({ files: [
      { name: eski, type: 'directory' },
      { name: taze, type: 'directory' },
      { name: 'baska', type: 'directory' },
    ] })
    expect(await dosyayiPaylas(DOSYA, AD, 'Yedek')).toBe('paylasildi')
    expect(yerli.sil).toHaveBeenCalledExactlyOnceWith({ path: `rabi-paylasim/${eski}`, directory: 'CACHE', recursive: true })
  })
})
