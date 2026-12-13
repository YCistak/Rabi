import { describe, expect, it } from 'vitest'
import {
  haritaBirlestir,
  kimligeGoreBirlestir,
  oyunGecmisiniBirlestir,
  oyunRekorlariniBirlestir,
  pomodoroKimligi,
  rozetleriBirlestir,
  soruBankasiniBirlestir,
  testleriBirlestir,
  varsayilanKimlik,
} from './birlestir'
import { parcalara, parcalardan, yilBul } from './bolme'
import { kayitDefteri, type Gider } from '../sozlesme/kayit-defteri'

const KAYIT_DEFTERI = kayitDefteri()

describe('birleştirme', () => {
  it('pomodoro id ile birleşir, tekrar yok', () => {
    const a = [{ id: '1', baslangic: '2026-01-01T10:00:00Z', dakika: 25 }]
    const b = [{ id: '1', baslangic: '2026-01-01T10:00:00Z', dakika: 25 }, { id: '2', baslangic: '2026-01-02T10:00:00Z', dakika: 25 }]
    expect(kimligeGoreBirlestir(a, b, pomodoroKimligi).map((k) => (k as { id: string }).id)).toEqual(['1', '2'])
  })
  it('rozet: aynı rozetin en erken tarihi kalır', () => {
    const s = rozetleriBirlestir([{ rozetId: 'r', tarih: '2026-05-02' }], [{ rozetId: 'r', tarih: '2026-05-01' }, { rozetId: 'q', tarih: '2026-05-03' }])
    expect(s).toEqual([{ rozetId: 'r', tarih: '2026-05-01' }, { rozetId: 'q', tarih: '2026-05-03' }])
  })
  it('oyun turları tarih+oyun+saniye ile birleşir ve sınırda en yeniler kalır', () => {
    const tur = (tarih: string, saniye: number) => ({ tarih, oyun: 'ses', saniye, dogru: 1 })
    const s = oyunGecmisiniBirlestir([tur('2026-01-03', 10), tur('2026-01-01', 10)], [tur('2026-01-01', 10), tur('2026-01-02', 5)], 2)
    expect(s).toEqual([tur('2026-01-02', 5), tur('2026-01-03', 10)])
  })
  it('aylık özet arşivi: ay anahtarlarının birleşimi, çakışmada bu cihazdaki', () => {
    expect(haritaBirlestir({ '2026-01': 'y' }, { '2026-01': 'b', '2025-12': 'b' })).toEqual({ '2026-01': 'y', '2025-12': 'b' })
  })
  it('oyun rekoru düşmez', () => {
    const s = oyunRekorlariniBirlestir({ ses: { enIyiDogru: 5, oynananTur: 2, sonTarih: '2026-01-01' } }, { ses: { enIyiDogru: 9, oynananTur: 1, sonTarih: '2026-02-01' }, hiz: { enIyiDogru: 1 } })
    expect(s).toEqual({ ses: { enIyiDogru: 9, oynananTur: 2, sonTarih: '2026-02-01' }, hiz: { enIyiDogru: 1 } })
  })
  it('soru bankası uzun dizi, testler iki düzeyli', () => {
    expect(soruBankasiniBirlestir({ k: 'dy' }, { k: 'dyd', m: 'd' })).toEqual({ k: 'dyd', m: 'd' })
    expect(testleriBirlestir({ k: { 1: 'y' } }, { k: { 1: 'b', 2: 'b' } })).toEqual({ k: { 1: 'y', 2: 'b' } })
  })
  it('kimliksiz kayıt birebir aynıysa bir kez kalır', () => {
    expect(varsayilanKimlik({ a: 1 })).toBe(varsayilanKimlik({ a: 1 }))
  })
})

describe('yıla bölme', () => {
  const pomodoro = KAYIT_DEFTERI.pomodoroGecmis as Gider
  it('yıl ilk dört haneden; okunamazsa 0', () => {
    expect(yilBul('2026-12-07')).toBe(2026)
    expect(yilBul('2025-01-01T00:00:00Z')).toBe(2025)
    expect(yilBul(undefined)).toBe(0)
    expect(yilBul('bozuk')).toBe(0)
  })
  it('böl ve birleştir gidiş-dönüş (yıl sırasıyla)', () => {
    const liste = [
      { id: 'a', baslangic: '2025-03-01T00:00:00Z' },
      { id: 'b', baslangic: '2026-01-01T00:00:00Z' },
      { id: 'c' },
      { id: 'd', baslangic: '2025-09-01T00:00:00Z' },
    ]
    const p = parcalara(pomodoro, liste)
    expect(p?.map((x) => x.yil)).toEqual([0, 2025, 2026])
    expect((parcalardan(pomodoro, p ?? []) as unknown[]).map((k) => (k as { id: string }).id)).toEqual(['c', 'a', 'd', 'b'])
  })
  it('bölünen anahtarda dizi olmayan değer gönderilmez', () => {
    expect(parcalara(pomodoro, { bozuk: true })).toBeNull()
  })
  it('bölünmeyen anahtar tek parça', () => {
    expect(parcalara(KAYIT_DEFTERI.ayarlar as Gider, { a: 1 })).toEqual([{ veri: { a: 1 } }])
  })
})
