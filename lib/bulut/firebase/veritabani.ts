import { getDatabase, goOffline, type Database } from 'firebase/database'
import { uygulamaAl, yapilandirma } from './baslat'

/**
 * Realtime Database örneği (yalnız Çalışma Odası). `baslat.ts`ten ayrı dosya:
 * `firebase/database` yalnız oda adapter'ının parçasına girsin, kimlik/yedek
 * parçasını şişirmesin.
 *
 * Adres: konsolda RTDB oluşturulurken verilen adres (bölgeye göre değişir).
 * `NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI` varsa o, yoksa europe-west1
 * (Belçika) varsayılanı: gerçek projenin RTDB'si bu bölgede
 * (`https://rabi-fbd8e-default-rtdb.europe-west1.firebasedatabase.app`).
 * ABD biçimi (`<proje>-default-rtdb.firebaseio.com`) bu projede çalışmaz.
 */
export function veritabaniAdresi(): string {
  const proje = yapilandirma().projectId
  return process.env.NEXT_PUBLIC_FIREBASE_VERITABANI_ADRESI?.trim() || `https://${proje}-default-rtdb.europe-west1.firebasedatabase.app`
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
