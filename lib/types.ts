// Rabi — veri tipleri
// Tüm veri kullanıcının cihazında durur (localStorage + fotoğraflar için IndexedDB);
// sunucu, hesap, senkronizasyon yoktur.

import type { BankaKaydi } from './oyunlar/banka'
import type { EskiNot, Gorev } from './yapilacaklar'
import type { BilinmeyenKart, KonuIlerlemeleri } from './konu/ilerleme'
import type { AylikOzetArsivi } from './ozet'
import type { OkumaSeansi } from './konu/okuma-suresi'
import type { Kaynak } from './kaynak-takibi/kaynak'
import type { TemaTercihi } from './tema'
import type { SoruBankasiKaydi, SoruBankasiTestleri } from './soru-bankasi/tip'

// ---------------------------------------------------------------------------
// Deneme
// ---------------------------------------------------------------------------

/**
 * ÖSYM'nin puan hesabında kullandığı test blokları. Deneme şablonundaki her ders
 * bunlardan birine bağlanır; puan hesabı ders adına değil bu koda bakar, böylece
 * kullanıcı dersi yeniden adlandırsa da hesap bozulmaz.
 */
export type OsymTest =
  | 'tyt-turkce'
  | 'tyt-sosyal'
  | 'tyt-mat'
  | 'tyt-fen'
  | 'ayt-mat'
  | 'ayt-fizik'
  | 'ayt-kimya'
  | 'ayt-biyoloji'
  | 'ayt-edebiyat'
  | 'ayt-tarih1'
  | 'ayt-cografya1'
  | 'ayt-tarih2'
  | 'ayt-cografya2'
  | 'ayt-felsefe'
  | 'ayt-din'
  | 'ydt'

export type PuanTuru = 'say' | 'ea' | 'soz' | 'dil'

/** Şablonun hangi sınavı temsil ettiği — sıralama ekranı denemeleri buna göre ayırır. */
export type SablonTuru = 'tyt' | 'ayt' | 'ydt' | 'okul'

/** Bir deneme şablonundaki tek ders. */
export type SablonDers = {
  id: string
  ad: string
  soruSayisi: number
  /**
   * Bu dersin netinin hangi ÖSYM testine sayılacağı. Boşsa ders puana katılmaz
   * (örn. okul denemesindeki, gerçek sınavda karşılığı olmayan bir ders).
   */
  osymTesti?: OsymTest
}

/** Deneme biçimi: hangi dersler, kaçar soru, kaç yanlış bir doğruyu götürüyor. */
export type Sablon = {
  id: string
  ad: string
  tur: SablonTuru
  dersler: SablonDers[]
  /** net = doğru − yanlış / yanlisKatsayi (YKS'de 4) */
  yanlisKatsayi: number
  /** Hazır şablonlar silinemez; kopyalanıp düzenlenebilir. */
  hazir: boolean
  /**
   * Seviye tespit şablonuysa hangi sınıfın sınavı; 11 ve 12'de hangi alanın.
   * Deneme türü satırında seviye tespit tek düğme, sınıf altındaki satırdan
   * seçiliyor (`lib/seviye-tespit.ts`). `eski`: kullanıcının düzenlediği ve
   * yerine yenisi gelen şablon — yalnızca onunla girilmiş denemeler için duruyor.
   */
  seviye?: { sinif: number; alan?: PuanTuru; eski?: boolean }
}

/** Bir denemede tek dersin sonucu. Boş = soruSayisi − doğru − yanlış. */
export type DersSonuc = {
  dersId: string
  dogru: number
  yanlis: number
}

/**
 * Ders ders ayrılmadan girilebilen ders grubu. Üyelik şablon dersinin
 * kimliğinden gelir, tek yerde: `lib/toplu-grup.ts`.
 */
export type TopluGrup = 'sosyal' | 'fen'

/**
 * Bir grubun toplu sonucu ("sosyalden 20 doğru 0 yanlış"). O grubun
 * derslerinin `sonuclar`da satırı olmaz: grup ya toplu ya ders ders girilir.
 */
export type TopluSonuc = { grup: TopluGrup; dogru: number; yanlis: number }

