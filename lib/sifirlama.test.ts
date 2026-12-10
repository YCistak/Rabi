import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cihazVerisiniSifirla } from './sifirlama'

const depolar = vi.hoisted(() => ({
  hazirla: vi.fn<() => () => void>(),
  yerelVeriyiSil: vi.fn<() => void>(),
  tumResimleriSil: vi.fn<() => Promise<void>>(),
  tumSoruCizimleriniSil: vi.fn<() => Promise<void>>(),
  kopyayiSil: vi.fn<() => Promise<void>>(),
}))

vi.mock('./depo', () => ({ veriSilmeIsleminiHazirla: depolar.hazirla }))
vi.mock('./resim-depo', () => ({ tumResimleriSil: depolar.tumResimleriSil }))
vi.mock('./soru-bankasi/cizim-depo', () => ({ tumSoruCizimleriniSil: depolar.tumSoruCizimleriniSil }))
vi.mock('./geri-yukleme-kopyasi', () => ({ geriYuklemeKopyasiniSil: depolar.kopyayiSil }))

beforeEach(() => {
  vi.resetAllMocks()
  depolar.hazirla.mockReturnValue(depolar.yerelVeriyiSil)
  depolar.tumResimleriSil.mockResolvedValue(undefined)
  depolar.tumSoruCizimleriniSil.mockResolvedValue(undefined)
  depolar.kopyayiSil.mockResolvedValue(undefined)
})

describe('cihazVerisiniSifirla', () => {
  it('çizimleri, fotoğrafları ve yerel verileri sırayla temizler', async () => {
    let tamamla!: () => void
    depolar.tumSoruCizimleriniSil.mockReturnValueOnce(new Promise<void>((coz) => { tamamla = coz }))
    const sonuc = cihazVerisiniSifirla()
    expect(depolar.hazirla).toHaveBeenCalledBefore(depolar.tumSoruCizimleriniSil)
    expect(depolar.tumResimleriSil).not.toHaveBeenCalled()
    expect(depolar.yerelVeriyiSil).not.toHaveBeenCalled()
    tamamla()
    expect(await sonuc).toBe(true)
    expect(depolar.tumSoruCizimleriniSil).toHaveBeenCalledBefore(depolar.tumResimleriSil)
    expect(depolar.tumResimleriSil).toHaveBeenCalledBefore(depolar.kopyayiSil)
    expect(depolar.kopyayiSil).toHaveBeenCalledBefore(depolar.yerelVeriyiSil)
  })

  it('yerel depoya erişilemiyorsa hiçbir depoyu silmez', async () => {
    depolar.hazirla.mockImplementationOnce(() => { throw new Error('Erişim hatası') })
    expect(await cihazVerisiniSifirla()).toBe(false)
    expect(depolar.tumSoruCizimleriniSil).not.toHaveBeenCalled()
    expect(depolar.tumResimleriSil).not.toHaveBeenCalled()
  })

  it('çizim silinemediğinde fotoğrafları ve yerel verileri korur', async () => {
    depolar.tumSoruCizimleriniSil.mockRejectedValueOnce(new Error('Yazma hatası'))
    expect(await cihazVerisiniSifirla()).toBe(false)
    expect(depolar.tumResimleriSil).not.toHaveBeenCalled()
    expect(depolar.yerelVeriyiSil).not.toHaveBeenCalled()
  })

  it('fotoğraf silinemediğinde yerel verileri silmez', async () => {
    depolar.tumResimleriSil.mockRejectedValueOnce(new Error('Yazma hatası'))
    expect(await cihazVerisiniSifirla()).toBe(false)
    expect(depolar.yerelVeriyiSil).not.toHaveBeenCalled()
  })

  it('yerel silme hatasını başarı saymaz ve sonraki denemeyi engellemez', async () => {
    depolar.yerelVeriyiSil.mockImplementationOnce(() => { throw new Error('Silme hatası') })
    expect(await cihazVerisiniSifirla()).toBe(false)
    expect(await cihazVerisiniSifirla()).toBe(true)
  })
})
