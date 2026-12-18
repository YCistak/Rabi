import { describe, expect, it } from 'vitest'
import {
  BOS_HATIRLATMA,
  HATIRLATMA_ANAHTARI,
  hatirlatmaGirisi,
  hatirlatmaNormalize,
  hatirlatmaOku,
  hatirlatmaSustur,
  hatirlatmaYaz,
  type HatirlatmaDurumu,
} from './odak-hatirlatma'

function girisler(adet: number, gun: (i: number) => string, baslangic: HatirlatmaDurumu = BOS_HATIRLATMA) {
  let d = baslangic
  const gosterilenler: number[] = []
  for (let i = 1; i <= adet; i++) {
    const s = hatirlatmaGirisi(d, gun(i))
    if (s.goster) gosterilenler.push(i)
    d = s.yeni
  }
  return { d, gosterilenler }
}

describe('hatirlatmaGirisi', () => {
  it('her 3. girişte bir gösterir (farklı günlerde)', () => {
    const { gosterilenler } = girisler(9, (i) => `2026-12-${String(i).padStart(2, '0')}`)
    expect(gosterilenler).toEqual([3, 6, 9])
  })
  it('ilk iki girişte göstermez', () => {
    const { gosterilenler } = girisler(2, () => '2026-12-16')
    expect(gosterilenler).toEqual([])
  })
  it('aynı gün içinde en fazla bir kez gösterir', () => {
    const { gosterilenler } = girisler(12, () => '2026-12-16')
    expect(gosterilenler).toEqual([3])
  })
  it('susturulduysa hiç göstermez ve saymaz', () => {
    const s = hatirlatmaSustur(BOS_HATIRLATMA)
    const { d, gosterilenler } = girisler(9, (i) => `2026-12-${String(i).padStart(2, '0')}`, s)
    expect(gosterilenler).toEqual([])
    expect(d.giris).toBe(0)
  })
  it('gösterim gününü kaydeder', () => {
    const { d } = girisler(3, () => '2026-12-16')
    expect(d.sonGosterim).toBe('2026-12-16')
  })
})

describe('hatirlatmaNormalize ve depo', () => {
  it('bozuk kaydı boşa çevirir', () => {
    expect(hatirlatmaNormalize(null)).toEqual(BOS_HATIRLATMA)
    expect(hatirlatmaNormalize({ giris: -4, sonGosterim: 7, susturuldu: 'evet' })).toEqual(BOS_HATIRLATMA)
    expect(hatirlatmaNormalize({ giris: 5, sonGosterim: '2026-12-16', susturuldu: true })).toEqual({
      giris: 5,
      sonGosterim: '2026-12-16',
      susturuldu: true,
    })
  })
  it('yazılanı okur; bozuk JSON boş döner', () => {
    const veri = new Map<string, string>()
    const depo = { getItem: (k: string) => veri.get(k) ?? null, setItem: (k: string, v: string) => void veri.set(k, v) }
    hatirlatmaYaz({ giris: 2, sonGosterim: null, susturuldu: false }, depo)
    expect(hatirlatmaOku(depo).giris).toBe(2)
    veri.set(HATIRLATMA_ANAHTARI, '{bozuk')
    expect(hatirlatmaOku(depo)).toEqual(BOS_HATIRLATMA)
  })
})
