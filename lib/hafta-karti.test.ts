import { describe, expect, it } from 'vitest'
import { gunSirasi, haftaGunleriniCikar, haftaToplami } from './hafta-karti'
import { haftalikOzetHesapla, haftalikToplamlar, type YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'

const bos: YerelOzetVerisi = {
  gunlukKayitlar: [],
  soruSayaci: {},
  oyunGecmisi: [],
  pomodoroGecmis: [],
  oyunlar: {},
  rozetSayisi: 0,
  gunlukHedef: 100, denemeler: [], sablonlar: [], denemePaylas: false,
}

describe('hafta kartı', () => {
  it('hafta Pazartesi başlar', () => {
    expect(gunSirasi('2026-12-07')).toBe(0)
    expect(gunSirasi('2026-12-10')).toBe(3)
    expect(gunSirasi('2026-12-13')).toBe(6)
  })

  it('yalnız bu hafta sayılır, toplam sıralamadaki toplamla aynıdır', () => {
    const ozet = haftalikOzetHesapla(
      {
        ...bos,
        // 6 Aralık Pazar geçen haftanın, 7 Aralık Pazartesi bu haftanın günü.
        soruSayaci: { '2026-11-29': 99, '2026-12-06': 40, '2026-12-07': 25, '2026-12-10': 8 },
        pomodoroGecmis: [
          { id: 'a', baslangic: new Date(2026, 11, 9, 23, 50).toISOString(), dakika: 50 },
          { id: 'b', baslangic: new Date(2026, 11, 2, 10, 0).toISOString(), dakika: 30 },
        ],
      },
      '2026-12-10',
      '',
    )
    const gunler = haftaGunleriniCikar(ozet.gunler)
    expect(gunler.map((g) => g.soru)).toEqual([25, 0, 0, 8, 0, 0, 0])
    expect(gunler[2].sure).toBe(50)
    const t = haftalikToplamlar({ ...ozet, kullaniciAdi: '', guncelleme: 0 })
    expect(haftaToplami(gunler, 'soru')).toBe(t.soru)
    expect(haftaToplami(gunler, 'sure')).toBe(t.pomodoroDk)
  })
})
