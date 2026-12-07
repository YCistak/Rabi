import { describe, expect, it } from 'vitest'
import type { OdaSayaci } from '../arayuzler/oda'
import { seansKarari } from './seans'

const T0 = 1_700_000_000_000
const sayac = (o: Partial<OdaSayaci> = {}): OdaSayaci => ({
  durum: 'calisiyor',
  asama: 'calisma',
  toplamSn: 1500,
  kalanSn: 1500,
  baslangic: T0,
  turBaslangic: T0,
  surum: 1,
  ...o,
})

describe('odadaki tur → yerel pomodoro kaydı', () => {
  it('turu baştan izleyen üyeye tam süre yazılır; ikinci kez yazılmaz', () => {
    const izlenen = new Map<string, number>()
    const kaydedilen = new Set<string>()
    expect(seansKarari(sayac(), T0 + 1000, 'K', izlenen, kaydedilen)).toBeNull()
    const s = seansKarari(sayac(), T0 + 1_500_000, 'K', izlenen, kaydedilen)
    expect(s).toEqual({ baslangic: new Date(T0).toISOString(), dakika: 25 })
    expect(seansKarari(sayac(), T0 + 1_600_000, 'K', izlenen, kaydedilen)).toBeNull()
  })

  it('bitmiş tura sonradan katılan (hiç izlemeyen) sayılmaz', () => {
    expect(seansKarari(sayac(), T0 + 2_000_000, 'K', new Map(), new Set())).toBeNull()
  })

  it('geç katılana yalnız katıldığı andan sonraki süre yazılır', () => {
    const izlenen = new Map<string, number>()
    const kaydedilen = new Set<string>()
    seansKarari(sayac(), T0 + 900_000, 'K', izlenen, kaydedilen) // 600 sn kaldı
    const s = seansKarari(sayac(), T0 + 1_500_000, 'K', izlenen, kaydedilen)
    expect(s?.dakika).toBe(10)
  })

  it('mola turu yazılmaz; duraklatılmış tur bitmiş sayılmaz', () => {
    const izlenen = new Map<string, number>()
    const kaydedilen = new Set<string>()
    const mola = sayac({ asama: 'mola', toplamSn: 300, kalanSn: 300 })
    seansKarari(mola, T0, 'K', izlenen, kaydedilen)
    expect(seansKarari(mola, T0 + 400_000, 'K', izlenen, kaydedilen)).toBeNull()
    const dur = sayac({ durum: 'duraklatildi', kalanSn: 100, surum: 2 })
    seansKarari(dur, T0, 'K', izlenen, kaydedilen)
    expect(seansKarari(dur, T0 + 99_999_999, 'K', izlenen, kaydedilen)).toBeNull()
  })

  it('yeni tur (sürüm +1) ayrı sayılır; odalar birbirine karışmaz', () => {
    const izlenen = new Map<string, number>()
    const kaydedilen = new Set<string>()
    seansKarari(sayac(), T0, 'K', izlenen, kaydedilen)
    expect(seansKarari(sayac(), T0 + 1_500_000, 'K', izlenen, kaydedilen)).not.toBeNull()
    const ikinci = sayac({ surum: 2, turBaslangic: T0 + 2_000_000, baslangic: T0 + 2_000_000 })
    seansKarari(ikinci, T0 + 2_000_000, 'K', izlenen, kaydedilen)
    expect(seansKarari(ikinci, T0 + 3_600_000, 'K', izlenen, kaydedilen)).not.toBeNull()
    seansKarari(sayac(), T0, 'Z', izlenen, kaydedilen)
    expect(seansKarari(sayac(), T0 + 1_500_000, 'Z', izlenen, kaydedilen)).not.toBeNull()
  })

  it('bir dakikadan kısa katkı yazılmaz', () => {
    const izlenen = new Map<string, number>()
    const kaydedilen = new Set<string>()
    seansKarari(sayac(), T0 + 1_480_000, 'K', izlenen, kaydedilen) // 20 sn kaldı
    expect(seansKarari(sayac(), T0 + 1_500_000, 'K', izlenen, kaydedilen)).toBeNull()
  })
})
