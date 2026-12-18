/**
 * Ortak tur anlık bildirimi (kilitli iPhone, görevi silinmiş Android): bayrak
 * ve cihaz jetonu kaydının biçimi. Sunucu `sunucu/oda-bildirim` (Cloudflare
 * Worker); kurulmadıkça adres boş ve özellik kapalı, oda bugünkü gibi çalışır.
 *
 * Ağ istisnası (ag-ve-gizlilik.md §6): adres verilirse sahip sayacı
 * değiştirince Worker'a oda kodu ve kimlik jetonu gider; üyelerin jetonu tur
 * boyunca odada (`odaJetonlari`, istemcilere kapalı) durur.
 */

/** Derlemede gömülü Worker adresi; yalnız `https://`. Yoksa `null`. */
export function odaBildirimAdresi(ham: string | undefined = process.env.NEXT_PUBLIC_ODA_BILDIRIM_ADRESI): string | null {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1' || !ham) return null
  try {
    const url = new URL(ham)
    return url.protocol === 'https:' ? url.origin : null
  } catch {
    return null
  }
}

/** `odaJetonlari/{kod}/{uid}`: `database.rules.json` ile birebir. */
export type OdaJetonu = {
  platform: 'ios' | 'android'
  /** FCM kayıt jetonu. */
  fcm: string
  /** iOS canlı etkinlik push jetonu (onaltılık); yoksa yok. */
  etkinlik?: string
}

/** Canlı etkinlik jetonu kuralın kabul ettiği biçimde mi (küçük onaltılık). */
export function etkinlikJetonuGecerli(v: unknown): v is string {
  return typeof v === 'string' && /^[0-9a-f]{16,512}$/.test(v)
}
