/**
 * `lib/depo.ts` → bulut senkronu arasındaki tek olay kancası (plan §5.3, §8.4).
 *
 * Firebase bilmez, hiçbir şey import etmez. Bayrak kapalı derlemede
 * `depoDegisti` ilk satırda döner (koşul derleme anında sabit: Next
 * `process.env.NEXT_PUBLIC_…` ifadesini değerle değiştirir), dinleyici hiç
 * kurulmaz; yerel yazma yolu bugünküyle aynı kalır.
 *
 * Kaçan olay veri kaybettirmez: motor her gönderimde içerik karmasıyla
 * (hash) bütün anahtarları karşılaştırır; olay yalnız "erken gönder" sinyali.
 */

type Dinleyici = (anahtar: string) => void

let dinleyici: Dinleyici | null = null
/** Senkrondan bağımsız ek dinleyiciler (ör. arkadaş özeti yayını). */
const ekler = new Set<Dinleyici>()

export function depoDegisti(anahtar: string): void {
  if (process.env.NEXT_PUBLIC_BULUT_ACIK !== '1') return
  if (dinleyici) {
    try {
      dinleyici(anahtar)
    } catch {
      // Senkron hatası yerel yazmayı asla bozmaz.
    }
  }
  for (const fn of ekler) {
    try {
      fn(anahtar)
    } catch {
      // Aynı ilke: dinleyici hatası yerel yazmayı bozmaz.
    }
  }
}

/**
 * Senkron yöneticisinin tek dinleyicisine dokunmadan ek dinleyici kurar
 * (birden çok olabilir); iptal işlevi döner.
 */
export function depoDegisiminiIzle(fn: Dinleyici): () => void {
  ekler.add(fn)
  return () => void ekler.delete(fn)
}

/** Tek dinleyici (senkron yöneticisi); iptal işlevi döner. */
export function depoDinleyicisiKur(fn: Dinleyici): () => void {
  dinleyici = fn
  return () => {
    if (dinleyici === fn) dinleyici = null
  }
}
