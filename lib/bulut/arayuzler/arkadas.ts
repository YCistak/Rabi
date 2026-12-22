import type { Sonuc } from '../hata'
import type { GunAlani, SikayetSebebi } from '../sozlesme/arkadas-yollar'

/**
 * Arkadaş katmanı sözleşmesi (plan §8.2, Faz 2). Firebase tipi sızmaz; zaman
 * epoch ms; hata fırlatılmaz, `Sonuc` döner. Bir uid için kurulur: başka
 * kullanıcı adına işlem yolu arayüzde yoktur (Rules ayrıca engeller).
 */

/** Kullanıcının kendi (bulut) profili. `kod` arkadaş kodudur, değişmez. */
export interface Profil {
  uid: string
  kullaniciAdi: string
  /** Saklanan biçim (`XXXXXXXX`); gösterimde `kodGoster`. */
  kod: string
  /** Adın en son konduğu/değiştiği an (epoch ms). */
  adDegisim: number
}

export interface ArkadasKaydi {
  uid: string
  /** Arkadaşlık anındaki ad (yedek): güncel ad özet belgesinden gelir. */
  kullaniciAdi: string
  /** Epoch ms. */
  zaman: number
  /** Çalışmamı (haftalık özetimi) bu arkadaşımdan gizledim. */
  gizli?: boolean
}

/** Arkadaşın (ya da istek gönderenin) profil kartı. */
export interface ProfilKarti {
  /** Profil resmi kimliği; seçilmediyse yok. */
  resim?: string
  /** Sergilenen rozet kimlikleri, en çok üç. */
  rozetler: string[]
}

export interface GelenIstek {
  uid: string
  kullaniciAdi: string
  zaman: number
}

/** Arkadaş kodunun sahibi, istek göndermeden önce gösterilecek kadarıyla. */
export interface KodKarti {
  uid: string
  /** Eski sürümün açtığı, henüz tamamlanmamış kodda yok. */
  kullaniciAdi?: string
  /** Profil resmi kimliği; seçilmediyse yok. */
  resim?: string
}

export interface EngelKaydi {
  uid: string
  kullaniciAdi: string
  zaman: number
}

/** Bir günün özeti; alan anlamları `sozlesme/arkadas-yollar.ts` `GUN_TAVANLARI`nda. */
export type GunOzeti = Record<GunAlani, number>

export interface OyunRekoru {
  oyun: string
  dogru: number
}

/** Arkadaşla paylaşılan tek tür (TYT/AYT): yalnız toplam net ve tarih, eskiden yeniye. */
export interface PaylasilanDeneme {
  tur: 'tyt' | 'ayt'
  noktalar: { iso: string; net: number }[]
}

/** Pazartesiden Pazara 7 gün. */
export interface HaftalikOzet {
  uid: string
  kullaniciAdi: string
  /** Haftanın Pazartesi'si, `YYYY-AA-GG` (belge kimliği). */
  haftaKodu: string
  /** Pazartesi 00:00 yerel, epoch ms. */
  baslangic: number
  gunler: GunOzeti[]
  rozetSayisi: number
  /** Günlük hedef serisi (gün). */
  seri: number
  /** En iyi en çok 3 oyun rekoru (tek turda doğru sayısı), büyükten küçüğe. */
  rekorlar: OyunRekoru[]
  /**
   * Deneme netleri; sahibi "Deneme netlerim" anahtarını kapattıysa ya da hiç
   * TYT/AYT denemesi yoksa alan yok (kartta bölüm görünmez).
   */
  denemeler?: PaylasilanDeneme[]
  /**
   * Profil resmi kimliği (`rabi-07`; `lib/profil-resmi.ts`). Seçilmediyse alan
   * yok, harf dairesi görünür.
   */
  resim?: string
  /** Epoch ms (sunucu saati). */
  guncelleme: number
}

/** Yazılan özet: ad ve zaman sunucuda/profilde belirlenir. */
export type OzetGirdisi = Omit<HaftalikOzet, 'guncelleme' | 'kullaniciAdi'> & {
  /** Rozet vitrini; özet belgesine değil profil kartına yazılır. */
  vitrin?: string[]
}

