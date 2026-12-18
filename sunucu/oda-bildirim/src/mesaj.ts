/**
 * Odanın son hâlinden üyelere gidecek FCM iletileri (saf, sınanır). Worker
 * odayı kendisi okur; istemcinin söylediğine güvenmez.
 *
 * Biçimler:
 * - Android: yalnız veri, yüksek öncelik. `OdaBildirimServisi` eski zili iptal
 *   eder, işleyen turda yenisini kurar (görev silinmiş olsa da).
 * - iOS: (1) görünür bildirim, `mutable-content` ile; bildirim eklentisi
 *   (`ios/App/BildirimEklentisi`) eski zili iptal edip yenisini kurar.
 *   (2) Canlı etkinlik jetonu varsa kartın güncellemesi (`live_activity_token`).
 */

export type HamSayac = {
  durum?: unknown
  asama?: unknown
  toplam_sn?: unknown
  kalan_sn?: unknown
  baslangic?: unknown
  tur_baslangic?: unknown
  surum?: unknown
}

export type HamOda = {
  sahip?: unknown
  izinli?: Record<string, unknown>
  uyeler?: Record<string, { ad?: unknown } | undefined>
  sayac?: HamSayac
  resim?: Record<string, unknown>
}

export type HamJeton = { platform?: unknown; fcm?: unknown; etkinlik?: unknown; ad?: unknown }

export type FcmIletisi = { uid: string; message: Record<string, unknown> }

/** Swift'in `Date` çözücüsü varsayılan olarak 2001-01-01'den saniye bekler. */
const APPLE_DONEMI_SN = 978_307_200
const RESIM = /^rabi-[0-9]{2}$/
const AD = /^[a-z0-9_.]{3,20}$/

const metin = (v: unknown): string | null => (typeof v === 'string' ? v : null)
const sayi = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export type OdaOlayi = 'duraklatti' | 'surdurdu' | 'yeniTur' | 'mola'

export function olayBul(s: HamSayac): OdaOlayi | null {
  if (s.durum === 'duraklatildi') return 'duraklatti'
  if (s.durum !== 'calisiyor') return null
  if (s.baslangic === s.tur_baslangic) return s.asama === 'mola' ? 'mola' : 'yeniTur'
  return 'surdurdu'
}

const OLAY_METNI: Record<OdaOlayi, string> = {
  duraklatti: 'sayacı duraklattı',
  surdurdu: 'sayacı sürdürdü',
  yeniTur: 'yeni tur başlattı',
  mola: 'molayı başlattı',
}

