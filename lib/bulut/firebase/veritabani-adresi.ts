import { yapilandirma } from './baslat'

/**
 * Realtime Database adresi: konsolda RTDB oluşturulurken verilen adres
 * (bölgeye göre değişir). `NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI` varsa o,
 * yoksa europe-west1 (Belçika) varsayılanı: gerçek projenin RTDB'si bu
 * bölgede (`https://rabi-fbd8e-default-rtdb.europe-west1.firebasedatabase.app`).
 * ABD biçimi (`<proje>-default-rtdb.firebaseio.com`) bu projede çalışmaz.
 * Ayrı dosya: REST ile yazan yerler (cihaz jetonu) `firebase/database`
 * paketini yüklemesin.
 */
export function veritabaniAdresi(): string {
  const proje = yapilandirma().projectId
  return process.env.NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI?.trim() || `https://${proje}-default-rtdb.europe-west1.firebasedatabase.app`
}
