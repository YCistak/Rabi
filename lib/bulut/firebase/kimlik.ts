import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'
import {
  GoogleAuthProvider,
  OAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { BulutHatasi, basarisiz, tamam, tamamBos, type Sonuc } from '../hata'
import type { EpostaDevamSonucu, KimlikSaglayici, Kullanici, Saglayici } from '../arayuzler/kimlik'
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
  const olusturma = Date.parse(u.metadata?.creationTime ?? '')
  return {
    uid: u.uid,
    saglayici: saglayiciBul(u),
    eposta: u.email ?? undefined,
    ...(Number.isFinite(olusturma) ? { olusturma } : {}),
  }
}

const YANLIS_SIFRE = 'Şifre yanlış. Hesabı Google veya Apple ile açtıysan o düğmeyle gir.'

/** Firebase hata kodu + mesajı, küçük harfle (eşleme için). */
function hataMetni(hata: unknown): string {
  const o = (typeof hata === 'object' && hata !== null ? hata : {}) as { code?: unknown; message?: unknown }
  return `${String(o.code ?? '')} ${String(o.message ?? '')}`.toLowerCase()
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
   * Son Apple girişinden gelen tek kullanımlık `authorizationCode`; Apple token
   * iptali (`revokeAccessToken`) için gerekir. Yalnız bellekte, hiçbir yere yazılmaz.
   */
  private appleYetkiKodu: string | null = null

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
      this.appleYetkiKodu = s === 'apple' ? (sonuc.credential?.authorizationCode ?? null) : null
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

  epostaIleDevam(eposta: string, parola: string): Promise<Sonuc<EpostaDevamSonucu>> {
    return sarmala(async () => {
      const e = eposta.trim()
      const auth = kimlikAl()
      try {
        const g = await signInWithEmailAndPassword(auth, e, parola)
        return { kullanici: kullaniciyaCevir(g.user) as Kullanici, yeniHesap: false }
      } catch (ilk) {
        const kod = hataMetni(ilk)
        if (/wrong-password/.test(kod)) throw new BulutHatasi('yetki', YANLIS_SIFRE, ilk)
        // Numaralandırma koruması açıkken "hesap yok" ile "parola yanlış" aynı kodu verir.
        if (!/invalid-credential|user-not-found|invalid-login-credentials/.test(kod)) throw ilk
      }
      try {
        const g = await createUserWithEmailAndPassword(auth, e, parola)
        return { kullanici: kullaniciyaCevir(g.user) as Kullanici, yeniHesap: true }
      } catch (ikinci) {
        // Hesap zaten var: demek ki ilk denemedeki hata yanlış paroladan.
        if (/email-already-in-use/.test(hataMetni(ikinci))) throw new BulutHatasi('yetki', YANLIS_SIFRE, ikinci)
        throw ikinci
      }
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
      // Kurallar `email_verified` iddiasını kimlik jetonundan okur; jeton tazelenmezse
      // doğrulama sonrası da ~1 saat reddedilir.
      await u.getIdToken(true)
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
    this.appleYetkiKodu = null
    if (sonuc.tamam && Capacitor.isNativePlatform()) {
      // Yerli Google/Apple oturumu da kapansın; başarısızlığı çıkışı bozmaz.
      await FirebaseAuthentication.signOut().catch(() => undefined)
    }
    return sonuc
  }

  /**
   * Hesap silme (plan §6.1), sunucusuz. Sıra: taze giriş → (Apple ise
   * `authorizationCode` ile token iptali) → `deleteUser`. İptal başarısızsa
   * ya da kod yoksa hesap SİLİNMEZ.
   *
   * `yenidenGiris` aynı adapter'ın `girisYap('apple')` çağrısını yapmalıdır;
   * Apple kodu o girişten alınır (eski kod önce silinir, bayat kod kullanılmaz).
   *
   * Bulut yedek belgeleri `onceSil` ile `deleteUser`'dan ÖNCE silinir (hesap
   * silinince Rules sahiplik denetimi artık geçmez).
   * TODO(doğrulanmadı): gerçek iPhone'da `revokeAccessToken` için Firebase
   * konsolunda Apple sağlayıcısı (Services ID/Team ID/Key ID/.p8) tanımlı olmalı.
   */
  async hesabiSil(yenidenGiris: () => Promise<void>, onceSil?: () => Promise<Sonuc<void>>): Promise<Sonuc<void>> {
    const onceki = kimlikAl().currentUser
    if (!onceki) return basarisiz('yetki', 'Önce giriş yapmalısın.')
    this.appleYetkiKodu = null
    try {
      await yenidenGiris()
    } catch (hata) {
      return { tamam: false, hata: firebaseHatasiniEsle(hata) }
    }
    const u = kimlikAl().currentUser
    // Yeniden giriş başka hesaba geçtiyse yanlış hesap silinmesin.
    if (!u || u.uid !== onceki.uid) return basarisiz('yetki', 'Yeniden giriş aynı hesapla yapılmadı.')

    const sonuc = await sarmala(async () => {
      if (saglayiciBul(u) === 'apple') {
        const kod = this.appleYetkiKodu
        if (!kod) {
          throw new BulutHatasi(
            'gecersiz',
            'Apple doğrulama kodu alınamadı. Lütfen Apple ile yeniden giriş yapıp tekrar dene.',
          )
        }
        // Yerli taraf `auth.revokeToken(withAuthorizationCode:)` çağırır.
        await FirebaseAuthentication.revokeAccessToken({ token: kod })
      }
      if (onceSil) {
        const temizlik = await onceSil()
        if (!temizlik.tamam) throw temizlik.hata
      }
      await deleteUser(u)
    })
    this.appleYetkiKodu = null
    if (!sonuc.tamam) return sonuc
    if (Capacitor.isNativePlatform()) {
      // Yerli oturum kalıntısı temizlensin; başarısızlığı silmeyi bozmaz.
      await FirebaseAuthentication.signOut().catch(() => undefined)
    }
    return tamamBos()
  }
}

export function firebaseKimlikOlustur(): KimlikSaglayici {
  return new FirebaseKimlik()
}
