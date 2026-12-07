import { describe, expect, it, vi } from 'vitest'
import { cizimTabaniniOku } from './fotograf-cizim-tabani'

describe('yanlış soru fotoğrafının çizim katmanı', () => {
  it('eski katmanın açılmasını bekler, boş katmanla devam etmez', async () => {
    const blob = new Blob(['örnek'], { type: 'image/png' })
    let ac!: (resim: string | null) => void
    const resmiAc = vi.fn(() => new Promise<string | null>((coz) => { ac = coz }))
    const durum = vi.fn()
    const sonuc = cizimTabaniniOku(async () => blob, resmiAc).then(durum)
    await Promise.resolve()
    expect(resmiAc).toHaveBeenCalledWith(blob)
    expect(durum).not.toHaveBeenCalled()
    ac('önceki çizim')
    await sonuc
    expect(durum).toHaveBeenCalledExactlyOnceWith('önceki çizim')
  })

  it('kayıt yoksa boş katman verir fakat okumayı başlatmaz', async () => {
    const resmiAc = vi.fn(async () => 'görsel')
    expect(await cizimTabaniniOku(async () => undefined, resmiAc)).toBeNull()
    expect(resmiAc).not.toHaveBeenCalled()
  })

  it('depo veya resim açma hatasını boş çizimle karıştırmaz', async () => {
    const blob = new Blob(['örnek'], { type: 'image/png' })
    await expect(cizimTabaniniOku(async () => { throw new Error('Depo kapalı') }, async () => 'görsel')).rejects.toThrow('Depo kapalı')
    await expect(cizimTabaniniOku(async () => blob, async () => null)).rejects.toThrow('Çizim katmanı okunamadı')
  })
})
