/**
 * Çalışma Odası (Faz 3) yolları, alan adları ve sınırları — TEK kaynak.
 * `database.rules.json` ve `firestore.rules` bu adları ve sayıları birebir
 * tekrarlar; `oda-sozlesme.test.ts` kural dosyalarını metin olarak okuyup
 * denetler.
 */
import { KOD_ALFABESI } from './arkadas-yollar'

// --- Realtime Database yolları ---------------------------------------------
/** `odalar/{kod}`: sahip, olusturma, izinli, uyeler, sayac. */
export const ODALAR_YOLU = 'odalar'
export const ODA_ATILAN = 'atilan'
export const ODA_SURE_ONERILERI_YOLU = 'odaSureOnerileri'
export const ODA_SURE_KABULLERI_YOLU = 'odaSureKabulleri'
export const SURE_ONERISI_OMRU_MS = 2 * 60 * 1000
/** `odalar/{kod}/resim/{uid}` = üyenin profil resmi kimliği (biçim `PROFIL_RESMI_DESENI`). */
export const ODA_RESIM = 'resim'
/**
 * `odalar/{kod}/kopuk/{uid}` = bağlantının koptuğu an (sunucu saati). Üye
 * girerken `onDisconnect` ile kurar, geri gelince ya da çıkınca siler.
 */
export const ODA_KOPUK = 'kopuk'
/**
 * `odalar/{kod}/kapanis` = bağlı kimse kalmadan çıkan son kişinin yazdığı an:
 * o andan sonra oda hâlâ boşsa kodu bilen biri (o kişinin cihazı) siler.
 */
export const ODA_KAPANIS = 'kapanis'
/**
 * `odaJetonlari/{kod}/{uid}` = platform, fcm, etkinlik?, ad, zaman: anlık
 * bildirim jetonları. İstemciler okuyamaz; yalnız Worker (hizmet hesabı).
 */
export const ODA_JETONLARI_YOLU = 'odaJetonlari'
/** `sahipOda/{uid}` = o kullanıcının sahibi olduğu odanın kodu (tek oda). */
export const SAHIP_ODA_YOLU = 'sahipOda'

// --- Firestore: davetler (arkadaşlık doğrulaması burada, Rules `exists()` ile) --
/** `oda_davetleri/{aliciUid}/liste/{odaKodu}` */
export const ODA_DAVETLERI_KOLEKSIYONU = 'oda_davetleri'
export const ODA_DAVET_LISTE = 'liste'

// --- Oda kodu ---------------------------------------------------------------
/**
 * 10 karakter, 32'lik alfabe: 32^10 ≈ 1,1e15. Kod ek olarak `izinli` listesiyle
 * korunur; yani kodu tahmin etmek tek başına odaya girdirmez (savunma derinliği).
 */
export const ODA_KODU_UZUNLUGU = 10
export const ODA_KODU_ALFABESI = KOD_ALFABESI

// --- Sınırlar ---------------------------------------------------------------
/**
 * Oda kapasitesi (sahip dahil). Plan v3 §4.4 öneri aralığı 4-6; üst sınır
 * seçildi. Davet bekleyenler de `izinli`de yer tuttuğu için sınır davette uygulanır.
 */
export const ODA_KAPASITESI = 6
/** Oda ömrü: bu süre dolunca oda "bayat" sayılır (herhangi bir izinli silebilir, katılım kapanır). */
export const ODA_OMRU_MS = 12 * 60 * 60 * 1000
/** Ortak sayaç aşama süresi sınırları (saniye). */
export const SAYAC_SURE_EN_AZ = 60
export const SAYAC_SURE_EN_COK = 3 * 60 * 60
/** Bir tur başlangıcı bu kadar eskiden öteye yazılamaz. */
export const SAYAC_TUR_PENCERESI_MS = 24 * 60 * 60 * 1000

export const SAYAC_DURUMLARI = ['calisiyor', 'duraklatildi'] as const
export const SAYAC_ASAMALARI = ['calisma', 'mola'] as const
export const UYE_DURUMLARI = ['calisiyor', 'mola'] as const

/** Hazır süre seçenekleri (dakika); serbest girdi yok. */
export const CALISMA_SECENEKLERI = [25, 30, 45, 50] as const
export const MOLA_SECENEKLERI = [5, 10, 15] as const

/**
 * Bağlantısı kopan üye bu kadar içinde dönmezse odadan çıkarılır (kullanıcı
 * istedi, 2026-12-11). Tur işliyorsa süre turun bitişinden sayılır: telefonu
 * kilitli çalışan da sunucuya kopuk görünür, tur ortasında atılmasın.
 * `database.rules.json`da `600000` olarak tekrar eder.
 */
export const KOPUK_BEKLEME_MS = 10 * 60 * 1000
/** `kapanis` en çok bu kadar ileri yazılabilir (en uzun tur + bekleme). */
export const KAPANIS_EN_COK_MS = 4 * 60 * 60 * 1000

/** Arka planda bu kadar kalınca oda bağlantısı kapatılır (Spark: 100 eşzamanlı bağlantı). */
export const ARKA_PLAN_BEKLEME_MS = 10 * 60 * 1000
