import yapilandirma from '../sunucu/davet-sitesi/yapilandirma.json'
import { kodUret, type RastgeleKaynagi } from './bulut/arkadas/kod'

/**
 * İki link, bir site (`sunucu/davet-sitesi`):
 *   - `/d/<davet kodu>`: Rabi'yi kullanmayan birini davet eder, sayılır.
 *   - `/a/<arkadaş kodu>`: arkadaşlık isteği kartını açar, sayılmaz.
 * Uzunlukları farklı (10 ve 8), birbirinin yerine geçemezler. Adres yalnız
 * sitenin `yapilandirma.json` dosyasında yazılı.
 */

export const SITE_ADRESI: string = yapilandirma.adres
const DAVET_KODU_UZUNLUGU = 10

const DAVET_KODU = /^[A-HJ-NP-Z2-9]{10}$/
const YOL = /^\/(?:d\/([A-HJ-NP-Z2-9]{10})|a\/([A-HJ-NP-Z2-9]{8}))$/

export type UygulamaLinki = { tur: 'davet' | 'arkadas'; kod: string }

export const davetKoduGecerli = (v: unknown): v is string => typeof v === 'string' && DAVET_KODU.test(v)

/** Cihazda üretilir, hesap gerekmez; 32^10 olasılık, iki kullanıcıda aynı kod beklenmez. */
export const davetKoduUret = (kaynak?: RastgeleKaynagi): string => kodUret(kaynak, DAVET_KODU_UZUNLUGU)

export const davetLinki = (kod: string): string => `${SITE_ADRESI}/d/${kod}`
export const arkadasLinki = (kod: string): string => `${SITE_ADRESI}/a/${kod}`

/** Bizim sitemizin geçerli bir linki değilse `null`. Sosyal uygulamaların eklediği sorgu (`?fbclid=`) yok sayılır. */
export function linkCoz(adres: string): UygulamaLinki | null {
  let u: URL
  try {
    u = new URL(adres)
  } catch {
    return null
  }
  if (u.origin !== SITE_ADRESI) return null
  const e = YOL.exec(u.pathname)
  if (!e) return null
  return e[1] ? { tur: 'davet', kod: e[1] } : { tur: 'arkadas', kod: e[2] }
}
