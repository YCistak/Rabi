import { describe, expect, it } from 'vitest'
import type { GunOzeti } from '../arayuzler/arkadas'
import { gunlerDeseni, gunlerOku, gunlerYaz, sayiDeseni } from './arkadas-dto'
import { GUN_ALANLARI, GUN_TAVANLARI } from './arkadas-yollar'

describe('sayı deseni (0..en, baştaki sıfırsız)', () => {
  it.each([48, 400, 720, 1500, 5000, 14_400])('0..%i tam olarak eşlenir', (en) => {
    const d = new RegExp(`^(?:${sayiDeseni(en)})$`)
    for (let n = 0; n <= en + 60; n++) expect(d.test(String(n)), String(n)).toBe(n <= en)
    for (const kotu of ['', '-1', '01', '007', '1.5', 'a', ' 1']) expect(d.test(kotu), kotu).toBe(false)
    expect(d.test(String(en * 10 + 3))).toBe(false)
  })
})

const bos = (): GunOzeti => ({ st: 0, sb: 0, oy: 0, pdk: 0, pad: 0, tur: 0, osn: 0 })

describe('gunler dizgisi', () => {
  const desen = new RegExp(gunlerDeseni())

  it('yaz/oku gidiş-dönüş yapar; yedi gün, yedi alan', () => {
    const g = Array.from({ length: 7 }, (_, i) => ({ ...bos(), st: i * 10, pdk: i, osn: 100 + i }))
    const s = gunlerYaz(g)
    expect(s.split(';')).toHaveLength(7)
    expect(s.split(';')[0].split(',')).toHaveLength(7)
    expect(gunlerOku(s)).toEqual(g)
  })

  it('düzenli ifade geçerli özeti kabul eder, tavan sınırı dahil', () => {
    expect(desen.test(gunlerYaz(Array.from({ length: 7 }, bos)))).toBe(true)
    const dolu = {} as GunOzeti
    for (const a of GUN_ALANLARI) dolu[a] = GUN_TAVANLARI[a]
    expect(desen.test(gunlerYaz(Array.from({ length: 7 }, () => dolu)))).toBe(true)
  })

  it('her alanın tavan aşımını, eksik/fazla günü ve bozuk biçimi reddeder', () => {
    for (const a of GUN_ALANLARI) {
      const g = Array.from({ length: 7 }, bos)
      g[3] = { ...bos(), [a]: GUN_TAVANLARI[a] + 1 }
      expect(desen.test(gunlerYaz(g)), a).toBe(false)
    }
    const g7 = Array.from({ length: 7 }, bos)
    expect(desen.test(gunlerYaz(g7.slice(0, 6)))).toBe(false)
    expect(desen.test(`${gunlerYaz(g7)};0,0,0,0,0,0,0`)).toBe(false)
    expect(desen.test(gunlerYaz(g7).replace('0,0,0,0,0,0,0', '0,0,0,0,0,0'))).toBe(false)
    expect(desen.test(gunlerYaz(g7).replace('0,', '-1,'))).toBe(false)
    expect(desen.test(gunlerYaz(g7).replace('0,', '01,'))).toBe(false)
    expect(desen.test(gunlerYaz(g7).replace('0,', '1.5,'))).toBe(false)
    expect(desen.test('')).toBe(false)
  })

  it('bozuk dizgiyi güvenle okur', () => {
    expect(gunlerOku(null)).toHaveLength(7)
    expect(gunlerOku('x;y,z')[1]).toEqual(bos())
  })
})
