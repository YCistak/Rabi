import type { ArkadasServisi } from '../arayuzler/arkadas'
import { basarisiz, type Sonuc } from '../hata'
import { bugun as bugunIso } from '../../utils'
import { haftalikOzetHesapla, ozetImzasi, type YerelOzetVerisi } from './ozet-hesap'

/**
 * Haftalık özeti buluta yayınlar (Spark yazma/okuma bütçesi için kısıtlı):
 *  - içerik (imza) değişmediyse yazılmaz;
 *  - son başarılı yazımdan `EN_SIK` süre geçmeden yeniden yazılmaz (`zorla`
 *    ile atlanır, ör. kullanıcı "Yenile" dedi).
 * Durum yalnız bellekte; uygulama yeniden açılınca bir yazım olabilir (özet
 * belgesi `max` ile birleştiği için zararsız, 1 okuma + 1 yazma).
 */

export const EN_SIK = 5 * 60_000

export type YayinciGirdisi = {
  servis: ArkadasServisi
  uid: string
  veriOku: () => YerelOzetVerisi
  simdi?: () => number
  bugun?: () => string
  zorla?: boolean
}

const son = new Map<string, { imza: string; zaman: number }>()

export type YayinSonucu = 'yazildi' | 'degismedi' | 'bekliyor'

export async function ozetiYayinla(g: YayinciGirdisi): Promise<Sonuc<YayinSonucu>> {
  const simdi = (g.simdi ?? Date.now)()
  const ozet = haftalikOzetHesapla(g.veriOku(), (g.bugun ?? bugunIso)(), g.uid)
  const imza = ozetImzasi(ozet)
  const onceki = son.get(g.uid)
  if (!g.zorla && onceki && simdi - onceki.zaman < EN_SIK) return { tamam: true, deger: 'bekliyor' }
  if (onceki && onceki.imza === imza && !g.zorla) return { tamam: true, deger: 'degismedi' }
  const s = await g.servis.ozetYaz(ozet)
  if (!s.tamam) return basarisiz(s.hata.kod, s.hata.message)
  son.set(g.uid, { imza, zaman: simdi })
  return { tamam: true, deger: 'yazildi' }
}

/** Çıkış/hesap silme sonrası: yeni oturum ilk yazımı atlamasın. */
export function yayinDurumunuSifirla(uid?: string): void {
  if (uid) son.delete(uid)
  else son.clear()
}

