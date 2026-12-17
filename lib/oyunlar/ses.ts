import type { SesOlayi, SesSorusu } from './ses-havuzu'
import { OLAY_ADI, SES_HAVUZU, UYUM_SECENEKLERI, uyumSorusuMu } from './ses-havuzu'
import {
  SIK_SAYISI,
  siklariKur as coktanSecmeliSik,
  type CoktanSecmeliSoru,
  type Sik,
} from './coktan-secmeli'
import { karistir } from './tur'

/**
 * Ses Olayları'na özgü kısım. Şık kurma ve tur sırası `coktan-secmeli.ts`
 * içinde; burada yalnız hangi havuzdan, hangi seçenek kümesinden çekildiği
 * duruyor.
 */

export { SIK_SAYISI }

export type SesSikki = Sik<SesOlayi>
export type SesOyunSorusu = CoktanSecmeliSoru<SesSorusu, SesOlayi>

/** Havuzda geçen bütün ses olayları — çeldiriciler buradan seçiliyor. */
export const OLAYLAR = Object.keys(OLAY_ADI) as SesOlayi[]

const SES_OLAYLARI = OLAYLAR.filter((o) => !uyumSorusuMu(o))

export function siklariKur(soru: SesSorusu, rastgele: () => number = Math.random): SesSikki[] {
  const adaylar = uyumSorusuMu(soru.olay) ? UYUM_SECENEKLERI : SES_OLAYLARI
  return coktanSecmeliSik(soru.olay, adaylar, (o) => OLAY_ADI[o], rastgele)
}

export function turHazirla(
  havuz: readonly SesSorusu[] = SES_HAVUZU,
  rastgele: () => number = Math.random,
  karistirilsin = true,
): SesOyunSorusu[] {
  const sira = karistirilsin ? karistir(havuz, rastgele) : havuz
  return sira.map((soru) => ({ soru, siklar: siklariKur(soru, rastgele) }))
}
