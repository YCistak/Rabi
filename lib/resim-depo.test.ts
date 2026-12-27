import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from './depo'
import { cizimAnahtari } from './cizim'
import { yeniId } from './utils'
import { oksuzResimleriSil, resimOku, soruResimleriniYaz } from './resim-depo'

// IndexedDB yazımı ile yerel listenin yazımı ayrı işlemler. İki sekmenin
// ortak deposunu bellekte taklit edip aradaki boşlukta temizliği çalıştır.
const depo = vi.hoisted(() => new Map<string, Blob>())
vi.mock('idb-keyval', () => ({
  createStore: () => () => {},
  setMany: async (resimler: [string, Blob][]) => { for (const [id, blob] of resimler) depo.set(id, blob) },
  keys: async () => [...depo.keys()],
  del: async (id: string) => { depo.delete(id) },
  get: async (id: string) => depo.get(id),
  set: async (id: string, blob: Blob) => { depo.set(id, blob) },
  clear: async () => { depo.clear() },
  promisifyRequest: vi.fn(),
}))
const AN = new Date(2026, 11, 27, 17).getTime()
const blob = new Blob(['örnek fotoğraf'], { type: 'image/png' })
let yerel: string | null
beforeEach(() => {
  depo.clear(); yerel = null
  vi.useFakeTimers(); vi.setSystemTime(AN)
  vi.stubGlobal('localStorage', { getItem: (id: string) => id === ANAHTARLAR.yanlisSorular ? yerel : null })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('Yanlış soru fotoğraf temizliğinde kayıt hazırlığı', () => {
  it('IndexedDB tamamlanmış ama liste henüz yazılmamışken iki yeni fotoğrafı korur', async () => {
    const ana = yeniId(), cozum = yeniId()
    await soruResimleriniYaz([[ana, blob], [cozum, blob]])
    // İlk sekme askıya alınmış olabilir: ikinci sekmenin liste okuması boş.
    expect(await oksuzResimleriSil([])).toBe(0)
    expect(await resimOku(ana)).toBe(blob)
    expect(await resimOku(cozum)).toBe(blob)
    // İlk sekme kaydı bitirdiğinde normal koruma devralır.
    yerel = JSON.stringify([{ resimId: ana, cozumResimId: cozum }])
    vi.setSystemTime(AN + 20 * 60_000)
    expect(await oksuzResimleriSil([])).toBe(0)
    expect(await resimOku(ana)).toBe(blob)
    expect(await resimOku(cozum)).toBe(blob)
  })
  it('yarım kalmış hazırlığı 10 dakika sonra ve zaman bilgisi olmayan gerçek öksüzü temizler', async () => {
    const yeni = yeniId()
    depo.set(yeni, blob)
    depo.set(cizimAnahtari(yeni), blob)
    depo.set('eski-fotograf-kimligi', blob)
    vi.setSystemTime(AN + 9 * 60_000 + 59_999)
    expect(await oksuzResimleriSil([])).toBe(1)
    expect(depo.has(yeni)).toBe(true)
    expect(depo.has(cizimAnahtari(yeni))).toBe(true)
    expect(depo.has('eski-fotograf-kimligi')).toBe(false)
    vi.setSystemTime(AN + 10 * 60_000)
    expect(await oksuzResimleriSil([])).toBe(2)
    expect(depo.has(yeni)).toBe(false)
    expect(depo.has(cizimAnahtari(yeni))).toBe(false)
  })
  it('başka sekmede kaydedilmiş çözüm ve çizimleri eski ekran görüntüsüyle silmez', async () => {
    const ana = yeniId(), cozum = yeniId()
    for (const id of [ana, cozum, cizimAnahtari(ana), cizimAnahtari(cozum)]) depo.set(id, blob)
    yerel = JSON.stringify([{ resimId: ana, cozumResimId: cozum }])
    vi.setSystemTime(AN + 30 * 60_000)
    expect(await oksuzResimleriSil([])).toBe(0)
    expect(depo.size).toBe(4)
  })
  it('yedek hazırlığı ve onun çizimi önceki korunma süresini kullanır', async () => {
    const id = 'yedek-' + AN + '-ornek-0'
    depo.set(id, blob); depo.set(cizimAnahtari(id), blob)
    expect(await oksuzResimleriSil([])).toBe(0)
    vi.setSystemTime(AN + 10 * 60_000)
    expect(await oksuzResimleriSil([])).toBe(2)
  })
  it('geçerli olmayan zaman biçimini hazırlık gibi sonsuza kadar tutmaz', async () => {
    const kimlik = 'zzzzzzzzzzzzzzzz-ornek'
    depo.set(kimlik, blob)
    expect(await oksuzResimleriSil([])).toBe(1)
  })
  it('yerel kayıt okunamazsa öksüz temizliğine başlamaz', async () => {
    depo.set('eski', blob); yerel = '{bozuk'
    expect(await oksuzResimleriSil([])).toBe(0)
    expect(depo.has('eski')).toBe(true)
  })
})
