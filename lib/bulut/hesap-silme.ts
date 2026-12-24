import type { HesapSilmeSonucu, KimlikSaglayici } from './arayuzler/kimlik'
import type { RizaDeposu } from './arayuzler/riza'
import { basarisiz, tamamBos, type Sonuc } from './hata'
import { surenYazimlariBekle, yazimlariDurdur } from './silme-kapisi'

/**
 * Hesabı siler, ardından yalnız yerel çevrimiçi durumunu (yasal kabul kaydı) temizler.
 * Sıra önemli: silme başarısızsa kayıt yerinde kalır (hesap hâlâ var). Kullanıcının
 * uygulama verileri (denemeler, görevler…) bu işlevin kapsamında DEĞİLDİR.
 *
 * `yenidenGiris`: Apple'da `girisYap('apple')` olmalı (token iptali için taze yetki
 * kodu gerekir); girişin başarısızlığı fırlatılarak bildirilir.
 */
export async function hesabiSilVeTemizle(
  kimlik: KimlikSaglayici,
  depo: RizaDeposu,
  yenidenGiris: () => Promise<void>,
  /** Bulut yedeğini silen işlev; taze girişten sonra, hesaptan önce çalışır. */
  bulutuSil?: () => Promise<Sonuc<void>>,
): Promise<Sonuc<HesapSilmeSonucu>> {
  const kullanici = kimlik.mevcut()
  if (!kullanici) return basarisiz('yetki', 'Önce giriş yapmalısın.')
  const sonuc = await kimlik.hesabiSil(yenidenGiris, bulutuSil)
  if (sonuc.tamam) depo.temizle(kullanici.uid)
  return sonuc
}

/** Silme başlarken süren arka plan yazımının bitmesi için en çok beklenecek süre (ms). */
export const SUREN_YAZIM_BEKLEME_MS = 10_000

/**
 * Hesaptan önce silinecek çevrimiçi veriler, sırayla. `zorunlu` adımlardan biri
 * başarısızsa durur ve hata döner (hesap silinmez, veri yetim kalmaz);
 * `enIyiCaba` adımları sonucu etkilemez ama her biri kendi süresini sınırlamalıdır.
 *
 * Başlarken arka plan yazımları durur. Başarıda kapalı kalır (hesap birazdan
 * silinecek); silme sonunda başarısızsa `yazimlariSurdur` ile yeniden açılır.
 */
export function cevrimiciVeriSilici(
  uid: string,
  zorunlu: Array<() => Promise<Sonuc<void>>>,
  enIyiCaba: Array<() => Promise<void>>,
): { sil: () => Promise<Sonuc<void>>; yazimlariSurdur: () => void } {
  let ac: (() => void) | null = null
  return {
    sil: async () => {
      ac = yazimlariDurdur(uid)
      await surenYazimlariBekle(uid, SUREN_YAZIM_BEKLEME_MS)
      for (const adim of zorunlu) {
        const s = await adim()
        if (!s.tamam) return s
      }
      for (const adim of enIyiCaba) await adim()
      return tamamBos()
    },
    yazimlariSurdur: () => ac?.(),
  }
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

export type YenidenGirisAciklamasi = {
  baslik: string
  aciklama: string
  onayMetni: string
}

/**
 * Hesap silme onay penceresi: silmeyi onaylatır ve yeniden girişi tek pencerede
 * anlatır (eskiden "Evet, sil" ve "Devam" olarak iki pencereydi). Apple ve
 * Google'da çıkar; e-posta hesabında yeniden giriş ekranı açılmadığı için
 * `null` (mevcut tek onay akışı sürer).
 */
export function yenidenGirisAciklamasi(saglayici: 'google' | 'apple' | 'eposta'): YenidenGirisAciklamasi | null {
  if (saglayici === 'eposta') return null
  const ad = saglayici === 'apple' ? 'Apple' : 'Google'
  return {
    baslik: 'Hesap silinsin mi?',
    aciklama: `Çevrimiçi hesabın silinecek. Bu telefondaki Rabi verilerin silinmez. Bunun sen olduğunu doğrulamak için ${ad} ile bir kez daha giriş yapacaksın.`,
    onayMetni: 'Sil',
  }
}
