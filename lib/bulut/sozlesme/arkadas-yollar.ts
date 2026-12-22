/**
 * Arkadaş katmanının (Faz 2) Firestore yolları, alan adları ve sınırları —
 * TEK kaynak. `firestore.rules` bu adları ve sayıları birebir tekrarlar;
 * `arkadas-sozlesme.test.ts` kural dosyasını metin olarak okuyup denetler.
 */

export const KULLANICI_ADLARI_KOLEKSIYONU = 'kullanici_adlari'
export const KODLAR_KOLEKSIYONU = 'kodlar'
export const ISTEKLER_KOLEKSIYONU = 'istekler'
export const GELEN_KOLEKSIYONU = 'gelen'
export const ARKADASLAR_KOLEKSIYONU = 'arkadaslar'
export const ENGELLER_KOLEKSIYONU = 'engeller'
/** `arkadaslar/{uid}/liste`, `engeller/{uid}/liste` alt koleksiyonu. */
export const LISTE_KOLEKSIYONU = 'liste'
export const SIKAYETLER_KOLEKSIYONU = 'sikayetler'
export const OZETLER_KOLEKSIYONU = 'ozetler'
export const HAFTALAR_KOLEKSIYONU = 'haftalar'
/** `kartlar/{uid}`: profil resmi ve rozet vitrini (arkadaş ve istek alan okur). */
export const KARTLAR_KOLEKSIYONU = 'kartlar'
/** Vitrindeki rozet kimliğinin biçimi; Rules aynı ifadeyi taşır. */
export const ROZET_KIMLIGI_DESENI = '^[a-z0-9-]{1,40}$'

// --- Kullanıcı adı ---------------------------------------------------------
export const AD_EN_AZ = 3
export const AD_EN_COK = 20
/** Ad değiştirme arası en az bekleme (gün); Rules `ad_degisim` ile denetler. */
export const AD_DEGISIM_BEKLEME_GUN = 7

// --- Arkadaş kodu ----------------------------------------------------------
export const KOD_UZUNLUGU = 8
/**
 * Karıştırılan harfler (0/O, 1/I) yok; 32 karakter. 32^8 ≈ 1,1 trilyon:
 * tahmin ederek kod bulmak pratikte imkânsız, çakışma çok nadir.
 */
export const KOD_ALFABESI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// --- Özet belgesi sınırları (Rules aynı sayıları taşır) ---------------------
export type GunAlani = 'st' | 'sb' | 'oy' | 'pdk' | 'pad' | 'tur' | 'osn'

/**
 * Günlük sayı tavanları. Rules ham kayıtlara bakamaz, yalnız saçma değeri
 * keser (plan §4.2); tavanlar gerçek yoğun kullanımın üstünde seçildi.
 *   st  Soru Takibi'nde (elle) o gün girilen toplam soru
 *   sb  Soru Bankası'nda o gün ilk kez cevaplanan soru
 *   oy  Mini oyunlarda o gün cevaplanan soru (doğru + yanlış)
 *   pdk pomodoro dakikası, pad pomodoro adedi
 *   tur oyun turu (yerel geçmiş zaten en çok 400), osn oyunda geçen saniye
 */
export const GUN_TAVANLARI: Readonly<Record<GunAlani, number>> = {
  st: 1500,
  sb: 1500,
  oy: 5000,
  pdk: 720,
  pad: 48,
  tur: 400,
  osn: 14_400,
}

export const GUN_ALANLARI = Object.keys(GUN_TAVANLARI) as GunAlani[]

export const SERI_EN_COK = 3650
export const ROZET_EN_COK = 500
/** Bir oyundaki tek tur rekoru (doğru sayısı) tavanı. */
export const REKOR_EN_COK = 1000
/** Özet belgesinde yalnız en iyi bu kadar oyun rekoru tutulur (Rules değerlendirme sınırı). */
export const REKOR_EN_SAYI = 3

/** `OyunId` listesi (rekor süzgeci); `arkadas-sozlesme.test.ts` gerçek oyun listesiyle eşler. */
export const OYUN_KIMLIKLERI_KURAL = [
  'yazim', 'noktalama', 'islem', 'edebiyat', 'ses', 'oge', 'soz', 'bolunme', 'aci', 'ucgen',
  'harita', 'iklim', 'izohips', 'antlasma', 'kavram', 'anlatim', 'koklu', 'ortak',
  'cumle-turleri', 'fiiller', 'isim-soylu',
  'siniflandirma', 'hucre', 'sirala', 'tuzak', 'periyodik', 'formul', 'tepkime', 'trigonometri', 'kelime',
] as const

// --- Paylaşılan deneme netleri (isteğe bağlı, "Deneme netlerim" anahtarı) -----
/**
 * Yalnız TYT ve AYT, yalnız toplam net ve tarih: ders netleri, deneme adı,
 * yayınevi paylaşılmaz. Tür başına son en çok `DENEME_NOKTA_EN_COK` deneme.
 */
export const DENEME_TURLERI = { T: 'tyt', A: 'ayt' } as const
export const DENEME_NOKTA_EN_COK = 6
/** Net tavanı (TYT 120 soru); altı da `-DENEME_NET_EN_COK`, net eksi olabilir. */
export const DENEME_NET_EN_COK = 160
/** `denemeler` dizgisinin en uzun hâli (2 tür × 6 × ~16 karakter, payıyla). */
export const DENEMELER_EN_UZUN = 220

/** Özet belgesi `baslangic`ı sunucu saatinden en çok bu kadar ileride/geride olabilir. */
export const HAFTA_PENCERESI_GUN = 8

// --- Şikâyet ---------------------------------------------------------------
export const SIKAYET_SEBEPLERI = ['rahatsiz', 'sahte', 'uygunsuz_ad', 'diger'] as const
export type SikayetSebebi = (typeof SIKAYET_SEBEPLERI)[number]

// --- İstemci tarafı sınırı (Rules sayamaz) ----------------------------------
export const ARKADAS_EN_COK = 50
