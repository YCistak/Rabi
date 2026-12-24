import { describe, expect, it } from 'vitest'
import { ayarlariBirlestir, CIHAZA_OZGU_AYARLAR } from './kayit-defteri'

describe('ayarlariBirlestir (cihaza özgü ayarlar)', () => {
  const yerel = { ad: 'Yerel', tema: 'koyu', bildirimAcik: false, oyunSesi: false, oyunMuzigi: false, oyunMuzikTuru: 'a', kurulumTamamlandi: true, gunlukHedef: 10 }
  const bulut = { ad: 'Bulut', tema: 'acik', bildirimAcik: true, oyunSesi: true, oyunMuzigi: true, oyunMuzikTuru: 'b', kurulumTamamlandi: true, gunlukHedef: 40 }

  it('tema ve diğer cihaza özgü alanlar yereldeki değerini korur', () => {
    const s = ayarlariBirlestir(yerel, bulut) as Record<string, unknown>
    for (const ad of CIHAZA_OZGU_AYARLAR) expect(s[ad]).toBe((yerel as Record<string, unknown>)[ad])
    expect(s.tema).toBe('koyu')
  })

  it('ortak alanlarda bulut kazanır', () => {
    const s = ayarlariBirlestir(yerel, bulut) as Record<string, unknown>
    expect(s.ad).toBe('Bulut')
    expect(s.gunlukHedef).toBe(40)
  })

  it('yerelde alan yoksa buluttaki kalır; yerel yoksa bulutun kendisi gelir', () => {
    expect((ayarlariBirlestir({ ad: 'Y' }, bulut) as Record<string, unknown>).tema).toBe('acik')
    expect(ayarlariBirlestir(null, bulut)).toBe(bulut)
    expect(ayarlariBirlestir(yerel, null)).toBe(yerel)
  })

  it('bu cihazda biten kurulum buluttaki "bitmedi" ile geri alınmaz', () => {
    expect((ayarlariBirlestir(yerel, { ...bulut, kurulumTamamlandi: false }) as Record<string, unknown>).kurulumTamamlandi).toBe(true)
    expect((ayarlariBirlestir({ ...yerel, kurulumTamamlandi: false }, bulut) as Record<string, unknown>).kurulumTamamlandi).toBe(true)
  })

  it('davet kodu: bulutta varsa o, yoksa cihazdaki kalır', () => {
    const kod = (y: object, b: object) => (ayarlariBirlestir({ ...yerel, ...y }, { ...bulut, ...b }) as Record<string, unknown>).davetKodu
    expect(kod({ davetKodu: 'ABCDEFGH23' }, {})).toBe('ABCDEFGH23')
    expect(kod({ davetKodu: 'ABCDEFGH23' }, { davetKodu: '' })).toBe('ABCDEFGH23')
    expect(kod({ davetKodu: 'ABCDEFGH23' }, { davetKodu: 'KLMNPQRS45' })).toBe('KLMNPQRS45')
  })

  it('girdileri değiştirmez', () => {
    const kopya = structuredClone(bulut)
    ayarlariBirlestir(yerel, bulut)
    expect(bulut).toEqual(kopya)
  })
})
