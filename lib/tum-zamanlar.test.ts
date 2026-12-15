import { describe, expect, it } from 'vitest'
import type { YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'
import { tumZamanlariHesapla } from './tum-zamanlar'

const bos: YerelOzetVerisi = {
  gunlukKayitlar: [],
  soruSayaci: {},
  oyunGecmisi: [],
  pomodoroGecmis: [],
  oyunlar: {},
  rozetSayisi: 0,
  gunlukHedef: 100,
  denemeler: [],
  sablonlar: [],
  denemePaylas: false,
}

describe('tüm zamanlar', () => {
  it('kayıt yokken sıfır ve boş döner', () => {
    const t = tumZamanlariHesapla(bos, '2026-12-16')
    expect(t.toplamSoru).toBe(0)
    expect(t.calisilanGun).toBe(0)
    expect(t.ilkGun).toBeNull()
    expect(t.enYogunGun).toBeNull()
    expect(t.aylar).toHaveLength(6)
    expect(t.aylar[5]!.kod).toBe('2026-12')
    expect(t.aylar[0]!.kod).toBe('2026-07')
  })

  it('son 5 haftanın dışındaki kayıtları da toplar', () => {
    const t = tumZamanlariHesapla(
      {
        ...bos,
        soruSayaci: { '2026-02-03': 40, '2026-12-15': 60, '2026-12-16': 10 },
        pomodoroGecmis: [{ id: 'p1', baslangic: new Date(2026, 11, 15, 20, 0).toISOString(), dakika: 25 }],
      },
      '2026-12-16',
    )
    expect(t.toplamSoru).toBe(110)
    expect(t.toplamDakika).toBe(25)
    expect(t.calisilanGun).toBe(3)
    expect(t.ilkGun).toBe('2026-02-03')
    expect(t.enYogunGun).toEqual({ iso: '2026-12-15', soru: 60 })
    expect(t.aylar[5]).toMatchObject({ soru: 70, dakika: 25 })
  })

  it('gelecek tarihli kaydı saymaz', () => {
    const t = tumZamanlariHesapla({ ...bos, soruSayaci: { '2027-01-01': 99 } }, '2026-12-16')
    expect(t.toplamSoru).toBe(0)
  })
})
