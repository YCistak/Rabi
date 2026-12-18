import { describe, expect, it } from 'vitest'
import type { OdaDavetiKaydi, OdaGorunumu } from '../arayuzler/oda'
import { ODA_OMRU_MS } from '../sozlesme/oda-yollar'
import { davetAnahtari, gosterilecekDavet, katilmaSorusu, odaSurmeliMi } from './davet'

const SIMDI = 1_800_000_000_000
const davet = (odaKodu: string, once: number): OdaDavetiKaydi => ({ odaKodu, gonderen: 'u2', gonderenAd: 'elif_yks', zaman: SIMDI - once })
const durum = (ek: Partial<Parameters<typeof gosterilecekDavet>[1]> = {}) => ({ simdi: SIMDI, odada: false, yanitlanan: new Set<string>(), ...ek })

describe('gosterilecekDavet', () => {
  it('en yeni daveti seçer', () => {
    expect(gosterilecekDavet([davet('A', 5000), davet('B', 1000)], durum())?.odaKodu).toBe('B')
    expect(gosterilecekDavet([], durum())).toBeNull()
  })
  it('odadayken göstermez', () => {
    expect(gosterilecekDavet([davet('A', 1000)], durum({ odada: true }))).toBeNull()
  })
  it('ömrü dolmuş odanın davetini göstermez', () => {
    expect(gosterilecekDavet([davet('A', ODA_OMRU_MS)], durum())).toBeNull()
  })
  it('yanıtlanan davet geri gelmez, aynı odaya yeni davet gelir', () => {
    const eski = davet('A', 5000)
    const yanitlanan = new Set([davetAnahtari(eski)])
    expect(gosterilecekDavet([eski], durum({ yanitlanan }))).toBeNull()
    expect(gosterilecekDavet([davet('A', 10)], durum({ yanitlanan }))?.odaKodu).toBe('A')
  })
})

describe('katilmaSorusu', () => {
  const bos = { turCanli: false, formAcik: false, testAcik: false }
  it('kaybolacak bir şey yoksa sormaz', () => expect(katilmaSorusu(bos)).toBeNull())
  it('süren tur, açık form ve açık test sormadan silinmez', () => {
    expect(katilmaSorusu({ ...bos, turCanli: true })?.baslik).toContain('turun')
    expect(katilmaSorusu({ ...bos, testAcik: true })?.baslik).toContain('Test')
    expect(katilmaSorusu({ ...bos, turCanli: true, formAcik: true })?.baslik).toContain('Deneme')
  })
})

describe('odaSurmeliMi', () => {
  const oda = (izinli: string[]): OdaGorunumu => ({ kod: 'A', sahip: 'u1', olusturma: 0, izinli, uyeler: [{ uid: 'u1', kullaniciAdi: 'a', durum: 'calisiyor', katilma: 0 }], sayac: null, resimler: {}, kopuklar: {}, atilanlar: [] })
  it('boş oda kapanır; davetli varsa ya da sayaç işliyorsa sürer', () => {
    expect(odaSurmeliMi(oda(['u1']), { durum: 'bekliyor' })).toBe(false)
    expect(odaSurmeliMi(oda(['u1']), { durum: 'bitti' })).toBe(false)
    expect(odaSurmeliMi(oda(['u1']), { durum: 'calisiyor' })).toBe(true)
    expect(odaSurmeliMi(oda(['u1', 'u2']), { durum: 'bekliyor' })).toBe(true)
  })
})
