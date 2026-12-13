import type { TabloGorseli } from '@/lib/konu/tip'
import { simgeleriParcala } from './metin'
import { metinGenisligi } from './sekil'

/*
  Soru tablosunun yazı boyu ve hücre dolgusu.

  Tablo eskiden 14 px'te sabitti, kısa hücreler kırılmıyordu ve 360 px
  telefonda geniş tablo yana kaydırılıyordu. Şimdi tablo sütunun
  genişliğine sığacak en büyük boyu seçer: hücre yazısı kelime aralarından
  kırılır, sütunların toplam en dar hâli (en uzun kelimeler + dolgu) sütun
  genişliğini geçmez. Tahmin yetmezse bileşen tabloyu ölçüp orantılı
  küçültür (`zoom`); yana kaydırma yok.
*/

/** 360 px telefonda soru şeklinin iç genişliği (kâğıt ve çerçeve dolguları düşülmüş, küçük payla). */
export const TABLO_GENISLIGI = 290
/** Bundan küçük yazı okunmuyor; gerekirse bileşen orantılı küçültür. */
export const TABLO_EN_KUCUK_YAZI = 11
/**
 * Denenecek sıra: önce kısa hücreler bütün kalarak biraz küçülür, sonra
 * kısa hücreler de kırılır, en son en küçük boylar.
 */
const ADAYLAR: [boy: number, kisaBolunmez: boolean][] = [
  [14, true],
  [13, true],
  [12, true],
  [14, false],
  [13, false],
  [12, false],
  [11.5, true],
  [11.5, false],
  [TABLO_EN_KUCUK_YAZI, true],
  [TABLO_EN_KUCUK_YAZI, false],
]
/** Hücrenin yatay dolgusu (iki yan) ve kenarlığı, px. */
export const HUCRE_DOLGUSU = { genis: 2 * 10 + 1, dar: 2 * 5 + 1 }
/** Bu kadar kısa hücre tek satırda kalır (sayı, birim, kısa ad bölünmesin). */
export const KISA_HUCRE = 14

export type TabloOlcusu = {
  /** Hücre yazısı, px. Başlık yarım px küçük ve kalın. */
  boy: number
  dar: boolean
  /** Kısa hücreler bölünmez (`white-space: nowrap`). */
  kisaBolunmez: boolean
  /** Tahmine göre en küçük boyda da sığmıyor: bileşen ölçüp küçültür. */
  sigmiyor: boolean
}

/** Yazının ekrandaki hâli: `^`/`_` işaretleri düşer, üs ve alt simge küçük. */
function yaziGenisligi(metin: string, boy: number, kalin: boolean): number {
  const gen = simgeleriParcala(metin).reduce((t, p) => t + metinGenisligi(p.metin, p.tur === 'metin' ? boy : boy * 0.72), 0)
  return gen * (kalin ? 1.05 : 1)
}

/** Hücrenin bölünemeyen en geniş parçası (kelime ya da kısa hücrenin tamamı). */
function enDarHucre(metin: string, boy: number, kalin: boolean, kisaBolunmez: boolean): number {
  if (kisaBolunmez && metin.length <= KISA_HUCRE) return yaziGenisligi(metin, boy, kalin)
  return Math.max(0, ...metin.split(/\s+/).map((k) => yaziGenisligi(k, boy, kalin)))
}

/** Her sütunun en dar genişliğinin toplamı: tablo bundan dara sığmaz. */
export function tabloEnDarGenislik(g: TabloGorseli, boy: number, dar: boolean, kisaBolunmez: boolean): number {
  const sutun = Math.max(g.basliklar.length, ...g.satirlar.map((s) => s.length))
  let toplam = 0
  for (let j = 0; j < sutun; j++) {
    const baslik = enDarHucre(g.basliklar[j] ?? '', boy - 0.5, true, kisaBolunmez)
    const hucre = Math.max(0, ...g.satirlar.map((s) => enDarHucre(s[j] ?? '', boy, j === 0, kisaBolunmez)))
    toplam += Math.max(baslik, hucre) + (dar ? HUCRE_DOLGUSU.dar : HUCRE_DOLGUSU.genis)
  }
  return toplam
}

export function tabloOlcusu(g: TabloGorseli, genislik = TABLO_GENISLIGI): TabloOlcusu {
  for (const [boy, kisaBolunmez] of ADAYLAR) {
    for (const dar of [false, true]) {
      if (tabloEnDarGenislik(g, boy, dar, kisaBolunmez) <= genislik) return { boy, dar, kisaBolunmez, sigmiyor: false }
    }
  }
  return { boy: TABLO_EN_KUCUK_YAZI, dar: true, kisaBolunmez: false, sigmiyor: true }
}
