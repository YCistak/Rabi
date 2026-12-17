import { describe, expect, it } from 'vitest'
import { bankaCevabiMetni, bankaDagilimi, bankaKimligi, bankaSorusuMetni, bankayiGuncelle, dilbilgisindenBanka, OYUN_KIMLIKLERI } from './banka'
import { siklariKur } from './biyoloji'
import { DILBILGISI_HAVUZLARI, DILBILGISI_OYUNLARI, dilbilgisiOyunuMu } from './dilbilgisi-havuzu'
import { dersinOyunlari } from './tanim'

describe('PDF kapsamındaki yeni dil bilgisi oyunları', () => {
  it('her ders oyununu katalogda ve Oyun Bankası kayıtlarında tanır', () => {
    const ders = dersinOyunlari('turkce').map(({ id }) => id)
    for (const oyun of DILBILGISI_OYUNLARI) {
      expect(dilbilgisiOyunuMu(oyun)).toBe(true)
      expect(ders).toContain(oyun)
      expect(OYUN_KIMLIKLERI).toContain(oyun)
      const soru = DILBILGISI_HAVUZLARI[oyun][0]
      const kayit = dilbilgisindenBanka(oyun, soru)
      expect(bankaSorusuMetni(kayit)).toBe(soru.soru)
      expect(bankaCevabiMetni(kayit)).toBe(soru.dogru)
      expect(bankaKimligi(kayit)).toBe(`${oyun}:${soru.soru}`)
      expect(bankaDagilimi(bankayiGuncelle([], [{ soru: kayit, dogruMu: false }], '2026-12-17'))[oyun]).toBe(1)
    }
    expect(dilbilgisiOyunuMu('yazim')).toBe(false)
  })

  it('soruları, cevapları ve açıklamaları benzersiz seçeneklerle taşır', () => {
    const kimlikler = new Set<string>()
    for (const oyun of DILBILGISI_OYUNLARI) {
      const havuz = DILBILGISI_HAVUZLARI[oyun]
      expect(havuz.length).toBeGreaterThanOrEqual(24)
      expect(new Set(havuz.map(({ zorluk }) => zorluk))).toEqual(new Set(['kolay', 'orta', 'zor']))
      for (const soru of havuz) {
        const anahtar = bankaKimligi(dilbilgisindenBanka(oyun, soru))
        expect(kimlikler.has(anahtar), anahtar).toBe(false)
        kimlikler.add(anahtar)
        const siklar = siklariKur(soru, () => 0.5)
        expect(new Set(siklar.map(({ metin }) => metin.trim().normalize('NFC'))).size, soru.soru).toBe(4)
        expect(siklar.filter(({ dogruMu }) => dogruMu).map(({ metin }) => metin)).toEqual([soru.dogru])
        const turbo = siklariKur(soru, () => 0.5, true)
        expect(turbo.map(({ metin }) => metin).sort(), soru.soru)
          .toEqual([soru.dogru, soru.celdiriciler[0]].sort())
        expect(turbo.filter(({ dogruMu }) => dogruMu)).toHaveLength(1)
        expect(soru.aciklama.trim().length).toBeGreaterThan(20)
      }
    }
  })
})
