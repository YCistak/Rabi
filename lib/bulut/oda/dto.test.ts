import { describe, expect, it } from 'vitest'
import { bosSlot, izinliOku, odaGorunumuOku, sayacOku, sayacYaz, uyeYaz } from './dto'

const sayacHam = { durum: 'calisiyor', asama: 'calisma', toplam_sn: 1500, kalan_sn: 1200, baslangic: 10, tur_baslangic: 5, surum: 3 }

describe('oda DTO', () => {
  it('sayaç gidiş-dönüş', () => {
    const s = sayacOku(sayacHam)
    expect(s).toEqual({ durum: 'calisiyor', asama: 'calisma', toplamSn: 1500, kalanSn: 1200, baslangic: 10, turBaslangic: 5, surum: 3 })
    expect(sayacYaz(s!, 10, 5)).toEqual(sayacHam)
  })

  it('bozuk sayaç null', () => {
    expect(sayacOku({ ...sayacHam, durum: 'bitti' })).toBeNull()
    expect(sayacOku({ ...sayacHam, kalan_sn: 'x' })).toBeNull()
    expect(sayacOku(null)).toBeNull()
    expect(sayacOku([1])).toBeNull()
  })

  it('üye yazımı', () => {
    expect(uyeYaz('ayse', 'mola', 7)).toEqual({ ad: 'ayse', durum: 'mola', katilma: 7 })
  })

  it('izinli slotları sıralı okunur, geçersiz slot ve değer atlanır', () => {
    expect(izinliOku({ u2: 'C', u0: 'A', u1: 'B', u9: 'X', diger: 'Y', u3: 5 })).toEqual([
      { slot: 'u0', uid: 'A' },
      { slot: 'u1', uid: 'B' },
      { slot: 'u2', uid: 'C' },
    ])
    expect(izinliOku(undefined)).toEqual([])
  })

  it('boş slot: ilk boş; dolu odada null', () => {
    expect(bosSlot([{ slot: 'u0' }, { slot: 'u2' }])).toBe('u1')
    expect(bosSlot(['u0', 'u1', 'u2', 'u3', 'u4', 'u5'].map((slot) => ({ slot })))).toBeNull()
  })

  it('oda görünümü: üyeler katılma sırasıyla, bozuk üye atlanır, sayaç yoksa null', () => {
    const g = odaGorunumuOku('KOD', {
      sahip: 'A',
      olusturma: 99,
      izinli: { u0: 'A', u1: 'B' },
      uyeler: {
        B: { ad: 'burak', durum: 'mola', katilma: 20 },
        A: { ad: 'ayse', durum: 'calisiyor', katilma: 10 },
        Z: { ad: 5, durum: 'calisiyor', katilma: 1 },
        Y: { ad: 'yaz', durum: 'sohbet', katilma: 1 },
      },
    })
    expect(g).toMatchObject({ kod: 'KOD', sahip: 'A', olusturma: 99, izinli: ['A', 'B'], sayac: null })
    expect(g!.uyeler.map((u) => u.uid)).toEqual(['A', 'B'])
  })

  it('sahipsiz ya da boş ham veri null', () => {
    expect(odaGorunumuOku('K', null)).toBeNull()
    expect(odaGorunumuOku('K', { izinli: {} })).toBeNull()
  })
})