export type Deneme = {
  id: string
  sablonId: string
  ad: string
  /** 'YYYY-AA-GG' */
  tarih: string
  sonuclar: DersSonuc[]
  /**
   * Toplu girilen gruplar. Eski kayıtlarda alan yok; varsa o grubun dersleri
   * ders istatistiğinde bu deneme için boş kalır (toplu sonuç derslere
   * bölünmez — bkz. `docs/kurallar/denemeler.md`).
   */
  toplu?: TopluSonuc[]
  not?: string
}

// ---------------------------------------------------------------------------
// Okul notları / OBP
// ---------------------------------------------------------------------------

/**
 * Bir lise yılının başarı ortalaması. OBP dört yılın (9–12) ortalamasından çıkar.
 *
 * Her yıl için **yıl sonu** notu yazılıyor. İçinde bulunulan yılın notu bir süre
 * "1. dönem sonu" diye ayrıca işaretleniyordu; kaldırıldı, çünkü karnesindeki tek
 * sayıyı yazan öğrenciye açıklanması gereken ikinci bir kavram çıkarıyordu.
 *
 * Not: ders ders yazılı/sözlü girme sistemi kaldırıldı — kullanıcı zaten karnesindeki
 * tek sayıyı biliyor, on beş dersin notunu tek tek girmek gereksiz emek çıkarıyordu.
 */
export type OkulYili = {
  id: string
  sinif: number
  ortalama: number
}

// ---------------------------------------------------------------------------
// Soru takibi
// ---------------------------------------------------------------------------

/** Tek bir derste o gün çözülen soruların dökümü. */
export type SoruKaydi = {
  ders: string
  toplam: number
  dogru: number
  yanlis: number
}

/** Bir günün soru kayıtları. `tarih` aynı zamanda listedeki benzersiz anahtardır. */
export type GunlukKayit = {
  /** 'YYYY-AA-GG' */
  tarih: string
  kayitlar: SoruKaydi[]
}

// ---------------------------------------------------------------------------
// Devamsızlık
// ---------------------------------------------------------------------------

export type DevamsizlikTuru = 'ozurlu' | 'ozursuz'

export type Devamsizlik = {
  id: string
  /** 'YYYY-AA-GG' */
  tarih: string
  tur: DevamsizlikTuru
  /** Yarım gün devamsızlıklar 0,5 gün sayılır. */
  yarimGun: boolean
  not?: string
}

// ---------------------------------------------------------------------------
// Yanlış soru bankası
// ---------------------------------------------------------------------------

export type YanlisSoru = {
  id: string
  ders: string
  /** 'YYYY-AA-GG' */
  tarih: string
  /** IndexedDB'deki fotoğraf anahtarı — görüntünün kendisi burada tutulmaz. */
  resimId: string
  /** İkinci fotoğraf: soru ve çözüm birlikte eklendiyse. */
  cozumResimId?: string
  /** Yalnız çözüm eklendiyse birincil fotoğraf çözüm olarak gösterilir. */
  yalnizCozum?: true
  /** Ad ve tarih, deneme silinse veya taslak kaydedilmese de kaybolmaz. */
  deneme?: Pick<Deneme, 'id' | 'ad' | 'tarih'>
  konu?: string
  not?: string
  cozuldu: boolean
  /**
   * Sorunun "çözdüm" olarak işaretlendiği gün, 'YYYY-AA-GG'.
   *
   * `cozuldu` tek başına yetmiyordu: haftalık özet "bu hafta bankadan kaç soru
   * çözdün" diye soruyor, bunun cevabı işaretin **ne zaman** konduğuna bağlı.
   * Bu alan eklenmeden önce işaretlenmiş kayıtlarda boş kalır — o sorular
   * hiçbir haftanın sayısına girmez, geçmişe dönük uydurulmuş bir tarihten iyidir.
   */
  cozulmeTarihi?: string
}

// ---------------------------------------------------------------------------
// Pomodoro
// ---------------------------------------------------------------------------

