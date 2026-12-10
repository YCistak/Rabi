/**
 * Kimin resmi ne: cihaz önbelleği (`lib/profil-resmi.ts`'in React tarafı).
 */

import { useSyncExternalStore } from 'react'
import { profilResmiBicimiGecerli, profilResmiGecerli, type ProfilResmi } from './profil-resmi'

// --- Kimin resmi ne: cihaz önbelleği ---------------------------------------------
//
// Arkadaşın resmi haftalık özetinde geliyor. Özeti okuyan tek yer arkadaş
// kolu; resmi gösteren yerler ise çok (bildirim kartı, oda halkası,
// sıralama). Hepsine özet taşımak yerine görülen resimler burada tutuluyor ve
// `localStorage`a yazılıyor: istek ya da davet kartı arkadaş listesi hiç
// açılmadan da resmi bilsin.

/** Kendi resmimin anahtarı (uid'den bağımsız: bayrak kapalıyken uid yok). */
export const BEN = '@ben'

const DEPO_ANAHTARI = 'rabi-profil-resimleri'

let harita: Record<string, string> = {}
let yuklendi = false
const aboneler = new Set<() => void>()

function yukle(): void {
  if (yuklendi) return
  yuklendi = true
  try {
    const ham = typeof localStorage === 'undefined' ? null : localStorage.getItem(DEPO_ANAHTARI)
    const v: unknown = ham ? JSON.parse(ham) : {}
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [uid, r] of Object.entries(v as Record<string, unknown>)) {
        if (profilResmiBicimiGecerli(r)) harita[uid] = r
      }
    }
  } catch {
    // Bozuk kayıt: boş başla, harf daireleri görünür.
  }
}

function kaydet(): void {
  try {
    // Kendi resmim Ayarlar'da duruyor; burada yalnız arkadaşlarınki saklanır.
    const { [BEN]: _ben, ...arkadaslar } = harita
    localStorage.setItem(DEPO_ANAHTARI, JSON.stringify(arkadaslar))
  } catch {
    // Kota ya da gizli sekme: bellekte kalır, sorun değil.
  }
}

/**
 * Görülen resimleri işler. `undefined` resim seçmemiş demek: kayıt silinir
 * (arkadaş resmini kaldırdıysa harfe dönsün).
 */
export function resimleriIsle(kayitlar: Iterable<readonly [string, string | null | undefined]>): void {
  yukle()
  let degisti = false
  for (const [uid, r] of kayitlar) {
    if (profilResmiBicimiGecerli(r)) {
      if (harita[uid] !== r) {
        harita = { ...harita, [uid]: r }
        degisti = true
      }
    } else if (uid in harita) {
      const { [uid]: _eski, ...kalan } = harita
      harita = kalan
      degisti = true
    }
  }
  if (!degisti) return
  if (typeof localStorage !== 'undefined') kaydet()
  for (const f of aboneler) f()
}

/** Kendi resmim (Ayarlar'dan). Uygulama kabuğu ayar değişince çağırır. */
export function resmimiAyarla(r: string | null): void {
  resimleriIsle([[BEN, r]])
}

/** Çıkış ve hesap silmede: başkasının arkadaş resimleri cihazda kalmasın. */
export function resimOnbelleginiTemizle(): void {
  const ben = harita[BEN]
  harita = ben ? { [BEN]: ben } : {}
  try {
    localStorage.removeItem(DEPO_ANAHTARI)
  } catch {
    // Yoksay.
  }
  for (const f of aboneler) f()
}

function abone(f: () => void): () => void {
  aboneler.add(f)
  return () => aboneler.delete(f)
}

/** `uid`'nin (ya da `BEN`in) bu sürümde gösterilebilir resmi; yoksa `null`. */
export function resimBul(uid: string | null | undefined): ProfilResmi | null {
  yukle()
  const r = uid ? harita[uid] : undefined
  return profilResmiGecerli(r) ? r : null
}

export function useProfilResmi(uid: string | null | undefined): ProfilResmi | null {
  return useSyncExternalStore(
    abone,
    () => resimBul(uid),
    () => null,
  )
}

/** Testler için: modül durumunu sıfırlar. */
export function _profilResmiSifirla(): void {
  harita = {}
  yuklendi = false
  aboneler.clear()
}
