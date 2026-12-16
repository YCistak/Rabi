import { describe, expect, it } from 'vitest'
import {
  COK_CALISMA_NETI,
  cokCalismaSiniri,
  eksikOturum,
  haftalikNet,
  hedefNeti,
  yakinlik,
  type NetDurumu,
} from './hedef-net'
import { yerlestirmePuani } from './puan'
import { siralamaTahmini } from './siralama'

const OGRENCI: NetDurumu = {
  tur: 'say',
  obp: 450,
  netler: {
    'tyt-turkce': 30.75,
    'tyt-sosyal': 13.5,
    'tyt-mat': 26,
    'tyt-fen': 12.25,
    'ayt-mat': 23,
    'ayt-fizik': 7.5,
    'ayt-kimya': 7.75,
    'ayt-biyoloji': 6.5,
  },
}
const SIRAM = siralamaTahmini(yerlestirmePuani('say', OGRENCI.netler, 450), 'say').enKotu!

describe('hedefNeti', () => {
  it('uzak hedef daha çok net ister, toplamlar tutar', () => {
    const yakin = hedefNeti(OGRENCI, 74_285)!
    const uzak = hedefNeti(OGRENCI, 34_690)!
    expect(yakin.eksik).toBeGreaterThan(0)
    expect(uzak.eksik).toBeGreaterThan(yakin.eksik)
    expect(uzak.simdi).toBeCloseTo(127.25)
    expect(uzak.simdi + uzak.eksik).toBeCloseTo(uzak.gereken)
    // Şu anki sıradan ~35 net: tasarımda elle doğrulanan örnek.
    expect(Math.round(uzak.eksik)).toBe(35)
  })

  it('sıra zaten yetiyorsa eksik yok', () => {
    expect(hedefNeti(OGRENCI, SIRAM)!.eksik).toBe(0)
  })

  it('diploma notu yokken en üst hedef tam netle bile tutmaz', () => {
    expect(hedefNeti({ ...OGRENCI, obp: null }, 1_000)).toBeNull()
  })

  it('tür dışındaki testin neti toplama girmez', () => {
    const fazla = { ...OGRENCI, netler: { ...OGRENCI.netler, 'ayt-edebiyat': 20 } }
    expect(hedefNeti(fazla, 34_690)!.simdi).toBeCloseTo(127.25)
  })

  it('dört puan türünde de sonuç verir', () => {
    for (const tur of ['say', 'ea', 'soz', 'dil'] as const) {
      const sonuc = hedefNeti({ tur, obp: 450, netler: { 'tyt-turkce': 20 } }, 50_000)
      expect(sonuc!.eksik).toBeGreaterThan(0)
    }
  })
})

describe('gruplar', () => {
  it('sınır, 30 net isteyen sıraya denk gelir', () => {
    const sinir = cokCalismaSiniri(OGRENCI)
    expect(sinir).toBeLessThan(SIRAM)
    expect(hedefNeti(OGRENCI, sinir)!.eksik).toBeCloseTo(COK_CALISMA_NETI, 0)
  })

  it('sınırdaki değerler doğru gruba düşer', () => {
    expect(yakinlik(10_000, 100_000, 44_000)).toBe('cok-calis')
    expect(yakinlik(44_000, 100_000, 44_000)).toBe('calis')
    expect(yakinlik(99_999, 100_000, 44_000)).toBe('calis')
    expect(yakinlik(100_000, 100_000, 44_000)).toBe('yetiyor')
  })
})

describe('eksikOturum', () => {
  it('girilmeyen oturumu söyler', () => {
    expect(eksikOturum(OGRENCI)).toBeNull()
    expect(eksikOturum({ tur: 'say', obp: null, netler: { 'tyt-mat': 10 } })).toBe('ayt')
    expect(eksikOturum({ tur: 'dil', obp: null, netler: { 'tyt-mat': 10 } })).toBe('ydt')
    expect(eksikOturum({ tur: 'say', obp: null, netler: { 'ayt-mat': 10 } })).toBe('tyt')
  })
})

describe('haftalikNet', () => {
  it('yukarı yuvarlar, son iki haftada susar', () => {
    expect(haftalikNet(35.3, 185)).toBe(1.4)
    expect(haftalikNet(10, 13)).toBeNull()
    expect(haftalikNet(0, 100)).toBeNull()
  })
})
