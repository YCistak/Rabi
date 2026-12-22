import type { RozetKademesi } from './rozetler'
import type { ProfilResmi } from './profil-resmi'

/**
 * Davet ödülü — TEK yapılandırma. Ödül değişecekse (eşikler, kademe, hangi
 * profil resmi, metinler) yalnız bu dosya değişir; rozet listesi ve profil
 * resmi seçicisi buradan okur.
 *
 * ## Davet nasıl sayılır
 *
 * Kullanıcı kendi davet linkini paylaşır (`lib/davet-linki.ts`). Linki açan her
 * tarayıcı bir kez sayılır (`sunucu/davet-sitesi`); kurulum, hesap ya da
 * arkadaşlık aranmaz. Bu yüzden metinler "linkini açtı" der, "katıldı" demez.
 * Kolay şişirilebildiği bilinerek seçildi, profil resmi bu yüzden 15 kişide
 * (kullanıcı kararı, 2026-12-18).
 *
 * Kazanılan rozet kalıcıdır (bkz. `lib/rozetler.ts`).
 */

export type DavetKademesi = {
  /** Rozet kimliği; bir kez yayımlandı mı değişmez (kazanılanlar bu kimlikle saklanır). */
  id: string
  /** Linki açan kişi (tarayıcı) sayısı. */
  esik: number
  kademe: RozetKademesi
  ikon: string
  ad: string
  aciklama: string
}

export const DAVET_ODULU = {
  kademeler: [
    { id: 'davet-linki-5', esik: 5, kademe: 'gumus', ikon: '🔗', ad: 'Davetçi', aciklama: 'Davet linkini 5 kişi açtı' },
    { id: 'davet-linki-10', esik: 10, kademe: 'altin', ikon: '📨', ad: 'On davet', aciklama: 'Davet linkini 10 kişi açtı' },
    { id: 'davet-linki-15', esik: 15, kademe: 'efsane', ikon: '🎊', ad: 'On beş davet', aciklama: 'Davet linkini 15 kişi açtı' },
  ] satisfies readonly DavetKademesi[],
  /**
   * Arkadaş koduyla sayılan ilk düzenin rozetleri. Yeniden kazanılamaz ama
   * kazanmış olanda durur; kimlikler başka bir anlamla kullanılmaz.
   */
  eskiKademeler: [
    { id: 'davetci-1', esik: 1, kademe: 'gumus', ikon: '💌', ad: 'İlk davet', aciklama: 'Davet ettiğin bir arkadaşın Rabi’ye katıldı' },
    { id: 'davetci-3', esik: 3, kademe: 'altin', ikon: '📣', ad: 'Üç davet', aciklama: 'Davet ettiğin üç arkadaşın Rabi’ye katıldı' },
    { id: 'davetci-5', esik: 5, kademe: 'efsane', ikon: '🎉', ad: 'Beş davet', aciklama: 'Davet ettiğin beş arkadaşın Rabi’ye katıldı' },
  ] satisfies readonly DavetKademesi[],
  /** Yalnız davetle açılan profil resmi. */
  profilResmi: 'rabi-13' satisfies ProfilResmi,
  /** Resmi açan rozetler; eski düzende ilk rozetle açılmıştı, o hak geri alınmaz. */
  resmiAcanRozetler: ['davet-linki-15', 'davetci-1'] as readonly string[],
  metinler: {
    /** Profil resmi seçicide kilitli resmin altında. */
    kilitli: 'Davet linkini 15 kişi açınca açılır',
    /** Kilitli resmin erişilebilirlik etiketi eki. */
    kilitliEtiket: 'kilitli, davet linkini 15 kişi açınca açılır',
  },
} as const

/** Kazanılmış rozetler arasında profil resmini açan var mı (açıldıysa kalıcı). */
export function davetResmiAcikMi(kazanilanRozetIdleri: Iterable<string>): boolean {
  for (const id of kazanilanRozetIdleri) if (DAVET_ODULU.resmiAcanRozetler.includes(id)) return true
  return false
}

/** Bu resim davetle mi açılıyor (seçicide kilit gösterilir). */
export function davetResmiMi(kimlik: string): boolean {
  return kimlik === DAVET_ODULU.profilResmi
}
