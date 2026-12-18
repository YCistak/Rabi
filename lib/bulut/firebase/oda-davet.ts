import { Timestamp, collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import type { OdaDavetiKaydi } from '../arayuzler/oda'
import { ODA_DAVETLERI_KOLEKSIYONU, ODA_DAVET_LISTE } from '../sozlesme/oda-yollar'
import { firestoreAl } from './baslat'

/**
 * Gelen oda davetlerini canlı dinler. `oda.ts`ten ayrı dosya: dinleyici her
 * ekranda açık, Realtime Database parçasını yüklememeli ve oda bağlantısı
 * açmamalı (Spark: 100 eşzamanlı bağlantı).
 *
 * Maliyet: abonelik başına en çok 3 belge (boşsa 1 okuma), sonra yalnız yeni
 * davet başına 1 okuma.
 */
export function firebaseOdaDavetleriniDinle(uid: string, fn: (davetler: OdaDavetiKaydi[]) => void): () => void {
  return onSnapshot(
    query(collection(firestoreAl(), ODA_DAVETLERI_KOLEKSIYONU, uid, ODA_DAVET_LISTE), orderBy('zaman', 'desc'), limit(3)),
    (s) => {
      const liste: OdaDavetiKaydi[] = []
      for (const d of s.docs) {
        const v = d.data()
        if (typeof v.gonderen !== 'string' || typeof v.gonderen_ad !== 'string' || !(v.zaman instanceof Timestamp)) continue
        liste.push({ odaKodu: d.id, gonderen: v.gonderen, gonderenAd: v.gonderen_ad, zaman: v.zaman.toMillis() })
      }
      fn(liste)
    },
    // Yetki ya da ağ hatası: davet şeridi yalnız görünmez, kullanıcıya hata gösterilmez.
    () => fn([]),
  )
}
