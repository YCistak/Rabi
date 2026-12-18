import { BulutHatasi, type Sonuc } from '../hata'
import type { OdaJetonu } from '../oda/anlik'

/**
 * Çalışma Odası sözleşmesi (plan v3 §4.4, Faz 3). Firebase tipi sızmaz; zaman
 * epoch ms; hata fırlatılmaz, `Sonuc` döner. Bir uid için kurulur.
 *
 * Güven modeli: oda yalnız kabul edilmiş arkadaşlar arasındadır. Davet
 * arkadaş listesinden gönderilir; arkadaşlık doğrulaması davet kaydı yazılırken
 * Firestore kuralında yapılır (RTDB Firestore'a bakamaz). Odaya girmek için
 * sahibin yazdığı `izinli` kaydı şarttır. Sohbet ve serbest metin yoktur.
 */

/** Üyenin kendi durumu. */
export type OdaDurumu = 'calisiyor' | 'mola'
export type SayacDurumu = 'calisiyor' | 'duraklatildi'
export type SayacAsamasi = 'calisma' | 'mola'

export const ODADAN_CIKARILMA_METNI = 'Odadan çıkarıldın'

export class OdadanCikarilma extends BulutHatasi {
  constructor() {
    super('yetki', ODADAN_CIKARILMA_METNI)
  }
}

export interface OdaUyesi {
  uid: string
  kullaniciAdi: string
  durum: OdaDurumu
  /** Katılma anı (sunucu saati); sahip devrinde "en eski üye" buna göre seçilir. */
  katilma: number
}

/**
 * Ortak sayaç kaydı. Zaman SUNUCU saatindedir: `baslangic`, `kalanSn`in geçerli
 * olduğu andır. Çalışırken kalan = kalanSn - (şimdi - baslangic); duraklamışken
 * kalan = kalanSn. İstemci saati hesaba girmez (`sayacHesapla`).
 */
export interface OdaSayaci {
  durum: SayacDurumu
  asama: SayacAsamasi
  toplamSn: number
  kalanSn: number
  baslangic: number
  /** Turun ilk başladığı an (yerel pomodoro kaydında başlangıç). */
  turBaslangic: number
  /** Her yeni turda +1; duraklat/devam aynı turdur. Aynı turu iki kez saymamak için. */
  surum: number
}

export interface OdaGorunumu {
  kod: string
  sahip: string
  olusturma: number
  /** Davet edilmiş ya da girmiş uidler (sahip dahil), kapasiteye sayılır. */
  izinli: string[]
  /** Şu an bağlı olanlar; katılma sırasına göre. */
  uyeler: OdaUyesi[]
  sayac: OdaSayaci | null
  /**
   * uid → profil resmi kimliği (`rabi-07`), üyenin kendi yazdığı. Odadakiler
   * birbirinin arkadaşı olmayabilir; resim arkadaş özetinden gelmeyince buradan
   * okunur. Bilinmeyen kimlik çizerken harfe düşer.
   */
  resimler: Record<string, string>
  /**
   * uid → bağlantısının koptuğu an (sunucu saati). Yalnız izni duran ve
   * `uyeler`de olmayan kişi gerçekten kopuktur; geri gelen kaydını siler.
   */
  kopuklar: Record<string, number>
  /** Bu oda açık kaldıkça yeniden davet edilemeyecek hesaplar. */
  atilanlar: string[]
}

export interface SureOnerisi {
  uid: string
  kimlik: string
  toplamSn: number
  surum: number
  zaman: number
}

export interface OdaDavetiKaydi {
  odaKodu: string
  gonderen: string
  gonderenAd: string
  zaman: number
}

/** Yalnız sahibin yaptığı sayaç işlemleri. */
export type SayacIstegi =
  | { tur: 'baslat'; asama: SayacAsamasi; toplamSn: number }
  | { tur: 'duraklat' }
  | { tur: 'devam' }

export interface OdaServisi {
  /** Bağlantıyı açar (Oda ekranı açılırken). Bayrak/rıza kontrolü çağırandadır. */
  baglan(): void
  /** Odadan çıkar ve bağlantıyı KAPATIR (`goOffline`); ekrandan çıkınca çağrılır. */
  kapat(): Promise<void>
  /**
   * Bağlantıyı kapatır ama odadan çıkmaz (izin kalır); `baglan()` ile odaya
   * kendiliğinden yeniden girilir.
   */
  askiyaAl(): void
  /**
   * Bağlantının gerçekten canlı olduğunu sunucuya sorarak doğrular, değilse
   * yeniden kurar ve odaya yeniden girer. Başarıyla dönünce `odayiDinle` son
   * durumu iletmiştir (kilitli telefonda soket ölü, eldeki oda eski olabilir).
   */
  tazele(): Promise<Sonuc<void>>
  /** Sunucu saati (epoch ms): yerel saat + `serverTimeOffset`. Geri sayım buradan hesaplanır. */
  sunucuSimdi(): number