/**
 * Pomodoro sesi. Üretilen ortam sesleri (yağmur, kafe, gürültü) kaldırıldı;
 * eski bir kayıtta kalmışlarsa `lofi:` önekiyle eşleşmedikleri için sessize
 * düşüyorlar — ayrı bir taşıma koduna gerek yok.
 */
export type SesSecimi = 'yok' | `lofi:${string}`

export type PomodoroAyar = {
  /** Dakika cinsinden. */
  calisma: number
  kisaMola: number
  uzunMola: number
  /** Kaç çalışma turundan sonra uzun mola gelsin. */
  turSayisi: number
  ses: SesSecimi
  /** 0–1 arası. */
  sesSeviyesi: number
  /** Çalışma sırasında ekran açık kalsın mı. */
  ekraniAcikTut: boolean
  /** Çalışma turunda seçili uygulamalar engellensin mi. */
  odakKilidi: boolean
  /**
   * Çalışma turunda telefon Rahatsız Etme'ye alınsın mı.
   *
   * Kilitten **ayrı** bir anahtar: ikisi farklı şeyler engelliyor ve aynı anda
   * istenmiyorlar. "Uygulamalar engellensin ama telefon çalabilsin" (nöbetteki
   * öğrenci) ile "telefon sussun ama uygulamalara karışma" (kilit izinlerini
   * vermeyen kullanıcı) ayrı ayrı geçerli tercihler; tek anahtara bağlanınca
   * ikisi de kurulamıyordu.
   */
  rahatsizEtme: boolean
  /** Engellenecek uygulamaların paket adları. */
  kilitliUygulamalar: string[]
  /** Odak kilidi tanıtımı bir kez gösterilir; kullanıcı geçtiyse bir daha sorulmaz. */
  kilitTanitimiGoruldu: boolean
  /**
   * Deneme provasında "Süre gir"e yazılan son süre, dakika — bir sonraki
   * provada kutuda hazır dursun. Sonradan eklendi; eski kayıtta yok
   * (`pomodoroAyariniNormalize` varsayılanla dolduruyor).
   */
  provaSuresi: number
}

export type PomodoroSeans = {
  id: string
  /** ISO zaman damgası. */
  baslangic: string
  /** Tamamlanan çalışma süresi, dakika. */
  dakika: number
  ders?: string
  /** Birlikte çalış odası turuysa, tur biterken odada bağlı kişi sayısı (kendin dahil). */
  kisi?: number
  /** Odak koruması (uygulama kilidi) açıkken kırılmadan biten çalışma turu. */
  kilitli?: true
}

// ---------------------------------------------------------------------------
// Mini oyunlar
// ---------------------------------------------------------------------------

/** Mini oyun kimliği. Oyun tanımları `lib/oyunlar/tanim.ts` içinde. */
export type OyunId =
  | 'yazim'
  | 'noktalama'
  | 'islem'
  | 'edebiyat'
  | 'ses'
  | 'oge'
  | 'soz'
  | 'bolunme'
  | 'aci'
  | 'ucgen'
  | 'harita'
  | 'iklim'
  | 'izohips'
  | 'antlasma'
  | 'kavram'
  | 'din-dokuz'
  | 'din-on'
  | 'anlatim'
  | 'cumle-turleri'
  | 'fiiller'
  | 'isim-soylu'
  | 'koklu'
  | 'ortak'
  | 'siniflandirma'
  | 'hucre'
  | 'sirala'
  | 'tuzak'
  | 'periyodik'
  | 'formul'
  | 'tepkime'
  | 'trigonometri'

/**
 * Bir mini oyunun kalıcı istatistiği.
 *
 * Tek tek turlar saklanmıyor, yalnızca özet: yüz turdan sonra bile kayıt bir
 * satır kalıyor ve rozetlerin ihtiyaç duyduğu her ölçü burada mevcut.
 */
export type OyunIstatistigi = {
  /** Tek turda çıkarılan en yüksek doğru sayısı — oyunun rekoru. */
  enIyiDogru: number
  /** Şimdiye kadarki en uzun ardışık doğru dizisi. */
  enIyiSeri: number
  oynananTur: number
  toplamDogru: number
  toplamYanlis: number
  /** Hiç yanlış yapılmadan bitirilen tur sayısı. */
  hatasizTur: number
  /** Son oynama tarihi, 'YYYY-AA-GG'. */
  sonTarih: string
}

