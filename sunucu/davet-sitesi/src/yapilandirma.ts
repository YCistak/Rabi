import ham from '../yapilandirma.json'

/** Sitenin ve uygulamanın ortak ayarı; adres yalnız `yapilandirma.json`da durur. */
export type Yapilandirma = {
  /** Link sitesinin kökeni, sonunda `/` yok. */
  adres: string
  appStoreKimligi: string
  paket: string
  /** Apple Developer › Membership › Team ID (10 karakter). Yoksa `null`. */
  appleEkipKimligi: string | null
  /** Play Console › Uygulama imzalama SHA-256 değerleri (`AA:BB:…`). */
  androidImzalari: string[]
}

export const YAPILANDIRMA: Yapilandirma = ham

/**
 * Linkin uygulamayı açması için eksik kalan değerler. Yer tutucu yazılmaz:
 * yanlış bir değer "yapıldı" gibi görünür ama link sessizce tarayıcıda kalırdı.
 */
export function eksikler(y: Yapilandirma): string[] {
  const liste: string[] = []
  if (!y.appleEkipKimligi) liste.push('appleEkipKimligi boş: iPhone’da link uygulamayı açmaz, mağazaya gider.')
  else if (!/^[A-Z0-9]{10}$/.test(y.appleEkipKimligi)) liste.push('appleEkipKimligi 10 büyük harf/rakam olmalı.')
  if (y.androidImzalari.length === 0) liste.push('androidImzalari boş: Android’de link uygulamayı açmaz, mağazaya gider.')
  for (const i of y.androidImzalari) if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(i)) liste.push(`Geçersiz SHA-256: ${i}`)
  return liste
}
