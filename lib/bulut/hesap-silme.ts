import type { KimlikSaglayici } from './arayuzler/kimlik'
import type { RizaDeposu } from './arayuzler/riza'
import { basarisiz, type Sonuc } from './hata'

/**
 * Hesabı siler, ardından yalnız yerel çevrimiçi durumunu (rıza) temizler.
 * Sıra önemli: silme başarısızsa rıza yerinde kalır (hesap hâlâ var). Kullanıcının
 * uygulama verileri (denemeler, görevler…) bu işlevin kapsamında DEĞİLDİR.
 *
 * `yenidenGiris`: Apple'da `girisYap('apple')` olmalı (token iptali için taze
 * yetki kodu gerekir); girişin başarısızlığı fırlatılarak bildirilir.
 */
export async function hesabiSilVeTemizle(
  kimlik: KimlikSaglayici,
  depo: RizaDeposu,
  yenidenGiris: () => Promise<void>,
  /** Bulut yedeğini silen işlev; taze girişten sonra, hesaptan önce çalışır. */
  bulutuSil?: () => Promise<Sonuc<void>>,
): Promise<Sonuc<void>> {
  const kullanici = kimlik.mevcut()
  if (!kullanici) return basarisiz('yetki', 'Önce giriş yapmalısın.')
  const sonuc = await kimlik.hesabiSil(yenidenGiris, bulutuSil)
  if (sonuc.tamam) depo.temizle(kullanici.uid)
  return sonuc
}

/** Sağlayıcıya uygun yeniden giriş: e-posta hesabında parola sorulmadığı için yok. */
export function yenidenGirisIslevi(
  kimlik: KimlikSaglayici,
  saglayici: 'google' | 'apple' | 'eposta',
): (() => Promise<void>) | null {
  if (saglayici === 'eposta') return null
  return async () => {
    const s = await kimlik.girisYap(saglayici)
    if (!s.tamam) throw s.hata
  }
}

/** "Az önce açılmış hesap" penceresi: bu sürede 13 altı beyanında hesap silinir. */
export const YENI_HESAP_SURESI = 24 * 60 * 60 * 1000

export type YasReddiSonucu = 'silindi' | 'silinemedi' | 'cikis'

/**
 * 13 yaş altı beyanı (Faz 0 kalanı): yeni açılmış hesap çıkışla kalmaz,
 * silinir (rıza hiç verilmediği için bulutta verisi yoktur). Silinemezse
 * (ör. çevrimdışı, taze giriş gerekli) yine çıkış yapılır ve çağıran bilgi
 * gösterir. Eskiden açılmış hesapta yalnız çıkış: o hesabın başka cihazda
 * 13+ beyanıyla verilmiş yedeği olabilir, tek yanlış dokunuşla silinmesin.
 */
export async function yasReddiniUygula(
  kimlik: KimlikSaglayici,
  depo: RizaDeposu,
  simdi: number = Date.now(),
): Promise<YasReddiSonucu> {
  const k = kimlik.mevcut()
  if (!k) return 'cikis'
  const yeni = k.olusturma !== undefined && simdi - k.olusturma >= 0 && simdi - k.olusturma < YENI_HESAP_SURESI
  if (yeni) {
    // Apple'da token iptali için taze yetki kodu şart; öbürlerinde hesap zaten taze.
    const yeniden = k.saglayici === 'apple' ? yenidenGirisIslevi(kimlik, 'apple') : null
    const s = await hesabiSilVeTemizle(kimlik, depo, yeniden ?? (async () => {}))
    if (s.tamam) return 'silindi'
  }
  if (kimlik.mevcut()) await kimlik.cikisYap()
  return yeni ? 'silinemedi' : 'cikis'
}
