import { FirebaseMessaging } from '@capacitor-firebase/messaging'
import { kimlikAl } from './baslat'

/**
 * Ortak tur anlık bildiriminin Firebase'e değen iki parçası: bu cihazın FCM
 * jetonu ve Worker'a "oda değişti" isteği. Bayrak (`oda/anlik.ts`) kapalıysa
 * bu dosya hiç yüklenmez (`kablolama.ts`).
 */

/**
 * Bildirim izni zaten verilmişse FCM jetonu; izin istemez (yerel zil izni
 * Pomodoro'da isteniyor). Firebase kurulu değilse ya da izin yoksa `null`.
 */
export async function fcmJetonuAl(): Promise<string | null> {
  try {
    const { receive } = await FirebaseMessaging.checkPermissions()
    if (receive !== 'granted') return null
    const { token } = await FirebaseMessaging.getToken()
    return token || null
  } catch {
    return null
  }
}

/** Sahip sayacı değiştirdi: Worker üyelere haber verir. Hata yutulur (uygulama içi akış bundan bağımsız). */
export async function odaDegistiBildir(adres: string, kod: string): Promise<boolean> {
  try {
    const kullanici = kimlikAl().currentUser
    if (!kullanici) return false
    const jeton = await kullanici.getIdToken()
    const denetci = new AbortController()
    const zaman = setTimeout(() => denetci.abort(), 8000)
    try {
      const y = await fetch(`${adres}/oda-degisti`, {
        method: 'POST',
        headers: { authorization: `Bearer ${jeton}`, 'content-type': 'application/json' },
        body: JSON.stringify({ kod }),
        signal: denetci.signal,
      })
      return y.ok
    } finally {
      clearTimeout(zaman)
    }
  } catch {
    return false
  }
}
