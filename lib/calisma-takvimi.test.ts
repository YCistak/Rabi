import { describe, expect, it } from 'vitest'
import type { YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'
import { cizgiNoktalari, denemeGidisatlari, denemeGunleri, gunTonlari, kisaTarih, netKisa, paylasilandanGidisat, takvimGunleri } from './calisma-takvimi'
import { netYaz } from './hesap'
import type { HaftaGunu } from './hafta-karti'
import { HAZIR_SABLONLAR } from './sablonlar'
import type { Deneme } from './types'

const BUGUN = '2026-12-10' // Perşembe
const bos = (): YerelOzetVerisi => ({ gunlukKayitlar: [], soruSayaci: {}, oyunGecmisi: [], pomodoroGecmis: [], oyunlar: {}, rozetSayisi: 0, gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false })
const bosHafta: HaftaGunu[] = Array.from({ length: 7 }, () => ({ soru: 0, sure: 0 }))
const deneme = (id: string, tarih: string, dogru: number, ek: Partial<Deneme> = {}): Deneme => ({
  id,
  sablonId: 'tyt',
  ad: id,
  tarih,
  sonuclar: [{ dersId: 'turkce', dogru, yanlis: 4 }],
  ...ek,
})

describe('takvimGunleri', () => {
  it.each([
    ['2026-12-10', '2026-12-01', '2026-12-31', 31],
    ['2024-02-01', '2024-02-01', '2024-02-29', 29],
    ['2026-02-28', '2026-02-01', '2026-02-28', 28],
    ['2027-01-01', '2027-01-01', '2027-01-31', 31],
    ['2026-04-15', '2026-04-01', '2026-04-30', 30],
  ])('%s: yalnız o ayın günlerini üretir', (bugun, ilk, son, uzunluk) => {
    const g = takvimGunleri(bos(), bugun, bosHafta)
    expect(g).toHaveLength(uzunluk)
    expect([g[0]?.iso, g.at(-1)?.iso]).toEqual([ilk, son])
    expect(g.find((x) => x.iso === bugun)?.gelecek).toBe(false)
    expect(g.filter((x) => x.gelecek)).toHaveLength(uzunluk - Number(bugun.slice(-2)))
  })
  it('eski haftalar yerel kayıttan, bu hafta birleşik sayılardan gelir', () => {
    const veri = { ...bos(), soruSayaci: { '2026-11-30': 90, '2026-12-01': 20, '2026-12-07': 5 } }
    const g = takvimGunleri(veri, BUGUN, [{ soru: 40, sure: 25 }, ...bosHafta.slice(1)])
    expect(g[0]).toMatchObject({ iso: '2026-12-01', soru: 20 })
    expect(g[6]).toMatchObject({ iso: '2026-12-07', soru: 40, sure: 25 })
  })
})

describe('gunTonlari', () => {
  const soru = (...n: number[]) => n.map((s) => ({ soru: s, sure: 0 }))
  it('soru günleri kendi içinde üçe bölünür, tek uç gün ötekileri soldurmaz', () => {
    expect(gunTonlari(soru(0, 10, 20, 30, 40, 50, 900))).toEqual([0, 1, 1, 2, 2, 3, 3])
  })
  it('yalnız süresi olan gün en açık ton; boş takvim boş', () => {
    expect(gunTonlari([{ soru: 0, sure: 50 }, { soru: 5, sure: 0 }])).toEqual([1, 3])
    expect(gunTonlari(bosHafta)).toEqual([0, 0, 0, 0, 0, 0, 0])
  })
})

describe('denemeGidisatlari', () => {
  const ayt = (id: string, tarih: string, dogru: number, sablonId = 'ayt-say') =>
    deneme(id, tarih, 0, { sablonId, sonuclar: [{ dersId: 'matematik', dogru, yanlis: 0 }] })

  it('türler ayrı, TYT başta; aylar önceki deneme de görünür, fark aynı türün öncekine göre', () => {
    const g = denemeGidisatlari([deneme('b', '2026-03-01', 25), ayt('c', '2026-12-06', 11), deneme('a', '2025-11-10', 21)], HAZIR_SABLONLAR)
    expect(g.map((x) => [x.ad, x.sonNet, x.fark])).toEqual([['TYT', 24, 4], ['AYT', 11, null]])
    expect(g[0]!.noktalar.map((n) => n.iso)).toEqual(['2025-11-10', '2026-03-01'])
  })
  it('iki AYT alanı kullanılmışsa tam adlarıyla ayrılır', () => {
    const g = denemeGidisatlari([ayt('a', '2026-11-01', 5), ayt('b', '2026-12-01', 6, 'ayt-ea')], HAZIR_SABLONLAR)
    expect(g.map((x) => x.ad)).toEqual(['AYT Eşit Ağırlık', 'AYT Sayısal'])
  })
  it('çizgide son altı deneme, fark son ikisi arasında', () => {
    const [g] = denemeGidisatlari(Array.from({ length: 9 }, (_, i) => deneme(`d${i}`, `2026-0${i + 1}-01`, 11 + i)), HAZIR_SABLONLAR)
    expect(g!.noktalar).toHaveLength(6)
    expect(g!.noktalar[0]!.iso).toBe('2026-04-01')
    expect([g!.sonNet, g!.fark]).toEqual([18, 1])
  })
  it('toplu girilen grup nete girer', () => {
    const [g] = denemeGidisatlari([deneme('a', '2026-12-01', 21, { toplu: [{ grup: 'fen', dogru: 10, yanlis: 0 }] })], HAZIR_SABLONLAR)
    expect(g!.sonNet).toBe(30)
  })
  it('şablonu silinmiş deneme atlanır, deneme yoksa liste boş', () => {
    expect(denemeGidisatlari([deneme('a', '2026-12-01', 21, { sablonId: 'yok' })], HAZIR_SABLONLAR)).toEqual([])
    expect(denemeGidisatlari([], HAZIR_SABLONLAR)).toEqual([])
  })
})

it('aynı günde birden çok deneme varsa takvimde son girilen', () => {
  const g = denemeGunleri(
    [deneme('t', '2026-12-06', 21), deneme('a', '2026-12-06', 0, { sablonId: 'ayt-say', sonuclar: [{ dersId: 'matematik', dogru: 12, yanlis: 0 }] }), deneme('y', '2026-12-05', 9, { sablonId: 'yok' })],
    HAZIR_SABLONLAR,
  )
  expect([...g]).toEqual([['2026-12-06', { tur: 'AYT', net: 12 }]])
})

it('çizgi: tek deneme sağ uçta, eşit netler ortada, artan net yukarı çıkar', () => {
  expect(cizgiNoktalari([50], 148, 52, 9)).toEqual([{ x: 139, y: 26 }])
  expect(cizgiNoktalari([5, 5], 148, 52, 9).map((n) => n.y)).toEqual([26, 26])
  expect(cizgiNoktalari([-2, 8], 148, 52, 9)).toEqual([{ x: 9, y: 43 }, { x: 139, y: 9 }])
})

it('tarih başka yıldansa yılıyla', () => {
  expect([kisaTarih('2026-08-30', BUGUN), kisaTarih('2025-12-06', BUGUN)]).toEqual(['30 Ağu', '6 Ara 2025'])
})

it('kısa net: sondaki sıfırlar atılır, tam sayının sıfırı kalır', () => {
  expect([78.5, 73.25, 100, 0, -1.5].map(netKisa)).toEqual(['78,5', '73,25', '100', '0', `${netYaz(-1.5).slice(0, -1)}`])
})

describe('arkadaşın paylaştığı netler', () => {
  it('TYT/AYT satırına çevrilir; fark son iki denemeden', () => {
    const g = paylasilandanGidisat([
      { tur: 'tyt', noktalar: [{ iso: '2026-11-15', net: 52.5 }, { iso: '2026-12-06', net: 56.75 }] },
      { tur: 'ayt', noktalar: [{ iso: '2026-12-06', net: 40 }] },
    ])
    expect(g).toEqual([
      { sablonId: 'tyt', ad: 'TYT', sonNet: 56.75, fark: 4.25, noktalar: [{ iso: '2026-11-15', net: 52.5 }, { iso: '2026-12-06', net: 56.75 }] },
      { sablonId: 'ayt', ad: 'AYT', sonNet: 40, fark: null, noktalar: [{ iso: '2026-12-06', net: 40 }] },
    ])
  })

  it('boş tür atlanır, en çok son 6 nokta', () => {
    const noktalar = Array.from({ length: 8 }, (_, i) => ({ iso: `2026-11-0${i + 1}`, net: i }))
    const g = paylasilandanGidisat([{ tur: 'ayt', noktalar: [] }, { tur: 'tyt', noktalar }])
    expect(g).toHaveLength(1)
    expect(g[0]!.noktalar.map((n) => n.net)).toEqual([2, 3, 4, 5, 6, 7])
  })
})
