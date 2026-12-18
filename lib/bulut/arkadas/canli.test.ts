import { describe, expect, it } from 'vitest'
import type { HaftalikOzet } from '../arayuzler/arkadas'
import { haftalikOzetHesapla, haftalikToplamlar, type YerelOzetVerisi } from './ozet-hesap'
import { kendiSatirimiKoy, kendiSatiriniBirlestir, ozetHaritasiniGuncelle, uidAnahtari } from './canli'

const BUGUN = '2026-12-09'
const veri = (sb: Record<string, number>): YerelOzetVerisi => ({
  gunlukKayitlar: [],
  soruSayaci: sb,
  oyunGecmisi: [],
  pomodoroGecmis: [],
  oyunlar: {},
  rozetSayisi: 0,
  gunlukHedef: 0,
  denemeler: [],
  sablonlar: [],
  denemePaylas: false,
})
const ozet = (uid: string, sb: Record<string, number>, guncelleme = 5): HaftalikOzet => ({
  ...haftalikOzetHesapla(veri(sb), BUGUN, uid),
  kullaniciAdi: uid,
  guncelleme,
})

describe('kendi satırım', () => {
  it('yerelde yeni çözülen Soru Bankası sorusu yayını beklemeden görünür', () => {
    const bulut = ozet('A', { '2026-12-08': 10 })
    const yerel = haftalikOzetHesapla(veri({ '2026-12-08': 10, '2026-12-09': 7 }), BUGUN, 'A')
    const satir = kendiSatiriniBirlestir(bulut, yerel, 'ayse')
    expect(haftalikToplamlar(satir).soruBanka).toBe(17)
    expect(satir.kullaniciAdi).toBe('ayse')
    expect(satir.guncelleme).toBe(5)
  })

  it('öbür cihazımın daha yüksek sayısı düşmez (gün gün max)', () => {
    const bulut = ozet('A', { '2026-12-08': 30 })
    const yerel = haftalikOzetHesapla(veri({ '2026-12-08': 4 }), BUGUN, 'A')
    expect(haftalikToplamlar(kendiSatiriniBirlestir(bulut, yerel, 'a')).soruBanka).toBe(30)
  })

  it('listede kendi satırımı değiştirir, yoksa ekler; arkadaşlara dokunmaz', () => {
    const yerel = haftalikOzetHesapla(veri({ '2026-12-09': 3 }), BUGUN, 'A')
    const b = ozet('B', { '2026-12-09': 9 })
    const yeni = kendiSatirimiKoy([b], 'A', yerel, 'ayse')
    expect(yeni.map((o) => o.uid).sort()).toEqual(['A', 'B'])
    expect(yeni.find((o) => o.uid === 'B')).toBe(b)
    expect(kendiSatirimiKoy([b], 'A', null, 'ayse')).toEqual([b])
  })
})

describe('özet haritası', () => {
  it('erişim kalkınca (null) satır silinir; listeden çıkan arkadaş da atılır', () => {
    const gecerli = new Set(['A', 'B'])
    let h = ozetHaritasiniGuncelle(new Map(), 'B', ozet('B', {}), gecerli)
    h = ozetHaritasiniGuncelle(h, 'C', ozet('C', {}), gecerli)
    expect([...h.keys()]).toEqual(['B'])
    h = ozetHaritasiniGuncelle(h, 'B', null, gecerli)
    expect(h.size).toBe(0)
    h = ozetHaritasiniGuncelle(new Map([['B', ozet('B', {})]]), 'A', ozet('A', {}), new Set(['A']))
    expect([...h.keys()]).toEqual(['A'])
  })

  it('uid anahtarı sıradan ve tekrardan bağımsız', () => {
    expect(uidAnahtari(['b', 'a', 'b'])).toBe(uidAnahtari(['a', 'b']))
  })
})
