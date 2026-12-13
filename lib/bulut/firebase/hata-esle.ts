import { BulutHatasi, type BulutHataKodu } from '../hata'

/**
 * `FirebaseError.code` / eklenti hata kodlarını `BulutHataKodu`na çevirir.
 *
 * Mesajlar kullanıcıya gösterilebilir Türkçe metindir. Özgün hata `neden`de
 * durur ama günlüğe yazılmaz (içinde e-posta olabilir). E-posta numaralandırma
 * sızmasın diye "kullanıcı yok" ve "parola yanlış" aynı mesajı alır.
 */
const TABLO: Array<{ ara: RegExp; kod: BulutHataKodu; mesaj: string }> = [
  { ara: /network-request-failed|unavailable/, kod: 'cevrimdisi', mesaj: 'Bağlantı yok. İnternetini kontrol edip tekrar dene.' },
  { ara: /too-many-requests|quota-exceeded|resource-exhausted/, kod: 'kota', mesaj: 'Çok fazla deneme yapıldı ya da günlük sınır doldu. Biraz sonra tekrar dene.' },
  { ara: /user-cancelled|popup-closed-by-user|cancelled-popup-request|cancell?ed|12501|authorizationerror error 1001/, kod: 'iptal', mesaj: 'Giriş iptal edildi.' },
  { ara: /requires-recent-login/, kod: 'yenidenGirisGerek', mesaj: 'Bu işlem için yeniden giriş yapman gerekiyor.' },
  { ara: /email-already-in-use|account-exists-with-different-credential|credential-already-in-use/, kod: 'cakisma', mesaj: 'Bu e-posta ile zaten bir hesap var. Hesabı oluştururken kullandığın yöntemle gir.' },
  { ara: /weak-password/, kod: 'gecersiz', mesaj: 'Parola çok zayıf. En az 8 karakter olsun; harf ve rakam karıştır.' },
  { ara: /invalid-email|missing-email|missing-password|invalid-credential-format/, kod: 'gecersiz', mesaj: 'E-posta ya da parola geçersiz. Parola en az 8 karakter olmalı.' },
  { ara: /invalid-credential|wrong-password|user-not-found|invalid-login-credentials/, kod: 'yetki', mesaj: 'E-posta ya da parola yanlış.' },
  { ara: /user-disabled|permission-denied|operation-not-allowed|unauthorized-domain/, kod: 'yetki', mesaj: 'Bu giriş yöntemi şu an kullanılamıyor.' },
]

export function firebaseHatasiniEsle(hata: unknown): BulutHatasi {
  if (hata instanceof BulutHatasi) return hata
  const kod = hataKodu(hata)
  for (const satir of TABLO) {
    if (satir.ara.test(kod)) return new BulutHatasi(satir.kod, satir.mesaj, hata)
  }
  return new BulutHatasi('bilinmeyen', 'Bir şeyler ters gitti. Tekrar dene.', hata)
}

/** Firebase `code`, eklenti `code`/`message`; hepsi küçük harfe çevrilip tek dizgide aranır. */
function hataKodu(hata: unknown): string {
  if (typeof hata !== 'object' || hata === null) return String(hata ?? '').toLowerCase()
  const o = hata as { code?: unknown; message?: unknown }
  return `${String(o.code ?? '')} ${String(o.message ?? '')}`.toLowerCase()
}
