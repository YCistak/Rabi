/**
 * Pomodoro bitiş bildiriminin metinleri. Cümleleri kullanıcı seçti (2026-12-16).
 *
 * Web uyurken zili kuran yerli kod (`CanliSayacEklentisi.swift`,
 * `NotificationService.swift`, `OdaBildirimServisi.kt`) havuzu taşımaz, her
 * listenin **ilk** cümlesini yazar; ilk cümle değişirse üçü de değişir.
 */
type Metin = { baslik: string; metin: string }

export const SEANS_BITTI: readonly Metin[] = [
  { baslik: 'Seans bitti', metin: 'Kalk, biraz su iç.' },
  { baslik: 'Süre doldu', metin: 'Gözlerini dinlendir.' },
  { baslik: 'Bir tur tamam', metin: 'Hak ettin, mola ver.' },
  { baslik: 'Bir seans daha bitti', metin: 'Biraz kalk, gerin.' },
  { baslik: 'Seans bitti', metin: 'Başını kaldır, uzağa bak.' },
  { baslik: 'Tamamlandı', metin: 'Sonraki tura kadar dinlen.' },
  { baslik: 'Odak turu bitti', metin: 'Telefona değil, pencereye bak.' },
  { baslik: 'Güzel gitti', metin: 'Kısa bir mola, sonra devam.' },
  { baslik: 'Seans bitti', metin: 'Nefes al, omuzlarını gevşet.' },
]

export const MOLA_BITTI: readonly Metin[] = [
  { baslik: 'Mola bitti', metin: 'Hazırsan bir tur daha?' },
  { baslik: 'Masaya dönüş', metin: 'Kaldığın yerden devam.' },
  { baslik: 'Dinlendin mi?', metin: 'Yeni tur seni bekliyor.' },
  { baslik: 'Mola bitti', metin: 'Kalemi geri al.' },
  { baslik: 'Hadi bakalım', metin: 'Bir seans daha.' },
  { baslik: 'Mola tamam', metin: 'Şimdi tam odak.' },
  { baslik: 'Mola bitti', metin: 'Ufak bir tur daha atalım.' },
]

/** Bitiş anına göre seçilir: aynı tur yeniden planlanınca metin değişmez. */
export function pomodoroBildirimMetni(bitisZamani: number, mola: boolean): Metin {
  const havuz = mola ? MOLA_BITTI : SEANS_BITTI
  return havuz[Math.floor(bitisZamani / 1000) % havuz.length]
}
