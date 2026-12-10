import { describe, expect, it } from 'vitest'
import {
  ataletAdimi,
  ciftDokunmaGorunumu,
  GORUNUM_BASI,
  gorunumKaydir,
  gorunumOlcekle,
  hizOlc,
  icerikNoktasi,
  kaymaSinirlari,
  kistirmaGorunumu,
  tekerlekFarki,
  tekerlekOlcegi,
  lastikPayi,
  yakinlikAdimi,
  gorunumSinirla,
  yatayEksenMi,
  yatayGecis,
} from './gorunum'

const olcu = { genislik: 400, yukseklik: 600, icerikYukseklik: 1500 }

describe('sayfa görünümü', () => {
  it('kaydırma içeriğin sonunda durur, %100 iken yatay kaymaz', () => {
    expect(gorunumKaydir(GORUNUM_BASI, -50, -2000, olcu)).toEqual({ olcek: 1, x: 0, y: -900 })
    expect(gorunumKaydir(GORUNUM_BASI, 0, 100, olcu)).toEqual(GORUNUM_BASI)
  })

  it('yakınlaşınca yatay da kayar', () => {
    const g = gorunumOlcekle(GORUNUM_BASI, 2, [0, 0], olcu)
    expect(gorunumKaydir(g, -1000, 0, olcu).x).toBe(-400)
  })

  it('ölçeklemede odaktaki içerik yerinde kalır', () => {
    const g = gorunumOlcekle({ olcek: 1, x: 0, y: -300 }, 2, [200, 300], olcu)
    expect(icerikNoktasi(g, [200, 300])).toEqual([200, 600])
  })

  it('ölçek 1 ile 4 arasında kalır', () => {
    expect(gorunumOlcekle(GORUNUM_BASI, 9, [0, 0], olcu).olcek).toBe(4)
    expect(gorunumOlcekle(GORUNUM_BASI, 0.3, [0, 0], olcu).olcek).toBe(1)
  })

  it('tekerlek: satır kipi piksele çevrilir, Shift yatay kaydırır', () => {
    expect(tekerlekFarki({ deltaX: 0, deltaY: 3, deltaMode: 1, shiftKey: false }, 600)).toEqual({ dx: 0, dy: 48 })
    expect(tekerlekFarki({ deltaX: 0, deltaY: 100, deltaMode: 0, shiftKey: true }, 600)).toEqual({ dx: 100, dy: 0 })
  })

  it('Ctrl+tekerlek yukarı yakınlaştırır, aşağı uzaklaştırır', () => {
    expect(tekerlekOlcegi(1, -100)).toBeGreaterThan(1.2)
    expect(tekerlekOlcegi(2, 100)).toBeLessThan(2)
    expect(tekerlekOlcegi(1, 100)).toBe(1)
  })

  it('kıstırma: parmaklar açılınca orta noktanın altındaki içerik yerinde büyür', () => {
    const g = kistirmaGorunumu(
      GORUNUM_BASI,
      { ilk: [150, 300], ikinci: [250, 300] },
      { ilk: [100, 300], ikinci: [300, 300] },
      olcu,
    )
    expect(g.olcek).toBe(2)
    expect(icerikNoktasi(g, [200, 300])).toEqual([200, 300])
  })

  it('kıstırma: iki parmak birlikte kayınca sayfa kayar', () => {
    const g = kistirmaGorunumu(
      GORUNUM_BASI,
      { ilk: [100, 400], ikinci: [200, 400] },
      { ilk: [100, 300], ikinci: [200, 300] },
      olcu,
    )
    expect(g).toEqual({ olcek: 1, x: 0, y: -100 })
  })

  it('çift dokunma %100 ile 2x arasında gider gelir', () => {
    const yakin = ciftDokunmaGorunumu(GORUNUM_BASI, [100, 100], olcu)
    expect(yakin.olcek).toBe(2)
    expect(ciftDokunmaGorunumu(yakin, [100, 100], olcu).olcek).toBe(1)
  })

  it('atalet söner ve yönünü korur', () => {
    const { hiz, kayma } = ataletAdimi([1, -0.5], 16)
    expect(hiz[0]).toBeLessThan(1)
    expect(kayma[0]).toBeGreaterThan(15)
    expect(kayma[1]).toBeLessThan(0)
  })

  it('hız son 100 milisaniyedeki hareketten ölçülür', () => {
    expect(
      hizOlc(
        [
          { x: 0, y: 0, zaman: 0 },
          { x: 0, y: 0, zaman: 900 },
          { x: 0, y: 50, zaman: 1000 },
        ],
        1000,
      ),
    ).toEqual([0, 0.5])
    expect(hizOlc([{ x: 0, y: 0, zaman: 0 }], 1000)).toEqual([0, 0])
  })
})

