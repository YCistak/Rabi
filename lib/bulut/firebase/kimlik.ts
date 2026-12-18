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
import type { HesapSilmeSonucu, KimlikSaglayici, Kullanici, Saglayici } from '../arayuzler/kimlik'
import { zamanAsimli } from '../zaman-asimi'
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
   * iptali ({@link appleTokeniniIptalEt}) için gerekir. Yalnız bellekte, hiçbir yere yazılmaz.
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
      // Apple'da şart (eklenti belgesi, firebase-js-sdk.md): kimlik bilgisi tek
      // kullanımlık, yerli SDK harcarsa JS girişi onu yeniden kullanamaz.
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
   * Hesap silme (plan §6.1), sunucusuz. Sıra: taze giriş → Apple token iptali →
   * çevrimiçi verileri silme (`onceSil`) → `deleteUser` → yerli `signOut`.
   *
   * Token iptali başarısız olursa, kod yoksa ya da {@link APPLE_IPTAL_ZAMAN_ASIMI_MS}
   * dolarsa silme DURMAZ; sonuçta `appleBaglantisiKaldirilamadi` true döner
   * (Apple TN3194: veriyi sil, kullanıcıyı Apple ayarlarına yönlendir).
   *
   * Apple kodu `yenidenGiris` içindeki `girisYap('apple')`ten alınır (eski kod önce
   * silinir, bayat kod kullanılmaz).
   *
   * Bulut belgeleri `onceSil` ile `deleteUser`'dan ÖNCE silinir (hesap silinince
   * Rules sahiplik denetimi artık geçmez).
   */
  async hesabiSil(
    yenidenGiris: () => Promise<void>,
    onceSil?: () => Promise<Sonuc<void>>,
  ): Promise<Sonuc<HesapSilmeSonucu>> {
    const onceki = kimlikAl().currentUser
    if (!onceki) return basarisiz('yetki', 'Önce giriş yapmalısın.')
    this.appleYetkiKodu = null
    try {
      await yenidenGiris()
    } catch (hata) {
      await this.yerliOturumuKapat()
      return { tamam: false, hata: firebaseHatasiniEsle(hata) }
    }
    const u = kimlikAl().currentUser
    // Yeniden giriş başka hesaba geçtiyse yanlış hesap silinmesin.
    if (!u || u.uid !== onceki.uid) {
      await this.yerliOturumuKapat()
      return basarisiz('yetki', 'Yeniden giriş aynı hesapla yapılmadı.')
    }

    let appleBaglantisiKaldirilamadi = false
    const sonuc = await sarmala(async () => {
      if (saglayiciBul(u) === 'apple') {
        const kod = this.appleYetkiKodu
        if (!kod) {
          appleBaglantisiKaldirilamadi = true
        } else {
          try {
            await appleTokeniniIptalEt(u, kod)
          } catch {
            appleBaglantisiKaldirilamadi = true
          }
        }
      }
      if (onceSil) {
        const temizlik = await onceSil()
        if (!temizlik.tamam) throw temizlik.hata
      }
      await zamanAsimli(
        deleteUser(u),
        HESAP_SILME_ZAMAN_ASIMI_MS,
        () => new BulutHatasi('cevrimdisi', 'Hesabın silindiği doğrulanamadı: sunucu yanıt vermedi. Bağlantını kontrol edip tekrar dene.'),
      )
    })
    this.appleYetkiKodu = null
    // Yerli oturum kalıntısı hem başarıda hem hatada kapanır. Yerli `signOut` yalnız
    // yerli Firebase/Google/Facebook oturumunu kapatır; JS SDK oturumuna dokunmaz.
    await this.yerliOturumuKapat()
    if (!sonuc.tamam) return sonuc
    return tamam({ appleBaglantisiKaldirilamadi })
  }

  /** Yerli oturumu kapatır; başarısızlığı ya da asılı kalması silme sonucunu bozmaz. */
  private async yerliOturumuKapat(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return
    await zamanAsimli(FirebaseAuthentication.signOut(), YERLI_CIKIS_ZAMAN_ASIMI_MS, () => undefined).catch(() => undefined)
  }
}

/** Apple token iptali için en çok beklenecek süre (ms); dolunca istek iptal edilir. */
export const APPLE_IPTAL_ZAMAN_ASIMI_MS = 15_000
/** `deleteUser` sınırı (ms): SDK ağ isteğini en geç 60 sn'de keser, oturum deposunu (IndexedDB) kesmez. */
export const HESAP_SILME_ZAMAN_ASIMI_MS = 75_000
const YERLI_CIKIS_ZAMAN_ASIMI_MS = 5_000

/**
 * Apple token iptali, Firebase'in REST ucuyla ve taze JS oturumunun jetonuyla.
 * iOS SDK'nın `revokeToken(withAuthorizationCode:)` gövdesinin aynısı (tokenType
 * "3" = authorizationCode). Eklentinin `revokeAccessToken`ı kullanılmaz: yerli
 * oturum ister, yoksa yanıtı hiç gelmez. JS SDK'nınki de yalnız access token gönderir.
 */
async function appleTokeniniIptalEt(u: User, kod: string): Promise<void> {
  const denetci = new AbortController()
  const istek = async () => {
    const idToken = await u.getIdToken()
    const y = await fetch(
      `https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=${encodeURIComponent(kimlikAl().config.apiKey)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ providerId: 'apple.com', tokenType: '3', token: kod, idToken }),
        signal: denetci.signal,
      },
    )
    if (!y.ok) throw new Error(`Apple token iptali: ${y.status}`)
  }
  await zamanAsimli(istek(), APPLE_IPTAL_ZAMAN_ASIMI_MS, () => {
    denetci.abort()
    return new Error('Apple token iptali zaman aşımına uğradı.')
  })
}

export function firebaseKimlikOlustur(): KimlikSaglayici {
  return new FirebaseKimlik()
}
