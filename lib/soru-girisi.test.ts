import { describe, expect, it } from 'vitest'
import { guneSoruEkle } from './soru-girisi'

const mat = { ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 }
const fizik = { ders: 'Fizik', toplam: 20, dogru: 18, yanlis: 2 }

describe('guneSoruEkle', () => {
  it('gün yoksa açar, tarih sırasını korur', () => {
    const sonuc = guneSoruEkle([{ tarih: '2026-12-17', kayitlar: [fizik] }], '2026-12-16', [mat])
    expect(sonuc.map((k) => k.tarih)).toEqual(['2026-12-16', '2026-12-17'])
    expect(sonuc[0].kayitlar).toEqual([mat])
  })

  it('aynı dersin üstüne toplar, yazılmış olanı silmez', () => {
    const once = [{ tarih: '2026-12-16', kayitlar: [mat, fizik] }]
    const [gun] = guneSoruEkle(once, '2026-12-16', [{ ...mat, toplam: 10, dogru: 10, yanlis: 0 }])
    expect(gun.kayitlar).toEqual([{ ...mat, toplam: 50, dogru: 45, yanlis: 5 }, fizik])
    expect(once[0].kayitlar[0].toplam).toBe(40)
  })
})
