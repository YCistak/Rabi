import { getDatabase, goOffline, type Database } from 'firebase/database'
import { PROJE_KIMLIGI } from '../../veri/firestore-adresi'
import { uygulamaAl, yapilandirma } from './baslat'

/**
 * Realtime Database örneği (yalnız Çalışma Odası). `baslat.ts`ten ayrı dosya:
 * `firebase/database` yalnız oda adapter'ının parçasına girsin, kimlik/yedek
 * parçasını şişirmesin.
 *
 * Adres: konsolda RTDB oluşturulurken verilen adres (bölgeye göre değişir).
 * `NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI` varsa o, yoksa ABD varsayılanı.
 * Doğrulanmadı: gerçek projede RTDB henüz oluşturulmadı (açık iş).
 */
export function veritabaniAdresi(): string {
  const proje = yapilandirma().projectId || PROJE_KIMLIGI
  return process.env.NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI || `https://${proje}-default-rtdb.firebaseio.com`
}

let ornek: Database | null = null

/**
 * SDK örnek oluşturulunca kendiliğinden bağlanır; 100 eşzamanlı bağlantı
 * sınırı (Spark) yüzünden hemen `goOffline` yapılır. Bağlantıyı yalnız oda
 * servisinin `baglan()`ı açar, `kapat()` kapatır.
 */
export function veritabaniAl(): Database {
  if (!ornek) {
    ornek = getDatabase(uygulamaAl(), veritabaniAdresi())
    goOffline(ornek)
  }
  return ornek
}
