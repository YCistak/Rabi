import { describe, expect, it } from 'vitest'
import type { SayfaCizgisi } from '@/lib/cizim'
import { cizgiPayi, cizgiyiYerlestir, kagitDolulugu } from './kagit'

const cizgi = (noktalar: [number, number][], ek: Partial<SayfaCizgisi> = {}): SayfaCizgisi => ({
  arac: 'kalem',
  renk: 'kursun',
  kalinlik: 2,
  noktalar,
  ...ek,
})

describe('defter sayfası', () => {
  it('kâğıtta başlayan çizgi kâğıda bağlanır, noktaları kâğıdın başına göre', () => {
    const yeni = cizgiyiYerlestir(cizgi([[10, 520], [40, 300]]), 500)
    expect(yeni.yuzey).toBe('karalama')
    expect(yeni.noktalar).toEqual([[10, 20], [40, -200]])
    // Çizilirken aynı yere döner.
    expect(cizgiPayi(yeni, 500) + yeni.noktalar[0][1]).toBe(520)
  })

  it('sorunun üstünde başlayan çizgi sayfaya bağlı kalır', () => {
    const yeni = cizgiyiYerlestir(cizgi([[10, 120], [40, 900]]), 500)
    expect(yeni.yuzey).toBeUndefined()
    expect(yeni.noktalar).toEqual([[10, 120], [40, 900]])
    expect(cizgiPayi(yeni, 500)).toBe(0)
  })

  it('kâğıt yoksa her çizgi sayfanındır', () => {
    expect(cizgiyiYerlestir(cizgi([[0, 9999]], { yuzey: 'karalama' }), null).yuzey).toBeUndefined()
  })

  it('eski karalama paneli çizgisi kâğıdın başına oturur, kâğıt inince iner', () => {
    const eski = cizgi([[5, 30]], { yuzey: 'karalama' })
    expect(cizgiPayi(eski, 400)).toBe(400)
    expect(cizgiPayi(eski, 640)).toBe(640)
  })

  it('kâğıdın doluluğu yalnız kâğıttaki mürekkepten ölçülür', () => {
    expect(kagitDolulugu([])).toBe(0)
    expect(
      kagitDolulugu([
        cizgi([[0, 700]]),
        cizgi([[0, 100], [0, 250]], { yuzey: 'karalama', kalinlik: 4 }),
        cizgi([[0, 900]], { yuzey: 'karalama', arac: 'silgi' }),
      ]),
    ).toBe(252)
  })
})
