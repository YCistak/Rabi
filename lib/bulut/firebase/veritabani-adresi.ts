import { PROJE_KIMLIGI } from '../../veri/firestore-adresi'
import { yapilandirma } from './baslat'

/**
 * Realtime Database adresi: konsolda RTDB oluşturulurken verilen adres
 * (bölgeye göre değişir). `NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI` varsa o,
 * yoksa ABD varsayılanı. Ayrı dosya: REST ile yazan yerler (cihaz jetonu)
 * `firebase/database` paketini yüklemesin.
 */
export function veritabaniAdresi(): string {
  const proje = yapilandirma().projectId || PROJE_KIMLIGI
  return process.env.NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI || `https://${proje}-default-rtdb.firebaseio.com`
}
