/**
 * İki jeton işi, kütüphanesiz (Workers'ta yalnız Web Crypto):
 * 1. Firebase kimlik jetonunu doğrulamak (RS256, Google'ın `securetoken` anahtarları).
 * 2. Hizmet hesabıyla Google OAuth erişim jetonu almak (RTDB okuma + FCM gönderme).
 */

type Ag = typeof fetch

const JWK_ADRESI = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
const TOKEN_ADRESI = 'https://oauth2.googleapis.com/token'
const KAPSAMLAR = [
  'https://www.googleapis.com/auth/firebase.messaging',
  'https://www.googleapis.com/auth/firebase.database',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ')

const metinKod = new TextEncoder()

export function b64urlCoz(s: string): Uint8Array {
  const b = s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)
  const ikili = atob(b)
  const dizi = new Uint8Array(ikili.length)
  for (let i = 0; i < ikili.length; i++) dizi[i] = ikili.charCodeAt(i)
  return dizi
}

export function b64urlYaz(veri: Uint8Array | string): string {
  const d = typeof veri === 'string' ? metinKod.encode(veri) : veri
  let ikili = ''
  for (const b of d) ikili += String.fromCharCode(b)
  return btoa(ikili).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const jsonCoz = (parca: string): Record<string, unknown> => JSON.parse(new TextDecoder().decode(b64urlCoz(parca)))

// --- 1. Kimlik jetonu --------------------------------------------------------

type Anahtarlar = { anahtarlar: Map<string, CryptoKey>; bitis: number }
let anahtarOnbellegi: Anahtarlar | null = null

async function anahtarlariAl(ag: Ag, simdi: number): Promise<Map<string, CryptoKey>> {
  if (anahtarOnbellegi && anahtarOnbellegi.bitis > simdi) return anahtarOnbellegi.anahtarlar
  const yanit = await ag(JWK_ADRESI)
  if (!yanit.ok) throw new Error(`JWK alınamadı: ${yanit.status}`)
  const { keys } = (await yanit.json()) as { keys: Array<JsonWebKey & { kid: string }> }
  const anahtarlar = new Map<string, CryptoKey>()
  for (const k of keys) {
    anahtarlar.set(k.kid, await crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']))
  }
  const yas = Number(/max-age=(\d+)/.exec(yanit.headers.get('cache-control') ?? '')?.[1] ?? 3600)
  anahtarOnbellegi = { anahtarlar, bitis: simdi + Math.min(yas, 6 * 3600) * 1000 }
  return anahtarlar
}

/** Testler için. */
export function _anahtarOnbelleginiSifirla(): void {
  anahtarOnbellegi = null
}

export type Kimlik = { uid: string }

/**
 * Doğrulanmış uid ya da `null`. Kurallardaki `dogrulanmis()` gibi: e-postası
 * doğrulanmamış e-posta/şifre hesabı kabul edilmez.
 */
export async function kimlikDogrula(jeton: string, proje: string, ag: Ag, simdi: number): Promise<Kimlik | null> {
  const parcalar = jeton.split('.')
  if (parcalar.length !== 3) return null
  try {
    const baslik = jsonCoz(parcalar[0]!)
    const yuk = jsonCoz(parcalar[1]!)
    if (baslik.alg !== 'RS256' || typeof baslik.kid !== 'string') return null
    const anahtar = (await anahtarlariAl(ag, simdi)).get(baslik.kid)
    if (!anahtar) return null
    const imzaGecerli = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      anahtar,
      b64urlCoz(parcalar[2]!),
      metinKod.encode(`${parcalar[0]}.${parcalar[1]}`),
    )
    if (!imzaGecerli) return null
    const sn = simdi / 1000
    const sub = yuk.sub
    if (yuk.aud !== proje || yuk.iss !== `https://securetoken.google.com/${proje}`) return null
    if (typeof yuk.exp !== 'number' || yuk.exp <= sn) return null
    if (typeof yuk.iat !== 'number' || yuk.iat > sn + 60) return null
    if (typeof sub !== 'string' || sub.length === 0 || sub.length > 128) return null
    const saglayici = (yuk.firebase as { sign_in_provider?: unknown } | undefined)?.sign_in_provider
    if (yuk.email_verified !== true && saglayici !== 'google.com' && saglayici !== 'apple.com') return null
    return { uid: sub }
  } catch {
    return null
  }
}

// --- 2. Hizmet hesabı erişim jetonu -------------------------------------------

export type HizmetHesabi = { client_email: string; private_key: string }

let erisimOnbellegi: { jeton: string; bitis: number } | null = null

export function _erisimOnbelleginiSifirla(): void {
  erisimOnbellegi = null
}

async function ozelAnahtar(pem: string): Promise<CryptoKey> {
  const govde = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(govde), (c) => c.charCodeAt(0))
  return crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
}

export async function imzaliJwt(hesap: HizmetHesabi, simdi: number): Promise<string> {
  const iat = Math.floor(simdi / 1000)
  const govde = `${b64urlYaz(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64urlYaz(
    JSON.stringify({ iss: hesap.client_email, scope: KAPSAMLAR, aud: TOKEN_ADRESI, iat, exp: iat + 3600 }),
  )}`
  const imza = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await ozelAnahtar(hesap.private_key), metinKod.encode(govde))
  return `${govde}.${b64urlYaz(new Uint8Array(imza))}`
}

export async function erisimJetonu(hesap: HizmetHesabi, ag: Ag, simdi: number): Promise<string> {
  if (erisimOnbellegi && erisimOnbellegi.bitis > simdi) return erisimOnbellegi.jeton
  const yanit = await ag(TOKEN_ADRESI, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: await imzaliJwt(hesap, simdi),
    }).toString(),
  })
  if (!yanit.ok) throw new Error(`Erişim jetonu alınamadı: ${yanit.status}`)
  const { access_token, expires_in } = (await yanit.json()) as { access_token: string; expires_in: number }
  erisimOnbellegi = { jeton: access_token, bitis: simdi + (expires_in - 60) * 1000 }
  return access_token
}
