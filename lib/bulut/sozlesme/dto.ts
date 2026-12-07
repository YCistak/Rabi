import type { BelgeZarfi } from '../arayuzler/depo'
import { ANAHTAR_DESENI, BELGE_EN_COK, YIL_EN_COK } from './yollar'

/**
 * Buluttaki zarf belgesinin biçimi (DTO). Uygulama tiplerinden (`lib/types.ts`)
 * ve `BelgeZarfi`dan bağımsızdır: alan adları Rules ile birebir (yılan_biçimi,
 * mevcut `hatali-sorular` geleneği). Dönüştürücüler saf.
 *
 * `guncelleme` adapter'a özgüdür (Firestore'da `serverTimestamp()`), bu yüzden
 * DTO'da yok; adapter ekler ve okurken epoch ms'e çevirip verir.
 */
export interface ZarfDto {
  anahtar: string
  /** Bölünmeyen anahtarda `null` (Rules: belge kimliği = anahtar). */
  yil: number | null
  sema_surumu: number
  surum: number
  icerik: string
  boyut: number
  /** Yazımın hangi rıza metni sürümüyle yapıldığı (Rules ≥ 1 ister). */
  riza_surumu: number
}

export function zarfiDtoyaCevir(zarf: Omit<BelgeZarfi, 'guncelleme'>, rizaSurumu: number): ZarfDto {
  return {
    anahtar: zarf.anahtar,
    yil: zarf.yil ?? null,
    sema_surumu: zarf.semaSurumu,
    surum: zarf.surum,
    icerik: zarf.icerik,
    boyut: zarf.boyut,
    riza_surumu: rizaSurumu,
  }
}

const tamSayi = (d: unknown, enAz: number, enCok: number): d is number =>
  typeof d === 'number' && Number.isInteger(d) && d >= enAz && d <= enCok

/** Buluttan gelen ham belgeyi doğrular; bozuksa `null` (sessizce atlanır, uygulama çökmez). */
export function dtodanZarfa(ham: unknown, guncellemeMs: number): BelgeZarfi | null {
  if (typeof ham !== 'object' || ham === null) return null
  const d = ham as Record<string, unknown>
  if (typeof d.anahtar !== 'string' || !ANAHTAR_DESENI.test(d.anahtar)) return null
  if (d.yil !== null && d.yil !== undefined && !tamSayi(d.yil, 0, YIL_EN_COK)) return null
  if (!tamSayi(d.sema_surumu, 1, 1000) || !tamSayi(d.surum, 1, Number.MAX_SAFE_INTEGER)) return null
  if (typeof d.icerik !== 'string' || !tamSayi(d.boyut, 0, BELGE_EN_COK)) return null
  return {
    anahtar: d.anahtar,
    ...(typeof d.yil === 'number' ? { yil: d.yil } : {}),
    semaSurumu: d.sema_surumu,
    surum: d.surum,
    icerik: d.icerik,
    boyut: d.boyut,
    guncelleme: Number.isFinite(guncellemeMs) ? guncellemeMs : 0,
  }
}
