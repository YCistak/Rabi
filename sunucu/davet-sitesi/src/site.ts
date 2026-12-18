import { sayfaYaz, type Magaza } from './sayfa'
import { YAPILANDIRMA, type Yapilandirma } from './yapilandirma'

/**
 * Davet ve arkadaş linklerinin sitesi (Cloudflare Pages Function).
 *
 *   GET  /d/<davet kodu>    davet sayfası: tarayıcıda sayımı gönderir, mağazayı açar
 *   POST /d/<davet kodu>    sayım (yalnız sayfanın kendi betiği)
 *   GET  /a/<arkadaş kodu>  arkadaş sayfası: yalnız mağazayı açar, sayılmaz
 *   GET  /sayi/<davet kodu> uygulamanın okuduğu sayı
 *   GET  /.well-known/...   uygulama yüklüyse linki uygulamaya bağlayan dosyalar
 *
 * GET hiçbir zaman saymaz: WhatsApp, Telegram ve iMessage önizlemesi linki
 * gönderilir gönderilmez açıyor. IP, cihaz ve tarayıcı bilgisi okunup
 * saklanmaz; bot süzgeci tarayıcı adına yalnız istek anında bakar.
 */

/** D1'in kullanılan kadarı (`@cloudflare/workers-types` bağımlılığı gelmesin). */
type Veritabani = {
  prepare: (sorgu: string) => {
    bind: (...d: unknown[]) => { run: () => Promise<unknown>; first: <T>() => Promise<T | null> }
  }
}
export type Ortam = { DAVETLER?: Veritabani }

export const SAYI_SINIRI = 100
const CEREZ = '__Secure-rabi-davet'
const CEREZ_OMRU_SN = 365 * 86_400

/** Uygulamanın WebView kökenleri: iOS ve Android. Başka site sayıyı okuyamaz. */
const UYGULAMA_KOKENLERI = ['capacitor://localhost', 'https://localhost']

const DAVET_YOLU = /^\/d\/([A-HJ-NP-Z2-9]{10})$/
const ARKADAS_YOLU = /^\/a\/([A-HJ-NP-Z2-9]{8})$/
const SAYI_YOLU = /^\/sayi\/([A-HJ-NP-Z2-9]{10})$/

/**
 * Link önizleyenler; bir kısmı betiği de çalıştırıyor (iMessage kendini
 * "facebookexternalhit … Twitterbot/1.0" diye tanıtır). `bot` yalnız `/` ile:
 * CUBOT marka telefonlar bot sayılmasın.
 */
const BOT = /bot\/|crawler|spider|preview|facebookexternalhit|whatsapp\/|telegrambot|headless/i

const ORTAK_BASLIKLAR = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex',
}

function yanit(govde: string | null, durum: number, ek: Record<string, string> = {}): Response {
  return new Response(govde, { status: durum, headers: { ...ORTAK_BASLIKLAR, 'content-type': 'text/plain; charset=utf-8', ...ek } })
}

const json = (v: unknown, ek: Record<string, string> = {}) => yanit(JSON.stringify(v), 200, { 'content-type': 'application/json', ...ek })

function rastgele(bayt: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bayt)), (b) => b.toString(16).padStart(2, '0')).join('')
}

export function magazaBul(tarayici: string): Magaza | null {
  if (/android/i.test(tarayici)) return 'android'
  if (/iphone|ipad|ipod/i.test(tarayici)) return 'ios'
  return null
}

