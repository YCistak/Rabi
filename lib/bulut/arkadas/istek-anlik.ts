/**
 * Arkadaşlık isteği anlık bildiriminin (push) cihaz tarafı kararları (saf).
 *
 * Akış: alıcının cihazı FCM jetonunu `cihazJetonlari/{uid}` (RTDB, yalnız
 * Worker okur) yoluna yazar; gönderen istek belgesini yazınca Worker'a
 * `POST /istek-gonderildi` der (`sunucu/oda-bildirim`). Worker adresi
 * (`NEXT_PUBLIC_ODA_BILDIRIM_ADRESI`) yoksa hiçbir şey yapılmaz.
 *
 * Yazma bütçesi: jeton değişmedikçe yeniden yazılmaz (cihazda son kayıt).
 */

/** `ANAHTARLAR`da değil: cihaz başına, yedeğe girmez. */
export const ISTEK_JETONU_ANAHTARI = 'rabi-cevrimici-istek-jetonu'

export type JetonKaydi = { uid: string; fcm: string }

export function jetonKaydiniCoz(ham: string | null): JetonKaydi | null {
  if (!ham) return null
  try {
    const v = JSON.parse(ham) as Partial<JetonKaydi>
    return typeof v.uid === 'string' && typeof v.fcm === 'string' ? { uid: v.uid, fcm: v.fcm } : null
  } catch {
    return null
  }
}

/** Aynı hesap ve aynı jeton zaten kayıtlıysa yazma. */
export function jetonYazilmaliMi(onceki: JetonKaydi | null, uid: string, fcm: string): boolean {
  return !onceki || onceki.uid !== uid || onceki.fcm !== fcm
}

export const jetonKaydi = {
  oku(): JetonKaydi | null {
    try {
      return jetonKaydiniCoz(localStorage.getItem(ISTEK_JETONU_ANAHTARI))
    } catch {
      return null
    }
  },
  yaz(k: JetonKaydi): void {
    try {
      localStorage.setItem(ISTEK_JETONU_ANAHTARI, JSON.stringify(k))
    } catch {
      // Depo kapalıysa bir sonraki açılışta yeniden yazılır (1 yazım).
    }
  },
  sil(): void {
    try {
      localStorage.removeItem(ISTEK_JETONU_ANAHTARI)
    } catch {
      // Yoksay.
    }
  },
}
