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
): Promise<Sonuc<void>> {
  const kullanici = kimlik.mevcut()
  if (!kullanici) return basarisiz('yetki', 'Önce giriş yapmalısın.')
  const sonuc = await kimlik.hesabiSil(yenidenGiris)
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
