/**
 * Test sonucundaki "soru başına süre" grafiğinin hedef çizgisi — saf hesap.
 *
 * Hedef derse göre sabit bir tempo referansıdır, testte seçilmez; yalnız
 * sonuçta kesikli çizgi olur. Matematik 90, Fizik 75, Kimya 70 sn kullanıcının
 * onayladığı taslaktan (2026-12); öbürleri TYT'deki soru temposuna göre
 * yaklaşık değerler (sözel sorular daha kısa sürer).
 */
import type { BankaDersi } from './ders'

export const HEDEF_SURELER: Record<BankaDersi, number> = {
  matematik: 90,
  fizik: 75,
  kimya: 70,
  biyoloji: 55,
  edebiyat: 60,
  tarih: 45,
  cografya: 45,
}

export function hedefSure(ders: BankaDersi): number {
  return HEDEF_SURELER[ders] ?? 90
}

export type GrafikSutunu = {
  sira: number
  /** Saniye. */
  sure: number
  /** Sütunun boyu, çizim alanına oran (0–1); hiç bakılmayan soru da ince bir çizgi olarak görünür. */
  oran: number
  /** Hedefi aştı mı (uyarı renginde çizilir). */
  asti: boolean
}

/** En küçük sütun boyu: süresiz soru da görünsün, sayısı üstünde dursun. */
const EN_AZ_ORAN = 0.03

/**
 * Sütunlar ve hedef çizgisinin yüksekliği. Ölçek en uzun süreye ya da
 * hedefe göre (hangisi büyükse) %6 pay bırakılarak kurulur: hedef çizgisi hep
 * grafiğin içinde kalır, en uzun sütun tepeye yapışmaz.
 */
export function sureGrafigi(sureler: readonly number[], hedef: number): { sutunlar: GrafikSutunu[]; hedefOrani: number } {
  const temiz = sureler.map((sure) => (Number.isFinite(sure) && sure > 0 ? sure : 0))
  const enCok = Math.max(hedef, ...temiz, 1) * 1.06
  return {
    sutunlar: temiz.map((sure, sira) => ({
      sira,
      sure,
      oran: Math.max(EN_AZ_ORAN, sure / enCok),
      asti: sure > hedef,
    })),
    hedefOrani: hedef / enCok,
  }
}