/** Bütün oyunların istatistikleri, oyun kimliğine göre. */
export type OyunKayitlari = Partial<Record<OyunId, OyunIstatistigi>>

/**
 * Oynanan tek bir tur.
 *
 * `OyunIstatistigi` her şeyi toplayarak tuttuğu için "bu hafta oyunda ne kadar
 * vakit geçirdin" sorusuna cevap veremiyordu — özet bunu istiyor.
 * Turlar bu yüzden ayrıca, tarihiyle birlikte tutuluyor.
 *
 * Liste `OYUN_GECMIS_SINIRI` kadar tutuluyor; eskiler düşüyor. Aylık özet
 * yalnızca kapanan aya bakıyor, sınırsız büyütmek localStorage kotasını
 * gereksiz yere yiyor.
 */
export type OyunTurKaydi = {
  /** 'YYYY-AA-GG' */
  tarih: string
  oyun: OyunId
  /** Turda geçen süre, saniye. Erken çıkılırsa turun tamamı sayılmaz. */
  saniye: number
  dogru: number
  /**
   * Turdaki yanlış sayısı ve turun hatasız bitip bitmediği.
   *
   * İkisi de sonradan eklendi ve **isteğe bağlı**: özetin oyun kartı
   * isabet oranı ("%89") ve hatasız tur sayısı istiyor, ikisi de doğru sayısı
   * tek başınayken hesaplanamıyordu. Eski kayıtlarda yoklar — o turlar isabet
   * hesabına hiç girmiyor; sıfır saymak, hatasız oynanmış eski turları %100
   * isabetli gösterirdi.
   */
  yanlis?: number
  hatasiz?: boolean
}

// ---------------------------------------------------------------------------
// Hedef ve rozetler
// ---------------------------------------------------------------------------

export type Hedef = {
  universite: string
  bolum: string
  puanTuru: PuanTuru
  tabanPuan: number | null
  basariSirasi: number | null
}

export type KazanilanRozet = {
  rozetId: string
  /** 'YYYY-AA-GG' */
  tarih: string
}

// ---------------------------------------------------------------------------
// Ayarlar ve yedek
// ---------------------------------------------------------------------------

/**
 * Oyun müziği seçimi — **artık okunmuyor.**
 *
 * Mini oyunlarda arka plan müziği kaldırıldı (`mod-muzigi.ts` silindi). Tip ve
 * `Ayarlar.oyunMuzikTuru` alanı yalnızca kayıt ve yedek uyumluluğu için
 * duruyor; `ayarlariNormalize` bilinen ikiliye zorlamaya devam ediyor ki eski
 * yedekler geçerli kalsın.
 */
export type OyunMuzikTuru = 'mod' | 'lofi'

