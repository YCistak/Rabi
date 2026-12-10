import type { SoruBankasiKaydi } from '../../soru-bankasi/tip'

/**
 * Soru Bankası günlük sayacı (Faz 2, plan §2).
 *
 * Soru Bankası kaydı tarih tutmaz (yalnız her sorunun d/y/- durumu), bu yüzden
 * "bugün kaç soru çözdün"ü kayıttan türetmek imkânsız. Sayaç, kayıttaki
 * değişimden ("-" iken d/y olan hücreler) üretilir ve gün gün ayrı tutulur.
 * Yalnız arkadaş özetine girer; cihaza özgüdür (başka cihazın sayacı özet
 * belgesinde `max` ile birleşir).
 */

/** `YYYY-AA-GG` → o gün ilk kez cevaplanan soru. */
export type SoruSayaci = Record<string, number>

/** Sayaçta tutulan gün sayısı: Sayfam'ın takvimi beş hafta ister, bir hafta pay. */
export const SAYAC_GUN_SAYISI = 42

/** `-`, `d`, `y` dışındaki karakter (kayıt bozuksa) cevaplanmış sayılmaz. */
function cevapli(h: string | undefined): boolean {
  return h === 'd' || h === 'y'
}

/**
 * `onceki` → `sonraki` arasında ilk kez cevaplanan soru sayısı. Yanlıştan
 * doğruya düzeltme (tekrar) yeni soru sayılmaz; kayıttan silinen/küçülen
 * konu sayıyı azaltmaz (sayaç yalnız artar).
 */
export function soruBankasiFarki(onceki: SoruBankasiKaydi, sonraki: SoruBankasiKaydi): number {
  let fark = 0
  for (const konu of Object.keys(sonraki)) {
    const yeni = typeof sonraki[konu] === 'string' ? sonraki[konu] : ''
    const eski = typeof onceki[konu] === 'string' ? onceki[konu] : ''
    for (let i = 0; i < yeni.length; i++) {
      if (cevapli(yeni[i]) && !cevapli(eski[i])) fark += 1
    }
  }
  return fark
}

/** Sayaca `n` ekler; en yeni `SAYAC_GUN_SAYISI` günü tutar. */
export function sayaciArtir(sayac: SoruSayaci, gun: string, n: number): SoruSayaci {
  if (n <= 0) return sayac
  const yeni: SoruSayaci = { ...sayac, [gun]: (sayac[gun] ?? 0) + n }
  const gunler = Object.keys(yeni).sort()
  for (const eski of gunler.slice(0, Math.max(0, gunler.length - SAYAC_GUN_SAYISI))) delete yeni[eski]
  return yeni
}

/** Depodan gelen ham değeri güvenli sayaca çevirir. */
export function sayaciCoz(ham: unknown): SoruSayaci {
  if (typeof ham !== 'object' || ham === null || Array.isArray(ham)) return {}
  const sonuc: SoruSayaci = {}
  for (const [gun, n] of Object.entries(ham)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(gun) && typeof n === 'number' && Number.isFinite(n) && n > 0) sonuc[gun] = Math.floor(n)
  }
  return sonuc
}
