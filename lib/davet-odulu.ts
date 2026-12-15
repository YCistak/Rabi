import type { RozetKademesi } from './rozetler'
import type { ProfilResmi } from './profil-resmi'

/**
 * Davet ödülü — TEK yapılandırma. Ödül değişecekse (eşikler, kademe, hangi
 * profil resmi, metinler) yalnız bu dosya değişir; rozet listesi, profil resmi
 * seçicisi ve davet sayımı buradan okur.
 *
 * ## Davet nasıl sayılır (Spark: sunucu yok, link yok)
 *
 * Yeni hesap, profilini açtıktan sonraki `pencereGun` gün içinde birinin
 * arkadaşlık koduyla istek gönderirse kendi profiline bir kez yazılabilen
 * `davet_eden` alanını yazar (istekle aynı yazımda). Kod sahibi isteği kabul
 * ederse kendi arkadaş listesindeki o kişinin kaydına `davet: true` koyar.
 * Kural (`firestore.rules`) bu işareti yalnız karşı tarafın profilindeki
 * `davet_eden` kod sahibiyse kabul eder. Sayaç yok: davet sayısı, davet edenin
 * kendi cihazında `davet: true` olan arkadaş kayıtlarının sayısıdır.
 *
 * Kazanılan rozet kalıcıdır (bkz. `lib/rozetler.ts`): arkadaşlık sonradan
 * biterse sayı düşer ama rozet ve açılan profil resmi geri alınmaz.
 */

export type DavetKademesi = {
  /** Rozet kimliği; bir kez yayımlandı mı değişmez (kazanılanlar bu kimlikle saklanır). */
  id: string
  /** Kaç kabul edilmiş davet. */
  esik: number
  kademe: RozetKademesi
  ikon: string
  ad: string
  aciklama: string
}

export const DAVET_ODULU = {
  /** Davet edilen hesabın `davet_eden` yazabileceği süre (gün). Kural da aynı sayıyı taşır. */
  pencereGun: 7,
  kademeler: [
    { id: 'davetci-1', esik: 1, kademe: 'gumus', ikon: '💌', ad: 'Davetçi', aciklama: 'Davet ettiğin bir arkadaşın Rabi’ye katıldı' },
    { id: 'davetci-3', esik: 3, kademe: 'altin', ikon: '📣', ad: 'Üç davet', aciklama: 'Davet ettiğin üç arkadaşın Rabi’ye katıldı' },
    { id: 'davetci-5', esik: 5, kademe: 'efsane', ikon: '🎉', ad: 'Beş davet', aciklama: 'Davet ettiğin beş arkadaşın Rabi’ye katıldı' },
  ] satisfies readonly DavetKademesi[],
  /** Yalnız davetle açılan profil resmi. */
  profilResmi: 'rabi-13' satisfies ProfilResmi,
  /** Profil resmini açan rozet (kademelerden biri). */
  resmiAcanRozet: 'davetci-1',
  metinler: {
    /** Profil resmi seçicide kilitli resmin altında. */
    kilitli: 'Bir arkadaşını davet edince açılır',
    /** Kilitli resmin erişilebilirlik etiketi eki. */
    kilitliEtiket: 'kilitli, bir arkadaşını davet edince açılır',
  },
} as const

/** Kazanılmış rozetler arasında profil resmini açan var mı (açıldıysa kalıcı). */
export function davetResmiAcikMi(kazanilanRozetIdleri: Iterable<string>): boolean {
  for (const id of kazanilanRozetIdleri) if (id === DAVET_ODULU.resmiAcanRozet) return true
  return false
}

/** Bu resim davetle mi açılıyor (seçicide kilit gösterilir). */
export function davetResmiMi(kimlik: string): boolean {
  return kimlik === DAVET_ODULU.profilResmi
}

/**
 * Hesap davet edilmiş sayılabilir mi: profil açılışından bu yana `pencereGun`
 * gün geçmemiş. `olusturmaMs` yoksa (eski profil) hayır. Kural aynı şeyi
 * sunucu saatiyle denetler; bu yalnız boşuna yazım denemesin diye.
 */
export function davetPenceresiAcikMi(olusturmaMs: number | null | undefined, simdiMs: number): boolean {
  return typeof olusturmaMs === 'number' && olusturmaMs > 0 && simdiMs < olusturmaMs + DAVET_ODULU.pencereGun * 86_400_000
}
