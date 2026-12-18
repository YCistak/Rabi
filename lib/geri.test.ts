import { afterEach, describe, expect, it } from 'vitest'
import { katmanKaydet, katmanlariIzle, katmanVarMi, tumKatmanlariKapat, ustKatmaniKapat } from './geri'

const temizlik: Array<() => void> = []
afterEach(() => {
  while (temizlik.length) temizlik.pop()!()
})

describe('tumKatmanlariKapat', () => {
  it('katman yokken 0 döner ve bir şey yapmaz', () => {
    expect(tumKatmanlariKapat()).toBe(0)
  })

  it('katmanları en üsttekinden başlayarak kapatır', () => {
    const sira: string[] = []
    temizlik.push(katmanKaydet(() => sira.push('ders')))
    temizlik.push(katmanKaydet(() => sira.push('bolum')))
    temizlik.push(katmanKaydet(() => sira.push('oyun')))
    expect(tumKatmanlariKapat()).toBe(3)
    expect(sira).toEqual(['oyun', 'bolum', 'ders'])
    expect(katmanVarMi()).toBe(false)
  })

  it('geri tuşuyla aynı kapatma fonksiyonunu çağırır', () => {
    let kapandi = 0
    temizlik.push(katmanKaydet(() => kapandi++))
    expect(ustKatmaniKapat()).toBe(true)
    expect(kapandi).toBe(1)
    expect(tumKatmanlariKapat()).toBe(0)
  })
})

describe('tam ekran katmanlar', () => {
  it('pencere sayısına girmez, toplam sayıya girer', () => {
    const gorulen: Array<[number, number]> = []
    temizlik.push(katmanlariIzle((s, p) => gorulen.push([s, p])))
    temizlik.push(katmanKaydet(() => {}, true))
    expect(gorulen.at(-1)).toEqual([1, 0])
    temizlik.push(katmanKaydet(() => {}))
    expect(gorulen.at(-1)).toEqual([2, 1])
    expect(ustKatmaniKapat()).toBe(true)
    expect(ustKatmaniKapat()).toBe(true)
    expect(gorulen.at(-1)).toEqual([0, 0])
  })
})
