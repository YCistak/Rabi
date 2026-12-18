import { tariheCevir } from './utils'

/**
 * Ana sayfadaki "Bugünkü soru hedefin" kartında, bugün hiç soru girilmemişse
 * "0/200"ün altına yazılan cümle (kullanıcı istedi, 2026-12-18).
 *
 * Tek cümle hep aynı kalınca göz alışıp okumadan geçiyor; sekiz cümle günden
 * güne dönüşüyor. Gün içinde sabit: açtıkça değişen yazı titrek duruyor.
 * Kart dar (tavşan sağ altta), cümleler kısa tutulur.
 */
export const BOS_GUN_CUMLELERI = [
  'Bugün henüz soru girmedin.',
  'Bugünün ilk sorusu seni bekliyor.',
  'Sayaç bugün sıfırda, ilkini sen başlat.',
  'Hadi, bugün tek bir soruyla başla.',
  'Bugün daha hiç soru çözmedin.',
  'İlk soruyu gir, halka dolmaya başlasın.',
  'Bugünün defteri boş, ilk satır senin.',
  'Küçük bir başlangıç yeter: bir soru.',
] as const

/** Bugün soru girilmediyse günün cümlesi, girildiyse null. */
export function bosGunCumlesi(bugun: string, bugunkuToplam: number): string | null {
  if (bugunkuToplam > 0) return null
  const gun = Math.round(tariheCevir(bugun).getTime() / 86_400_000)
  return BOS_GUN_CUMLELERI[((gun % BOS_GUN_CUMLELERI.length) + BOS_GUN_CUMLELERI.length) % BOS_GUN_CUMLELERI.length]
}
