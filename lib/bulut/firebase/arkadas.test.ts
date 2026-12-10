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
    gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false,
  },
  '2026-12-09',
  'u1',
)

describe('arkadaş özet belgesi (DTO)', () => {
  it('günler tek dizge olarak yazılır; yalnız izinli alanlar çıkar', () => {
    const d = ozetBelgesi(girdi, 'ayse')
    expect(Object.keys(d).sort()).toEqual(['gunler', 'kullanici_adi', 'rekorlar', 'rozet_sayisi', 'seri'])
    const gunler = String(d.gunler).split(';')
    expect(gunler).toHaveLength(7)
    expect(gunler[0]).toBe('0,7,0,0,0,0,0') // st, sb, oy, pdk, pad, tur, osn
    expect(gunler[1]).toBe('12,0,0,0,0,0,0')
    expect(d.rekorlar).toEqual([{ o: 'islem', d: 20 }])
  })

  it('belgeden özete geri döner (gidiş-dönüş)', () => {
    const d = ozetBelgesi(girdi, 'ayse')
    const o = belgedenOzet('u1', girdi.haftaKodu, d, girdi.baslangic, 123)
    expect(o).toMatchObject({ uid: 'u1', kullaniciAdi: 'ayse', haftaKodu: girdi.haftaKodu, baslangic: girdi.baslangic, rozetSayisi: 4, guncelleme: 123 })
    expect(o?.gunler).toEqual(girdi.gunler)
    expect(o?.rekorlar).toEqual([{ oyun: 'islem', dogru: 20 }])
  })

  it('deneme netleri yalnız varsa yazılır ve geri okunur', () => {
    const denemeler = [{ tur: 'tyt' as const, noktalar: [{ iso: '2026-12-06', net: 56.5 }] }]
    const d = ozetBelgesi({ ...girdi, denemeler }, 'ayse')
    expect(d.denemeler).toBe('T,20261206:56.5')
    expect(belgedenOzet('u1', girdi.haftaKodu, d, 0, 0)?.denemeler).toEqual(denemeler)
    expect(belgedenOzet('u1', girdi.haftaKodu, ozetBelgesi(girdi, 'ayse'), 0, 0)).not.toHaveProperty('denemeler')
    expect(belgedenOzet('u1', girdi.haftaKodu, { ...d, denemeler: 'T,bozuk' }, 0, 0)).not.toHaveProperty('denemeler')
  })

  it('bozuk belgede eksik alanları sıfırlar, adsız belgeyi atar', () => {
    expect(belgedenOzet('u1', '2026-12-07', { gunler: 'x' }, 0, 0)).toBeNull()
    const o = belgedenOzet('u1', '2026-12-07', { kullanici_adi: 'a', gunler: 'x,3' }, 0, 0)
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