export type Ayarlar = {
  varsayilanSablonId: string
  /**
   * Kullanıcının adı — kurulumun ilk adımında sorulur, boş bırakılabilir.
   *
   * Yalnızca selamlamada kullanılıyor; boşken selamlama adsız hâline düşüyor
   * ("Merhaba 👋"). Hesaba, sıralamaya, hiçbir yere girmiyor ve cihazdan
   * çıkmıyor. Ayarlar'dan değiştirilebilir.
   */
  ad: string
  /**
   * Bu yılın hangi sınıf olduğu — ilk açılışta sorulur, OBP hesabında kullanılır.
   * Mezun için `MEZUN` (13); ayrı bir bayrak yok (bkz. `lib/hesap.ts`).
   */
  buYilSinif: number
  /**
   * Mezunun elle girdiği OBP (250–500), yoksa `null`.
   *
   * Girildiğinde yıl ortalamalarından hesaplanan tahminin önüne geçiyor. Yalnız
   * mezuna sorulur: okuyan öğrencinin OBP'si zaten kesin değil.
   */
  elleObp: number | null
  /**
   * `buYilSinif`'in hangi eğitim-öğretim yılına ait olduğu, yılın başladığı
   * takvim yılıyla yazılır (2025-2026 ders yılı → 2025). Yeni ders yılı
   * başladığında sınıf bunun üzerinden kendiliğinden ilerler.
   */
  sinifYili: number
  /**
   * Öğrencinin kendi alanı — sıralama ekranı, şablon önerileri ve hedef
   * listesinin süzgeci buna bakar.
   *
   * `null` "karar vermedim" demek ve bir varsayılanla doldurulmuyor. Kurulumda
   * bir alan **seçilmiş gibi** kaydetmek, sıralama ekranında hiç seçilmemiş bir
   * türe göre hesaplanmış bir sayı göstermek olurdu; o sayı da tahmin değil
   * uydurma olurdu. Kararsızken sıralama hesaplanmıyor, hedef listesi de
   * süzülmüyor.
   */
  puanTuru: PuanTuru | null
  /** Günlük soru hedefi, ilk açılışta seçilir. */
  gunlukHedef: number
  /** Günlük hatırlatma saati, 0–23. */
  hatirlatmaSaati: number
  /** Hatırlatma dakikası, 0–59. Kullanıcı "21.30" gibi bir saat seçebiliyor. */
  hatirlatmaDakikasi: number
  bildirimAcik: boolean
  /**
   * Yapılacaklar'da saati olan görevden beş dakika önce bildirim
   * (`lib/gorev-bildirimi.ts`). Günlük hatırlatmadan bağımsız ve varsayılan
   * açık: saat yazan kullanıcı o saati hatırlamak istiyor. Bildirim yine de
   * telefon izni verilmeden gelmiyor.
   */
  gorevHatirlatma: boolean
  /**
   * Arkadaşlar son TYT/AYT netimi ve tarihini görsün mü (yalnız toplam net,
   * ders netleri ve deneme adı gitmez). Haftalık çalışma özeti gibi varsayılan
   * açık; Arkadaşlar ekranından kapatılır.
   */
  denemePaylas: boolean
  /**
   * Profil resmi: Rabi pozlarından birinin kimliği (`lib/profil-resmi.ts`),
   * seçilmediyse `null` (harf dairesi). Arkadaşlara haftalık özetle gider.
   */
  profilResmi: string | null
  /**
   * Sayfam'daki hesap kartında sergilenen rozetler (kullanıcı istedi,
   * 2026-12-18): kazanılmış rozet kimlikleri, en çok `VITRIN_EN_COK`, seçim sırasıyla.
   * Yalnız bu cihazda görünür; arkadaşlara gitmez.
   */
  sergilenenRozetler: string[]
  /**
   * Davet linkinin kodu (`lib/davet-linki.ts`); ilk paylaşımda üretilir, öncesi
   * boş. Yedekle taşınır: yeni telefonda link ve sayısı aynı kalsın.
   */
  davetKodu: string
  /** Mini oyunlarda doğru/yanlış/bitiş ses efektleri. */
  oyunSesi: boolean
  /** Eski "Mini oyun müziği" anahtarı. Müzik kaldırıldı; alan yedek uyumluluğu için duruyor, okunmuyor. */
  oyunMuzigi: boolean
  /** Eski müzik seçimi; okunmuyor (bkz. `OyunMuzikTuru`). */
  oyunMuzikTuru: OyunMuzikTuru
  /** İlk açılış kurulumu tamamlandı mı; false ise kurulum ekranı gösterilir. */
  kurulumTamamlandi: boolean
  /** Görünüm: Telefona uy · Açık · Koyu (`lib/tema.ts`). Kurulumda sorulmaz. */
  tema: TemaTercihi
}

/**
 * Yedek dosyasının biçimi.
 *
 * Fotoğraflar `resimler` alanına **isteğe bağlı** giriyor: dosyayı onlarca MB
 * yapıyorlar, ama en zor yerine konan veri de onlar (elinde artık olmayan bir
 * denemenin sorusunu yeniden fotoğraflayamazsın). Seçimi kullanıcı yapıyor.
 *
 * `yanlisSorular` kayıtları her zaman yedekte; geri yüklemede fotoğrafı
 * bulunmayanlar eleniyor, yoksa görüntüsüz kartlar kalırdı.
 */
