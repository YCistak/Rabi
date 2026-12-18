import { Timestamp, collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import type { GelenIstek } from '../arayuzler/arkadas'
import { DINLENEN_ISTEK_SINIRI } from '../arkadas/istek-bildirimi'
import { GELEN_KOLEKSIYONU, ISTEKLER_KOLEKSIYONU } from '../sozlesme/arkadas-yollar'
import { firestoreAl } from './baslat'

/**
 * Gelen arkadaşlık isteklerini canlı dinler, en yenisi başta.
 *
 * Maliyet `oda-davet.ts` ile aynı düzen: abonelik başına bekleyen istek kadar
 * (en çok sınır kadar, boşsa 1) okuma, sonra yalnız yeni istek başına 1.
 */
export function firebaseIstekleriDinle(uid: string, fn: (istekler: GelenIstek[] | null) => void): () => void {
  return onSnapshot(
    query(collection(firestoreAl(), ISTEKLER_KOLEKSIYONU, uid, GELEN_KOLEKSIYONU), orderBy('olusturma', 'desc'), limit(DINLENEN_ISTEK_SINIRI)),
    (s) => {
      const liste: GelenIstek[] = []
      for (const d of s.docs) {
        const v = d.data()
        if (typeof v.gonderen_adi !== 'string' || v.gonderen_adi === '' || !(v.olusturma instanceof Timestamp)) continue
        liste.push({ uid: d.id, kullaniciAdi: v.gonderen_adi, zaman: v.olusturma.toMillis(), ...(v.davet === true ? { davet: true } : {}) })
      }
      fn(liste)
    },
    // Yetki ya da ağ hatası: kart yalnız inmez; Arkadaşlar kendi okumasıyla sürer.
    () => fn(null),
  )
}
