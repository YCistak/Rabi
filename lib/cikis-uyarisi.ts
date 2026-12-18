/*
  "Çıkmak için tekrar bas" kararı (Android geri tuşu).

  Geri gidecek yer kalmayınca tuş uygulamayı hemen kapatmıyor: ilk basışta kısa bir
  uyarı çıkıyor, `PENCERE_MS` içinde ikinci basış çıkıyor. Saf; saat dışarıdan geliyor.
*/

/** İkinci basışın geçerli olduğu süre. Uyarının ekranda kaldığı süre de bu. */
export const CIKIS_PENCERESI_MS = 2000

export type CikisKarari = 'uyar' | 'cik'

/** `sonUyari`: önceki uyarının zamanı (yoksa `null`). */
export function cikisKarari(simdi: number, sonUyari: number | null): CikisKarari {
  if (sonUyari !== null && simdi >= sonUyari && simdi - sonUyari < CIKIS_PENCERESI_MS) return 'cik'
  return 'uyar'
}
