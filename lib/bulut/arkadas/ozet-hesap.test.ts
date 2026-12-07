import { describe, expect, it } from 'vitest'
import type { HaftalikOzet } from '../arayuzler/arkadas'
import { GUN_TAVANLARI } from '../sozlesme/arkadas-yollar'
import {
  haftaGunleri,
  haftaKodu,
  haftalikOzetHesapla,
  haftalikToplamlar,
  metrikDegeri,
  oncekiHafta,
  ozetGecerliMi,
  ozetImzasi,
  ozetleriBirlestir,
  siralamaKur,
  type YerelOzetVerisi,
} from './ozet-hesap'

// 2026-12-09 Çarşamba; haftanın Pazartesi'si 2026-12-07.
const BUGUN = '2026-12-09'

const bos = (): YerelOzetVerisi => ({
  gunlukKayitlar: [],
  soruSayaci: {},
  oyunGecmisi: [],
  pomodoroGecmis: [],
  oyunlar: {},
  rozetSayisi: 0,
  gunlukHedef: 0,
})

describe('hafta kodu', () => {
  it('Pazartesi başlar', () => {
    expect(haftaKodu('2026-12-07')).toBe('2026-12-07')
    expect(haftaKodu('2026-12-09')).toBe('2026-12-07')
    expect(haftaKodu('2026-12-13')).toBe('2026-12-07') // Pazar
    expect(haftaKodu('2026-12-14')).toBe('2026-12-14')
    expect(haftaGunleri('2026-12-07')).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'])
    expect(oncekiHafta('2026-12-07')).toBe('2026-11-30')
  })
})

describe('haftalık özet hesabı', () => {
  it('Soru Takibi, Soru Bankası ve oyunu ayrı alanlara yazar, haftanın dışını saymaz', () => {
    const o = haftalikOzetHesapla(
      {
        ...bos(),
        gunlukKayitlar: [
          { tarih: '2026-12-07', kayitlar: [{ ders: 'Mat', toplam: 40, dogru: 30, yanlis: 5 }, { ders: 'Fiz', toplam: 10, dogru: 5, yanlis: 5 }] },
          { tarih: '2026-12-06', kayitlar: [{ ders: 'Mat', toplam: 99, dogru: 9, yanlis: 9 }] },
        ],
        soruSayaci: { '2026-12-08': 25, '2026-12-14': 9 },
        oyunGecmisi: [
          { tarih: '2026-12-09', oyun: 'islem', saniye: 60, dogru: 12, yanlis: 3 },
          { tarih: '2026-12-09', oyun: 'yazim', saniye: 30, dogru: 5 },
        ],
      },
      BUGUN,
      'u1',
    )
    expect(o.haftaKodu).toBe('2026-12-07')
    expect(o.gunler[0].st).toBe(50)
    expect(o.gunler[1].sb).toBe(25)
    expect(o.gunler[2]).toMatchObject({ oy: 20, tur: 2, osn: 90 })
    expect(haftalikToplamlar({ ...o, kullaniciAdi: 'x', guncelleme: 0 }).soru).toBe(75)
  })

  it('pomodoroyu yerel güne göre toplar', () => {
    const yerel = new Date(2026, 11, 8, 23, 30) // Salı 23:30 yerel
    const o = haftalikOzetHesapla(
      { ...bos(), pomodoroGecmis: [{ id: 'a', baslangic: yerel.toISOString(), dakika: 25 }, { id: 'b', baslangic: yerel.toISOString(), dakika: 25 }] },
      BUGUN,
      'u1',
    )
    expect(o.gunler[1]).toMatchObject({ pdk: 50, pad: 2 })
  })

  it('tavanları aşan değeri kırpar (Rules\'tan geçsin)', () => {
    const o = haftalikOzetHesapla({ ...bos(), soruSayaci: { '2026-12-07': 99_999 } }, BUGUN, 'u1')
    expect(o.gunler[0].sb).toBe(GUN_TAVANLARI.sb)
    expect(ozetGecerliMi(o)).toBe(true)
  })

  it('seriyi (dünle biten + bugün) ve rozet/rekorları taşır', () => {
    const o = haftalikOzetHesapla(
      {
        ...bos(),
        gunlukHedef: 20,
        gunlukKayitlar: [
          { tarih: '2026-12-07', kayitlar: [{ ders: 'Mat', toplam: 25, dogru: 20, yanlis: 5 }] },
          { tarih: '2026-12-08', kayitlar: [{ ders: 'Mat', toplam: 30, dogru: 20, yanlis: 5 }] },
          { tarih: '2026-12-09', kayitlar: [{ ders: 'Mat', toplam: 20, dogru: 10, yanlis: 5 }] },
        ],
        rozetSayisi: 7,
        oyunlar: { islem: { enIyiDogru: 31, enIyiSeri: 9, oynananTur: 4, toplamDogru: 80, toplamYanlis: 9, hatasizTur: 1, sonTarih: '2026-12-09' } },
      },
      BUGUN,
      'u1',
    )
    expect(o.seri).toBe(3)
    expect(o.rozetSayisi).toBe(7)
    expect(o.rekorlar).toEqual([{ oyun: 'islem', dogru: 31 }])
  })

  it('rekorlardan en iyi üçünü seçer', () => {
    const k = (n: number) => ({ enIyiDogru: n, enIyiSeri: 1, oynananTur: 1, toplamDogru: n, toplamYanlis: 0, hatasizTur: 0, sonTarih: '2026-12-09' })
    const o = haftalikOzetHesapla({ ...bos(), oyunlar: { islem: k(10), yazim: k(40), aci: k(25), hucre: k(33), ses: k(0) } }, BUGUN, 'u1')
    expect(o.rekorlar).toEqual([{ oyun: 'yazim', dogru: 40 }, { oyun: 'hucre', dogru: 33 }, { oyun: 'aci', dogru: 25 }])
  })

  it('hedef yoksa seri 0', () => {
    expect(haftalikOzetHesapla(bos(), BUGUN, 'u1').seri).toBe(0)
  })

  it('içerik değişmediyse imza aynı kalır', () => {
    const a = haftalikOzetHesapla(bos(), BUGUN, 'u1')
    expect(ozetImzasi(a)).toBe(ozetImzasi(haftalikOzetHesapla(bos(), BUGUN, 'u1')))
    const b = haftalikOzetHesapla({ ...bos(), soruSayaci: { '2026-12-07': 1 } }, BUGUN, 'u1')
    expect(ozetImzasi(a)).not.toBe(ozetImzasi(b))
  })
})

