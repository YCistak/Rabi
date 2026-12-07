import { bulutAcikMi } from './bayrak'
import type { KimlikSaglayici } from './arayuzler/kimlik'

/**
 * "Hangi adapter?" sorusunun tek cevap yeri.
 *
 * Bayrak kapalıyken `null` döner ve **hiçbir şey yüklenmez**: Firebase
 * adapter'ı `import()` ile tembel yüklenir, `if` derleme anında `false`a
 * dönüştüğü için paket parçası çıktıya bile girmez. Yeni backend için yalnız
 * buradaki `import()` değişir.
 */
let kimlikSozu: Promise<KimlikSaglayici | null> | null = null

export function kimlikSaglayiciAl(): Promise<KimlikSaglayici | null> {
  if (!bulutAcikMi()) return Promise.resolve(null)
  kimlikSozu ??= import('./firebase/kimlik').then((m) => m.firebaseKimlikOlustur())
  return kimlikSozu
}
