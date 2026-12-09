import { describe, expect, it } from 'vitest'
import {
  ataletAdimi,
  ciftDokunmaGorunumu,
  GORUNUM_BASI,
  gorunumKaydir,
  gorunumOlcekle,
  hizOlc,
  icerikNoktasi,
  kistirmaGorunumu,
  tekerlekFarki,
  tekerlekOlcegi,
  lastikPayi,
  sigdirmaOlcegi,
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

  it('%50e kadar uzaklaşır, dar içerik yatayda ortalanır', () => {
    const g = gorunumOlcekle(GORUNUM_BASI, 0.2, [0, 0], kucuk)
    expect(g.olcek).toBe(0.5)
    expect(g.x).toBe(100)
    expect(gorunumSinirla({ olcek: 0.8, x: -40, y: 0 }, kucuk).x).toBeCloseTo(40)
  })

  it('− / + %25in katlarında gider, sınırda durur', () => {
    expect(yakinlikAdimi(1, 1, 0.5)).toBe(1.25)
    expect(yakinlikAdimi(1, -1, 0.5)).toBe(0.75)
    expect(yakinlikAdimi(1.13, 1, 0.5)).toBe(1.25)
    expect(yakinlikAdimi(1.13, -1, 0.5)).toBe(1)
    expect(yakinlikAdimi(0.5, -1, 0.5)).toBe(0.5)
    expect(yakinlikAdimi(4, 1, 0.5)).toBe(4)
  })

  it('soru üst bölmeye sığar; çok uzunsa en küçük ölçekte kalır', () => {
    expect(sigdirmaOlcegi(406, 500, 0.6)).toBeCloseTo(0.8)
    expect(sigdirmaOlcegi(406, 300, 0.6)).toBe(1)
    expect(sigdirmaOlcegi(300, 1000, 0.6)).toBe(0.6)
    expect(sigdirmaOlcegi(300, 0, 0.6)).toBe(1)
  })
})
