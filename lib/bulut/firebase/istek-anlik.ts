import { Capacitor } from '@capacitor/core'
import { jetonKaydi, jetonYazilmaliMi } from '../arkadas/istek-anlik'
import { fcmJetonuAl } from './anlik'
import { kimlikAl } from './baslat'
import { veritabaniAdresi } from './veritabani-adresi'

/**
 * Arkadaşlık isteği anlık bildiriminin Firebase'e değen parçaları. Kararlar
 * `arkadas/istek-anlik.ts`te. RTDB'ye REST ile yazılır: oda dışında
 * WebSocket bağlantısı açılmasın (Spark 100 eşzamanlı bağlantı).
 */

const ZAMAN_ASIMI = 8000

async function istekAt(adres: string, secenek: RequestInit): Promise<Response> {
  const denetci = new AbortController()
  const zaman = setTimeout(() => denetci.abort(), ZAMAN_ASIMI)
  try {
    return await fetch(adres, { ...secenek, signal: denetci.signal })
  } finally {
    clearTimeout(zaman)
  }
}

async function kimlikJetonu(uid: string): Promise<string | null> {
  const k = kimlikAl().currentUser
  return k && k.uid === uid ? k.getIdToken() : null
}

/**
 * Bildirim izni verilmişse bu cihazın FCM jetonunu `cihazJetonlari/{uid}`
 * yoluna yazar (değişmediyse yazmaz). İzin istemez. Hata yutulur.
 */
export async function cihazJetonunuKaydet(uid: string): Promise<boolean> {
  try {
    const platform = Capacitor.getPlatform()
    if (platform !== 'ios' && platform !== 'android') return false
    const fcm = await fcmJetonuAl()
    if (!fcm || !jetonYazilmaliMi(jetonKaydi.oku(), uid, fcm)) return false
    const jeton = await kimlikJetonu(uid)
    if (!jeton) return false
    const y = await istekAt(`${veritabaniAdresi()}/cihazJetonlari/${uid}.json?auth=${encodeURIComponent(jeton)}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ platform, fcm, zaman: { '.sv': 'timestamp' } }),
    })
    if (!y.ok) return false
    jetonKaydi.yaz({ uid, fcm })
    return true
  } catch {
    return false
  }
}

/** Çıkış ve hesap silmede: bu hesaba artık bu cihaza bildirim gitmesin. */
export async function cihazJetonunuSil(uid: string): Promise<void> {
  try {
    const kayit = jetonKaydi.oku()
    if (!kayit || kayit.uid !== uid) return
    const jeton = await kimlikJetonu(uid)
    if (!jeton) return
    const y = await istekAt(`${veritabaniAdresi()}/cihazJetonlari/${uid}.json?auth=${encodeURIComponent(jeton)}`, { method: 'DELETE' })
    if (y.ok) jetonKaydi.sil()
  } catch {
    // Silinemezse Worker geçersiz jetonu FCM 404'te temizler.
  }
}

/** İstek yazıldı: Worker alıcıya bildirir. Hata yutulur (istek zaten yazıldı). */
export async function arkadasIstegiBildir(adres: string, gonderen: string, hedef: string): Promise<boolean> {
  try {
    const jeton = await kimlikJetonu(gonderen)
    if (!jeton) return false
    const y = await istekAt(`${adres}/istek-gonderildi`, {
      method: 'POST',
      headers: { authorization: `Bearer ${jeton}`, 'content-type': 'application/json' },
      body: JSON.stringify({ hedef }),
    })
    return y.ok
  } catch {
    return false
  }
}
