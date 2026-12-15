import type { OdaGorunumu, OdaSayaci } from '../arayuzler/oda'
import { odaBayatMi, sayacHesapla } from './mantik'
import { DOGRULAMA_OMRU_MS, kalanSureyiUyarla, seansTaslagi, turBitisi, yenisindenOnceBittiMi, type IzlenenTur, type SeansTaslagi } from './tur-takibi'

/**
 * Süren ortak turun cihazdaki kaydı: uygulama öldürülüp açılınca odaya dönülür
 * ya da bu arada biten tur yazılır. Cihaz başına durum; yedeğe ve eşitlemeye
 * girmez (`rabi-cevrimici-profil` gibi `ANAHTARLAR`da değil).
 */
export const ODA_TURU_ANAHTARI = 'rabi-oda-turu'

export type TurKaydi = IzlenenTur & {
  uid: string
  kod: string
  /** Kullanıcı odadan çıktı; yalnız biten turun doğrulanması kaldı. */
  ayrildi: boolean
  /** Sunucu saati - telefon saati. */
  saatFarki: number
}

const sayi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function gecerliMi(v: unknown): v is TurKaydi {
  const k = v as TurKaydi | null
  const s = k?.sayac as OdaSayaci | undefined
  return (
    !!k && !!s && typeof k.uid === 'string' && typeof k.kod === 'string' && sayi(k.ilkKalan) && sayi(k.saatFarki) &&
    (s.durum === 'calisiyor' || s.durum === 'duraklatildi') && (s.asama === 'calisma' || s.asama === 'mola') &&
    sayi(s.toplamSn) && sayi(s.kalanSn) && sayi(s.baslangic) && sayi(s.turBaslangic) && sayi(s.surum)
  )
}

function oku(): TurKaydi[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(ODA_TURU_ANAHTARI) ?? '[]')
    return Array.isArray(v) ? v.filter(gecerliMi) : []
  } catch {
    return []
  }
}

function yaz(liste: TurKaydi[]): void {
  try {
    if (liste.length === 0) localStorage.removeItem(ODA_TURU_ANAHTARI)
    else localStorage.setItem(ODA_TURU_ANAHTARI, JSON.stringify(liste))
  } catch {
    // Depo kapalı: tur yalnız uygulama yaşadıkça sürer.
  }
}

export const turKayitlari = {
  oku: (uid: string): TurKaydi[] => oku().filter((k) => k.uid === uid),
  koy: (k: TurKaydi): void => yaz([...oku().filter((o) => o.uid !== k.uid || o.kod !== k.kod), k]),
  /** `surum` verilirse yalnız o tur: gecikmeli silme yeni turun kaydını götürmesin. */
  sil: (uid: string, kod: string, surum?: number): void =>
    yaz(oku().filter((o) => o.uid !== uid || o.kod !== kod || (surum !== undefined && o.sayac.surum !== surum))),
  /** Açılışta: yerli sayaç ve bitiş bildirimi bu tura ait, temizlenmemeli. */
  surenVarMi: (): boolean =>
    oku().some((k) => !k.ayrildi && (k.sayac.durum === 'duraklatildi' || turBitisi(k.sayac) > Date.now() + k.saatFarki)),
}

/** Aynı tur iki kez yazılamasın: kimlik turdan türer, geçmişe eklerken bakılır. */
export const odaSeansKimligi = (kod: string, surum: number) => `oda-${kod}-${surum}`

/**
 * `bekle`: sunucuya ulaşılamadı, kayıt dursun. `don`: odada süren tur var.
 * `bitir`: kayıt kapanır, `seans` varsa yazılır.
 */
export type KayitKarari = { tur: 'bekle' } | { tur: 'don'; seans: SeansTaslagi | null } | { tur: 'bitir'; seans: SeansTaslagi | null }

/** `oda`: sunucudaki son hâl; oda yoksa `null`, sunucuya ulaşılamadıysa `undefined`. */
export function kayitKarari(k: TurKaydi, oda: OdaGorunumu | null | undefined, sunucuSimdi: number): KayitKarari {
  const bilinenBitti = sayacHesapla(k.sayac, sunucuSimdi).durum === 'bitti'
  if (oda === undefined) {
    if (!bilinenBitti || sunucuSimdi - turBitisi(k.sayac) <= DOGRULAMA_OMRU_MS) return { tur: 'bekle' }
    return { tur: 'bitir', seans: seansTaslagi(k) }
  }
  const s = oda?.sayac
  if (!oda || !s) return { tur: 'bitir', seans: bilinenBitti ? seansTaslagi(k) : null }
  const g = sayacHesapla(s, sunucuSimdi)
  const ayniTur = s.surum === k.sayac.surum
  const bitti = ayniTur ? g.durum === 'bitti' : yenisindenOnceBittiMi(k.sayac, s)
  const izlenen = ayniTur ? { sayac: s, ilkKalan: kalanSureyiUyarla(k.ilkKalan, k.sayac, s) } : k
  const seans = bitti ? seansTaslagi(izlenen) : null
  return { tur: g.durum !== 'bitti' && !k.ayrildi && !odaBayatMi(oda.olusturma, sunucuSimdi) ? 'don' : 'bitir', seans }
}
