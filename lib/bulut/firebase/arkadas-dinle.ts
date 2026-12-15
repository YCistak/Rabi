import { collection, doc, onSnapshot } from 'firebase/firestore'
import type { ArkadasKaydi, HaftalikOzet } from '../arayuzler/arkadas'
import { ARKADASLAR_KOLEKSIYONU, HAFTALAR_KOLEKSIYONU, LISTE_KOLEKSIYONU, OZETLER_KOLEKSIYONU } from '../sozlesme/arkadas-yollar'
import { belgedenOzetTam, ms } from './arkadas'
import { firestoreAl } from './baslat'

/**
 * Arkadaş listesi ve haftalık özetlerin anlık dinleyicileri (yalnız
 * Arkadaşlar/Sayfam açıkken, `useArkadas`).
 *
 * Maliyet (Spark: günde 50 bin okuma): abonelik başına belge sayısı kadar
 * okuma (boşsa 1), sonra yalnız değişen belge başına 1. Önceki tek seferlik
 * okumayla aynı başlangıç bedeli; fark, değişiklik elle yenilemeden düşer.
 * Aynı sorguyu iki ekran dinlerse SDK tek hedef açar (okuma bir kez).
 */

/** Kendi arkadaş listem (kabul, çıkarma, engelleme anında düşer). `null`: dinlenemedi. */
export function firebaseArkadaslariDinle(uid: string, fn: (liste: ArkadasKaydi[] | null) => void): () => void {
  return onSnapshot(
    collection(firestoreAl(), ARKADASLAR_KOLEKSIYONU, uid, LISTE_KOLEKSIYONU),
    (s) =>
      fn(
        s.docs
          .map((d) => ({ uid: d.id, kullaniciAdi: String(d.data().ad ?? ''), zaman: ms(d.data().olusturma) }))
          .sort((a, b) => a.kullaniciAdi.localeCompare(b.kullaniciAdi, 'tr')),
      ),
    () => fn(null),
  )
}

/**
 * Verilen uid'lerin o haftaki özetleri, belge belge. `null`: belge yok ya da
 * okuma izni kalktı (arkadaşlık bitti, engellendim); o dinleyici kapanır.
 */
export function firebaseOzetleriDinle(haftaKodu: string, uidler: readonly string[], fn: (uid: string, ozet: HaftalikOzet | null) => void): () => void {
  const birak = uidler.map((u) =>
    onSnapshot(
      doc(firestoreAl(), OZETLER_KOLEKSIYONU, u, HAFTALAR_KOLEKSIYONU, haftaKodu),
      (s) => fn(u, s.exists() ? belgedenOzetTam(u, haftaKodu, s.data()) : null),
      () => fn(u, null),
    ),
  )
  return () => birak.forEach((b) => b())
}