export function odaIletileri(
  kod: string,
  oda: HamOda,
  jetonlar: Record<string, HamJeton | undefined> | null,
  gonderen: string,
  simdiMs: number,
): FcmIletisi[] {
  const s = oda.sayac
  if (!s || !jetonlar) return []
  const olay = olayBul(s)
  const toplam = sayi(s.toplam_sn)
  const kalan = sayi(s.kalan_sn)
  const baslangic = sayi(s.baslangic)
  const surum = sayi(s.surum)
  if (!olay || toplam === null || kalan === null || baslangic === null || surum === null) return []
  const bitisMs = s.durum === 'calisiyor' ? baslangic + kalan * 1000 : null
  // Tur bitmiş: düzeltilecek zil yok.
  if (bitisMs !== null && bitisMs <= simdiMs) return []

  const izinli = Object.values(oda.izinli ?? {}).filter((u): u is string => typeof u === 'string')
  const adBul = (uid: string): string | null => {
    const ad = metin(oda.uyeler?.[uid]?.ad) ?? metin(jetonlar[uid]?.ad)
    return ad && AD.test(ad) ? ad : null
  }
  const gonderenAd = adBul(gonderen)
  const mola = s.asama === 'mola'
  const tur = `${kod}:${surum}`
  const veri = { rabi: 'oda', kod, tur, durum: String(s.durum), bitis: String(bitisMs ?? 0), mola: mola ? '1' : '0' }
  const govde = gonderenAd ? `@${gonderenAd} ${OLAY_METNI[olay]}` : `Oda sahibi ${OLAY_METNI[olay]}`

  const iletiler: FcmIletisi[] = []
  for (const uid of izinli) {
    if (uid === gonderen) continue
    const j = jetonlar[uid]
    const fcm = metin(j?.fcm)
    if (!j || !fcm) continue
    if (j.platform === 'android') {
      iletiler.push({ uid, message: { token: fcm, data: veri, android: { priority: 'HIGH', ttl: '600s' } } })
      continue
    }
    if (j.platform !== 'ios') continue
    iletiler.push({
      uid,
      message: {
        token: fcm,
        data: veri,
        apns: {
          headers: { 'apns-push-type': 'alert', 'apns-priority': '10' },
          payload: { aps: { alert: { title: 'Rabi', body: govde }, 'mutable-content': 1, 'thread-id': `oda-${kod}` } },
        },
      },
    })
    const etkinlik = metin(j.etkinlik)
    if (!etkinlik) continue
    // Kart: alanlar `PomodoroEtkinligi.ContentState` ile birebir (iOS `odaGoster`).
    const kisiler = [uid, ...izinli.filter((u) => u !== uid)].flatMap((u) => {
      const ad = adBul(u)
      return ad ? [{ u, ad }] : []
    })
    const ilkDort = kisiler.slice(0, 4)
    const durum = {
      bitis: bitisMs === null ? null : bitisMs / 1000 - APPLE_DONEMI_SN,
      donukKalan: bitisMs === null ? kalan : 0,
      toplam,
      asama: mola ? 'Mola' : 'Çalışma',
      mola,
      oda: {
        tur,
        sahip: false,
        kisi: Math.max(1, kisiler.length),
        harfler: ilkDort.map((k) => k.ad.charAt(0).toUpperCase()),
        resimler: ilkDort.map((k) => {
          const r = metin(oda.resim?.[k.u])
          return r && RESIM.test(r) ? r : ''
        }),
      },
    }
    const aps: Record<string, unknown> = { timestamp: Math.floor(simdiMs / 1000), event: 'update', 'content-state': durum }
    if (bitisMs !== null) aps['stale-date'] = Math.ceil(bitisMs / 1000)
    iletiler.push({
      uid,
      message: { token: fcm, apns: { live_activity_token: etkinlik, headers: { 'apns-priority': '10' }, payload: { aps } } },
    })
  }
  return iletiler
}

// --- Arkadaşlık isteği --------------------------------------------------------

/** `cihazJetonlari/{uid}`: `database.rules.json` ile birebir. */
export type HamCihazJetonu = { platform?: unknown; fcm?: unknown }

/**
 * Arkadaşlık isteği bildirimi (saf). Görünür bildirim: uygulama kapalı ya da
 * arka plandayken sistem gösterir; öndeyken iOS'ta gösterilmez
 * (`FirebaseMessaging.presentationOptions: []`), uygulama içi kart iner.
 * Android ve iOS yerli işleyicileri `rabi: 'istek'` verisini yok sayar
 * (yalnız `oda` işlenir); bildirime dokununca uygulama açılır.
 */
export function istekIletisi(jeton: HamCihazJetonu | null, gonderenAdi: string): Record<string, unknown> | null {
  const fcm = metin(jeton?.fcm)
  if (!jeton || !fcm || !AD.test(gonderenAdi)) return null
  const govde = `@${gonderenAdi} seni arkadaş olarak eklemek istiyor`
  const veri = { rabi: 'istek' }
  if (jeton.platform === 'android') {
    return { token: fcm, data: veri, notification: { title: 'Rabi', body: govde }, android: { priority: 'HIGH', ttl: '86400s' } }
  }
  if (jeton.platform !== 'ios') return null
  return {
    token: fcm,
    data: veri,
    apns: {
      headers: { 'apns-push-type': 'alert', 'apns-priority': '10' },
      payload: { aps: { alert: { title: 'Rabi', body: govde }, sound: 'default', 'thread-id': 'arkadas-istegi' } },
    },
  }
}