/** Profil ve kullanıcı adı işlemleri. */
export interface ProfilServisi {
  profilOku(): Promise<Sonuc<Profil | null>>
  /**
   * İlk seçimde profili (ve arkadaş kodunu) kurar, sonra adı değiştirir. `ad`
   * HAM girdidir; `kullaniciAdiniDogrula` ile doğrulanıp katlanır. Hata
   * kodları: `gecersiz` (biçim/filtre), `adAlinmis`, `adBeklemede`,
   * `dogrulanmamis`, `cevrimdisi`…
   *
   * `zorunluDegisim`: yönetici ad değişimi istedi (moderasyon). Bekleme süresi
   * aranmaz (Rules aynı istisnayı verir) ve mevcut adın aynısı kabul edilmez.
   */
  kullaniciAdiKoy(ad: string, zorunluDegisim?: boolean): Promise<Sonuc<Profil>>
}

export interface ArkadasServisi extends ProfilServisi {
  /** Arkadaş kodu: sunucuya gitmeden profilden (`profilOku`) bilinir; kolaylık işlevi. */
  kodum(): Promise<Sonuc<string>>
  /**
   * Kodun sahibi. `bulunamadi`: kod yok ya da hesap silinmiş; `yetki`: hesap askıda.
   */
  kodKarti(kod: string): Promise<Sonuc<KodKarti>>
  /** `kod` kullanıcının yazdığı HAM metindir (tire/boşluk/küçük harf olabilir). */
  kodlaIstekGonder(kod: string): Promise<Sonuc<void>>
  gelenIstekler(): Promise<Sonuc<GelenIstek[]>>
  /** Kabul: iki yönlü arkadaşlık tek yazımda kurulur. Ret: istek silinir. */
  istegiYanitla(uid: string, kabul: boolean): Promise<Sonuc<void>>
  arkadaslar(): Promise<Sonuc<ArkadasKaydi[]>>
  /** İki yönlü bağı kaldırır (karşı taraf bilgilendirilmez). */
  arkadasiCikar(uid: string): Promise<Sonuc<void>>
  /** Engeller: bağı keser, bekleyen istekleri siler, yeni istek gelmez. */
  engelle(uid: string, kullaniciAdi: string): Promise<Sonuc<void>>
  engeliKaldir(uid: string): Promise<Sonuc<void>>
  engellenenler(): Promise<Sonuc<EngelKaydi[]>>
  /** Serbest metin yok: yalnız sabit sebep. */
  sikayetEt(uid: string, sebep: SikayetSebebi): Promise<Sonuc<void>>
  /**
   * Kendi haftalık özetini yazar; buluttaki aynı haftanın özetiyle gün gün
   * `max` alınarak birleştirilir (başka cihaz/oturum düşük sayıyla ezmesin).
   * Ardından arkadaş kodunun kartı (ad, resim) ve profil kartı (resim, rozetler)
   * buna eşitlenir; eşitlenemezse hata döner, sonraki yayın yeniden dener.
   */
  ozetYaz(o: OzetGirdisi): Promise<Sonuc<void>>
  /**
   * Verilen arkadaşların o haftaki özetleri (yalnız kabul edilmiş arkadaşın
   * belgesi okunur; yoksa listede olmaz). Okuma bedeli: arkadaş sayısı.
   */
  siralamaOku(haftaKodu: string, uidler: string[]): Promise<Sonuc<HaftalikOzet[]>>
  /** Profil kartları; kartı olmayan ya da okunamayan uid sonuçta yoktur. */
  kartlariOku(uidler: string[]): Promise<Sonuc<Map<string, ProfilKarti>>>
  /** Haftalık özetimi bu arkadaşımdan gizler ya da yeniden açar (Rules okumayı keser). */
  calismamiGizle(uid: string, gizli: boolean): Promise<Sonuc<void>>
  /** Hesap silmede: profil, ad, kod, özetler, arkadaş bağları, istekler, engeller. */
  hesapVerisiniSil(): Promise<Sonuc<void>>
}