export type Yedek = {
  uygulama: 'rabi'
  surum: 1
  tarih: string
  denemeler: Deneme[]
  sablonlar: Sablon[]
  okulYillari: OkulYili[]
  gunlukKayitlar: GunlukKayit[]
  devamsizlik: Devamsizlik[]
  yanlisSorular: YanlisSoru[]
  rozetler: KazanilanRozet[]
  oyunlar: OyunKayitlari
  oyunGecmisi: OyunTurKaydi[]
  /**
   * Oyun Bankası. Eski yedeklerde yok — geri yüklemede boş dizi sayılıyor,
   * yoksa yedek geri alınca banka `undefined` olur ve ekran çöker.
   */
  oyunBankasi?: BankaKaydi[]
  /** Oyun Bankası'ndan düşen toplam soru sayısı. */
  bankaDusen?: number
  /**
   * Yapılacaklar. Eski yedeklerde yok — geri yüklemede yazılmıyor, kullanıcının
   * mevcut görevleri olduğu gibi kalıyor.
   *
   * Alan adı `notlar` kalıyor: ekran not tahtasından görev listesine döndü ama
   * adı değiştirmek eski yedeklerin bu alanını okunmaz yapardı. Şemayı
   * `gorevleriNormalize` çeviriyor, yani tahta dönemindeki yedekler de geri
   * yükleniyor (kâğıtların konumu atılıyor, kendileri kalıyor).
   *
   * Oyun modu burada **yok**: o veri değil, bu cihazdaki tercih.
   */
  notlar?: Gorev[]
  eskiNotlar?: EskiNot[]
  /**
   * Konu Anlatımı: hangi konuların destesi bitirildi ve "bilmiyorum" denen
   * kartlar. Eski yedeklerde yok — geri yüklemede yazılmıyor, kullanıcının
   * mevcut kaydına dokunulmuyor.
   *
   * Seçili ders/sınıf burada **yok**: o veri değil, bu cihazdaki tercih.
   */
  konuIlerleme?: KonuIlerlemeleri
  bilinmeyenKartlar?: BilinmeyenKart[]
  /** Kaldırılan Konu Takibi'nin eski yedek verisi; uyumluluk için korunur. */
  yksKonuTakibi?: unknown
  /**
   * Kaynak Takibi'nin kitapları ve tikleri. Eski yedeklerde yok — geri
   * yüklemede yazılmıyor, kullanıcının mevcut kaydına dokunulmuyor.
   */
  kaynakTakibi?: Kaynak[]
  /** Soru Bankası'nda soru sırasına göre tutulan doğru/yanlış dizileri. */
  soruBankasi?: SoruBankasiKaydi
  /**
   * Soru Bankası'nda bitirilen testlerin süresi ve sonucu. Eski yedeklerde
   * yok — geri yüklemede yazılmıyor, cihazdaki sonuçlara dokunulmuyor.
   */
  soruBankasiTestleri?: SoruBankasiTestleri
  /**
   * Kapanmış ayların hesaplanmış özetleri. Eski yedeklerde yok; geri
   * yüklemede cihazdaki arşivle **birleştiriliyor**, üstüne yazılmıyor.
   */
  aylikOzetler?: AylikOzetArsivi
  /** Konu destesinde geçen süre seansları. Eski yedeklerde yok. */
  okumaGecmisi?: OkumaSeansi[]
  pomodoroGecmis: PomodoroSeans[]
  /**
   * Pomodoro ayarı. Eski yedeklerde yok — o zaman geri yüklemede yazılmıyor,
   * kullanıcının mevcut ayarı olduğu gibi kalıyor. Kilitli uygulama listesi de
   * burada; telefon değiştiren kullanıcı seçimini yeniden yapmak zorunda kalmasın.
   */
  pomodoroAyar?: Partial<PomodoroAyar>
  hedef: Hedef | null
  ayarlar: Ayarlar
  /** Fotoğraf kimliği → `data:` adresi. Fotoğrafsız yedekte alan hiç yok. */
  resimler?: Record<string, string>
}
