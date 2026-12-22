import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { arkadasLinki, davetKoduGecerli, davetKoduUret, davetLinki, linkCoz, SITE_ADRESI } from './davet-linki'
import { ayarlariNormalize } from './depo'

describe('davet ve arkadaş linkleri', () => {
  it('üretilen kod geçerli ve linki geri çözülür', () => {
    const kod = davetKoduUret()
    expect(davetKoduGecerli(kod)).toBe(true)
    expect(davetKoduUret()).not.toBe(kod)
    expect(linkCoz(davetLinki(kod))).toEqual({ tur: 'davet', kod })
    expect(linkCoz(arkadasLinki('ABCD2345'))).toEqual({ tur: 'arkadas', kod: 'ABCD2345' })
    expect(linkCoz(`${arkadasLinki('ABCD2345')}?fbclid=x#y`)).toEqual({ tur: 'arkadas', kod: 'ABCD2345' })
  })

  it.each([
    'rabi://oda/ayril?tur=A:1',
    'http://rabiapp.pages.dev/a/ABCD2345',
    'https://rabiapp.pages.dev.kotu.example/a/ABCD2345',
    'https://rabiapp.pages.dev@kotu.example/a/ABCD2345',
    'https://rabiapp.pages.dev/a/ABCD234',
    'https://rabiapp.pages.dev/d/ABCD2345',
    'https://rabiapp.pages.dev/a/ABCDEFGH23',
    'https://rabiapp.pages.dev/a/ABCD0I45',
    'https://rabiapp.pages.dev/a/ABCD2345/x',
    '',
  ])('başkasının ya da bozuk adres alınmaz: %s', (adres) => expect(linkCoz(adres)).toBeNull())

  it('ayarlardaki bozuk kod boşa düşer, paylaşınca yenisi üretilir', () => {
    expect(ayarlariNormalize({}).davetKodu).toBe('')
    expect(ayarlariNormalize({ davetKodu: 'ABCDEFGH23' }).davetKodu).toBe('ABCDEFGH23')
    expect(ayarlariNormalize({ davetKodu: '../x' }).davetKodu).toBe('')
  })

  it('iOS yetkisi sitenin adresiyle aynı', () => {
    const yetki = readFileSync('ios/App/App/App.entitlements', 'utf8')
    expect(yetki).toContain(`<string>applinks:${new URL(SITE_ADRESI).host}</string>`)
  })
})
