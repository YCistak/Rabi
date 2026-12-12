/**
 * "Rabi'ye anlat" sohbetinin görünüm tercihi: arka plan, Rabi'nin balonu ve
 * öğrencinin balon rengi. Saf veri; çizim `components/sesli-giris.tsx` ve
 * `globals.css`teki `.sohbet-zemin-*` / `.rabi-balon-*` sınıflarında.
 *
 * Bu cihazdaki görünüm, veri değil: yedeğe girmez (`ANAHTARLAR.sohbetGorunumu`).
 * Gün batımı ve Gece zeminleri kullanıcı kaldırttı (2026-12-11); eski kayıttaki
 * bu değerler `sohbetGorunumunuCoz`da varsayılana düşer.
 */

export type SohbetZemini = 'sade' | 'bahce' | 'defter'
export type RabiBalonu = 'sade' | 'havuc' | 'yaprak' | 'not'
export type KullaniciBalonu = 'turuncu' | 'tugla' | 'mavi' | 'yesil'

export type SohbetGorunumu = {
  zemin: SohbetZemini
  rabiBalonu: RabiBalonu
  kullaniciBalonu: KullaniciBalonu
}

export const SOHBET_ZEMINLERI: readonly { id: SohbetZemini; ad: string }[] = [
  { id: 'sade', ad: 'Sade' },
  { id: 'bahce', ad: 'Havuç bahçesi' },
  { id: 'defter', ad: 'Kareli defter' },
]

export const RABI_BALONLARI: readonly { id: RabiBalonu; ad: string }[] = [
  { id: 'sade', ad: 'Sade' },
  { id: 'havuc', ad: 'Havuç' },
  { id: 'yaprak', ad: 'Yaprak' },
  { id: 'not', ad: 'Not kâğıdı' },
]

export const KULLANICI_BALONLARI: readonly { id: KullaniciBalonu; ad: string }[] = [
  { id: 'turuncu', ad: 'Turuncu' },
  { id: 'tugla', ad: 'Tuğla' },
  { id: 'mavi', ad: 'Mavi' },
  { id: 'yesil', ad: 'Yeşil' },
]

/** İlk açılışta bahçe + havuç: sohbet Rabi'nin kendi havasıyla açılsın. */
export const VARSAYILAN_SOHBET_GORUNUMU: SohbetGorunumu = {
  zemin: 'bahce',
  rabiBalonu: 'havuc',
  kullaniciBalonu: 'turuncu',
}

function secenekMi<T extends string>(liste: readonly { id: T }[], deger: unknown): deger is T {
  return typeof deger === 'string' && liste.some((s) => s.id === deger)
}

/** Depodan gelen her şeyi geçerli bir tercihe çevirir; bilinmeyen alan varsayılana düşer. */
export function sohbetGorunumunuCoz(ham: unknown): SohbetGorunumu {
  const nesne = ham && typeof ham === 'object' ? (ham as Record<string, unknown>) : {}
  return {
    zemin: secenekMi(SOHBET_ZEMINLERI, nesne.zemin)
      ? nesne.zemin
      : VARSAYILAN_SOHBET_GORUNUMU.zemin,
    rabiBalonu: secenekMi(RABI_BALONLARI, nesne.rabiBalonu)
      ? nesne.rabiBalonu
      : VARSAYILAN_SOHBET_GORUNUMU.rabiBalonu,
    kullaniciBalonu: secenekMi(KULLANICI_BALONLARI, nesne.kullaniciBalonu)
      ? nesne.kullaniciBalonu
      : VARSAYILAN_SOHBET_GORUNUMU.kullaniciBalonu,
  }
}