describe('yatay kaydırmayla soru geçişi', () => {
  it('ekseni yatay payı belirler', () => {
    expect(yatayEksenMi(30, 10)).toBe(true)
    expect(yatayEksenMi(12, 11)).toBe(false)
  })

  it('uzun çekme geçer, kısa ve yavaş çekme yerine döner', () => {
    expect(yatayGecis(-130, 0, 390)).toBe(1)
    expect(yatayGecis(130, 0, 390)).toBe(-1)
    expect(yatayGecis(-60, 0.1, 390)).toBe(0)
  })

  it('kısa ama hızlı fiske geçer; ters yöndeki hız geçirmez', () => {
    expect(yatayGecis(-50, -0.8, 390)).toBe(1)
    expect(yatayGecis(-50, 0.8, 390)).toBe(0)
  })

  it('sınırda lastik payı', () => {
    expect(lastikPayi(-100, true)).toBe(-100)
    expect(lastikPayi(-100, false)).toBe(-25)
    expect(lastikPayi(-1000, false)).toBe(-64)
  })
})

describe('küçülebilen görünüm (bölünmüş ekran)', () => {
  const kucuk = { ...olcu, enAzOlcek: 0.5 }

  it('%50e kadar uzaklaşır; ortadan küçültünce dar içerik ortada kalır', () => {
    const g = gorunumOlcekle(GORUNUM_BASI, 0.2, [200, 160], kucuk)
    expect(g.olcek).toBe(0.5)
    expect(g.x).toBe(100)
    // Dar içerik görüş alanından taşmaz: sol kenar 0, sağ kenar 400.
    expect(gorunumSinirla({ olcek: 0.8, x: -40, y: 0 }, kucuk).x).toBe(0)
    expect(gorunumSinirla({ olcek: 0.8, x: 500, y: 0 }, kucuk).x).toBeCloseTo(80)
  })

  // Görüş alanı 400×600, içerik 1500 (%100'de).
  const sinirlar: [number, { x: [number, number]; y: [number, number] }][] = [
    [0.5, { x: [0, 200], y: [-300, 150] }],
    [0.75, { x: [0, 100], y: [-600, 75] }],
    [1, { x: [0, 0], y: [-900, 0] }],
    [2, { x: [-400, 0], y: [-2400, 0] }],
  ]
  for (const [olcek, beklenen] of sinirlar) {
    it(`%${olcek * 100}: kayma sınırları`, () => {
      const s = kaymaSinirlari(olcek, kucuk)
      expect(s.x[0]).toBeCloseTo(beklenen.x[0])
      expect(s.x[1]).toBeCloseTo(beklenen.x[1])
      expect(s.y[0]).toBeCloseTo(beklenen.y[0])
      expect(s.y[1]).toBeCloseTo(beklenen.y[1])
    })

    it(`%${olcek * 100}: aşağı da yukarı da kayar, sınırda durur`, () => {
      const bas = gorunumSinirla({ olcek, x: 0, y: -100 }, kucuk)
      const asagi = gorunumKaydir(bas, 0, -50, kucuk)
      expect(asagi.y).toBeCloseTo(-150)
      // Yukarı kaydırma (içerik aşağı iner) aşağı kaydırmayı geri alır.
      expect(gorunumKaydir(asagi, 0, 50, kucuk).y).toBeCloseTo(-100)
      expect(gorunumKaydir(bas, 0, 10_000, kucuk).y).toBeCloseTo(beklenen.y[1])
      expect(gorunumKaydir(bas, 0, -10_000, kucuk).y).toBeCloseTo(beklenen.y[0])
    })
  }

  it('%100ün altında içerik yukarıda boşluk payı kadar aşağı çekilir, %100de çekilmez', () => {
    expect(gorunumKaydir({ olcek: 0.75, x: 50, y: 0 }, 0, 40, kucuk).y).toBe(40)
    expect(gorunumKaydir(GORUNUM_BASI, 0, 40, kucuk).y).toBe(0)
  })

  it('%100ün altında yana da kayar', () => {
    const g = { olcek: 0.75, x: 50, y: 0 }
    expect(gorunumKaydir(g, 30, 0, kucuk).x).toBe(80)
    expect(gorunumKaydir(g, -30, 0, kucuk).x).toBe(20)
  })

  it('kısa içerik üstte durur, boşluk payı kadar oynar', () => {
    const kisa = { genislik: 400, yukseklik: 600, icerikYukseklik: 300, enAzOlcek: 0.5 }
    expect(kaymaSinirlari(1, kisa).y).toEqual([0, 0])
    expect(kaymaSinirlari(0.5, kisa).y).toEqual([-150, 150])
  })

  it('− / + %25in katlarında gider, sınırda durur', () => {
    expect(yakinlikAdimi(1, 1, 0.5)).toBe(1.25)
    expect(yakinlikAdimi(1, -1, 0.5)).toBe(0.75)
    expect(yakinlikAdimi(1.13, 1, 0.5)).toBe(1.25)
    expect(yakinlikAdimi(1.13, -1, 0.5)).toBe(1)
    expect(yakinlikAdimi(0.5, -1, 0.5)).toBe(0.5)
    expect(yakinlikAdimi(4, 1, 0.5)).toBe(4)
  })
})