  /** Sahibi olduğun odayı kurar; zaten (canlı) varsa onun kodunu döner. Üye olarak girmez. */
  odaOlustur(): Promise<Sonuc<string>>
  /** Yalnız sahip; yalnız kabul edilmiş arkadaş (Firestore kuralı). Kapasite dolmuşsa `kota`. */
  davetEt(odaKodu: string, uid: string): Promise<Sonuc<void>>
  /** Sahip: bekleyen davet yerini boşaltır. */
  davetiGeriAl(odaKodu: string, uid: string): Promise<Sonuc<void>>
  gelenDavetler(): Promise<Sonuc<OdaDavetiKaydi[]>>
  davetiReddet(odaKodu: string): Promise<Sonuc<void>>

  /**
   * Presence kurar (`onDisconnect` ile bağlantı kopunca üyelik düşer); gelen
   * daveti siler. Bağlantı geri gelince üyelik kendiliğinden yeniden yazılır.
   */
  katil(odaKodu: string, durum: OdaDurumu): Promise<Sonuc<void>>
  /**
   * Kendi profil resmim (`null`: seçilmemiş). Odaya girerken ve yeniden girerken
   * odaya yazılır; yazılamazsa (eski kural) sessizce geçilir, harf görünür.
   */
  resmimiBildir(resim: string | null): void
  /**
   * Bu cihazın bildirim jetonlarını odaya yazar (`odaJetonlari`, yalnız
   * Worker okur). Çıkınca, çıkarılınca ve oda kapanınca silinir. Anlık
   * bildirim kapalıysa çağrılmaz.
   */
  jetonYaz(odaKodu: string, jeton: OdaJetonu): Promise<Sonuc<void>>
  durumGuncelle(d: OdaDurumu): Promise<Sonuc<void>>
  /** Oda yoksa `fn(null)`. Dönen işlev aboneliği keser. Sahip devri burada kendiliğinden yapılır. */
  odayiDinle(odaKodu: string, fn: (o: OdaGorunumu | null, neden?: OdadanCikarilma) => void): () => void
  /** Odanın son hâli, odaya girmeden; oda yoksa ya da izin kalktıysa `null`. */
  odaOku(odaKodu: string): Promise<Sonuc<OdaGorunumu | null>>
  /** Yalnız sahip, odada bağlı bir üyeye. Sayaç olduğu gibi sürer. */
  sahipligiDevret(odaKodu: string, uid: string): Promise<Sonuc<void>>
  /** Yalnız sahip. */
  sayacIstegiYap(odaKodu: string, istek: SayacIstegi): Promise<Sonuc<void>>
  /** Bağlı katılımcının mevcut tur için tek süre önerisi. */
  sureOner(odaKodu: string, surum: number, toplamSn: number): Promise<Sonuc<void>>
  /** Önerilere yalnız o anda sayacı yöneten kişi abone olabilir. */
  sureOnerileriniDinle(odaKodu: string, fn: (oneriler: SureOnerisi[]) => void): () => void
  /** Yalnız yönetici; gördüğü öneriyi yanıtlar. Yenisi onun yerine geçebilir. */
  sureOnerisiniYanitla(odaKodu: string, oneri: SureOnerisi, kabul: boolean): Promise<Sonuc<void>>
  /** Üyenin iznini alır ve oda silinene kadar tekrar katılmasını engeller. */
  uyeCikar(odaKodu: string, uid: string): Promise<Sonuc<void>>
  /**
   * Odadan tamamen çıkar (izin de gider; dönmek için yeni davet gerekir). Son
   * çıkan odayı ve davetlerini siler; sahip ayrılırsa en eski üye devralır. Tur
   * başlamış ve bağlantısı kopuk (izni duran, süresi dolmamış) biri varsa oda
   * silinmez: o kişi dönünce turun son hâlini okur ve odayı o siler. Dönmezse
   * çıkan kişi `kapanis` anını yazar ve cihazına bir temizlik görevi bırakır
   * (`oda/kapanis-gorevi.ts`, `kapanisTemizle`).
   */
  ayril(): Promise<Sonuc<void>>
  /** `ayril` gibi, ama bu oturumda girilmemiş oda için (öldürülüp açılan uygulama). */
  birak(odaKodu: string): Promise<Sonuc<void>>
  /**
   * Bağlantısı `KOPUK_BEKLEME_MS`ten uzun kopmuş üyeleri odadan çıkarır (izni,
   * kopukluk kaydı, resmi, bildirim jetonu). Yalnız odada bağlı biri yapabilir
   * (kural); herkes aynı kararı verir, ikinci deneme sessizce düşer. Çıkarılan uidler döner.
   */
  kopuklariCikar(odaKodu: string, uidler: readonly string[]): Promise<Sonuc<string[]>>
  /**
   * Kopuk üyeler beklenirken boş bırakılmış odayı, `kapanis` anı geçtiyse
   * siler (odadan çıkmış olsan da: kural kodu bileni kabul eder). Oda yoksa
   * ya da biri döndüyse (yetki yok) yine `tamam`: görev bitmiştir.
   */
  kapanisTemizle(odaKodu: string): Promise<Sonuc<void>>
  /** Bayat/boş kendi odanı siler (ekran açılışında istemci temizliği). */
  bayatTemizle(): Promise<Sonuc<void>>
  /** Hesap silmede: odalar, davetler, presence. */
  hesapVerisiniSil(): Promise<Sonuc<void>>
}
