import { describe, expect, it } from 'vitest'
import {
  kaldiginYer,
  karisikSec,
  karistir,
  konuIstatistigi,
  konuYuzdesi,
  siradakiTest,
  soruSayisiSecenekleri,
  testDurumu,
  testSayisi,
  testSoruSayisi,
  toplamYuzde,
  yanlisSiralari,
} from './ilerleme'
import type { OturumKaydi } from './oturum-kaydi'

const oturum = (o: Partial<OturumKaydi> = {}): OturumKaydi => ({
  mod: 'alistirma',
  sira: 0,
  gorunum: 'soru',
  secimler: {},
  elenenler: {},
  supheliler: [],
  paslar: [],
  sureler: [],
  zaman: 0,
  ...o,
})

/** Sabit sıralı sahte rastgele: testler tekrar edilebilir olsun. */
function tohumlu(tohum = 1) {
  let s = tohum
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

describe('ilerleme', () => {
  it('test sayıları', () => {
    expect(testSayisi(0)).toBe(0)
    expect(testSayisi(25)).toBe(3)
    expect(testSoruSayisi(25, 2)).toBe(1)
    expect(testSoruSayisi(25, 3)).toBe(0)
  })

  it('konu ve ders yüzdesi', () => {
    const kayit = { a: 'dy-d', b: 'd' }
    expect(konuYuzdesi(kayit, 'a', 6)).toBe(50)
    expect(konuYuzdesi(kayit, 'a', 0)).toBe(0)
    expect(toplamYuzde(kayit, [{ id: 'a', sayi: 6 }, { id: 'b', sayi: 4 }])).toBe(40)
    expect(toplamYuzde(kayit, [{ id: 'c', sayi: 0 }])).toBeNull()
  })

  it('konu istatistiği: doğruluk ve soru başına süre ölçülenlerden', () => {
    const kayit = { k: 'ddyd' }
    const testler = { k: { '1': { sure: 600, dogru: 10, yanlis: 1, bos: 1, tarih: 'x' } } }
    const oturumlar = { 'k#2': oturum({ secimler: { 0: 1, 1: 2 }, sureler: [30000, 90000] }), 'z#1': oturum({ secimler: { 0: 1 }, sureler: [999000] }) }
    const ist = konuIstatistigi(kayit, testler, oturumlar, 'k', 24)
    expect(ist).toMatchObject({ cozulen: 4, dogru: 3, yanlis: 1, toplam: 24, dogruluk: 75 })
    expect(ist.soruBasi).toBeCloseTo((600 + 120) / 14)
    expect(konuIstatistigi({}, {}, {}, 'k', 24)).toMatchObject({ dogruluk: null, soruBasi: null })
  })

  it('test durumu ve sıradaki test', () => {
    const testler = { k: { '1': { sure: 1, dogru: 12, yanlis: 0, bos: 0, tarih: 'x' } } }
    const oturumlar = { 'k#2': oturum() }
    const durumlar = [0, 1, 2].map((t) => testDurumu(testler, oturumlar, 'k', t, 12))
    expect(durumlar[0].sonuc?.dogru).toBe(12)
    expect(durumlar[1].oturum).toBeDefined()
    expect(siradakiTest(durumlar)).toBe(1)
    expect(siradakiTest([durumlar[0]])).toBeNull()
    // Son teste soru eklendiyse eski sonuç bu testi kapsamıyor.
    expect(testDurumu(testler, {}, 'k', 0, 10).sonuc).toBeUndefined()
  })

  it('kaldığın yer: dersin en son yarım testi', () => {
    const oturumlar = {
      'mat9-a#1': oturum({ zaman: 5 }),
      'mat10-b#3': oturum({ zaman: 9 }),
      'fzk9-c#2': oturum({ zaman: 20 }),
    }
    expect(kaldiginYer(oturumlar, 'matematik')).toMatchObject({ konu: 'mat10-b', test: 2 })
    expect(kaldiginYer(oturumlar, 'fizik')).toMatchObject({ konu: 'fzk9-c', test: 1 })
    expect(kaldiginYer(oturumlar, 'kimya')).toBeNull()
  })

  it('yanlış sıraları', () => {
    expect(yanlisSiralari({ k: 'dy-y' }, 'k', 3)).toEqual([1])
    expect(yanlisSiralari({ k: 'dy-y' }, 'k', 10)).toEqual([1, 3])
  })

  it('karıştırma ve karışık seçim önce çözülmemişleri alır', () => {
    const liste = [1, 2, 3, 4, 5, 6, 7, 8]
    expect([...karistir(liste, tohumlu())].sort()).toEqual(liste)
    const secilen = karisikSec(liste, 3, (n) => n > 5, tohumlu(7))
    expect([...secilen].sort()).toEqual([6, 7, 8])
    expect(karisikSec(liste, 20, () => false, tohumlu()).length).toBe(8)
  })

  it('soru sayısı seçenekleri eldeki kadar', () => {
    expect(soruSayisiSecenekleri(40)).toEqual([5, 10, 15, 20])
    expect(soruSayisiSecenekleri(12)).toEqual([5, 10])
    expect(soruSayisiSecenekleri(3)).toEqual([3])
    expect(soruSayisiSecenekleri(0)).toEqual([])
  })
})
