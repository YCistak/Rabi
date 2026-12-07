import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'
import {
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  revokeAccessToken,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { BulutHatasi, basarisiz, tamam, tamamBos, type Sonuc } from '../hata'
import type { KimlikSaglayici, Kullanici, Saglayici } from '../arayuzler/kimlik'
import { kimlikAl } from './baslat'
import { firebaseHatasiniEsle } from './hata-esle'

/** Firebase `providerId` → bizim sağlayıcı adımız. */
function saglayiciBul(u: User): Saglayici {
  const kimlikler = u.providerData.map((p) => p.providerId)
  if (kimlikler.includes('google.com')) return 'google'
  if (kimlikler.includes('apple.com')) return 'apple'
  return 'eposta'
}

function kullaniciyaCevir(u: User | null): Kullanici | null {
  if (!u) return null
  return { uid: u.uid, saglayici: saglayiciBul(u), eposta: u.email ?? undefined }
}

/** Her işlem aynı kalıpla biter: istisna → `BulutHatasi` → `Sonuc`. */
async function sarmala<T>(is: () => Promise<T>): Promise<Sonuc<T>> {
  try {
    return tamam(await is())
  } catch (hata) {
    return { tamam: false, hata: firebaseHatasiniEsle(hata) }
  }
}

class FirebaseKimlik implements KimlikSaglayici {
  /**
   * Son Apple girişinden gelen OAuth erişim belirteci; `revokeAccessToken`
   * için gerekir. Yalnız bellekte, hiçbir yere yazılmaz.
   * TODO(doğrulanmadı): yerli Apple akışı `credential.accessToken` döndürmeyebilir
   * (yalnız `authorizationCode`/`idToken`). Gerçek iPhone'da Faz 0 spike'ı; boşsa
   * `hesabiSil` Apple hesabını SİLMEZ (plan §6.1).
   */
  private appleErisimBelirteci: string | null = null

  mevcut(): Kullanici | null {
    return kullaniciyaCevir(kimlikAl().currentUser)
  }

  dinle(fn: (k: Kullanici | null) => void): () => void {
    return onAuthStateChanged(kimlikAl(), (u) => fn(kullaniciyaCevir(u)))
  }

  async girisYap(s: 'google' | 'apple'): Promise<Sonuc<Kullanici>> {
    if (!Capacitor.isNativePlatform()) {
      // Popup/redirect çözücüsü bilerek yok (baslat.ts); web'de yalnız e-posta.
      return basarisiz('gecersiz', 'Google ve Apple girişi yalnızca telefon uygulamasında çalışır.')
    }
    if (s === 'apple' && Capacitor.getPlatform() !== 'ios') {
      return basarisiz('gecersiz', 'Apple ile giriş yalnızca iPhone ve iPad’de var.')
    }
    return sarmala(async () => {
      // `skipNativeAuth`: yerli SDK yalnız kimlik bilgisini alır, oturumu JS SDK tutar.
      const sonuc =
        s === 'google'
          ? await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })
          : await FirebaseAuthentication.signInWithApple({ skipNativeAuth: true })
      const c = sonuc.credential
      if (!c?.idToken) throw new BulutHatasi('bilinmeyen', 'Sağlayıcıdan kimlik bilgisi alınamadı.')

      const kimlikBilgisi =
        s === 'google'
          ? GoogleAuthProvider.credential(c.idToken, c.accessToken)
          : new OAuthProvider('apple.com').credential({ idToken: c.idToken, rawNonce: c.nonce })
      const girdi = await signInWithCredential(kimlikAl(), kimlikBilgisi)
      this.appleErisimBelirteci = s === 'apple' ? (c.accessToken ?? null) : null
      return kullaniciyaCevir(girdi.user) as Kullanici
    })
  }

  epostaIleKayit(eposta: string, parola: string): Promise<Sonuc<Kullanici>> {
    return sarmala(async () => {
      const g = await createUserWithEmailAndPassword(kimlikAl(), eposta.trim(), parola)
      return kullaniciyaCevir(g.user) as Kullanici
    })
  }

  epostaIleGiris(eposta: string, parola: string): Promise<Sonuc<Kullanici>> {
    return sarmala(async () => {
      const g = await signInWithEmailAndPassword(kimlikAl(), eposta.trim(), parola)
      return kullaniciyaCevir(g.user) as Kullanici
    })
  }

  async dogrulamaGonder(): Promise<Sonuc<void>> {
    const u = kimlikAl().currentUser
    if (!u) return basarisiz('yetki', 'Önce giriş yapmalısın.')
    return sarmala(() => sendEmailVerification(u))
  }

  async dogrulamayiYenile(): Promise<Sonuc<boolean>> {
    const u = kimlikAl().currentUser
    if (!u) return basarisiz('yetki', 'Önce giriş yapmalısın.')
    return sarmala(async () => {
      await u.reload()
      return u.emailVerified
    })
  }

  sifreSifirla(eposta: string): Promise<Sonuc<void>> {
    return sarmala(() => sendPasswordResetEmail(kimlikAl(), eposta.trim()))
  }

  epostaDogrulandiMi(): boolean {
    return kimlikAl().currentUser?.emailVerified ?? false
  }

  async cikisYap(): Promise<Sonuc<void>> {
    const sonuc = await sarmala(() => signOut(kimlikAl()))
    this.appleErisimBelirteci = null
    if (sonuc.tamam && Capacitor.isNativePlatform()) {
      // Yerli Google/Apple oturumu da kapansın; başarısızlığı çıkışı bozmaz.
      await FirebaseAuthentication.signOut().catch(() => undefined)
    }
    return sonuc
  }

  /**
   * Hesap silme iskeleti (plan §6.1). Sıra: taze giriş → (Apple ise token
   * iptali) → `deleteUser`. İptal başarısızsa hesap SİLİNMEZ.
   *
   * TODO(Faz 1+): Firestore'daki kullanıcı belgelerinin toplu silinmesi
   * `deleteUser`'dan ÖNCE buraya eklenecek; şu an bulutta veri yok.
   * TODO(doğrulanmadı): `revokeAccessToken` için Firebase konsolunda Apple
   * sağlayıcısına Services ID + Team ID + Key ID + `.p8` girilmiş olmalı;
   * yerli akıştan erişim belirteci alınamazsa web akışı gerekir (spike).
   */
  async hesabiSil(yenidenGiris: () => Promise<void>): Promise<Sonuc<void>> {
    const onceki = kimlikAl().currentUser
    if (!onceki) return basarisiz('yetki', 'Önce giriş yapmalısın.')
    try {
      await yenidenGiris()
    } catch (hata) {
      return { tamam: false, hata: firebaseHatasiniEsle(hata) }
    }
    const u = kimlikAl().currentUser
    // Yeniden giriş başka hesaba geçtiyse yanlış hesap silinmesin.
    if (!u || u.uid !== onceki.uid) return basarisiz('yetki', 'Yeniden giriş aynı hesapla yapılmadı.')

    return sarmala(async () => {
      if (saglayiciBul(u) === 'apple') {
        if (!this.appleErisimBelirteci) {
          throw new BulutHatasi(
            'gecersiz',
            'Apple hesabı şu an uygulamadan silinemiyor. Hesabını silmek için bizimle iletişime geç.',
          )
        }
        await revokeAccessToken(kimlikAl(), this.appleErisimBelirteci)
      }
      await deleteUser(u)
      this.appleErisimBelirteci = null
    }).then((s) => (s.tamam ? tamamBos() : s))
  }
}

export function firebaseKimlikOlustur(): KimlikSaglayici {
  return new FirebaseKimlik()
}
