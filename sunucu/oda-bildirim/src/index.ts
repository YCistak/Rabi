/**
 * Rabi ortak tur bildirim Worker'ı (Cloudflare Workers, ücretsiz plan).
 *
 *   POST /oda-degisti   Authorization: Bearer <Firebase kimlik jetonu>
 *                       {"kod": "ABCDEFGH23"}
 *   GET  /saglik        "tamam"
 *
 * Oda sahibi sayacı duraklatınca, sürdürünce ya da yeni tur başlatınca
 * uygulaması buraya "oda değişti" der. Worker jetonu doğrular, odayı
 * Realtime Database'den **kendisi** okur, istekçinin sahip olduğuna bakar ve
 * üyelerin cihaz jetonlarına (`odaJetonlari/{kod}`, istemcilere kapalı) FCM ile
 * gönderir. Hiçbir şey saklamaz. Kurulum: README.md.
 */
import { erisimJetonu, kimlikDogrula, type HizmetHesabi } from './jeton'
import { odaIletileri, type HamJeton, type HamOda } from './mesaj'

export interface Ortam {
  FIREBASE_PROJE: string
  VERITABANI_ADRESI: string
  /** Virgülle: WebView kökenleri (`capacitor://localhost,https://localhost`). */
  IZINLI_KOKENLER?: string
  /** Hizmet hesabı JSON'u (Worker sırrı; depoya girmez). */
  FIREBASE_HIZMET_HESABI: string
}

type Ag = typeof fetch

const KOD = /^[A-HJ-NP-Z2-9]{10}$/
/** Aynı sayaç değişikliği iki kez gelirse (yeniden deneme) ikinci kez gönderilmez. */
const TEKRAR_PENCERESI_MS = 60_000
const gonderilenler = new Map<string, number>()

function kokenBasliklari(istek: Request, ortam: Ortam): Record<string, string> {
  const koken = istek.headers.get('origin') ?? ''
  const izinli = (ortam.IZINLI_KOKENLER ?? '').split(',').map((k) => k.trim()).filter(Boolean)
  if (!izinli.includes(koken)) return {}
  return {
    'access-control-allow-origin': koken,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
  }
}

const yanit = (durum: number, govde: unknown, basliklar: Record<string, string>) =>
  new Response(typeof govde === 'string' ? govde : JSON.stringify(govde), {
    status: durum,
    headers: { 'content-type': typeof govde === 'string' ? 'text/plain; charset=utf-8' : 'application/json', ...basliklar },
  })

export async function isle(istek: Request, ortam: Ortam, ag: Ag = fetch, simdi: () => number = Date.now): Promise<Response> {
  const url = new URL(istek.url)
  const cors = kokenBasliklari(istek, ortam)
  if (istek.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (istek.method === 'GET' && url.pathname === '/saglik') return yanit(200, 'tamam', cors)
  if (istek.method !== 'POST' || url.pathname !== '/oda-degisti') return yanit(404, { hata: 'yok' }, cors)

  const jeton = /^Bearer (.+)$/.exec(istek.headers.get('authorization') ?? '')?.[1]
  const kimlik = jeton ? await kimlikDogrula(jeton, ortam.FIREBASE_PROJE, ag, simdi()) : null
  if (!kimlik) return yanit(401, { hata: 'kimlik' }, cors)

  let kod: unknown
  try {
    kod = ((await istek.json()) as { kod?: unknown }).kod
  } catch {
    kod = null
  }
  if (typeof kod !== 'string' || !KOD.test(kod)) return yanit(400, { hata: 'kod' }, cors)

  const hesap = JSON.parse(ortam.FIREBASE_HIZMET_HESABI) as HizmetHesabi
  const erisim = await erisimJetonu(hesap, ag, simdi())
  const db = ortam.VERITABANI_ADRESI.replace(/\/$/, '')
  const yetki = { authorization: `Bearer ${erisim}` }
  const oku = async <T>(yol: string): Promise<T | null> => {
    const y = await ag(`${db}/${yol}.json`, { headers: yetki })
    if (!y.ok) throw new Error(`RTDB okunamadı: ${y.status}`)
    return (await y.json()) as T | null
  }
  const sil = (yol: string) => ag(`${db}/${yol}.json`, { method: 'DELETE', headers: yetki }).catch(() => undefined)

  const oda = await oku<HamOda>(`odalar/${kod}`)
  if (!oda) {
    // Oda kapanmış: artık jetonlar da kalmasın.
    await sil(`odaJetonlari/${kod}`)
    return yanit(404, { hata: 'oda' }, cors)
  }
  if (oda.sahip !== kimlik.uid) return yanit(403, { hata: 'sahip' }, cors)

  const s = oda.sayac
  const imza = `${kod}:${s?.surum}:${s?.durum}:${s?.baslangic}`
  const t = simdi()
  for (const [k, z] of gonderilenler) if (t - z > TEKRAR_PENCERESI_MS) gonderilenler.delete(k)
  if (gonderilenler.has(imza)) return yanit(200, { gonderilen: 0, tekrar: true }, cors)
  gonderilenler.set(imza, t)

  const jetonlar = await oku<Record<string, HamJeton>>(`odaJetonlari/${kod}`)
  const iletiler = odaIletileri(kod, oda, jetonlar, kimlik.uid, t)
  const fcm = `https://fcm.googleapis.com/v1/projects/${ortam.FIREBASE_PROJE}/messages:send`
  let gonderilen = 0
  const gecersiz = new Set<string>()
  await Promise.all(
    iletiler.map(async (i) => {
      const y = await ag(fcm, {
        method: 'POST',
        headers: { ...yetki, 'content-type': 'application/json' },
        body: JSON.stringify({ message: i.message }),
      })
      if (y.ok) gonderilen++
      // Uygulama silinmiş ya da jeton yenilenmiş: kaydı temizle.
      else if (y.status === 404) gecersiz.add(i.uid)
    }),
  )
  await Promise.all([...gecersiz].map((u) => sil(`odaJetonlari/${kod}/${u}`)))
  return yanit(200, { gonderilen }, cors)
}

export default {
  fetch: (istek: Request, ortam: Ortam) => isle(istek, ortam),
}
