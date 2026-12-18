import { getDatabase, goOffline, type Database } from 'firebase/database'
import { uygulamaAl } from './baslat'
import { veritabaniAdresi } from './veritabani-adresi'

export { veritabaniAdresi }

/**
 * Realtime Database örneği (yalnız Çalışma Odası). `baslat.ts`ten ayrı dosya:
 * `firebase/database` yalnız oda adapter'ının parçasına girsin, kimlik/yedek
 * parçasını şişirmesin.
 * Adres: `veritabani-adresi.ts`.
 */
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