function sayfa(tur: 'davet' | 'arkadas' | 'yok', istek: Request, y: Yapilandirma): Response {
  const nonce = rastgele(16)
  const html = sayfaYaz({ tur, nonce, y, yol: new URL(istek.url).pathname, magaza: magazaBul(istek.headers.get('user-agent') ?? '') })
  return yanit(html, tur === 'yok' ? 404 : 200, {
    'content-type': 'text/html; charset=utf-8',
    'content-security-policy': `default-src 'none'; img-src 'self'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  })
}

async function say(kod: string, istek: Request, ortam: Ortam): Promise<Response> {
  // Sayfanın kendi betiği aynı kökenden gönderir; başka site adına sayım yapılamaz.
  if (istek.headers.get('origin') !== new URL(istek.url).origin) return yanit(null, 403)
  if (BOT.test(istek.headers.get('user-agent') ?? '')) return yanit(null, 204)
  // Çerezin yolu `/d/<kod>`: yalnız o linkte gelir, başka linkin açıldığını göstermez.
  const cerezler = (istek.headers.get('cookie') ?? '').split(';').map((c) => c.trim())
  if (cerezler.some((c) => c.startsWith(`${CEREZ}=`))) return yanit(null, 204)
  if (!ortam.DAVETLER) return yanit(null, 503)
  try {
    await ortam.DAVETLER.prepare(
      `INSERT INTO davetler (kod, sayi, tarih) VALUES (?1, 1, ?2)
       ON CONFLICT (kod) DO UPDATE SET sayi = sayi + 1, tarih = excluded.tarih WHERE sayi < ${SAYI_SINIRI}`,
    )
      .bind(kod, new Date().toISOString().slice(0, 10))
      .run()
  } catch {
    // Günlük ücretsiz sınır dolmuş olabilir: çerez yazılmaz, sonraki açılış yeniden dener.
    return yanit(null, 503)
  }
  return yanit(null, 204, {
    'set-cookie': `${CEREZ}=${rastgele(16)}; Path=/d/${kod}; Max-Age=${CEREZ_OMRU_SN}; HttpOnly; Secure; SameSite=Lax`,
  })
}

async function sayiyiOku(kod: string, istek: Request, ortam: Ortam): Promise<Response> {
  const koken = istek.headers.get('origin')
  const ek: Record<string, string> = { vary: 'Origin' }
  if (koken && UYGULAMA_KOKENLERI.includes(koken)) ek['access-control-allow-origin'] = koken
  if (!ortam.DAVETLER) return yanit(null, 503, ek)
  try {
    const satir = await ortam.DAVETLER.prepare('SELECT sayi FROM davetler WHERE kod = ?1').bind(kod).first<{ sayi: number }>()
    return json({ sayi: satir?.sayi ?? 0 }, ek)
  } catch {
    return yanit(null, 503, ek)
  }
}

function elmaBaglantisi(y: Yapilandirma): Response {
  if (!y.appleEkipKimligi) return yanit(null, 404)
  return json({
    applinks: { details: [{ appIDs: [`${y.appleEkipKimligi}.${y.paket}`], components: [{ '/': '/d/*' }, { '/': '/a/*' }] }] },
  })
}

function androidBaglantisi(y: Yapilandirma): Response {
  if (y.androidImzalari.length === 0) return yanit(null, 404)
  return json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: y.paket, sha256_cert_fingerprints: y.androidImzalari },
    },
  ])
}

export async function istegiKarsila(istek: Request, ortam: Ortam, y: Yapilandirma = YAPILANDIRMA): Promise<Response> {
  const { pathname } = new URL(istek.url)
  const davet = DAVET_YOLU.exec(pathname)
  if (istek.method === 'POST') return davet ? say(davet[1], istek, ortam) : yanit(null, 405)
  if (istek.method !== 'GET' && istek.method !== 'HEAD') return yanit(null, 405)

  if (pathname === '/.well-known/apple-app-site-association') return elmaBaglantisi(y)
  if (pathname === '/.well-known/assetlinks.json') return androidBaglantisi(y)
  const sayi = SAYI_YOLU.exec(pathname)
  if (sayi) return sayiyiOku(sayi[1], istek, ortam)
  if (davet) return sayfa('davet', istek, y)
  if (ARKADAS_YOLU.test(pathname)) return sayfa('arkadas', istek, y)
  return sayfa('yok', istek, y)
}
