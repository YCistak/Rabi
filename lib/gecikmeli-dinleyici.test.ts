import { describe, expect, it, vi } from 'vitest'
import { gecikmeliDinleyiciyiKur } from './gecikmeli-dinleyici'

describe('gecikmeli yerli dinleyici', () => {
  it('ekran kurulmadan kapanırsa sonraki olayları yoksayar ve geç gelen kaydı kaldırır', async () => {
    let olayVer!: (deger: string) => void
    let hazir!: (kaldir: () => void) => void
    const birak = vi.fn()
    const dinleyici = vi.fn()
    const kapat = gecikmeliDinleyiciyiKur<string>((olay) => {
      olayVer = olay
      return new Promise((coz) => { hazir = coz })
    }, dinleyici)

    olayVer('açık')
    kapat()
    olayVer('kapalı')
    hazir(birak)
    await Promise.resolve()
    kapat()
    expect(dinleyici).toHaveBeenCalledExactlyOnceWith('açık')
    expect(birak).toHaveBeenCalledOnce()
  })

  it('normal kurulan dinleyiciyi ekran kapanınca yalnız bir kez kaldırır', async () => {
    const birak = vi.fn()
    const kapat = gecikmeliDinleyiciyiKur(async () => birak, vi.fn())
    await Promise.resolve()
    kapat()
    kapat()
    expect(birak).toHaveBeenCalledOnce()
  })
})
