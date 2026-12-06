import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cihazVerisiniSifirla } from './sifirlama'

const depolar = vi.hoisted(() => ({
  tumVeriyiSil: vi.fn(),
  tumResimleriSil: vi.fn<() => Promise<void>>(),
  tumSoruCizimleriniSil: vi.fn<() => Promise<void>>(),
}))

vi.mock('./depo', () => ({ tumVeriyiSil: depolar.tumVeriyiSil }))
vi.mock('./resim-depo', () => ({ tumResimleriSil: depolar.tumResimleriSil }))
vi.mock('./soru-bankasi/cizim-depo', () => ({ tumSoruCizimleriniSil: depolar.tumSoruCizimleriniSil }))

beforeEach(() => {
  vi.resetAllMocks()
  depolar.tumResimleriSil.mockResolvedValue(undefined)
  depolar.tumSoruCizimleriniSil.mockResolvedValue(undefined)
})

describe('cihazVerisiniSifirla', () => {
  it('fotoğraf ve çizimler temizlenmeden diğer verileri silmez', async () => {
    let tamamla!: () => void
    depolar.tumSoruCizimleriniSil.mockReturnValueOnce(new Promise<void>((coz) => { tamamla = coz }))
    const sonuc = cihazVerisiniSifirla()
    expect(depolar.tumResimleriSil).toHaveBeenCalledOnce()
    expect(depolar.tumSoruCizimleriniSil).toHaveBeenCalledOnce()
    expect(depolar.tumVeriyiSil).not.toHaveBeenCalled()
    tamamla()
    expect(await sonuc).toBe(true)
    expect(depolar.tumVeriyiSil).toHaveBeenCalledOnce()
  })

  it.each(['tumResimleriSil', 'tumSoruCizimleriniSil'] as const)('%s reddedilince başarı bildirmez', async (depo) => {
    depolar[depo].mockRejectedValueOnce(new Error('Yazma hatası'))
    expect(await cihazVerisiniSifirla()).toBe(false)
    expect(depolar.tumVeriyiSil).not.toHaveBeenCalled()
  })
})
