import { describe, expect, it } from 'vitest'
import { DIN9_HAVUZU, DIN10_HAVUZU } from './din-havuzu'
import { KAVRAM_KONU_ADI } from './kavram-havuzu'
import { eslesiyorMu, tahtaHazirla } from './kavram'
import { bankaKimligi, bankaSorusuMetni, bankaCevabiMetni, bankaDagilimi, bankayiGuncelle, kavramdanBanka } from './banka'
import { dersinOyunlari, oyunBul } from './tanim'
import { ZORLUKLAR, zorluktaSuz } from './ritim'

describe('Din Kültürü oyunları', () => {
  it('iki sınıf ayrı oyun ve ayrı banka kimliği kullanır', () => {
    expect(dersinOyunlari('din').map(o => o.id)).toEqual(['din-dokuz', 'din-on'])
    expect(oyunBul('din-dokuz').ders).toBe('din')
    const es = { kavram: 'Dua', tanim: 'Tanım' }
    const dokuz = kavramdanBanka(es, 'din-dokuz')
    const on = kavramdanBanka(es, 'din-on')
    expect(bankaKimligi(dokuz)).toBe('din-dokuz:Dua')
    expect(bankaKimligi(on)).toBe('din-on:Dua')
    expect(bankaKimligi(kavramdanBanka(es))).toBe('kavram:Dua')
    expect(bankaSorusuMetni(dokuz)).toBe(es.kavram)
    expect(bankaCevabiMetni(dokuz)).toBe(es.tanim)
    const banka = bankayiGuncelle([], [{ soru: dokuz, dogruMu: false }, { soru: on, dogruMu: false }], '2026-12-22')
    expect(bankaDagilimi(banka)['din-dokuz']).toBe(1)
    expect(bankaDagilimi(banka)['din-on']).toBe(1)
  })

  for (const [oyun, havuz] of [['din-dokuz', DIN9_HAVUZU], ['din-on', DIN10_HAVUZU]] as const) {
    it(oyun + ' tüm beş üniteyi kapsar, tanımlar benzersiz ve kısa', () => {
      expect(new Set(havuz.map(e => e.konu))).toEqual(new Set(Array.from({ length: 5 }, (_, i) => `${(oyun === 'din-dokuz' ? 'din9' : 'din10')}-${i + 1}`)))
      expect(new Set(havuz.map(e => e.kavram)).size).toBe(havuz.length)
      expect(new Set(havuz.map(e => e.tanim)).size).toBe(havuz.length)
      for (const e of havuz) {
        expect(KAVRAM_KONU_ADI[e.konu]).toBeTruthy()
        expect(e.kavram.length).toBeLessThanOrEqual(20)
        expect(e.tanim.length).toBeLessThanOrEqual(100)
      }
      for (let i = 1; i <= 5; i++) {
        const konu = havuz.filter(e => e.konu === `${(oyun === 'din-dokuz' ? 'din9' : 'din10')}-${i}`)
        expect(konu.length).toBeGreaterThanOrEqual(10)
      }
      for (const zorluk of ZORLUKLAR) {
        expect(zorluktaSuz(havuz, zorluk).length).toBeGreaterThanOrEqual(3)
      }
    })

    it(oyun + ' tahtası üç doğru eş, iki çeldirici ve tekrar etmeyen kavramlar içerir', () => {
      const kullanilan = new Set<string>()
      for (let i = 0; i < Math.floor(havuz.length / 3); i++) {
        const tahta = tahtaHazirla(kullanilan, havuz, Math.random, havuz, [], oyun)!
        expect(tahta).not.toBeNull()
        expect(tahta.esler).toHaveLength(3)
        expect(new Set(tahta.tanimlar).size).toBe(5)
        for (const es of tahta.esler) {
          expect(kullanilan.has(es.kavram)).toBe(false)
          expect(eslesiyorMu(tahta, es.kavram, es.tanim)).toBe(true)
          kullanilan.add(es.kavram)
        }
      }
    })

    it(oyun + ' son görülen kavramları yeni tahtada sona atar', () => {
      const konu = havuz.slice(0, 10)
      const gorulen = konu.slice(0, 5).map(e => `${oyun}:${e.kavram}`)
      const tahta = tahtaHazirla(new Set(), konu, () => 0.9, konu, gorulen, oyun)!
      expect(tahta.esler.every(e => !gorulen.includes(`${oyun}:${e.kavram}`))).toBe(true)
    })
  }
})