describe('özet doğrulama ve birleştirme', () => {
  it('tavan aşan ya da bilinmeyen oyun rekorunu reddeder', () => {
    const o = haftalikOzetHesapla(bos(), BUGUN, 'u1')
    expect(ozetGecerliMi(o)).toBe(true)
    expect(ozetGecerliMi({ ...o, gunler: o.gunler.map((g, i) => (i === 0 ? { ...g, pad: 49 } : g)) })).toBe(false)
    expect(ozetGecerliMi({ ...o, rekorlar: [{ oyun: 'yok', dogru: 3 }] })).toBe(false)
    expect(ozetGecerliMi({ ...o, rekorlar: [1, 2, 3, 4].map((n) => ({ oyun: 'islem', dogru: n })) })).toBe(false)
    expect(ozetGecerliMi({ ...o, seri: -1 })).toBe(false)
    expect(ozetGecerliMi({ ...o, gunler: o.gunler.slice(0, 6) })).toBe(false)
  })

  it('aynı haftada gün gün max alır; farklı haftada yenisini kullanır', () => {
    const a = haftalikOzetHesapla({ ...bos(), soruSayaci: { '2026-12-07': 30, '2026-12-08': 5 }, rozetSayisi: 3 }, BUGUN, 'u1')
    const b = haftalikOzetHesapla({ ...bos(), soruSayaci: { '2026-12-07': 10, '2026-12-08': 50 }, rozetSayisi: 2 }, BUGUN, 'u1')
    const m = ozetleriBirlestir(a, b)
    expect(m.gunler[0].sb).toBe(30)
    expect(m.gunler[1].sb).toBe(50)
    expect(m.rozetSayisi).toBe(3)
    const r = ozetleriBirlestir({ ...a, rekorlar: [{ oyun: 'islem', dogru: 30 }, { oyun: 'aci', dogru: 5 }] }, { ...b, rekorlar: [{ oyun: 'islem', dogru: 20 }, { oyun: 'ses', dogru: 9 }] })
    expect(r.rekorlar).toEqual([{ oyun: 'islem', dogru: 30 }, { oyun: 'ses', dogru: 9 }, { oyun: 'aci', dogru: 5 }])
    const gelecek = haftalikOzetHesapla(bos(), '2026-12-16', 'u1')
    expect(ozetleriBirlestir(a, gelecek)).toBe(gelecek)
    expect(ozetleriBirlestir(null, b)).toBe(b)
  })
})

describe('sıralama', () => {
  const ozet = (uid: string, ad: string, soru: number, pdk = 0, rozet = 0, seri = 0): HaftalikOzet => ({
    ...haftalikOzetHesapla({ ...bos(), soruSayaci: { '2026-12-07': soru }, rozetSayisi: rozet }, BUGUN, uid),
    kullaniciAdi: ad,
    guncelleme: 0,
    seri,
    gunler: haftalikOzetHesapla({ ...bos(), soruSayaci: { '2026-12-07': soru } }, BUGUN, uid).gunler.map((g, i) => (i === 0 ? { ...g, pdk } : g)),
  })

  it('metriğe göre büyükten küçüğe, eşitlikte aynı sıra', () => {
    const l = [ozet('a', 'ayse', 50), ozet('b', 'berk', 80), ozet('c', 'cem', 50), ozet('d', 'deniz', 10)]
    const s = siralamaKur(l, 'soru', 'c')
    expect(s.map((x) => x.ozet.uid)).toEqual(['b', 'a', 'c', 'd'])
    expect(s.map((x) => x.sira)).toEqual([1, 2, 2, 4])
    expect(s.find((x) => x.ben)?.ozet.uid).toBe('c')
  })

  it('metrik seçimi değeri değiştirir', () => {
    const o = ozet('a', 'ayse', 10, 90, 4, 6)
    expect(metrikDegeri(o, 'soru')).toBe(10)
    expect(metrikDegeri(o, 'pomodoro')).toBe(90)
    expect(metrikDegeri(o, 'rozet')).toBe(4)
    expect(metrikDegeri(o, 'seri')).toBe(6)
    expect(metrikDegeri(o, 'oyun')).toBe(0)
  })
})
