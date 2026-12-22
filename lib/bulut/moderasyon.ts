/**
 * Moderasyon durumunun uygulama genelindeki tek kaynağı (sözleşme §6).
 *
 * `BulutArkaPlan` açılışta (ve uzun bir aradan dönünce) kullanıcının kendi
 * `moderasyon/durum` belgesini okuyup buraya yazar; ekranlar `useModerasyon`
 * ile okur. Firebase'i bilmez. Okuma başarısızsa (çevrimdışı) önceki durum
 * korunur; hiç okunmadıysa `bos` kalır, yani engel koymaz (asıl güvence Rules).
 *
 * "Uyarı görüldü" bilgisi cihazdadır (`rabi-moderasyon-goruldu`, uid → uyarı
 * tarihi); `ANAHTARLAR`da değil, yedeğe girmez, hesap silinince temizlenir.
 */

import { useSyncExternalStore } from 'react'
import {
  adDegistirmeZorunluMu,
  bosModerasyon,
  cevrimiciEngelliMi,
  type ModerasyonDurumu,
} from './sozlesme/moderasyon'
import type { ModerasyonServisi } from './arayuzler/moderasyon'

export const GORULDU_ANAHTARI = 'rabi-moderasyon-goruldu'

type GorulduHaritasi = Record<string, number>

function gorulduOku(): GorulduHaritasi {
  try {
    const ham = localStorage.getItem(GORULDU_ANAHTARI)
    const v: unknown = ham ? JSON.parse(ham) : {}
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as GorulduHaritasi) : {}
  } catch {
    return {}
  }
}

function gorulduYaz(h: GorulduHaritasi): void {
  try {
    if (Object.keys(h).length === 0) localStorage.removeItem(GORULDU_ANAHTARI)
    else localStorage.setItem(GORULDU_ANAHTARI, JSON.stringify(h))
  } catch {
    // Depo kapalıysa uyarı bir sonraki açılışta yeniden gösterilir; zararsız.
  }
}

export const yerelUyariGorulduDeposu = {
  /** Bu hesap için en son görülen uyarı tarihi (epoch ms); hiç yoksa `null`. */
  oku: (uid: string): number | null => {
    const v = gorulduOku()[uid]
    return typeof v === 'number' ? v : null
  },
  yaz: (uid: string, tarih: number): void => gorulduYaz({ ...gorulduOku(), [uid]: tarih }),
  sil: (uid: string): void => {
    const { [uid]: _silinen, ...kalan } = gorulduOku()
    gorulduYaz(kalan)
  },
}

export type ModerasyonGorunumu = {
  /** Bu oturumda belge okundu mu (okunmadıysa engel yok sayılır). */
  okundu: boolean
  uid: string | null
  durum: ModerasyonDurumu
  adDegisim: number | null
  /** Zorunlu yeni kullanıcı adı bekliyor. */
  adDegistirmeZorunlu: boolean
  /** Hesap askıda. */
  askida: boolean
  /** Arkadaş, oda, sıralama ve haftalık özet kapalı (askı ya da zorunlu ad değişimi). */
  cevrimiciEngelli: boolean
}

function gorunum(uid: string | null, okundu: boolean, durum: ModerasyonDurumu, adDegisim: number | null): ModerasyonGorunumu {
  return {
    okundu,
    uid,
    durum,
    adDegisim,
    adDegistirmeZorunlu: adDegistirmeZorunluMu(durum, adDegisim),
    askida: durum.askida,
    cevrimiciEngelli: cevrimiciEngelliMi(durum, adDegisim),
  }
}

const BOS: ModerasyonGorunumu = gorunum(null, false, bosModerasyon, null)

let simdiki: ModerasyonGorunumu = BOS
const dinleyiciler = new Set<() => void>()

function yayinla(g: ModerasyonGorunumu): void {
  simdiki = g
  dinleyiciler.forEach((f) => f())
}

/** Okunan durumu yazar (bir hesap için). */
export function moderasyonuYaz(uid: string, durum: ModerasyonDurumu, adDegisim: number | null): void {
  yayinla(gorunum(uid, true, durum, adDegisim))
}

/** Çıkış ya da hesap değişimi: durum sıfırlanır. */
export function moderasyonuSifirla(): void {
  if (simdiki !== BOS) yayinla(BOS)
}

/**
 * Yeni ad seçilince: yöneticinin tarihi aynı kalır, profildeki ad değişimi
 * güncellenir ve zorunluluk kendiliğinden kalkar (Rules ile aynı koşul).
 */
export function adSecildiIsaretle(adDegisim: number): void {
  if (!simdiki.uid) return
  yayinla(gorunum(simdiki.uid, true, simdiki.durum, adDegisim))
}

export function moderasyonuAl(): ModerasyonGorunumu {
  return simdiki
}

function abone(f: () => void): () => void {
  dinleyiciler.add(f)
  return () => dinleyiciler.delete(f)
}

export function useModerasyon(): ModerasyonGorunumu {
  return useSyncExternalStore(abone, moderasyonuAl, () => BOS)
}

/** Servisten okur ve durumu yazar; okunamazsa önceki durum kalır. `true`: okundu. */
export async function moderasyonuOku(uid: string, servis: ModerasyonServisi): Promise<boolean> {
  const r = await servis.oku()
  if (!r.tamam) return false
  moderasyonuYaz(uid, r.deger.durum, r.deger.adDegisim)
  return true
}
