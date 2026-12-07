import type { BulutDepo } from './arayuzler/depo'
import type { KimlikSaglayici } from './arayuzler/kimlik'
import { RIZA_SURUMU } from './riza'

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
  // Koşul derleme anında sabite dönsün diye bayrak ifadesi burada satır içi
  // yazılı (işlev çağrısı katlanmaz); kapalıyken `import()` çıktıya girmez.
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return Promise.resolve(null)
  kimlikSozu ??= import('./firebase/kimlik').then((m) => m.firebaseKimlikOlustur())
  return kimlikSozu
}

/**
 * Bir hesabın bulut yedek deposu. Yalnız giriş + rıza sonrasında çağrılır
 * (çağıran denetler; Rules ayrıca sahiplik ve rıza alanını ister).
 */
export function bulutDepoAl(uid: string): Promise<BulutDepo | null> {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return Promise.resolve(null)
  return import('./firebase/depo').then((m) => m.firebaseDepoOlustur(uid, RIZA_SURUMU))
}
