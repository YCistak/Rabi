import { describe, expect, it } from 'vitest'
import { ingilizceKelimeHavuzu, kelimeSorusuMu } from './havuz'
import { kelimeAkisCevapla, kelimeSiradaki, kelimeTekrariOku, kelimeTekrariYaz } from './kelime-tekrari'

describe('İngilizce Kelime Testi', () => {
  it('10.000 farklı kelimeyi dört benzersiz Türkçe seçenekle açar', async () => {
    const havuz = await ingilizceKelimeHavuzu()
    expect(havuz).toHaveLength(10_000)
    expect(new Set(havuz.map(s => s.kimlik)).size).toBe(10_000)
    expect(havuz.filter(s => !kelimeSorusuMu(s))).toEqual([])
  })
  it('on soruda durmaz; yanlışları gecikmeli tekrarlar ve kaydı korur', async () => {
    const havuz = await ingilizceKelimeHavuzu()
    const veri = kelimeTekrariOku(null)
    const ilk = kelimeSiradaki(havuz, veri, () => 0)!
    const gorulen = [ilk.kimlik]
    kelimeAkisCevapla(veri, ilk.kimlik, false)
    for (let i = 0; i < 20; i++) {
      const soru = kelimeSiradaki(havuz, veri, () => 0)!
      gorulen.push(soru.kimlik)
      kelimeAkisCevapla(veri, soru.kimlik, true)
    }
    expect(gorulen.slice(1, 4)).not.toContain(ilk.kimlik)
    expect(gorulen.slice(4)).toContain(ilk.kimlik)
    expect(kelimeTekrariOku(kelimeTekrariYaz(veri))).toEqual(veri)
    expect(veri.sonTur).toBe(21)
  })
})

it('kelime yanlışı bankada tekil kalır ve genel test doğru cevabıyla düşer', async () => {
  const { bankayiGuncelle, bankaKimligi, bankaSorusuMetni, bankaCevabiMetni, testiIsle } = await import('../banka')
  const [kelime] = await ingilizceKelimeHavuzu()
  const soru = { oyun: 'kelime' as const, kelime }
  const banka = bankayiGuncelle([], [{ soru, dogruMu: false }, { soru, dogruMu: false }], '2026-12-22')
  expect(banka).toHaveLength(1)
  expect(banka[0].kacKez).toBe(2)
  expect(bankaSorusuMetni(soru)).toBe(kelime.kimlik)
  expect(bankaCevabiMetni(soru)).toBe(kelime.anlam)
  expect(testiIsle(banka, [bankaKimligi(soru)])).toEqual([])
})
