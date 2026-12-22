import { App as CapacitorApp } from '@capacitor/app'
import { linkCoz } from './davet-linki'

/**
 * Uygulamayı açan adreslerin tek dinleyicisi. Oda komutları (`rabi://`) ile
 * site linkleri ayrı yerlerde işleniyor; iOS soğuk açılıştaki adresi yalnız İLK
 * `appUrlOpen` dinleyicisine verdiği için iki ayrı dinleyici birbirinin
 * adresini yutardı. Android ise soğuk açılışta olay göndermez, adres yalnız
 * `getLaunchUrl`dadır.
 */

/** Adres kendisininse işler ve `true` döner. */
export type LinkTuketicisi = (adres: string) => boolean

/** WebView yenilense de durur, uygulama kapanınca silinir: açılış linki ikinci kez işlenmesin. */
const ISLENEN = 'rabi-acilis-linki'

const tuketiciler = new Set<LinkTuketicisi>()
/** Henüz kimsenin almadığı son adres (tüketici sonra kurulabilir). */
let bekleyen: string | null = null
let kuruldu = false

function dagit(adres: string): void {
  for (const t of tuketiciler) if (t(adres)) return
  bekleyen = adres
}

function isaretle(adres: string): boolean {
  try {
    if (sessionStorage.getItem(ISLENEN) === adres) return false
    sessionStorage.setItem(ISLENEN, adres)
  } catch {
    // Depo kapalıysa en kötü ihtimalle kart bir kez daha açılır.
  }
  return true
}

function kur(): void {
  if (kuruldu) return
  kuruldu = true
  // iOS ikisini birden verir (olay + açılış adresi); hangisi önce gelirse o işlenir.
  let acilistan: string | null = null
  void CapacitorApp.addListener('appUrlOpen', ({ url }) => {
    if (acilistan === url) {
      acilistan = null
      return
    }
    if (linkCoz(url)) isaretle(url)
    dagit(url)
  })
  void CapacitorApp.getLaunchUrl()
    .then((r) => {
      // `rabi://` komutları burada işlenmez: eskimiş "Ayrıl" yeniden uygulanmasın.
      if (!r?.url || !linkCoz(r.url) || !isaretle(r.url)) return
      acilistan = r.url
      setTimeout(() => (acilistan = null), 2_000)
      dagit(r.url)
    })
    .catch(() => undefined)
}

export function linkDinle(t: LinkTuketicisi): () => void {
  tuketiciler.add(t)
  if (bekleyen !== null && t(bekleyen)) bekleyen = null
  kur()
  return () => void tuketiciler.delete(t)
}
