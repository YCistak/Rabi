/**
 * Soru Bankası'ndaki dersler.
 *
 * Ders ayrı bir alanda tutulmuyor: konu kimliğinin öneki söylüyor (`mat10-…`,
 * `fzk11-…`, `kim9-…`, `byl9-…`, `trh9-…`, `cog10-…`, `trk9-…`). Böylece kayıt anahtarları ve eski kayıtlar olduğu gibi kalıyor;
 * yeni ders eklemek bu listeye bir satır eklemek demek.
 */
import type { KonuDersId } from '../konu'

export type BankaDersi = 'matematik' | 'fizik' | 'kimya' | 'biyoloji' | 'tarih' | 'cografya' | 'edebiyat'

export const BANKA_DERSLERI: { id: BankaDersi; ad: string; onek: string }[] = [
  { id: 'matematik', ad: 'Matematik', onek: 'mat' },
  { id: 'fizik', ad: 'Fizik', onek: 'fzk' },
  { id: 'kimya', ad: 'Kimya', onek: 'kim' },
  { id: 'biyoloji', ad: 'Biyoloji', onek: 'byl' },
  { id: 'tarih', ad: 'Tarih', onek: 'trh' },
  { id: 'cografya', ad: 'Coğrafya', onek: 'cog' },
  { id: 'edebiyat', ad: 'Edebiyat', onek: 'trk' },
]

/** Konu kimliğinin dersi; tanınmayan önek eski (yalnız matematik) bankadan kalmadır. */
export function konuDersi(konuId: string | undefined): BankaDersi {
  return BANKA_DERSLERI.find((ders) => konuId?.startsWith(ders.onek))?.id ?? 'matematik'
}

export function dersAdi(ders: BankaDersi): string {
  return BANKA_DERSLERI.find((d) => d.id === ders)?.ad ?? 'Matematik'
}

/** Kayıttan okunan ders tercihi: bilinmeyen değer matematiğe döner. */
export function bankaDersiCoz(ham: unknown): BankaDersi {
  return BANKA_DERSLERI.some((d) => d.id === ham) ? (ham as BankaDersi) : 'matematik'
}

/**
 * Dersin konu programındaki karşılığı. Edebiyat, Konu Anlatımı'ndaki "Türkçe" (Türk Dili ve
 * Edebiyatı) programını kullanır; sekmede kısa ad sığsın diye "Edebiyat" deniyor.
 */
export function programDersi(ders: BankaDersi): KonuDersId {
  return ders === 'edebiyat' ? 'turkce' : ders
}
