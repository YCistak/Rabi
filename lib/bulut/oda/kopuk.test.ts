import { describe, expect, it } from 'vitest'
import type { OdaGorunumu, OdaSayaci } from '../arayuzler/oda'
import { KOPUK_BEKLEME_MS } from '../sozlesme/oda-yollar'
import { odaGorunumuOku } from './dto'
import { vaktiGelenler } from './kapanis-gorevi'
import { cikarilacaklar, kapanisAni, kopukSonAni, kopukUyeler, sonCikanSilerMi } from './mantik'

const DK = 60_000
const T = 1_000_000_000
const uye = (uid: string) => ({ uid, kullaniciAdi: uid, durum: 'calisiyor' as const, katilma: 0 })
const sayac = (o: Partial<OdaSayaci> = {}): OdaSayaci => ({
  durum: 'calisiyor', asama: 'calisma', toplamSn: 1500, kalanSn: 1500, baslangic: T, turBaslangic: T, surum: 1, ...o,
})
/** A ve B bağlı, C kopuk (T'de koptu). */
const oda = (o: Partial<OdaGorunumu> = {}): OdaGorunumu => ({
  kod: 'K', sahip: 'A', olusturma: T, izinli: ['A', 'B', 'C'], uyeler: [uye('A'), uye('B')], sayac: null, resimler: {}, kopuklar: { C: T }, atilanlar: [], ...o,
})

describe('bağlantısı kopan üye', () => {
  it('yalnız izni duran, bağlı olmayan ve kaydı olan kopuktur', () => {
    expect(kopukUyeler(oda())).toEqual(['C'])
    expect(kopukUyeler(oda({ uyeler: [uye('A'), uye('B'), uye('C')] }))).toEqual([])
    expect(kopukUyeler(oda({ izinli: ['A', 'B'] }))).toEqual([])
    expect(kopukUyeler(oda({ kopuklar: {} }))).toEqual([])
  })

  it('bekleme kopma anından, tur işliyorsa turun bitişinden sayılır', () => {
    expect(kopukSonAni(oda(), 'C')).toBe(T + KOPUK_BEKLEME_MS)
    const isleyen = sayac({ baslangic: T + 5 * DK, kalanSn: 1200 })
    expect(kopukSonAni(oda({ sayac: isleyen }), 'C')).toBe(T + 25 * DK + KOPUK_BEKLEME_MS)
    expect(kopukSonAni(oda({ sayac: { ...isleyen, durum: 'duraklatildi' } }), 'C')).toBe(T + KOPUK_BEKLEME_MS)
  })

  it('süre dolunca yalnız bağlı olan çıkarır', () => {
    expect(cikarilacaklar(oda(), 'A', T + KOPUK_BEKLEME_MS)).toEqual([])
    expect(cikarilacaklar(oda(), 'A', T + KOPUK_BEKLEME_MS + 1)).toEqual(['C'])
    expect(cikarilacaklar(oda(), 'C', T + 2 * KOPUK_BEKLEME_MS)).toEqual([])
  })

  it('son çıkan: süresi dolmamış kopuk için oda kalır, dolmuşsa silinir', () => {
    const bos = oda({ uyeler: [], izinli: ['A', 'C'], sayac: sayac({ durum: 'duraklatildi' }) })
    expect(sonCikanSilerMi(bos, 'A', new Set(), T + DK)).toBe(false)
    expect(sonCikanSilerMi(bos, 'A', new Set(), T + KOPUK_BEKLEME_MS + 1)).toBe(true)
    // Kaydı olmayan (eski sürüm) izinli: eskisi gibi beklenir.
    expect(sonCikanSilerMi({ ...bos, kopuklar: {} }, 'A', new Set(), T + 99 * DK)).toBe(false)
  })

  it('kapanış anı en geç çıkarılacak kopuğunki; kaydı olmayan için bekleme şimdiden başlar', () => {
    const bos = oda({ uyeler: [], izinli: ['A', 'C', 'D'], kopuklar: { C: T } })
    expect(kapanisAni(bos, 'A', new Set(), T + DK)).toBe(T + DK + KOPUK_BEKLEME_MS)
    expect(kapanisAni(bos, 'A', new Set(['D']), T + DK)).toBe(T + KOPUK_BEKLEME_MS)
  })

  it('kopukluk ve resim kayıtları ham veriden okunur, bozuğu atlanır', () => {
    const g = odaGorunumuOku('K', {
      sahip: 'A', olusturma: T, izinli: { u0: 'A', u1: 'C' },
      kopuk: { C: T, X: 'dun' }, resim: { A: 'rabi-07', C: 'javascript:1' },
    })
    expect(g?.kopuklar).toEqual({ C: T })
    expect(g?.resimler).toEqual({ A: 'rabi-07' })
  })
})

describe('kapanış görevi', () => {
  const g = (an: number, saatFarki = 0) => ({ uid: 'A', kod: 'K', an, saatFarki })
  it('vakti (payıyla) gelince sorulur; çok eskisi bırakılır', () => {
    expect(vaktiGelenler([g(T)], T)).toEqual({ sor: [], birak: [] })
    expect(vaktiGelenler([g(T)], T + 31_000).sor).toHaveLength(1)
    // Telefon saati 1 dk geride: sunucu saatine göre karar verilir.
    expect(vaktiGelenler([g(T, DK)], T - 25_000).sor).toHaveLength(1)
    expect(vaktiGelenler([g(T)], T + 25 * 60 * DK).birak).toHaveLength(1)
  })
})
