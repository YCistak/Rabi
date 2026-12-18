import { describe, expect, it } from 'vitest'
import type { OdaGorunumu } from '../arayuzler/oda'
import { kiminleYaz, odaKomutuCoz, turdakiler, TurGosterimi, type OdaSayacGosterimi } from './tur-gosterimi'

const g = (o: Partial<OdaSayacGosterimi> = {}): OdaSayacGosterimi => ({
  anahtar: 'K:1',
  bitisZamani: 100_000,
  kalanSaniye: 0,
  toplamSaniye: 1500,
  mola: false,
  sahip: true,
  kisi: 2,
  harfler: ['A', 'M'],
  resimler: ['rabi-03', ''],
  kiminle: '@mert07 ile',
  ...o,
})

function kur() {
  const olaylar: string[] = []
  let simdi = 0
  const t = new TurGosterimi({ goster: (x) => olaylar.push(`goster:${x.kisi}`), bitir: () => olaylar.push('bitir'), simdi: () => simdi })
  return { t, olaylar, saat: (ms: number) => (simdi = ms) }
}

describe('kilit ekranındaki ortak sayaç', () => {
  it('yalnız değişince yazılır; saat oynaması sayılmaz', () => {
    const { t, olaylar } = kur()
    t.guncelle(g(), true)
    t.guncelle(g({ bitisZamani: 100_900 }), true)
    t.guncelle(g({ kisi: 3, harfler: ['A', 'M', 'E'] }), true)
    t.guncelle(g({ kisi: 3, harfler: ['A', 'M', 'E'], sahip: false }), true)
    t.guncelle(g({ kisi: 3, harfler: ['A', 'M', 'E'], sahip: false, resimler: ['rabi-03', 'rabi-07', ''] }), true)
    expect(olaylar).toEqual(['goster:2', 'goster:3', 'goster:3', 'goster:3'])
  })

  it('arkada dolunca kart kalır, öne dönünce kalkar; ayrılınca hemen kalkar', () => {
    const { t, olaylar, saat } = kur()
    t.guncelle(g(), true)
    saat(100_000)
    t.guncelle(null, false)
    expect(olaylar).toEqual(['goster:2'])
    t.guncelle(null, true)
    expect(olaylar).toEqual(['goster:2', 'bitir'])

    const b = kur()
    b.t.guncelle(g(), true)
    b.t.guncelle(null, false)
    expect(b.olaylar).toEqual(['goster:2', 'bitir'])
  })

  it('telefonu kilitlenen arkadaş turda sayılır; çıkan ve hiç gelmeyen sayılmaz', () => {
    const uye = (uid: string, kullaniciAdi: string) => ({ uid, kullaniciAdi, durum: 'calisiyor' as const, katilma: 0 })
    const oda: OdaGorunumu = {
      kod: 'K',
      sahip: 'M',
      olusturma: 0,
      izinli: ['M', 'A', 'E', 'D'],
      uyeler: [uye('M', 'mert07'), uye('A', 'asaf')],
      sayac: null,
      resimler: {},
      kopuklar: {},
      atilanlar: [],
    }
    const gorulen = new Map([['E', 'elif'], ['C', 'can']])
    expect(turdakiler(oda, 'A', gorulen).map((k) => k.ad)).toEqual(['asaf', 'mert07', 'elif'])
  })

  it('kiminle', () => {
    expect(kiminleYaz([])).toBe('')
    expect(kiminleYaz(['mert07'])).toBe('@mert07 ile')
    expect(kiminleYaz(['mert07', 'elif'])).toBe('@mert07 ve 1 kişiyle')
  })

  it('düğme adresi', () => {
    expect(odaKomutuCoz('rabi://oda/duraklat?tur=ABCDEFGH23:4')).toEqual({ komut: 'duraklat', tur: 'ABCDEFGH23:4' })
    expect(odaKomutuCoz('rabi://oda/sil?tur=ABCDEFGH23:4')).toBeNull()
    expect(odaKomutuCoz('com.googleusercontent.apps.x:/oauth2redirect')).toBeNull()
  })
})
