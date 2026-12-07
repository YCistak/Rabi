import { describe, expect, it } from 'vitest'
import { haftalikOzetHesapla } from '../arkadas/ozet-hesap'
import { arkadasHatasiniEsle, belgedenOzet, ozetBelgesi } from './arkadas'

const girdi = haftalikOzetHesapla(
  {
    gunlukKayitlar: [{ tarih: '2026-12-08', kayitlar: [{ ders: 'Mat', toplam: 12, dogru: 8, yanlis: 2 }] }],
    soruSayaci: { '2026-12-07': 7 },
    oyunGecmisi: [],
    pomodoroGecmis: [],
    oyunlar: { islem: { enIyiDogru: 20, enIyiSeri: 5, oynananTur: 1, toplamDogru: 20, toplamYanlis: 1, hatasizTur: 0, sonTarih: '2026-12-08' } },
    rozetSayisi: 4,
    gunlukHedef: 0,
  },
  '2026-12-09',
  'u1',
)

describe('arkadaş özet belgesi (DTO)', () => {
  it('g0..g6 sabit alanlı belgeye yazılır; yalnız izinli alanlar çıkar', () => {
    const d = ozetBelgesi(girdi, 'ayse') as Record<string, Record<string, number>>
    expect(Object.keys(d).sort()).toEqual(['g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'kullanici_adi', 'rekorlar', 'rozet_sayisi', 'seri'])
    expect(d.g0.sb).toBe(7)
    expect(d.g1.st).toBe(12)
    expect(Object.keys(d.g0).sort()).toEqual(['osn', 'oy', 'pad', 'pdk', 'sb', 'st', 'tur'])
    expect(d.rekorlar).toEqual({ islem: 20 })
  })

  it('belgeden özete geri döner (gidiş-dönüş)', () => {
    const d = ozetBelgesi(girdi, 'ayse')
    const o = belgedenOzet('u1', girdi.haftaKodu, d, girdi.baslangic, 123)
    expect(o).toMatchObject({ uid: 'u1', kullaniciAdi: 'ayse', haftaKodu: girdi.haftaKodu, baslangic: girdi.baslangic, rozetSayisi: 4, guncelleme: 123 })
    expect(o?.gunler).toEqual(girdi.gunler)
    expect(o?.rekorlar).toEqual({ islem: 20 })
  })

  it('bozuk belgede eksik alanları sıfırlar, adsız belgeyi atar', () => {
    expect(belgedenOzet('u1', '2026-12-07', { g0: { st: 'x' } }, 0, 0)).toBeNull()
    const o = belgedenOzet('u1', '2026-12-07', { kullanici_adi: 'a', g0: { st: 'x', sb: 3 } }, 0, 0)
    expect(o?.gunler[0]).toMatchObject({ st: 0, sb: 3 })
    expect(o?.gunler).toHaveLength(7)
  })
})

describe('arkadaş hata eşleme', () => {
  it('izin hatası yetki, ağ hatası çevrimdışı olur', () => {
    expect(arkadasHatasiniEsle({ code: 'permission-denied' }).kod).toBe('yetki')
    expect(arkadasHatasiniEsle({ code: 'unavailable' }).kod).toBe('cevrimdisi')
    expect(arkadasHatasiniEsle({ code: 'resource-exhausted' }).kod).toBe('kota')
  })
})
