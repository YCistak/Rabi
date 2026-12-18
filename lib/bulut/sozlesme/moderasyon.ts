/**
 * Moderasyon belgesi (sözleşme §6'nın uygulaması): yol, alan adları ve saf
 * karar işlevleri — TEK kaynak. `firestore.rules` aynı adları tekrarlar;
 * `moderasyon-sozlesme.test.ts` kural dosyasını metin olarak okuyup denetler.
 *
 * Ayrı yönetim paneli yok: yönetici Firebase konsolunda
 * `kullanicilar/{uid}/moderasyon/durum` belgesine alan yazar. Kullanıcı bu
 * belgeyi OKUYABİLİR ama yazamaz/silemez (Rules); alanlar konsoldan elle
 * yazıldığı için düz (iç içe harita yok) ve her biri isteğe bağlıdır.
 */

import { KULLANICILAR_KOLEKSIYONU } from './yollar'

export { KULLANICILAR_KOLEKSIYONU }
export const MODERASYON_KOLEKSIYONU = 'moderasyon'
export const MODERASYON_BELGESI = 'durum'

/**
 * Alanlar (hepsi isteğe bağlı):
 *   uyari               string    kullanıcıya gösterilecek uyarı metni
 *   uyari_tarihi        timestamp uyarının tarihi; cihaz aynı tarihi bir kez gösterir
 *   ad_degistir_tarihi  timestamp doluysa kullanıcı adını yeniden seçmek zorunda;
 *                       kullanıcı bu tarihten SONRA ad seçtiyse (profil `ad_degisim`)
 *                       zorunluluk kendiliğinden biter, istemci alan silemez
 *   askida              bool      true ise hesap askıda
 *   askida_nedeni       string    isteğe bağlı, kullanıcıya gösterilir
 */
export const MODERASYON_ALANLARI = ['uyari', 'uyari_tarihi', 'ad_degistir_tarihi', 'askida', 'askida_nedeni'] as const

export const UYARI_EN_COK = 1000
export const NEDEN_EN_COK = 300

export type Uyari = { metin: string; tarih: number }

export type ModerasyonDurumu = {
  uyari: Uyari | null
  /** Yöneticinin ad değişimi istediği an (epoch ms); yoksa `null`. */
  adDegistirTarihi: number | null
  askida: boolean
  askidaNedeni: string | null
}

export const bosModerasyon: ModerasyonDurumu = { uyari: null, adDegistirTarihi: null, askida: false, askidaNedeni: null }

function metinMi(v: unknown, enCok: number): v is string {
  return typeof v === 'string' && v.trim() !== '' && v.length <= enCok
}

/**
 * Ham belge alanlarından durum üretir. `zamanMs` Firestore `Timestamp`'ini
 * epoch ms'ye çeviren adapter işlevidir (Firebase tipi buraya sızmaz); elle
 * yazılmış bozuk alan (yanlış tür) yok sayılır, uygulama çökmez.
 */
export function moderasyonuCoz(ham: Record<string, unknown> | undefined, zamanMs: (v: unknown) => number | null): ModerasyonDurumu {
  if (!ham) return bosModerasyon
  const tarih = zamanMs(ham.uyari_tarihi)
  return {
    // Tarihsiz uyarı gösterilmez: "görüldü" ayrımı tarihe bağlı, yoksa her açılışta çıkardı.
    uyari: metinMi(ham.uyari, UYARI_EN_COK) && tarih !== null ? { metin: ham.uyari.trim(), tarih } : null,
    adDegistirTarihi: zamanMs(ham.ad_degistir_tarihi),
    askida: ham.askida === true,
    askidaNedeni: ham.askida === true && metinMi(ham.askida_nedeni, NEDEN_EN_COK) ? ham.askida_nedeni.trim() : null,
  }
}

/** Uyarı bu cihazda daha önce (aynı tarihle) görülmediyse gösterilir. */
export function uyariGosterilsinMi(m: ModerasyonDurumu, gorulenTarih: number | null): boolean {
  return m.uyari !== null && (gorulenTarih === null || m.uyari.tarih > gorulenTarih)
}

/**
 * Kullanıcı yeni ad seçmek zorunda mı: yönetici tarih koymuş ve profildeki son
 * ad değişimi ondan önce. Rules `moderasyonEngeli()` ile aynı koşul.
 * `adDegisim` bilinmiyorsa (profil yok) zorunlu sayılmaz: seçilecek ad zaten
 * ilk seçimdir.
 */
export function adDegistirmeZorunluMu(m: ModerasyonDurumu, adDegisim: number | null): boolean {
  return m.adDegistirTarihi !== null && adDegisim !== null && adDegisim < m.adDegistirTarihi
}

/** Çevrimiçi özellikler (arkadaş, oda, sıralama, haftalık özet) kapalı mı. */
export function cevrimiciEngelliMi(m: ModerasyonDurumu, adDegisim: number | null): boolean {
  return m.askida || adDegistirmeZorunluMu(m, adDegisim)
}
