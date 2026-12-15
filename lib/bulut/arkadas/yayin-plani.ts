import { ANAHTARLAR } from '../../depo'

/**
 * Arka plan özet yayınının zamanlama kararları (saf, sınanır). Bileşen:
 * `lib/bulut/arkadas-arka-plan.ts`.
 *
 * Eskiden yayın açılıştan 20 sn sonra, sonra 15 dk'da bir ve arka plana
 * geçerken yapılıyordu; arkadaş sayıyı 15-20 dk geç görüyordu (iOS'ta arka
 * plan zamanlayıcısı hiç çalışmadığı için daha da geç). Şimdi özete giren bir
 * yerel kayıt değişince kısa gecikmeyle yayın planlanır.
 */

/** Açılıştan sonraki ilk yayın (açılışı ağır yüklememek için kısa bekleme). */
export const ILK_GECIKME = 8_000
/**
 * Veri değişiminden sonra bekleme: art arda girilen sorular tek yazıma
 * toplansın (her değişimde yeniden kurulmaz, ilk değişimden sayılır).
 */
export const DEGISIM_GECIKMESI = 20_000
/** Yedek: olay kaçarsa (ör. başka sekme) yine de yayınlansın. */
export const YAYIN_ARALIGI = 10 * 60_000

/** Haftalık özete giren yerel anahtarlar (`yerel-veri.ts` ile aynı liste). */
export const OZET_ANAHTARLARI: ReadonlySet<string> = new Set([
  ANAHTARLAR.gunlukKayitlar,
  ANAHTARLAR.soruSayaci,
  ANAHTARLAR.oyunGecmisi,
  ANAHTARLAR.pomodoroGecmis,
  ANAHTARLAR.oyunlar,
  ANAHTARLAR.rozetler,
  ANAHTARLAR.ayarlar,
  ANAHTARLAR.denemeler,
  ANAHTARLAR.sablonlar,
])

export function ozeteGirerMi(anahtar: string): boolean {
  return OZET_ANAHTARLARI.has(anahtar)
}

/**
 * `bekliyor` dönen yayının yeniden denenmesi: kalan bekleme + küçük pay;
 * en az bir saniye.
 */
export function yenidenDenemeGecikmesi(kalanMs: number): number {
  return Math.max(1_000, kalanMs + 500)
}
