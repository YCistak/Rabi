import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OdaGorunumu, OdaSayaci } from '../arayuzler/oda'
import { DOGRULAMA_OMRU_MS } from './tur-takibi'
import { kayitKarari, ODA_TURU_ANAHTARI, turKayitlari, type TurKaydi } from './tur-kaydi'

const T0 = 1_700_000_000_000
const DK = 60_000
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
const kayit = (o: Partial<TurKaydi> = {}): TurKaydi => ({ uid: 'B', kod: 'K', sayac: sayac(), ilkKalan: 1500, ayrildi: false, saatFarki: 0, ...o })
const oda = (s: OdaSayaci | null): OdaGorunumu => ({ kod: 'K', sahip: 'A', olusturma: T0, izinli: ['A', 'B'], uyeler: [], sayac: s, resimler: {}, kopuklar: {}, atilanlar: [] })
const duraklatilmis = sayac({ durum: 'duraklatildi', kalanSn: 900, baslangic: T0 + 10 * DK })

describe('öldürülüp açılan uygulamada saklanmış tur', () => {
  it('süren ya da duraklatılmış tura dönülür', () => {
    expect(kayitKarari(kayit(), oda(sayac()), T0 + 5 * DK)).toEqual({ tur: 'don', seans: null })
    expect(kayitKarari(kayit(), oda(duraklatilmis), T0 + 60 * DK)).toEqual({ tur: 'don', seans: null })
  })

  it('biten tur yazılır', () => {
    expect(kayitKarari(kayit(), oda(sayac()), T0 + 26 * DK)).toMatchObject({ tur: 'bitir', seans: { dakika: 25 } })
  })

  it('uygulama kapalıyken aynı tur uzarsa geç katılanın kaydı yeni bitişe göre yazılır', () => {
    const uzayan = sayac({ toplamSn: 1800, kalanSn: 1200, baslangic: T0 + 10 * DK })
    expect(kayitKarari(kayit({ ilkKalan: 1200 }), oda(uzayan), T0 + 30 * DK))
      .toMatchObject({ tur: 'bitir', seans: { dakika: 25 } })
  })

  it('sahip duraklatıp çıktıysa yazılmaz', () => {
    expect(kayitKarari(kayit({ ayrildi: true }), oda(duraklatilmis), T0 + 60 * DK)).toEqual({ tur: 'bitir', seans: null })
  })

  it('bu arada yeni tur başladıysa önceki yazılır ve yenisine dönülür', () => {
    const yeni = sayac({ surum: 2, baslangic: T0 + 30 * DK, turBaslangic: T0 + 30 * DK })
    expect(kayitKarari(kayit(), oda(yeni), T0 + 32 * DK)).toMatchObject({ tur: 'don', seans: { dakika: 25 } })
  })

  it('oda yoksa bilinen bitişe güvenilir', () => {
    expect(kayitKarari(kayit(), null, T0 + 26 * DK)).toMatchObject({ tur: 'bitir', seans: { dakika: 25 } })
    expect(kayitKarari(kayit(), null, T0 + 5 * DK)).toEqual({ tur: 'bitir', seans: null })
  })

  it('sunucuya ulaşılamazsa beklenir, bir gün sonra bilinen bitişe göre yazılır', () => {
    expect(kayitKarari(kayit(), undefined, T0 + 60 * DK)).toEqual({ tur: 'bekle' })
    expect(kayitKarari(kayit(), undefined, T0 + 26 * DK + DOGRULAMA_OMRU_MS)).toMatchObject({ tur: 'bitir', seans: { dakika: 25 } })
  })
})

describe('kayıtlar', () => {
  const depo = new Map<string, string>()
  beforeEach(() => {
    depo.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => depo.get(k) ?? null,
      setItem: (k: string, v: string) => void depo.set(k, v),
      removeItem: (k: string) => void depo.delete(k),
    })
    vi.useFakeTimers()
    vi.setSystemTime(T0 + DK)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('hesaba göre okunur; gecikmeli silme yeni turun kaydını götürmez', () => {
    turKayitlari.koy(kayit())
    expect(turKayitlari.oku('A')).toEqual([])
    turKayitlari.koy(kayit({ sayac: sayac({ surum: 2 }) }))
    turKayitlari.sil('B', 'K', 1)
    expect(turKayitlari.oku('B')).toHaveLength(1)
    turKayitlari.sil('B', 'K', 2)
    expect(depo.has(ODA_TURU_ANAHTARI)).toBe(false)
  })

  it('bozuk kayıt yok sayılır', () => {
    depo.set(ODA_TURU_ANAHTARI, '[{"uid":"B"},null]')
    expect(turKayitlari.oku('B')).toEqual([])
    depo.set(ODA_TURU_ANAHTARI, '{')
    expect(turKayitlari.surenVarMi()).toBe(false)
  })

  it('yerli sayaç yalnız süren tur için korunur', () => {
    turKayitlari.koy(kayit())
    expect(turKayitlari.surenVarMi()).toBe(true)
    vi.setSystemTime(T0 + 26 * DK)
    expect(turKayitlari.surenVarMi()).toBe(false)
    turKayitlari.koy(kayit({ sayac: duraklatilmis }))
    expect(turKayitlari.surenVarMi()).toBe(true)
    turKayitlari.koy(kayit({ sayac: duraklatilmis, ayrildi: true }))
    expect(turKayitlari.surenVarMi()).toBe(false)
  })
})
