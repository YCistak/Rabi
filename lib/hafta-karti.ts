import type { GunOzeti } from './bulut/arayuzler/arkadas'
import { haftaKodu, haftalikOzetHesapla, oncekiHafta, type YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'
import { dakikaYaz, tamYaz } from './ozet'
import { tariheCevir } from './utils'

/**
 * Sayfam'daki ve arkadaş kartındaki "Bu hafta" kartının hesabı.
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

/**
 * Toplamın altındaki satır. Geride kalan hafta "az" diye anlatılmıyor: hafta
 * daha bitmedi, yarım haftayı tam haftayla kıyaslamak haksız olurdu.
 */
export function farkMetni(bu: number, gecen: number, olcu: HaftaOlcusu): string {
  const yaz = (n: number) => (olcu === 'soru' ? `${tamYaz(n)} soru` : dakikaYaz(n))
  if (gecen <= 0) return bu <= 0 ? 'Bu hafta henüz kayıt yok' : 'Geçen hafta kayıt yok'
  if (bu === gecen) return 'Geçen haftayla aynı'
  return bu < gecen ? `Geçen haftaya ${yaz(gecen - bu)} kaldı` : `Geçen haftadan ${yaz(bu - gecen)} fazla`
}

export type YerelHafta = {
  /** Bu haftanın özeti (buluttakiyle birleştirmek için ham hâli). */
  ozet: ReturnType<typeof haftalikOzetHesapla>
  gecen: HaftaGunu[]
}

/** Bu hafta ve geçen hafta, cihazdaki kayıtlardan. */
export function yerelHafta(veri: YerelOzetVerisi, bugunIso: string): YerelHafta {
  return {
    ozet: haftalikOzetHesapla(veri, bugunIso, ''),
    gecen: haftaGunleriniCikar(haftalikOzetHesapla(veri, oncekiHafta(haftaKodu(bugunIso)), '').gunler),
  }
}
