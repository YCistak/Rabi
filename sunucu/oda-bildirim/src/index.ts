/**
 * Rabi ortak tur bildirim Worker'ı (Cloudflare Workers, ücretsiz plan).
 *
 *   POST /oda-degisti      Authorization: Bearer <Firebase kimlik jetonu>
 *                          {"kod": "ABCDEFGH23"}
 *   POST /istek-gonderildi Authorization: Bearer <Firebase kimlik jetonu>
 *                          {"hedef": "<alıcının uid'i>"}
 *   GET  /saglik           "tamam"
 *
 * Oda sahibi sayacı duraklatınca, sürdürünce ya da yeni tur başlatınca
 * uygulaması buraya "oda değişti" der. Worker jetonu doğrular, odayı
 * Realtime Database'den **kendisi** okur, istekçinin sahip olduğuna bakar ve
 * üyelerin cihaz jetonlarına (`odaJetonlari/{kod}`, istemcilere kapalı) FCM ile
 * gönderir.
 *
 * Arkadaşlık isteği: gönderen istek belgesini yazdıktan sonra buraya haber
 * verir. Worker belgeyi Firestore'dan **gönderenin kendi jetonuyla** okur
 * (Rules gönderene `get` izni veriyor; ek hizmet hesabı yetkisi gerekmez),
 * yeni değilse göndermez, alıcının cihaz jetonunu (`cihazJetonlari/{uid}`,
 * istemcilere kapalı) RTDB'den okuyup FCM ile bildirir.
 *
 * Hiçbir şey saklamaz. Kurulum: README.md.
 */
import { erisimJetonu, kimlikDogrula, type HizmetHesabi } from './jeton'
import { istekIletisi, odaIletileri, type HamCihazJetonu, type HamJeton, type HamOda } from './mesaj'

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
/** Firebase uid: harf/rakam, 1-128. */
const UID = /^[A-Za-z0-9]{1,128}$/
/** İstek bu kadar eskiyse bildirilmez (yeniden oynatma, eski istekle taciz). */
export const ISTEK_TAZELIK_MS = 10 * 60_000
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
  const yolu = url.pathname
  if (istek.method !== 'POST' || (yolu !== '/oda-degisti' && yolu !== '/istek-gonderildi')) return yanit(404, { hata: 'yok' }, cors)

  const jeton = /^Bearer (.+)$/.exec(istek.headers.get('authorization') ?? '')?.[1]
  const kimlik = jeton ? await kimlikDogrula(jeton, ortam.FIREBASE_PROJE, ag, simdi()) : null
  if (!kimlik || !jeton) return yanit(401, { hata: 'kimlik' }, cors)
  if (yolu === '/istek-gonderildi') return istekGonderildi(istek, ortam, ag, simdi, kimlik.uid, jeton, cors)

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

type FirestoreBelgesi = { fields?: Record<string, { stringValue?: string; timestampValue?: string }> }

async function istekGonderildi(
  istek: Request,
  ortam: Ortam,
  ag: Ag,
  simdi: () => number,
  gonderen: string,
  kimlikJetonu: string,
  cors: Record<string, string>,
): Promise<Response> {
  let hedef: unknown
  try {
    hedef = ((await istek.json()) as { hedef?: unknown }).hedef
  } catch {
    hedef = null
  }
  if (typeof hedef !== 'string' || !UID.test(hedef) || hedef === gonderen) return yanit(400, { hata: 'hedef' }, cors)

  // İstek gerçekten var mı ve yeni mi: gönderenin kendi yetkisiyle okunur.
  const belgeAdresi = `https://firestore.googleapis.com/v1/projects/${ortam.FIREBASE_PROJE}/databases/(default)/documents/istekler/${hedef}/gelen/${gonderen}`
  const b = await ag(belgeAdresi, { headers: { authorization: `Bearer ${kimlikJetonu}` } })
  if (!b.ok) return yanit(404, { hata: 'istek' }, cors)
  const alanlar = ((await b.json()) as FirestoreBelgesi).fields ?? {}
  const ad = alanlar.gonderen_adi?.stringValue ?? ''
  const olusturma = Date.parse(alanlar.olusturma?.timestampValue ?? '')
  const t = simdi()
  if (!Number.isFinite(olusturma) || t - olusturma > ISTEK_TAZELIK_MS) return yanit(409, { hata: 'eski' }, cors)

  const imza = `istek:${hedef}:${gonderen}:${olusturma}`
  for (const [k, z] of gonderilenler) if (t - z > TEKRAR_PENCERESI_MS) gonderilenler.delete(k)
  if (gonderilenler.has(imza)) return yanit(200, { gonderilen: 0, tekrar: true }, cors)
  gonderilenler.set(imza, t)

  const hesap = JSON.parse(ortam.FIREBASE_HIZMET_HESABI) as HizmetHesabi
  const erisim = await erisimJetonu(hesap, ag, t)
  const db = ortam.VERITABANI_ADRESI.replace(/\/$/, '')
  const yetki = { authorization: `Bearer ${erisim}` }
  const j = await ag(`${db}/cihazJetonlari/${hedef}.json`, { headers: yetki })
  if (!j.ok) throw new Error(`RTDB okunamadı: ${j.status}`)
  const ileti = istekIletisi((await j.json()) as HamCihazJetonu | null, ad)
  if (!ileti) return yanit(200, { gonderilen: 0 }, cors)
  const y = await ag(`https://fcm.googleapis.com/v1/projects/${ortam.FIREBASE_PROJE}/messages:send`, {
    method: 'POST',
    headers: { ...yetki, 'content-type': 'application/json' },
    body: JSON.stringify({ message: ileti }),
  })
  // Uygulama silinmiş ya da jeton yenilenmiş: kaydı temizle.
  if (y.status === 404) await ag(`${db}/cihazJetonlari/${hedef}.json`, { method: 'DELETE', headers: yetki }).catch(() => undefined)
  return yanit(200, { gonderilen: y.ok ? 1 : 0 }, cors)
}

export default {
  fetch: (istek: Request, ortam: Ortam) => isle(istek, ortam),
}
