import type { GunOzeti } from './bulut/arayuzler/arkadas'
import { tariheCevir } from './utils'

/**
 * Sayfam'daki takvimin ve arkadaş kartındaki "Bu hafta" çubuklarının günleri.
 *
 * Günlük sayılar arkadaş sıralamasının özetinden (`haftalikOzetHesapla`)
 * geliyor, burada yeniden toplanmıyor: iki ayrı toplam zamanla ayrılır ve
 * öğrenci Sayfam'da başka, sıralamada başka sayı görürdü. Özet saf ve yerel;
 * bulut bayrağı kapalıyken de çalışır.
 */
export type HaftaOlcusu = 'soru' | 'sure'
export type HaftaGunu = Record<HaftaOlcusu, number>

export const GUN_ADLARI = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const
export const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'] as const

/** Özetin gününden kartın günü. "Soru" sıralamadakiyle aynı: Soru Takibi + Soru Bankası. */
export function haftaGunleriniCikar(gunler: readonly GunOzeti[]): HaftaGunu[] {
  return gunler.map((g) => ({ soru: g.st + g.sb, sure: g.pdk }))
}

export function haftaToplami(gunler: readonly HaftaGunu[], olcu: HaftaOlcusu): number {
  return gunler.reduce((t, g) => t + g[olcu], 0)
}

/** Pazartesi 0, Pazar 6. */
export function gunSirasi(iso: string): number {
  return (tariheCevir(iso).getDay() + 6) % 7
}
