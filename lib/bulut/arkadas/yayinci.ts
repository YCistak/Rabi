import type { ArkadasServisi } from '../arayuzler/arkadas'
import { basarisiz, type Sonuc } from '../hata'
import { bugun as bugunIso } from '../../utils'
import { haftalikOzetHesapla, ozetImzasi, type YerelOzetVerisi } from './ozet-hesap'

/**
 * Haftalık özeti buluta yayınlar (Spark yazma/okuma bütçesi için kısıtlı):
 *  - içerik (imza) değişmediyse yazılmaz;
 *  - son başarılı yazımdan `EN_SIK` süre geçmeden yeniden yazılmaz (`acil`
 *    ile atlanır: uygulama arka plana giderken son durum gitsin; `zorla`
 *    imzayı da atlar: kullanıcı "Yenile" dedi).
 * Her yazım 1 okuma (buluttaki özetle `max` birleştirme) + 1 yazma.
 * Durum yalnız bellekte; uygulama yeniden açılınca bir yazım olabilir (özet
 * belgesi `max` ile birleştiği için zararsız).
 *
 * `EN_SIK` önce 5 dk'ydı ve arka plan yayını 15 dk'da birdi: arkadaşın sayısı
 * 15-20 dk geç düşüyordu (cihaz testi 2026-12-16). Şimdi yerel veri değişince
 * yayın planlanır (`arkadas-arka-plan.ts`), en sık dakikada bir yazılır.
 */

export const EN_SIK = 60_000

export type YayinciGirdisi = {
  servis: ArkadasServisi
  uid: string
  veriOku: () => YerelOzetVerisi
  simdi?: () => number
  bugun?: () => string
  zorla?: boolean
  /** Bekleme süresini atlar, içerik aynıysa yine yazmaz. */
  acil?: boolean
}

const son = new Map<string, { imza: string; zaman: number }>()
/** Aynı hesap için süren yazım: üst üste iki yazım (iki okuma) olmasın. */
const suruyor = new Set<string>()

export type YayinSonucu = 'yazildi' | 'degismedi' | 'bekliyor'

export async function ozetiYayinla(g: YayinciGirdisi): Promise<Sonuc<YayinSonucu>> {
  const simdi = (g.simdi ?? Date.now)()
  const ozet = haftalikOzetHesapla(g.veriOku(), (g.bugun ?? bugunIso)(), g.uid)
  const imza = ozetImzasi(ozet)
  const onceki = son.get(g.uid)
  if (onceki && onceki.imza === imza && !g.zorla) return { tamam: true, deger: 'degismedi' }
  if (!g.zorla && !g.acil && onceki && simdi - onceki.zaman < EN_SIK) return { tamam: true, deger: 'bekliyor' }
  if (suruyor.has(g.uid)) return { tamam: true, deger: 'bekliyor' }
  suruyor.add(g.uid)
  try {
    const s = await g.servis.ozetYaz(ozet)
    if (!s.tamam) return basarisiz(s.hata.kod, s.hata.message)
    son.set(g.uid, { imza, zaman: simdi })
    return { tamam: true, deger: 'yazildi' }
  } finally {
    suruyor.delete(g.uid)
  }
}

/** `bekliyor` dönen yayının yeniden denenebileceği ana kalan süre (ms). */
export function yayinaKalan(uid: string, simdi: number = Date.now()): number {
  const onceki = son.get(uid)
  return onceki ? Math.max(0, EN_SIK - (simdi - onceki.zaman)) : 0
}

/** Çıkış/hesap silme sonrası: yeni oturum ilk yazımı atlamasın. */
export function yayinDurumunuSifirla(uid?: string): void {
  if (uid) son.delete(uid)
  else son.clear()
  if (!uid) suruyor.clear()
}

