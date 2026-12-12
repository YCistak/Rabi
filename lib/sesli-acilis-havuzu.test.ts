import { describe, expect, it } from 'vitest'
import { ACILIS_HAVUZU, soyleyisSec, yeniTohum, type AcilisAilesi } from './sesli-acilis-havuzu'

const AILELER = Object.keys(ACILIS_HAVUZU) as AcilisAilesi[]

describe('sesli açılış havuzu', () => {
  it('her aile 12–15 söyleyiş taşır', () => {
    for (const aile of AILELER) {
      expect(ACILIS_HAVUZU[aile].length, aile).toBeGreaterThanOrEqual(12)
      expect(ACILIS_HAVUZU[aile].length, aile).toBeLessThanOrEqual(15)
    }
  })

  it('yinelenen söyleyiş yok (aile içinde ve aileler arasında)', () => {
    const hepsi = AILELER.flatMap((aile) => ACILIS_HAVUZU[aile].map((m) => m.toLocaleLowerCase('tr-TR')))
    expect(new Set(hepsi).size).toBe(hepsi.length)
  })

  it('emoji yok, boş ya da kenar boşluklu metin yok, cümle noktalamayla biter', () => {
    for (const aile of AILELER) {
      for (const metin of ACILIS_HAVUZU[aile]) {
        expect(metin, metin).not.toMatch(/\p{Extended_Pictographic}/u)
        expect(metin.trim(), metin).toBe(metin)
        expect(metin, metin).toMatch(/[.?!]$/)
      }
    }
  })

  it('kart yalnız önizleme: kaydedildi gibi yanlış bilgi vermez', () => {
    for (const aile of AILELER) {
      for (const metin of ACILIS_HAVUZU[aile]) {
        expect(metin.toLocaleLowerCase('tr-TR'), metin).not.toMatch(/kaydet|kaydedil|kaydett|işledim|ekledim/)
      }
    }
  })

  it('kart yalnız önizleme: göndermeden not alındığı izlenimi vermez', () => {
    for (const aile of AILELER) {
      for (const metin of ACILIS_HAVUZU[aile]) {
        expect(metin.toLocaleLowerCase('tr-TR'), metin).not.toMatch(/not al(?:ıyorum|ayım)|yazıyorum|topluyorum|toplarım|not düşerim|listeliyorum|buraya alırım/)
      }
    }
  })

  it('doğallık: yanlış ek, yazılımcı dili ve kipe uymayan yönlendirme yok', () => {
    const hepsi = AILELER.flatMap((aile) => ACILIS_HAVUZU[aile].map((metin) => ({ aile, metin })))
    for (const { aile, metin } of hepsi) {
      // Bir yerde anlatılır: "Denemeler’den anlatabilirsin" değil "Denemeler’de".
      expect(metin, metin).not.toMatch(/(?:Denemeler|Soru Takibi)’n?den anlat/)
      expect(metin, metin).not.toMatch(/eşleştir|netleştir|\bait\b|sınıf düzeyi|açayım/)
      // Deneme sonucu net değil doğru/yanlışla anlatılır.
      if (aile === 'denemeAcilis' || aile === 'denemeDavet' || aile === 'yanlisYerDeneme') expect(metin, metin).not.toMatch(/\bnet/i)
    }
    // yaziBos iki kipte de çıkar: denemede "ders ve sayı" yetmez, öyle vaat edilmez.
    for (const metin of ACILIS_HAVUZU.yaziBos) expect(metin, metin).not.toMatch(/ders (?:adını )?ve sayıyı yazınca/i)
  })

  it('eski tek cümleler havuzun ilk söyleyişi olarak durur', () => {
    expect(ACILIS_HAVUZU.soruAcilis[0]).toBe('Bugün ne çözdün?')
    expect(ACILIS_HAVUZU.denemeAcilis[0]).toBe('Hangi denemeye girdin?')
    expect(ACILIS_HAVUZU.seviyeSinif[0]).toBe('Kaçıncı sınıf seviye tespiti?')
    expect(ACILIS_HAVUZU.seviyeAlan[0]).toBe('Hangi alan?')
    expect(ACILIS_HAVUZU.eksik[0]).toBe('Bir kısmını tam çıkaramadım.')
  })

  it('seçim deterministik: aynı tohum aynı söyleyiş', () => {
    for (const aile of AILELER) {
      for (const tohum of [0, 1, 42, 123_456, 0x7ffffffe]) {
        const secilen = soyleyisSec(aile, tohum)
        expect(soyleyisSec(aile, tohum)).toBe(secilen)
        expect(ACILIS_HAVUZU[aile]).toContain(secilen)
      }
    }
  })

  it('tohum değişince söyleyiş değişir: her aile en az yarısı kadar farklı söyleyişe ulaşır', () => {
    for (const aile of AILELER) {
      const gorulen = new Set<string>()
      for (let tohum = 0; tohum < 200; tohum++) gorulen.add(soyleyisSec(aile, tohum))
      expect(gorulen.size, aile).toBeGreaterThanOrEqual(Math.ceil(ACILIS_HAVUZU[aile].length / 2))
    }
  })

  it('aileler aynı tohumda birbirine kilitli değil', () => {
    // Aynı sıradaki söyleyiş seçilseydi bütün aileler hep aynı numarayı verirdi.
    let farkli = 0
    for (let tohum = 0; tohum < 50; tohum++) {
      const a = ACILIS_HAVUZU.soruAcilis.indexOf(soyleyisSec('soruAcilis', tohum) as never)
      const b = ACILIS_HAVUZU.soruDavet.indexOf(soyleyisSec('soruDavet', tohum) as never)
      if (a !== b) farkli++
    }
    expect(farkli).toBeGreaterThan(25)
  })

  it('yeniTohum negatif olmayan bir tam sayı verir', () => {
    const tohum = yeniTohum()
    expect(Number.isInteger(tohum)).toBe(true)
    expect(tohum).toBeGreaterThanOrEqual(0)
  })
})
