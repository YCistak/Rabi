import type { GelenIstek } from '../arayuzler/arkadas'

/**
 * Üstten inen arkadaşlık isteği kartının kararları ve canlı istek listesi
 * (SDK'sız). Engellenen kişi burada ayrıca elenmiyor: engelleyince bekleyen
 * isteği siliniyor, yenisini kurallar reddediyor.
 */

export const DINLENEN_ISTEK_SINIRI = 10

/** Kart bu kadar durur; yanıtlanmayan istek Arkadaşlar'da bekler. */
export const ISTEK_KARTI_MS = 15_000

/** Reddedilip yeniden gönderilen istek yeni bir istektir; bu yüzden zaman da anahtarda. */
export const istekAnahtari = (i: GelenIstek): string => `${i.uid}:${i.zaman}`

/** En yeni görülmemiş istek. */
export function gosterilecekIstek(istekler: readonly GelenIstek[], gorulen: ReadonlySet<string>): GelenIstek | null {
  let secilen: GelenIstek | null = null
  for (const i of istekler) {
    if (!gorulen.has(istekAnahtari(i)) && (!secilen || i.zaman > secilen.zaman)) secilen = i
  }
  return secilen
}

/**
 * Kart şimdi inebilir mi. Oda davetinden farkı acelesi olmaması: süren tur,
 * açık form, oyun, test ya da pencere varken bekler, bitince iner.
 */
export function istekInebilirMi(d: {
  odaDaveti: boolean
  turCanli: boolean
  ortakTur: boolean
  formAcik: boolean
  testAcik: boolean
  katmanAcik: boolean
  /** Arkadaşlar ekranı açık: istek zaten orada duruyor. */
  arkadaslarda: boolean
}): boolean {
  return !Object.values(d).some(Boolean)
}

// --- Görülenler (cihazda) --------------------------------------------------------

/** `rabi-cevrimici-profil` gibi `ANAHTARLAR`da değil: cihaz başına çevrimiçi durumu. */
export const GORULEN_ISTEK_ANAHTARI = 'rabi-cevrimici-gorulen-istekler'
const GORULEN_EN_COK = 50

export const gorulenIstekler = {
  oku(): Set<string> {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(GORULEN_ISTEK_ANAHTARI) ?? '[]')
      return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
    } catch {
      return new Set()
    }
  },
  ekle(anahtarlar: readonly string[]): Set<string> {
    const liste = [...new Set([...gorulenIstekler.oku(), ...anahtarlar])].slice(-GORULEN_EN_COK)
    try {
      localStorage.setItem(GORULEN_ISTEK_ANAHTARI, JSON.stringify(liste))
    } catch {
      // Depo kapalıysa istek sonraki açılışta bir kez daha iner.
    }
    return new Set(liste)
  },
}

// --- Canlı liste -----------------------------------------------------------------

export type CanliIstekler = {
  uid: string
  istekler: GelenIstek[]
  /** Sınıra takılmadı: liste bekleyenlerin tamamı. */
  tam: boolean
}

/**
 * Kabuktaki dinleyicinin son listesi. Sayfam ve Arkadaşlar da buradan
 * tazelenir: karttan yanıtlanan istek orada asılı kalmaz, yeni gelen için
 * ayrıca okuma yapılmaz.
 */
let son: CanliIstekler | null = null
const izleyiciler = new Set<(c: CanliIstekler) => void>()

export function canliIstekleriYaz(uid: string, istekler: GelenIstek[]): void {
  son = { uid, istekler, tam: istekler.length < DINLENEN_ISTEK_SINIRI }
  for (const izle of izleyiciler) izle(son)
}

/** Değişince çağrılır; liste varsa hemen bir kez de. */
export function canliIstekleriIzle(izle: (c: CanliIstekler) => void): () => void {
  izleyiciler.add(izle)
  if (son) izle(son)
  return () => void izleyiciler.delete(izle)
}
