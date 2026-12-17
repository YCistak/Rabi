import { expect, it } from 'vitest'
import { BILGILER, EN_UZUN_EK, EN_UZUN_SORU } from './bilgi-kartlari'

it('sorular tekrar etmez, hepsi dolu ve tek satıra sığar', () => {
  expect(new Set(BILGILER.map((b) => b.soru)).size).toBe(BILGILER.length)
  for (const b of BILGILER) {
    expect(b.cevap && b.ek, b.soru).toBeTruthy()
    expect(b.soru.length, b.soru).toBeLessThanOrEqual(EN_UZUN_SORU)
    expect(b.ek.length, b.soru).toBeLessThanOrEqual(EN_UZUN_EK)
  }
})
