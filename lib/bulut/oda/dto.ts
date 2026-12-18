import type { OdaDurumu, OdaGorunumu, OdaSayaci, OdaUyesi, SayacAsamasi, SayacDurumu, SureOnerisi } from '../arayuzler/oda'
import { ODA_ATILAN, ODA_KAPASITESI, SAYAC_ASAMALARI, SAYAC_DURUMLARI, UYE_DURUMLARI } from '../sozlesme/oda-yollar'
import { uyeleriSirala } from './mantik'
import { profilResmiBicimiGecerli } from '../../profil-resmi'

/**
 * RTDB ham verisi ↔ arayüz tipleri (SDK'sız, sınanabilir). Ham veri güvenilmez
 * sayılır: bozuk alan olan üye/sayaç sessizce atlanır (kural zaten doğrular;
 * bu, kural dışı yazılmış eski/elle kayıtlara karşı savunmadır).
 */

type Ham = Record<string, unknown>
const nesne = (v: unknown): Ham | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Ham) : null)
const sayi = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const enumMu = <T extends string>(v: unknown, liste: readonly T[]): v is T => typeof v === 'string' && (liste as readonly string[]).includes(v)

export function sayacOku(ham: unknown): OdaSayaci | null {
  const o = nesne(ham)
  if (!o) return null
  const toplamSn = sayi(o.toplam_sn)
  const kalanSn = sayi(o.kalan_sn)
  const baslangic = sayi(o.baslangic)
  const turBaslangic = sayi(o.tur_baslangic)
  const surum = sayi(o.surum)
  if (toplamSn === null || kalanSn === null || baslangic === null || turBaslangic === null || surum === null) return null
  if (!enumMu<SayacDurumu>(o.durum, SAYAC_DURUMLARI) || !enumMu<SayacAsamasi>(o.asama, SAYAC_ASAMALARI)) return null
  return { durum: o.durum, asama: o.asama, toplamSn, kalanSn, baslangic, turBaslangic, surum }
}

export function sureOnerisiOku(uid: string, ham: unknown): SureOnerisi | null {
  const o = nesne(ham)
  if (!o || typeof o.kimlik !== 'string') return null
  const toplamSn = sayi(o.toplamSn)
  const surum = sayi(o.surum)
  const zaman = sayi(o.zaman)
  if (toplamSn === null || surum === null || zaman === null) return null
  return { uid, kimlik: o.kimlik, toplamSn, surum, zaman }
}

export function sureOnerileriniOku(ham: unknown): SureOnerisi[] {
  return Object.entries(nesne(ham) ?? {}).flatMap(([uid, v]) => sureOnerisiOku(uid, v) ?? [])
}

/** Sayaç niyeti → RTDB alanları; zaman damgaları çağıranın verdiği değerlerdir. */
export function sayacYaz(
  s: Pick<OdaSayaci, 'durum' | 'asama' | 'toplamSn' | 'kalanSn' | 'surum'>,
  baslangic: unknown,
  turBaslangic: unknown,
): Record<string, unknown> {
  return {
    durum: s.durum,
    asama: s.asama,
    toplam_sn: s.toplamSn,
    kalan_sn: s.kalanSn,
    baslangic,
    tur_baslangic: turBaslangic,
    surum: s.surum,
  }
}

export function uyeYaz(kullaniciAdi: string, durum: OdaDurumu, katilma: unknown): Record<string, unknown> {
  return { ad: kullaniciAdi, durum, katilma }
}

/** `izinli` slotlarından uid listesi (slot sırasıyla). */
export function izinliOku(ham: unknown): Array<{ slot: string; uid: string }> {
  const o = nesne(ham)
  if (!o) return []
  return Object.keys(o)
    .filter((s) => /^u[0-5]$/.test(s) && typeof o[s] === 'string')
    .sort()
    .slice(0, ODA_KAPASITESI)
    .map((slot) => ({ slot, uid: o[slot] as string }))
}

/** Boş slot adı; yoksa `null` (oda dolu). */
export function bosSlot(izinli: ReadonlyArray<{ slot: string }>): string | null {
  const dolu = new Set(izinli.map((i) => i.slot))
  for (let i = 0; i < ODA_KAPASITESI; i++) if (!dolu.has(`u${i}`)) return `u${i}`
  return null
}

export function odaGorunumuOku(kod: string, ham: unknown): OdaGorunumu | null {
  const o = nesne(ham)
  if (!o || typeof o.sahip !== 'string') return null
  const uyeHam = nesne(o.uyeler) ?? {}
  const uyeler: OdaUyesi[] = []
  for (const [uid, v] of Object.entries(uyeHam)) {
    const u = nesne(v)
    const katilma = u ? sayi(u.katilma) : null
    if (!u || katilma === null || typeof u.ad !== 'string' || !enumMu<OdaDurumu>(u.durum, UYE_DURUMLARI)) continue
    uyeler.push({ uid, kullaniciAdi: u.ad, durum: u.durum, katilma })
  }
  return {
    kod,
    sahip: o.sahip,
    olusturma: sayi(o.olusturma) ?? 0,
    izinli: izinliOku(o.izinli).map((i) => i.uid),
    uyeler: uyeleriSirala(uyeler),
    sayac: sayacOku(o.sayac),
    resimler: resimleriOku(o.resim),
    kopuklar: kopuklariOku(o.kopuk),
    atilanlar: Object.keys(kopuklariOku(o[ODA_ATILAN])),
  }
}

/** `kopuk/{uid}` → uid → kopma anı; sayı olmayan atlanır. */
export function kopuklariOku(ham: unknown): Record<string, number> {
  const sonuc: Record<string, number> = {}
  for (const [uid, v] of Object.entries(nesne(ham) ?? {})) {
    const n = sayi(v)
    if (n !== null) sonuc[uid] = n
  }
  return sonuc
}

/** `resim/{uid}` → uid → kimlik; biçimi bozuk olan atlanır. */
export function resimleriOku(ham: unknown): Record<string, string> {
  const o = nesne(ham)
  const sonuc: Record<string, string> = {}
  for (const [uid, r] of Object.entries(o ?? {})) if (profilResmiBicimiGecerli(r)) sonuc[uid] = r
  return sonuc
}
