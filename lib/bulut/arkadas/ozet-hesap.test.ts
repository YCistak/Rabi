import { describe, expect, it } from 'vitest'
import type { HaftalikOzet } from '../arayuzler/arkadas'
import { HAZIR_SABLONLAR } from '../../sablonlar'
import type { Deneme } from '../../types'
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
  paylasilanDenemeler,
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
  gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false,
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
        gunlukHedef: 20, denemeler: [], sablonlar: [], denemePaylas: false,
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

describe('paylaşılan deneme netleri', () => {
  const deneme = (id: string, tarih: string, dogru: number, sablonId = 'tyt'): Deneme => ({
    id,
    sablonId,
    ad: 'Limit Yayınları 3',
    tarih,
    sonuclar: [{ dersId: sablonId === 'tyt' ? 'turkce' : 'matematik', dogru, yanlis: 0 }],
  })

  it('anahtar kapalıysa ya da deneme yoksa özete girmez', () => {
    const veri = { ...bos(), denemeler: [deneme('a', '2026-12-06', 30)], sablonlar: HAZIR_SABLONLAR }
    expect(haftalikOzetHesapla(veri, BUGUN, 'u').denemeler).toBeUndefined()
    expect(haftalikOzetHesapla({ ...veri, denemeler: [], denemePaylas: true }, BUGUN, 'u').denemeler).toBeUndefined()
    expect(haftalikOzetHesapla({ ...veri, denemePaylas: true }, BUGUN, 'u').denemeler).toEqual([
      { tur: 'tyt', noktalar: [{ iso: '2026-12-06', net: 30 }] },
    ])
  })

  it('tür başına son 6 deneme, tarih sırasıyla; ad ve ders neti yok', () => {
    const liste = [9, 1, 5, 3, 7, 2, 8, 4].map((g, i) => deneme(`t${i}`, `2026-11-0${g}`, 20 + i))
    const p = paylasilanDenemeler(liste, HAZIR_SABLONLAR)
    expect(p).toHaveLength(1)
    expect(p[0]!.noktalar.map((n) => n.iso)).toEqual(['2026-11-03', '2026-11-04', '2026-11-05', '2026-11-07', '2026-11-08', '2026-11-09'])
    expect(Object.keys(p[0]!.noktalar[0]!).sort()).toEqual(['iso', 'net'])
  })

  it('AYT\'de son denemenin şablonu seçilir, Sayısal ile EA karışmaz', () => {
    const p = paylasilanDenemeler(
      [deneme('s1', '2026-11-01', 10, 'ayt-say'), deneme('e1', '2026-11-08', 12, 'ayt-ea'), deneme('s2', '2026-11-15', 14, 'ayt-say')],
      HAZIR_SABLONLAR,
    )
    expect(p).toEqual([{ tur: 'ayt', noktalar: [{ iso: '2026-11-01', net: 10 }, { iso: '2026-11-15', net: 14 }] }])
  })

  it('şablonu bilinmeyen ya da TYT/AYT dışı deneme gitmez', () => {
    expect(paylasilanDenemeler([deneme('x', '2026-11-01', 10, 'yok'), deneme('o', '2026-11-01', 10, 'okul')], HAZIR_SABLONLAR)).toEqual([])
  })

  it('geçerlilik: ozetGecerliMi netleri ve nokta sayısını denetler; imza netlerle değişir', () => {
    const veri = { ...bos(), denemeler: [deneme('a', '2026-12-06', 30)], sablonlar: HAZIR_SABLONLAR, denemePaylas: true }
    const o = haftalikOzetHesapla(veri, BUGUN, 'u')
    expect(ozetGecerliMi(o)).toBe(true)
    expect(ozetImzasi(o)).not.toBe(ozetImzasi({ ...o, denemeler: undefined }))
    expect(ozetGecerliMi({ ...o, denemeler: [{ tur: 'tyt', noktalar: [{ iso: '2026-12-06', net: 500 }] }] })).toBe(false)
    expect(ozetGecerliMi({ ...o, denemeler: [{ tur: 'tyt', noktalar: [] }] })).toBe(false)
  })

  it('birleştirmede netler son yazanınkidir; anahtar kapanınca düşer', () => {
    const veri = { ...bos(), denemeler: [deneme('a', '2026-12-06', 30)], sablonlar: HAZIR_SABLONLAR, denemePaylas: true }
    const acik = haftalikOzetHesapla(veri, BUGUN, 'u')
    const kapali = haftalikOzetHesapla({ ...veri, denemePaylas: false }, BUGUN, 'u')
    expect(ozetleriBirlestir(acik, kapali).denemeler).toBeUndefined()
    expect(ozetleriBirlestir(kapali, acik).denemeler).toEqual(acik.denemeler)
  })
})
