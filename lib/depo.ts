'use client'

import { KELIME_TEKRAR_ANAHTARI } from './oyunlar/ingilizce/kelime-tekrari'
import { kelimeSorusuMu } from './oyunlar/ingilizce/havuz'
import { mevcutSoruResimleri } from './yanlis-soru-kaynak'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ANA_TUR_SURUM_ANAHTARI, TUR_ANAHTARLARI } from './tanitim'
import { ANIMASYON_ANAHTARI } from './tanitim-animasyonu'
import { TANITIM_TERCIH_ANAHTARI } from './tanitim-tercih'
import { HATIRLATMA_ANAHTARI } from './odak-hatirlatma'
import { CEVAPSIZ_COKME_ANAHTARI } from './cokme-karari'
import { VARSAYILAN_TEMA, temaTercihiNormalize } from './tema'
import { profilResmiBicimiGecerli } from './profil-resmi'
import { VITRIN_EN_COK } from './rozet-vitrini'
import { davetKoduGecerli } from './davet-linki'
import type {
  Ayarlar,
  Deneme,
  Devamsizlik,
  GunlukKayit,
  Hedef,
  KazanilanRozet,
  OkulYili,
  OyunId,
  OyunIstatistigi,
  OyunKayitlari,
  OyunTurKaydi,
  PomodoroAyar,
  PomodoroSeans,
  Sablon,
  TopluSonuc,
  YanlisSoru,
  Yedek,
} from './types'
import {
  BANKA_SINIRI,
  OYUN_KIMLIKLERI,
  bankadakiSorulariGuncelle,
  type BankaKaydi,
  type BankaSorusu,
} from './oyunlar/banka'
import { sablonlariBirlestir, VARSAYILAN_SABLON_ID } from './sablonlar'
import { sablonGruplari, TOPLU_GRUPLAR, topluGecerliMi } from './toplu-grup'
import { VARSAYILAN_OZEL_PROVA, ozelProvaSuresi } from './sinav-provasi'
import { egitimYili } from './hesap'
import { dakikayiKirp, saatiKirp } from './hatirlatma'
import { tytSorusuMu } from './oyunlar/tyt-soru'
import { SEKIL_ADI } from './oyunlar/izohips'
import { KART_SAYISI } from './oyunlar/sirala'
import { SIRA_DONEM_ADI } from './oyunlar/sirala-havuzu'
import { TUZAK_KONU_ADI } from './oyunlar/tuzak-havuzu'
import { ZORLUKLAR } from './oyunlar/ritim'
import { yeniId } from './utils'
import { eskiNotMu, eskiNotlariAyir, gorevleriNormalize, type Gorev, type YapilacakKaydi } from './yapilacaklar'
import type { BilinmeyenKart, KonuIlerlemeleri } from './konu/ilerleme'
import { kaynaklariCoz } from './kaynak-takibi/kaynak'
import type { AylikOzetArsivi } from './ozet'
import {
  aylikOzetleriCoz,
  ayarlariSuz,
  bilinmeyenKartlariCoz,
  denemeCoz,
  devamsizlikCoz,
  gunlukKayitCoz,
  hedefCoz,
  konuIlerlemeleriniCoz,
  pomodoroSeansCoz,
  rozetCoz,
  sablonCoz,
  suz,
  yanlisSoruCoz,
  yedekResimTuru,
} from './yedek-sema'
import { okumaGecmisiniCoz, type OkumaSeansi } from './konu/okuma-suresi'
import { kaydiCoz } from './soru-bankasi/mantik'
import { testleriCoz } from './soru-bankasi/testler'
import type { SoruBankasiKaydi } from './soru-bankasi/tip'
import { depoDegisti } from './bulut/senkron/olay'

export const ANAHTARLAR = {
  okunanYeniliklerSurumu: 'rabi-okunan-yenilikler-surumu',
  denemeler: 'rabi-denemeler',
  sablonlar: 'rabi-sablonlar',
  okulYillari: 'rabi-okul-yillari',
  gunlukKayitlar: 'rabi-gunluk-kayitlar',
  devamsizlik: 'rabi-devamsizlik',
  yanlisSorular: 'rabi-yanlis-sorular',
  pomodoroAyar: 'rabi-pomodoro-ayar',
  pomodoroGecmis: 'rabi-pomodoro-gecmis',
  hedef: 'rabi-hedef',
  rozetler: 'rabi-rozetler',
  oyunlar: 'rabi-oyunlar',
  oyunGecmisi: 'rabi-oyun-gecmisi',
  /** Oyun başına yakın zamanda sorulan soru kimlikleri (`lib/oyunlar/gecmis.ts`). */
  soruGecmisi: 'rabi-soru-gecmisi',
  tytIlerleme: 'rabi-tyt-ilerleme',
  /** Oyun Bankası — mini oyunlarda karıştırılan sorular. */
  oyunBankasi: 'rabi-oyun-bankasi',
  /**
   * Oyun Bankası'ndan şimdiye kadar düşen toplam soru.
   *
   * Düşen kayıt bankadan siliniyor, yani geriye dönük sayılamıyor; rozet bu
   * sayıya baktığı için ayrı bir sayaç olarak birikiyor.
   */
  bankaDusen: 'rabi-banka-dusen',
  /** Konu Anlatımı: konu kimliği → deste sonucu. */
  konuIlerleme: 'rabi-konu-ilerleme',
  /** Konu Anlatımı'nda "bilmiyorum" denen kartlar. */
  bilinmeyenKartlar: 'rabi-bilinmeyen-kartlar',
  /**
   * Kaynak Takibi: öğrencinin test kitapları ve her kitapta bitirdiği konular
   * (`lib/kaynak-takibi/kaynak.ts`). Okurken `kaynaklariCoz` süzüyor. Yedeğe
   * giriyor.
   */
  kaynakTakibi: 'rabi-kaynak-takibi',
  /** Soru Bankası: konu kimliği → sıra temelli doğru/yanlış dizisi. */
  soruBankasi: 'rabi-soru-bankasi',
  /**
   * Soru Bankası'nda bitirilen testlerin son sonucu: konu → test no (1'den)
   * → süre (sn), doğru/yanlış/boş, tarih (`lib/soru-bankasi/testler.ts`).
   * Okurken `testleriCoz` süzüyor. Yedeğe giriyor.
   */
  soruBankasiTestleri: 'rabi-soru-bankasi-testler',
  /**
   * Soru Bankası'nın bu cihazdaki tercihleri: son seçilen çalışma modu, sayacın
   * gizli olup olmadığı. Yedeğe **girmiyor**: veri değil, bu cihazdaki görünüm.
   */
  soruBankasiTercihi: 'rabi-soru-bankasi-tercih',
  /**
   * "Rabi'ye anlat" sohbetinin arka planı ve balon biçimleri
   * (`lib/sohbet-gorunumu.ts`, okurken `sohbetGorunumunuCoz`). Yedeğe
   * **girmiyor**: veri değil, bu cihazdaki görünüm.
   */
  sohbetGorunumu: 'rabi-sohbet-gorunumu',
  /**
   * Ana sayfadaki "Bugün ne çözdün?" kartında en son görünen tavşanın sırası
   * (`lib/anlat-pozu.ts`). Yedeğe **girmiyor**: veri değil.
   */
  anlatPozu: 'rabi-anlat-pozu',
  /**
   * Soru Bankası'nda yarım bırakılan testler: konu#test → seçilen/elenen şıklar,
   * şüpheli ve pas işaretleri, soru başına süre (`lib/soru-bankasi/oturum-kaydi.ts`,
   * okurken `oturumlariCoz`). Çizimler burada değil, IndexedDB'de
   * (`lib/soru-bankasi/cizim-depo.ts`). Yedeğe **girmiyor**: test bitince silinen
   * geçici bir kaldığın yer kaydı.
   */
  soruBankasiOturumlari: 'rabi-soru-bankasi-oturumlar',
  /**
   * Soru Bankası'nda yıldızlanan sorular: konu → kaynak sıraları
   * (`lib/soru-bankasi/yildiz.ts`, okurken `yildizlariCoz`). Yedeğe henüz
   * **girmiyor** (yedek biçimi ayrı bir işte genişletilecek); "Tüm verileri sil"
   * siler.
   */
  soruBankasiYildizlari: 'rabi-soru-bankasi-yildizlar',
  /**
   * Konu haritasında en son seçili ders ve sınıf.
   *
   * Yedeğe girmiyor: kısayollarla aynı sebep — bu veri değil, bu cihazda
   * kalınan yer. Yedeği başka telefona yükleyen biri kendi seçimini
   * kaybetmemeli.
   */
  konuSecimi: 'rabi-konu-secimi',
  /**
   * Aylık özetin hangi aylarının izlendiği — 'YYYY-AA' listesi.
   *
   * Anahtar haftalık dönemden kalma; eski listedeki 'YYYY-AA-GG' değerleri
   * hiçbir aya eşleşmediği için zararsız, temizlenmesi gerekmiyor.
   */
  ozetGorulen: 'rabi-ozet-gorulen',
  /**
   * Kapanmış ayların hesaplanmış özetleri, ay anahtarına göre.
   *
   * Özet ekranda **yalnızca açılış gününde** görülüyor ama hesabı silinmiyor:
   * ham kayıtlar zamanla budanıyor (yanlış sorular çözülünce düşüyor, oyun
   * geçmişi kısalıyor) ve ileride yıllık özetin dayanacağı tek yer burası.
   * Görülmeyen ay da yazılıyor. Yedeğe giriyor.
   */
  aylikOzetler: 'rabi-aylik-ozetler',
  /**
   * Konu destesinde geçen sürenin seansları. Kullanıcıya gösterilmiyor,
   * yalnızca aylık özet okuyor. Yedeğe giriyor.
   */
  okumaGecmisi: 'rabi-okuma-gecmisi',
  /**
   * Uygulamanın ilk açıldığı gün, 'YYYY-AA-GG'.
   *
   * Aylık özet arşivi buradan başlıyor: kurulumdan önceki aylar için boş
   * kayıt yazılmıyor. Yedeğe **girmiyor** — bu cihazın günü.
   */
  kurulumTarihi: 'rabi-kurulum-tarihi',
  /**
   * Ana sayfadaki kısayolların sırası — en son açılan başta.
   *
   * Yedeğe **girmiyor**: bunlar veri değil, bu cihazdaki kullanım alışkanlığı.
   * Yedeği başka bir telefona yükleyen biri kendi kısayollarını kaybetmemeli.
   */
  sonAraclar: 'rabi-son-araclar',
  sonOyunlar: 'rabi-son-oyunlar',
  /**
   * Bildirilen hatalı sorular — gönderim kuyruğu.
   *
   * Yedeğe **girmiyor**: yedek başka bir cihaza yüklenseydi aynı bildirimler
   * ikinci bir cihaz numarasıyla yeniden gönderilir, tabloda kopya satırlar
   * açardı.
   */
  hataBildirimleri: 'rabi-hata-bildirimleri',
  /**
   * Öneri ve hata bildirimleri — gönderim kuyruğu. Yedeğe girmiyor,
   * `hataBildirimleri` ile aynı sebepten.
   */
  geriBildirimler: 'rabi-geri-bildirimler',
  /**
   * Bildirimleri gruplamaya yarayan okunur cihaz adı (`mavi-tavsan-42`);
   * yedeğe girmiyor.
   *
   * Anahtar bilerek yeni: eski `rabi-cihaz-kimligi` altında okunamayan
   * numaralar (`mtoptoc2-1zvbcy`) duruyordu ve hepsinin yenilenmesi istendi.
   * Anahtarı değiştirmek taşıma kodu yazmadan bunu yapıyor — eski değer
   * okunmuyor, ilk gerekişinde yeni ad üretiliyor.
   */
  cihazKimligi: 'rabi-cihaz-adi',
  /**
   * Hatalı soru bildirimlerinin gönderilmesine izin verildi mi.
   *
   * `'sorulmadi' | 'verildi' | 'reddedildi'`. Google Play'in kullanıcı verisi
   * politikası, veri cihazdan çıkmadan önce **belirgin bir açıklama** ve
   * **kullanıcının olumlu bir eylemi** istiyor; ayarlar ekranındaki bir
   * paragraf bunun yerine geçmiyor. İzin verilene kadar bildirimler cihazda
   * bekliyor, ağa hiçbir şey çıkmıyor.
   *
   * Yedeğe **girmiyor**: rıza cihaz başına verilir, başka telefona taşınmaz.
   */
  bildirimIzni: 'rabi-bildirim-izni',
  /**
   * Arkadaşlar ekranındaki "bildirimlere izin ver" kartının "Şimdi değil" kaydı
   * (`{ erteleMs }`: bu zamana kadar gösterilmez).
   *
   * Yedeğe **girmiyor**: işletim sisteminin bildirim izni cihaza özgü.
   */
  arkadasBildirimKarti: 'rabi-arkadas-bildirim-karti',
  /**
   * Mağaza değerlendirme isteğinin bu cihazdaki açılış sayacı.
   *
   * Yedeğe **girmiyor**: değerlendirme isteği cihaz ve mağaza hesabına
   * özgü; başka telefona taşınırsa doğru açılış sayısını söylemez.
   */
  degerlendirme: 'rabi-degerlendirme',
  /**
   * Yapılacaklar tahtasındaki not kâğıtları — metin, renk ve konum.
   *
   * Konum da veri: kullanıcının kâğıdı nereye yapıştırdığı onun verdiği bilgi.
   */
  notlar: 'rabi-notlar',
  /**
   * Tanıtımı kapatılmış oyunların kimlikleri.
   *
   * Tanıtım her turdan önce çıkıyor ve oyunu ezberleyen için bu bir engel:
   * ayarları seçtikten sonra bir de kuralları geçmek gerekiyor. "Bir daha
   * gösterme" oyunu bu listeye yazıyor, sonraki turlar ayarlardan doğrudan
   * geri sayıma gidiyor. Oyun başına ayrı: birini ezberlemek hepsini
   * ezberlemek değil.
   *
   * Kural yine ulaşılabilir — tur sırasındaki "?" düğmesi tanıtımı bu
   * listeye bakmadan açıyor.
   */
  tanitimGizli: 'rabi-tanitim-gizli',
  /**
   * Tur öncesi seçilen oyun modu — bütün oyunlarda **ortak**.
   *
   * Mod turun nasıl işleyeceğini söylüyor, oyunun ne sorduğunu değil:
   * "Turbo sevdim" diyen kullanıcı bunu her oyunda yeniden seçmemeli.
   */
  oyunModu: 'rabi-oyun-modu',
  // İki şıklı Turbo rekorları normal dört şıklı rekorlardan ayrı, cihazda tutulur.
  dilbilgisiTurboKayitlari: 'rabi-dilbilgisi-turbo-kayitlari',
  ayarlar: 'rabi-ayarlar',
  sonBildirim: 'rabi-son-bildirim',
  /**
   * Çevrimiçi yedeğin senkron durumu: hangi belge hangi sürümde gönderildi,
   * günlük yazma sayacı, kota duraklaması (`lib/bulut/senkron/durum.ts`).
   * Yedeğe **girmiyor**: bu cihazın kuyruğu, veri değil. Yalnız bulut bayrağı
   * açık derlemede ve giriş + rıza sonrasında yazılır.
   */
  bulutSenkron: 'rabi-bulut-senkron',
  /**
   * Soru Bankası günlük sayacı: tarih → o gün ilk kez cevaplanan soru
   * (`lib/bulut/arkadas/soru-sayaci.ts`). Soru Bankası kaydı tarih tutmadığı
   * için yalnız arkadaş özeti bunu okur. Yalnız bulut bayrağı açık derlemede
   * yazılır. Yedeğe ve buluta **girmiyor**: cihaza özgü, özet belgesi
   * başka cihazın sayısıyla `max` alınarak birleşir.
   */
  soruSayaci: 'rabi-soru-sayaci',
  /**
   * Arkadaş sayısı ve davet linkini açan kişi sayısı (`lib/sosyal-sayac.ts`):
   * başarımlar çevrimdışıyken de son bilineni görsün. Arkadaş listesinden ve
   * link sitesinden okunur; yedeğe ve buluta **girmiyor**.
   */
  sosyalSayac: 'rabi-sosyal-sayac',
  /** Dokunulan arkadaş linki (`lib/bekleyen-arkadas.ts`); kart kapanınca silinir. */
  bekleyenArkadas: 'rabi-bekleyen-arkadas',
} as const

/**
 * Artık yazılmayan ama eski kurulumlarda kalmış olabilecek anahtarlar.
 * "Tüm veriyi sil" bunları da temizlemeli, yoksa sıfırlanmış bir uygulamada
 * eski veri artıkları kalırdı. `rabi-tema` de burada: koyu tema kaldırıldı,
 * anahtar eski kurulumlarda duruyor olabilir.
 */
const ESKI_ANAHTARLAR = [
  // Konu Takibi kullanıcı isteğiyle kaldırıldı (2026-11-17).
  'rabi-yks-konu-takibi',
  'rabi-konu-takibi-hizli-baslangic',
  'rabi-konu-takibi-aciklama-kapali',
  'rabi-konu-takibi-sekme',
  'rabi-konu-takibi-ders',
  'rabi-konu-takibi-kaydirma',
  'rabi-gecmis-yillar',
  'rabi-okul-dersleri',
  // Tavşan özelleştirmesi kaldırıldı; kayıt artık hiçbir yerde okunmuyor.
  'rabi-magaza',
  /*
    Havuç, seviye ve Havuç Mağazası kaldırıldı. Üç anahtar da eski
    kurulumlarda duruyor olabilir; "tüm veriyi sil" onları da temizlemeli.
  */
  'rabi-havuc',
  'rabi-seviye',
  'rabi-jokerler',
  // Koyu tema kaldırıldı; anahtar eski kurulumlarda duruyor olabilir.
  'rabi-tema',
  // "Çöktüğümde sor" anahtarı kaldırıldı: rapor sorusu her çökmeden sonra
  // çıkıyor ve "Gönderme" zaten orada. Kayıt eski kurulumlarda duruyor olabilir.
  'rabi-cokme-sorusu',
  /*
    Ana sayfadaki kısayolları sabitleme kaldırıldı; kutucuklar yalnızca son
    kullanılanlardan geliyor. İki anahtar da eski kurulumlarda duruyor olabilir.
  */
  'rabi-sabit-araclar',
  'rabi-sabit-dersler',
  /*
    Oyuna özgü soru türü seçimleri kaldırıldı; havuzun tamamı soruluyor.

    Mod ve zorluk seçimleri geri geldi ama anahtarları aynı değil:
    `rabi-oyun-modu` yeniden kullanılıyor (aynı şeyi, aynı biçimde tutuyor) ve
    bu yüzden listede **yok**. Zorluk ise oyun başına ayrı anahtarlardan tek
    bir tabloya taşınmıştı (`rabi-oyun-zorlugu`, aşağıda), eski anahtarlar
    desenle siliniyor.
  */
  'rabi-islem-secimi',
  'rabi-yazim-secimi',
  'rabi-bolen-secimi',
  /*
    Oyun başına başlangıç zorluğu tablosu (`Record<OyunId, Zorluk>`). Seçim
    kaldırıldı (kullanıcı istedi): tur hep ortadan başlıyor, seviye tur içinde
    kayıyor (`lib/oyunlar/uyum.ts`).
  */
  'rabi-oyun-zorlugu',
  // Yapılacaklar mini turu v2'ye geçti (görev eklemeyi adım adım gösteriyor);
  // v1 bayrağı artık okunmuyor ama eski kurulumlarda duruyor.
  'rabi-mini-tur-yapilacaklar-v1',
  // v3'e geçti: tur görevi gerçekten ekletiyor (v2 yalnız gösteriyordu).
  'rabi-mini-tur-yapilacaklar-v2',
  /*
    Ana sayfa eşya özelliği bu sürümde yok (kod `ozellik/rabi-giydir-sonraki-surum`
    dalında). Önceki sürümü kullanan cihazlarda kayıt duruyor olabilir: hiçbir
    yerde okunmuyor (çökme yok), yalnız "tüm veriyi sil" temizliyor. Açılışta
    silinmiyor; özellik dönünce kullanıcının seçimi geri gelsin.
  */
  'rabi-giydir',
]

/**
 * Desenle silinen eski anahtarlar.
 *
 * Zorluk seçimi oyun başına ayrı bir anahtarda duruyordu (`rabi-zorluk-ses`
 * ve yirmi bir kardeşi). Hepsini `ESKI_ANAHTARLAR`a tek tek yazmak, artık
 * hiçbir yerde tanımlı olmayan bir listeyi elle sürdürmek olurdu. Seçim bir
 * süre tek bir tabloda geri geldi (`rabi-oyun-zorlugu`); eski anahtarlar
 * taşınmıyor, siliniyor — aradan geçen sürümlerde seviye zaten tur içinde
 * kayıyordu ve o kayıtlar kullanıcının bugünkü tercihini temsil etmiyor.
 *
 * Desen `rabi-oyun-zorlugu` ile çakışmıyor: o `rabi-oyun-` ile başlıyor.
 */
const ESKI_DESENLER = [/^rabi-zorluk-/]

/**
 * Tek seferlik taşıma: okul notları ders ders girilirken bitmiş yılların
 * ortalamaları `rabi-gecmis-yillar` altında duruyordu. Yeni sistemde hepsi
 * `rabi-okul-yillari` altında; kullanıcı 9, 10, 11. sınıf notlarını yeniden
 * girmek zorunda kalmasın diye kayıtlar olduğu gibi taşınıyor.
 *
 * Ders ders girilmiş **bu yılın** notları taşınmıyor: yeni sistemde her yıl için
 * tek bir ortalama yazılıyor, kullanıcı zaten karnesinden biliyor.
 * Eski anahtar silinmiyor — taşıma yanlış giderse veri elde kalsın.
 */
function okulNotlariniTasi() {
  if (typeof window === 'undefined') return
  try {
    if (localStorage.getItem(ANAHTARLAR.okulYillari) !== null) return
    const eski = localStorage.getItem('rabi-gecmis-yillar')
    if (!eski) return
    const yillar = JSON.parse(eski)
    if (!Array.isArray(yillar) || yillar.length === 0) return
    localStorage.setItem(ANAHTARLAR.okulYillari, JSON.stringify(yillar))
  } catch {
    // Bozuk veri taşımayı engellemesin; kullanıcı notlarını yeniden girer.
  }
}

okulNotlariniTasi()

/**
 * Günlük soru hedefinin sınırları — kurulumdaki ve Ayarlar'daki çubuk aynı
 * aralığı kullanıyor.
 *
 * Üst sınır 800: 500 sınav dönemindeki öğrenciye dar geliyordu ve tavana dayanmış
 * bir hedef, hedef olmaktan çıkıp sınır oluyor. Sayı seçilebilen bir değer olmak
 * zorunda: 800 - 50 = 750 ve bu onun katı, yani tekerlek tam sekiz yüzde
 * bitiyor — erişilemeyen bir tavan göstermiyor.
 *
 * Basamak yirmi beşten on beşe, oradan ona indi. Sürüklenen çubuk zamanında
 * elli'şerdi ve ince basamağa parmakla isabet ettirmek zordu; tekerlekte her
 * basamak kendi satırı olduğu için o sorun yok. On beşer artan bir tekerlek
 * ise akılda tutulan yuvarlak sayıların çoğunu (100, 150, 250, 300) atlıyordu:
 * hedefini "yüz elli soru" diye kuran öğrenci onu listede bulamıyordu. Onar
 * artan basamakta her yuvarlak sayı var; bedeli listenin uzaması ve tekerlekte
 * uzunluğun görünen bir karşılığı yok.
 */
export const HEDEF_EN_AZ = 50
export const HEDEF_EN_COK = 800
export const HEDEF_ADIMI = 10

export const VARSAYILAN_AYARLAR: Ayarlar = {
  varsayilanSablonId: VARSAYILAN_SABLON_ID,
  ad: '',
  buYilSinif: 12,
  elleObp: null,
  sinifYili: egitimYili(),
  // Alan sorulmadan seçilmiş sayılmıyor; kurulumda "Karar vermedim" de bir
  // cevap ve karşılığı bu.
  puanTuru: null,
  gunlukHedef: 200,
  hatirlatmaSaati: 20,
  hatirlatmaDakikasi: 0,
  bildirimAcik: false,
  gorevHatirlatma: true,
  denemePaylas: true,
  profilResmi: null,
  sergilenenRozetler: [],
  davetKodu: '',
  oyunSesi: true,
  oyunMuzigi: true,
  oyunMuzikTuru: 'mod',
  kurulumTamamlandi: false,
  tema: VARSAYILAN_TEMA,
}

/**
 * Saklanan tur kaydı sayısı.
 *
 * Aylık özet kapanan aya bakıyor ve hesap ayın 1'inde yapılıyor; günde on tur
 * oynansa bile 400 kayıt bir aydan uzunu kapsıyor. Sınırsız büyütmenin tek
 * etkisi localStorage kotasını yemek olurdu.
 */
/**
 * Bir tura yazılabilecek en uzun süre, saniye.
 *
 * Tur sabit uzunlukta değil: modun kuralına göre bitiyor ve iyi bir oyuncuda
 * dakikalarca gidebiliyor. Bu sınır turu kısıtlamıyor, yalnızca bozuk ya da
 * elle kurcalanmış bir kaydın istatistiği uçurmasını engelliyor.
 */
export const TUR_EN_UZUN = 3600

export const OYUN_GECMIS_SINIRI = 400

export const VARSAYILAN_POMODORO: PomodoroAyar = {
  calisma: 25,
  kisaMola: 5,
  uzunMola: 15,
  turSayisi: 4,
  ses: 'yok',
  sesSeviyesi: 0.5,
  ekraniAcikTut: false,
  odakKilidi: false,
  rahatsizEtme: false,
  kilitliUygulamalar: [],
  kilitTanitimiGoruldu: false,
  provaSuresi: VARSAYILAN_OZEL_PROVA,
}

/**
 * Kayıtlı pomodoro ayarını güncel şemaya taşır.
 *
 * Odak kilidi alanları sonradan eklendi; eski kurulumlarda hiç yok ve
 * kilitliUygulamalar undefined kalırsa ekran uzunluğunu okurken çöker.
 */
export function pomodoroAyariniNormalize(
  ham: Partial<PomodoroAyar> | null | undefined,
): PomodoroAyar {
  const birlesik = { ...VARSAYILAN_POMODORO, ...(ham ?? {}) }
  return {
    ...birlesik,
    odakKilidi: birlesik.odakKilidi === true,
    // Eski kurulumlarda alan yok; kilit varken sessizce Rahatsız Etme'ye
    // geçen bir güncelleme, kullanıcının haberi olmadan telefonunu susturur.
    rahatsizEtme: birlesik.rahatsizEtme === true,
    kilitliUygulamalar: Array.isArray(birlesik.kilitliUygulamalar)
      ? birlesik.kilitliUygulamalar.filter((paket) => typeof paket === 'string')
      : [],
    kilitTanitimiGoruldu: birlesik.kilitTanitimiGoruldu === true,
    provaSuresi: ozelProvaSuresi(birlesik.provaSuresi),
  }
}

/** Eski yedekte olmayan tercihleri varsayılanla doldurup cihazdan silme. */
function yedekPomodoroAyariniCoz(ham: unknown): Partial<PomodoroAyar> | undefined {
  if (typeof ham !== 'object' || ham === null || Array.isArray(ham)) return undefined
  const veri = ham as Record<string, unknown>
  const ayar: Partial<PomodoroAyar> = {}
  for (const alan of ['calisma', 'kisaMola', 'uzunMola', 'turSayisi', 'provaSuresi'] as const) {
    const deger = veri[alan]
    if (typeof deger === 'number' && Number.isInteger(deger) && deger > 0) ayar[alan] = deger
  }
  const sesSeviyesi = veri.sesSeviyesi
  if (typeof sesSeviyesi === 'number' && sesSeviyesi >= 0 && sesSeviyesi <= 1) ayar.sesSeviyesi = sesSeviyesi
  for (const alan of ['ekraniAcikTut', 'odakKilidi', 'rahatsizEtme', 'kilitTanitimiGoruldu'] as const) {
    const deger = veri[alan]
    if (typeof deger === 'boolean') ayar[alan] = deger
  }
  const ses = veri.ses
  if (ses === 'yok') ayar.ses = ses
  else if (typeof ses === 'string' && ses.startsWith('lofi:')) ayar.ses = `lofi:${ses.slice(5)}`
  const uygulamalar = veri.kilitliUygulamalar
  if (Array.isArray(uygulamalar) && uygulamalar.every((v): v is string => typeof v === 'string' && v.length > 0)) {
    ayar.kilitliUygulamalar = uygulamalar
  }
  return Object.keys(ayar).length ? ayar : undefined
}

/**
 * Kayıtlı ayarları güncel şemaya taşır. Sürüm yükseltmesinde eksik alan kalırsa
 * (örn. `gunlukHedef`) hesaplar NaN üretir; varsayılanlarla doldurulur.
 */
export function ayarlariNormalize(ham: Partial<Ayarlar> | null | undefined): Ayarlar {
  const birlesik = { ...VARSAYILAN_AYARLAR, ...(ham ?? {}) }
  return {
    ...birlesik,
    sinifYili: Number.isFinite(birlesik.sinifYili) ? birlesik.sinifYili : egitimYili(),
    // Bozuk kayıtta (NaN → JSON `null`) sınıf son sınıfa düşüyor; NaN geri
    // sayımı on iki yıl ileri atıyor, OBP hesabını da bozuyordu.
    buYilSinif: Number.isFinite(birlesik.buYilSinif) ? birlesik.buYilSinif : VARSAYILAN_AYARLAR.buYilSinif,
    // Eski kurulumlarda alan yok; sayı olmayan her şey "girilmemiş" sayılıyor.
    elleObp: Number.isFinite(birlesik.elleObp as number) ? (birlesik.elleObp as number) : null,
    hatirlatmaSaati: saatiKirp(birlesik.hatirlatmaSaati),
    hatirlatmaDakikasi: dakikayiKirp(birlesik.hatirlatmaDakikasi),
    // Alan gelmeden önceki kurulumlarda yok: varsayılan açık, yalnızca açıkça
    // kapatılmışsa kapalı.
    gorevHatirlatma: birlesik.gorevHatirlatma !== false,
    // Alan Sayfam'la geldi: eski kurulumda yok, yalnız açıkça kapatılmışsa kapalı.
    denemePaylas: birlesik.denemePaylas !== false,
    // Biçim denetleniyor, liste değil: daha yeni sürümün eklediği resim bu
    // cihazda harf dairesiyle görünür ama yedekten silinip öteki cihaza boş dönmez.
    profilResmi: profilResmiBicimiGecerli(birlesik.profilResmi) ? birlesik.profilResmi : null,
    // Kimlik listesi denetlenmiyor (sonraki sürümün rozeti silinmesin); yalnız biçim ve sayı.
    sergilenenRozetler: Array.isArray(birlesik.sergilenenRozetler)
      ? [...new Set(birlesik.sergilenenRozetler.filter((x): x is string => typeof x === 'string'))].slice(0, VITRIN_EN_COK)
      : [],
    davetKodu: davetKoduGecerli(birlesik.davetKodu) ? birlesik.davetKodu : '',
    gunlukHedef: Number.isFinite(birlesik.gunlukHedef) && birlesik.gunlukHedef > 0
      ? birlesik.gunlukHedef
      : VARSAYILAN_AYARLAR.gunlukHedef,
    // Alan artık okunmuyor (oyun müziği kaldırıldı) ama yedek uyumluluğu için
    // bilinen ikiliye zorlanmaya devam ediyor; eski kurulumlarda 'sakin' var.
    oyunMuzikTuru: birlesik.oyunMuzikTuru === 'lofi' ? 'lofi' : 'mod',
    // Alan koyu temayla geldi. Eski kullanıcı da "Telefona uy"a geçer
    // (kullanıcı kararı, 2026-10-28); sürüm notunda duyurulur.
    tema: temaTercihiNormalize(birlesik.tema),
  }
}

function oku<T>(anahtar: string, varsayilan: T): T {
  if (typeof window === 'undefined') return varsayilan
  try {
    const ham = localStorage.getItem(anahtar)
    return ham ? (JSON.parse(ham) as T) : varsayilan
  } catch {
    return varsayilan
  }
}

function yaz<T>(anahtar: string, deger: T) {
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger))
  } catch {
    // kota dolu / gizli sekme — sessizce geç, uygulama çalışmaya devam etsin
    return
  }
  // Bulut yedeğine tek temas noktası (plan §8.4). Bayrak kapalı derlemede
  // gövdesi boş; açıkken yalnız "bu anahtar değişti" der, bulutu beklemez.
  depoDegisti(anahtar)
}

/**
 * localStorage destekli state.
 * İlk okuma useEffect içinde yapılır: statik export'ta sunucu HTML'i ile
 * istemci ilk boyaması aynı olmalı, yoksa hydration hatası çıkar.
 * `hazir` bayrağı, veri okunmadan "kayıt yok" ekranı göstermeyi engeller.
 */
export function useYerelDepo<T>(anahtar: string, varsayilan: T) {
  const [deger, setDegerState] = useState<T>(varsayilan)
  const [hazir, setHazir] = useState(false)
  const varsayilanRef = useRef(varsayilan)
  const yazildiRef = useRef(false)

  useEffect(() => {
    // İlk okuma, kullanıcının bu arada yaptığı değişikliği ezmemeli: kayıt yapıldıysa
    // state'e dokunma. (Yeniden derleme/geç mount durumlarında veri kaybını önler.)
    setDegerState((mevcut) =>
      yazildiRef.current ? mevcut : oku<T>(anahtar, varsayilanRef.current),
    )
    setHazir(true)
  }, [anahtar])

  const setDeger = useCallback(
    (guncelleyici: T | ((onceki: T) => T)) => {
      yazildiRef.current = true
      // Yazma her zaman fonksiyonel güncelleyicinin içinde: eskimiş closure riski kalmasın.
      setDegerState((onceki) => {
        const sonraki =
          typeof guncelleyici === 'function'
            ? (guncelleyici as (o: T) => T)(onceki)
            : guncelleyici
        yaz(anahtar, sonraki)
        return sonraki
      })
    },
    [anahtar],
  )

  // Formu kapatmadan önce yazım sonucunu bilmesi gereken kayıtlar için.
  const kaliciGuncelle = useCallback(
    (islem: (onceki: T) => T) => {
      try {
        const sonuc = paylasilanDepoyuGuncelle(anahtar, varsayilanRef.current, islem)
        if (!sonuc.degisti) return false
        yazildiRef.current = true
        setDegerState(sonuc.deger)
        return true
      } catch {
        // Eski kaydın biçimi işlenemiyorsa taslağı kapatma veya üzerine yazma.
        return false
      }
    },
    [anahtar],
  )

  return [deger, setDeger, hazir, kaliciGuncelle] as const
}

/** Art arda gelen sekme yazımlarında, işlemi son saklanan değere uygula. */
export function paylasilanDepoyuGuncelle<T>(
  anahtar: string,
  varsayilan: T,
  guncelle: (onceki: T) => T,
): { deger: T; degisti: boolean; okumaHatasi?: true } {
  let onceki: T
  try {
    const ham = localStorage.getItem(anahtar)
    onceki = ham === null ? varsayilan : JSON.parse(ham) as T
    if (Array.isArray(varsayilan) && !Array.isArray(onceki)) throw new Error('Görev listesi okunamadı.')
  } catch {
    // Okunamayan kaydı boş saymak, önceki görevlerin üzerine yazardı.
    return { deger: varsayilan, degisti: false, okumaHatasi: true }
  }
  const deger = guncelle(onceki)
  if (deger === onceki) return { deger, degisti: false }
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger))
    depoDegisti(anahtar)
    return { deger, degisti: true }
  } catch {
    return { deger: onceki, degisti: false }
  }
}

/** Diğer sekmelerden yazılan görevleri gösterir; işleyici eski bir liste yazamaz. */
export function usePaylasilanYerelDepo<T>(anahtar: string, varsayilan: T) {
  const [deger, setDeger] = useState(varsayilan)
  const [hazir, setHazir] = useState(false)
  const varsayilanRef = useRef(varsayilan)

  useEffect(() => {
    const tazele = () => {
      const sonuc = paylasilanDepoyuGuncelle(anahtar, varsayilanRef.current, (o) => o)
      if (!sonuc.okumaHatasi) setDeger(sonuc.deger)
    }
    const dinle = (olay: StorageEvent) => {
      if (olay.key !== anahtar && olay.key !== null) return
      try {
        if (olay.storageArea === localStorage) tazele()
      } catch {
        // Depoya erişilemiyorsa ekrandaki son listeyi koru.
      }
    }
    window.addEventListener('storage', dinle)
    tazele()
    setHazir(true)
    return () => window.removeEventListener('storage', dinle)
  }, [anahtar])

  const guncelle = useCallback((islem: (onceki: T) => T) => {
    const sonuc = paylasilanDepoyuGuncelle(anahtar, varsayilanRef.current, islem)
    if (!sonuc.okumaHatasi) setDeger(sonuc.deger)
    return sonuc.degisti
  }, [anahtar])

  return [deger, guncelle, hazir] as const
}

/** Hook dışından tek seferlik okuma/yazma (bildirim zamanlaması gibi yan işler için). */
export const depo = { oku, yaz }

// ---------------------------------------------------------------------------
// Yedekleme
// ---------------------------------------------------------------------------

export function yedekOlustur(veri: Omit<Yedek, 'uygulama' | 'surum' | 'tarih'>): Yedek {
  return {
    uygulama: 'rabi',
    surum: 1,
    tarih: new Date().toISOString(),
    ...veri,
  }
}

function dizi<T>(deger: unknown): T[] {
  return Array.isArray(deger) ? (deger as T[]) : []
}

/**
 * Denemelerin toplu grup alanını (`Deneme.toplu`) doğrular; öteki alanlara
 * dokunmaz. Bozuk satır atılır: grup tanınmıyorsa, sayılar ≥ 0 tam sayı
 * değilse, doğru + yanlış grubun soru sayısını aşıyorsa ya da grup şablonda
 * yoksa. Şablonu bulunamayan denemede soru sınırı denetlenemez, yalnız biçim
 * denetlenir (şablon sonra gelebilir; hesaplar yine `gecerliToplu`yla süzer).
 * Toplu girilen grubun ders satırları `sonuclar`dan çıkarılır: grup ya toplu
 * ya ders ders. Alanı olmayan eski kayıt aynen döner.
 */
export function denemeleriNormalize(denemeler: Deneme[], sablonlar: Sablon[]): Deneme[] {
  const tumSablonlar = sablonlariBirlestir(sablonlar)
  return denemeler.map((deneme) => {
    if (deneme?.toplu === undefined) return deneme
    const { toplu: ham, ...geri } = deneme
    const sablon = tumSablonlar.find((s) => s.id === deneme.sablonId)
    const gruplar = sablon ? sablonGruplari(sablon) : null
    const toplu: TopluSonuc[] = []
    for (const satir of Array.isArray(ham) ? ham : []) {
      if (typeof satir !== 'object' || satir === null) continue
      if (!TOPLU_GRUPLAR.includes(satir.grup)) continue
      if (toplu.some((t) => t.grup === satir.grup)) continue
      const grup = gruplar?.find((g) => g.grup === satir.grup)
      if (gruplar && !grup) continue
      if (!topluGecerliMi(satir, grup ? grup.soruSayisi : Number.POSITIVE_INFINITY)) continue
      toplu.push({ grup: satir.grup, dogru: satir.dogru, yanlis: satir.yanlis })
    }
    if (toplu.length === 0) return geri
    const topluDersler = new Set(
      (gruplar ?? [])
        .filter((g) => toplu.some((t) => t.grup === g.grup))
        .flatMap((g) => g.dersIdleri),
    )
    return {
      ...geri,
      sonuclar: dizi<Deneme['sonuclar'][number]>(geri.sonuclar).filter(
        (s) => !topluDersler.has(s.dersId),
      ),
      toplu,
    }
  })
}

/**
 * Yedekten okul yıllarını çıkarır.
 *
 * Eski yedeklerde alan `gecmisYillar` adındaydı ve yalnızca bitmiş yılları
 * tutuyordu (o zamanlar içinde bulunulan yıl ders ders giriliyordu, `okulDersleri`
 * altında). Ders sistemi kaldırıldığı için o alan artık okunmuyor; geçmiş yıllar
 * ise birebir taşınıyor, kullanıcı onları yeniden girmek zorunda kalmasın.
 *
 * Kimlik eksikse üretiliyor. Kimlik yalnızca liste anahtarı değil **silme ölçütü**:
 * boş kalsaydı bir yılı silmek `filter((y) => y.id !== silinen.id)` ile hepsini
 * birden silerdi.
 */
function okulYillariniCoz(nesne: Record<string, unknown>): OkulYili[] {
  const ham = Array.isArray(nesne.okulYillari)
    ? (nesne.okulYillari as OkulYili[])
    : dizi<OkulYili>(nesne.gecmisYillar)

  return ham
    .filter((y) => Number.isFinite(y?.sinif) && Number.isFinite(y?.ortalama))
    .map((y) => ({ id: typeof y.id === 'string' && y.id ? y.id : yeniId(), sinif: y.sinif, ortalama: y.ortalama }))
}

// İlk v1 dışa aktarımından beri bu alanlar her yedekte vardı. Sonradan eklenen
// alanlar (örneğin fotoğraflar ve oyun geçmişi) eski dosyalarda olmayabilir.
const YEDEK_TEMEL_DIZILERI = ['denemeler', 'sablonlar', 'gunlukKayitlar', 'devamsizlik', 'rozetler'] as const
const YEDEK_KAYIT_DIZILERI = {
  denemeler: 'sonuclar',
  sablonlar: 'dersler',
  gunlukKayitlar: 'kayitlar',
} as const

function yedekNesnesiMi(deger: unknown): deger is Record<string, unknown> {
  return typeof deger === 'object' && deger !== null && !Array.isArray(deger)
}

/** Dosya biçimini doğrular; uygulama etiketi bir imza veya doğruluk garantisi değildir. */
export function yedegiDogrula(ham: string): { yedek: Yedek } | { hata: string } {
  let veri: unknown
  try {
    veri = JSON.parse(ham)
  } catch {
    return { hata: 'Dosya geçerli bir JSON değil.' }
  }

  if (!yedekNesnesiMi(veri)) {
    return { hata: 'Yedek içeriği okunamadı.' }
  }

  const nesne = veri
  if (nesne.uygulama !== 'rabi') {
    return { hata: 'Bu dosya Rabi yedeği değil.' }
  }
  if (nesne.surum !== 1) {
    return { hata: 'Bu yedek dosyasının biçim sürümü desteklenmiyor.' }
  }
  const yanlisSorular = nesne.yanlisSorular
  if (
    typeof nesne.tarih !== 'string' ||
    !Number.isFinite(Date.parse(nesne.tarih)) ||
    !yedekNesnesiMi(nesne.ayarlar) ||
    (nesne.hedef !== null && !yedekNesnesiMi(nesne.hedef)) ||
    (yanlisSorular !== undefined && (!Array.isArray(yanlisSorular) || !yanlisSorular.every(yedekNesnesiMi))) ||
    YEDEK_TEMEL_DIZILERI.some((alan) => {
      const kayitlar = nesne[alan]
      if (!Array.isArray(kayitlar) || !kayitlar.every(yedekNesnesiMi)) return true
      if (!(alan in YEDEK_KAYIT_DIZILERI)) return false
      const diziAlani = YEDEK_KAYIT_DIZILERI[alan as keyof typeof YEDEK_KAYIT_DIZILERI]
      return kayitlar.some((kayit) => {
        const deger = kayit[diziAlani]
        return !Array.isArray(deger) || !deger.every(yedekNesnesiMi)
      })
    })
  ) {
    return { hata: 'Yedek dosyası eksik veya hasarlı. Verilerin değiştirilmedi.' }
  }

  const yedekGorevler = gorevleriNormalize(nesne.notlar)
  // Alanlar tek tek doğrulanıyor (`lib/yedek-sema.ts`): yedek başkasından
  // gelmiş olabilir ve tek bir bozuk değer ana ekranı her açılışta düşürüyordu.
  const sablonlar = suz(nesne.sablonlar, sablonCoz)
  const yedekBosGorevListesi = Array.isArray(nesne.notlar) && nesne.notlar.length === 0

  return {
    yedek: {
      uygulama: 'rabi',
      surum: 1,
      tarih: nesne.tarih,
      denemeler: denemeleriNormalize(suz(nesne.denemeler, denemeCoz), sablonlar),
      sablonlar,
      okulYillari: okulYillariniCoz(nesne),
      gunlukKayitlar: suz(nesne.gunlukKayitlar, gunlukKayitCoz),
      devamsizlik: suz(nesne.devamsizlik, devamsizlikCoz),
      yanlisSorular: suz(nesne.yanlisSorular, yanlisSoruCoz),
      rozetler: suz(nesne.rozetler, rozetCoz),
      oyunlar: oyunKayitlariniCoz(nesne.oyunlar),
      oyunGecmisi: oyunGecmisiniCoz(nesne.oyunGecmisi),
      oyunBankasi: bankayiCoz(nesne.oyunBankasi),
      bankaDusen: sayi(nesne.bankaDusen),
      // Eski tahta yedeğindeki tarihsiz notlar modern görev listesini boşaltmamalı.
      notlar: yedekGorevler.length || yedekBosGorevListesi ? yedekGorevler : undefined,
      eskiNotlar: [...eskiNotlariAyir(nesne.notlar), ...eskiNotlariAyir(nesne.eskiNotlar)],
      // Eski yedeklerde alan yok; undefined kalıyor ve geri yüklemede
      // kullanıcının mevcut konu kaydına dokunulmuyor.
      konuIlerleme: konuIlerlemeleriniCoz(nesne.konuIlerleme),
      // Bozuk ay atılır; `arsivdeEksikAylar` onu kayıtlardan yeniden hesaplıyor.
      aylikOzetler: aylikOzetleriCoz(nesne.aylikOzetler),
      okumaGecmisi: Array.isArray(nesne.okumaGecmisi) ? okumaGecmisiniCoz(nesne.okumaGecmisi) : undefined,
      // Kaldırılan aracın verisi eski yedekleri bozmamak için taşınır; geri
      // yüklemede artık localStorage'a yazılmaz.
      yksKonuTakibi: nesne.yksKonuTakibi,
      // Eski yedeklerde alan yok; undefined kalıyor ve geri yüklemede
      // kullanıcının mevcut kaynaklarına dokunulmuyor. `null` da "yok" sayılır:
      // çözücü boş kayıt döndürüp mevcut verinin üstüne yazdırırdı.
      kaynakTakibi: nesne.kaynakTakibi == null ? undefined : kaynaklariCoz(nesne.kaynakTakibi),
      soruBankasi: nesne.soruBankasi == null ? undefined : kaydiCoz(nesne.soruBankasi),
      // Eski yedeklerde alan yok; undefined kalıyor ve geri yüklemede
      // cihazdaki test sonuçlarına dokunulmuyor.
      soruBankasiTestleri:
        nesne.soruBankasiTestleri == null ? undefined : testleriCoz(nesne.soruBankasiTestleri),
      bilinmeyenKartlar: bilinmeyenKartlariCoz(nesne.bilinmeyenKartlar),
      pomodoroGecmis: suz(nesne.pomodoroGecmis, pomodoroSeansCoz),
      // Eski yedeklerde alan yok; undefined kalıyor ve geri yüklemede
      // kullanıcının mevcut pomodoro ayarına dokunulmuyor.
      pomodoroAyar: yedekPomodoroAyariniCoz(nesne.pomodoroAyar),
      hedef: hedefCoz(nesne.hedef),
      // Yedek yükleyen kullanıcı uygulamayı zaten kurmuş demektir; kurulum tekrar sorulmaz
      ayarlar: { ...ayarlariNormalize(ayarlariSuz(nesne.ayarlar, VARSAYILAN_AYARLAR)), kurulumTamamlandi: true },
      resimler: resimHaritasi(nesne.resimler),
    },
  }
}

/**
 * Yedekteki mini oyun istatistiklerini süzer.
 *
 * Mini oyunlar yedeğe sonradan eklendi; eski yedeklerde alan hiç yok, o zaman
 * boş kayıt dönüyor. Sayı olmayan alanlar 0'a çekiliyor: bozuk bir sayı rozet
 * eşiklerinde NaN karşılaştırmasına dönüşür, rozet sessizce hiç gelmezdi.
 */
function oyunKayitlariniCoz(ham: unknown): OyunKayitlari {
  if (typeof ham !== 'object' || ham === null) return {}
  const temiz: OyunKayitlari = {}

  for (const [id, deger] of Object.entries(ham as Record<string, unknown>)) {
    if (typeof deger !== 'object' || deger === null) continue
    const i = deger as Partial<OyunIstatistigi>
    temiz[id as OyunId] = {
      enIyiDogru: sayi(i.enIyiDogru),
      enIyiSeri: sayi(i.enIyiSeri),
      oynananTur: sayi(i.oynananTur),
      toplamDogru: sayi(i.toplamDogru),
      toplamYanlis: sayi(i.toplamYanlis),
      hatasizTur: sayi(i.hatasizTur),
      sonTarih: typeof i.sonTarih === 'string' ? i.sonTarih : '',
    }
  }
  return temiz
}

/**
 * Yedekteki tur geçmişini süzer.
 *
 * Yalnızca tarihi ve oyunu tanınan kayıtlar geçiyor. Süre `TUR_EN_UZUN`u aşamaz:
 * bozuk tek bir kayıt aylık özette "oyunda 9 saat geçirdin" gibi saçma bir
 * sayıya dönüşürdü.
 */
function oyunGecmisiniCoz(ham: unknown): OyunTurKaydi[] {
  if (!Array.isArray(ham)) return []
  return (ham as Partial<OyunTurKaydi>[])
    .filter((k) => typeof k?.tarih === 'string' && OYUN_KIMLIKLERI.includes(k.oyun as OyunId))
    .map((k) => ({
      tarih: k.tarih as string,
      oyun: k.oyun as OyunId,
      saniye: Math.min(TUR_EN_UZUN, sayi(k.saniye)),
      dogru: sayi(k.dogru),
      // Eksik olabilir; `undefined` bırakılıyor, sıfıra çevrilmiyor: sıfır
      // yanlış "hatasız tur" demek ve eski kayıtları hak etmedikleri bir
      // isabet oranına sokardı.
      ...(typeof k.yanlis === 'number' ? { yanlis: sayi(k.yanlis) } : {}),
      ...(typeof k.hatasiz === 'boolean' ? { hatasiz: k.hatasiz } : {}),
    }))
    .slice(-OYUN_GECMIS_SINIRI)
}

/**
 * Yedekteki Oyun Bankası'nı süzer.
 *
 * Kayıt kendi soru nesnesini taşıdığı için doğrulama soru tipine iniyor:
 * `soru.oyun` tanınmıyorsa ya da içindeki alanlar eksikse kayıt atılıyor.
 * Yarım bir kayıt bankada duruyor ama açılınca ekranı çökertirdi.
 */
function bankayiCoz(ham: unknown): BankaKaydi[] {
  if (!Array.isArray(ham)) return []

  // Noktalama Yazım Ustası'ndan ayrılmadan alınmış yedeklerde o kayıtlar
  // `yazim` kimliğiyle duruyor.
  const dolu = (deger: unknown) => typeof deger === 'string' && deger.trim().length > 0
  const suzulen = (ham as Partial<BankaKaydi>[])
    .filter((k): k is BankaKaydi => {
      if (typeof k?.id !== 'string') return false
      const s = k.soru as BankaSorusu | undefined
      if (!s) return false
      if (s.oyun === 'kelime') return kelimeSorusuMu(s.kelime)
      if ((s.oyun === 'yazim' || s.oyun === 'noktalama') && s.tyt !== undefined) {
        return tytSorusuMu(s.tyt) && s.dogru === s.tyt.dogru && s.yanlis === s.tyt.metin
      }
      if (s.oyun === 'yazim') return typeof s.dogru === 'string' && typeof s.yanlis === 'string'
      if (s.oyun === 'noktalama')
        return (
          typeof s.dogru === 'string' &&
          typeof s.yanlis === 'string' &&
          typeof s.isaretler?.yanlis === 'string' &&
          typeof s.isaretler?.dogru === 'string'
        )
      if (s.oyun === 'islem') return typeof s.metin === 'string' && typeof s.sonuc === 'number'
      if (s.oyun === 'edebiyat') return typeof s.eser === 'string' && typeof s.yazar === 'string'
      if (s.oyun === 'ses')
        return typeof s.kelime === 'string' && typeof s.olusum === 'string' && typeof s.olay === 'string'
      if (s.oyun === 'soz')
        return (
          typeof s.soz === 'string' &&
          typeof s.anlam === 'string' &&
          typeof s.sozTuru === 'string' &&
          typeof s.konu === 'string'
        )
      if (s.oyun === 'harita')
      return (
        typeof s.il === 'string' &&
        (s.haritaTipi === 'bul' || s.haritaTipi === 'sec')
      )
    if (s.oyun === 'bolunme')
        return (
          typeof s.sayi === 'number' &&
          typeof s.bolen === 'number' &&
          s.bolen > 1 &&
          (s.bolunmeTipi === 'kalan' || s.bolunmeTipi === 'bolunur')
        )
      if (s.oyun === 'oge')
        return (
          typeof s.once === 'string' &&
          typeof s.oge === 'string' &&
          typeof s.sonra === 'string' &&
          typeof s.ogeTuru === 'string'
        )
      // Geometri kayıtları şekli kendileri üretiyor; eksik bir açı ya da kenar
      // çizim sırasında NaN koordinat demek olurdu.
      if (s.oyun === 'aci')
        return (
          typeof s.aci?.kural === 'string' &&
          typeof s.aci?.a === 'number' &&
          typeof s.aci?.cevap === 'number'
        )
      // Havuz kimlikleri zamanla değişebilir; eski kayıtlar listede güvenle
      // gösteriliyor, artık sorulamayanlar tur hazırlanırken eleniyor.
      if (s.oyun === 'iklim') return dolu(s.bolge)
      if (s.oyun === 'periyodik')
        return dolu(s.sembol) && ['bul', 'sec', 'sinif'].includes(s.periyodikTipi)
      if (s.oyun === 'formul') return dolu(s.formul) && dolu(s.ad)
      // İzohips şekli ve şıkları tohumdan yeniden kuruluyor; geçersiz
      // zorluk veya şekil, çizim sırasında tanımsız bir ayara eriştirirdi.
      if (s.oyun === 'izohips') {
        const soru = s.izohips
        return !!soru && Number.isInteger(soru.tohum) &&
          soru.tohum >= 0 && soru.tohum <= 0xffffffff &&
          ZORLUKLAR.includes(soru.zorluk) &&
          typeof soru.sekil === 'string' && Object.prototype.hasOwnProperty.call(SEKIL_ADI, soru.sekil)
      }
      // Kronoloji kaydı doğru sırada beş farklı yılı ve kartı taşır.
      if (s.oyun === 'sirala') {
        const olaylar = s.olaylar
        return Array.isArray(olaylar) && olaylar.length === KART_SAYISI &&
          olaylar.every((o, i) => !!o && dolu(o.olay) && Number.isSafeInteger(o.yil) &&
            typeof o.donem === 'string' && Object.prototype.hasOwnProperty.call(SIRA_DONEM_ADI, o.donem) &&
            ZORLUKLAR.includes(o.zorluk) && (i === 0 || olaylar[i - 1].yil < o.yil)) &&
          new Set(olaylar.map((o) => o.olay)).size === olaylar.length
      }
      if (s.oyun === 'tuzak') {
        const kural = s.kural
        return !!kural && [kural.dogru, kural.yanlis, kural.aciklama].every(dolu) &&
          kural.dogru !== kural.yanlis &&
          typeof kural.konu === 'string' && Object.prototype.hasOwnProperty.call(TUZAK_KONU_ADI, kural.konu) &&
          ZORLUKLAR.includes(kural.zorluk)
      }
      if (s.oyun === 'tepkime') return typeof s.denklem === 'string'
      if (s.oyun === 'antlasma')
        return typeof s.madde === 'string' && typeof s.antlasma === 'string'
      if (s.oyun === 'kavram')
        return typeof s.kavram === 'string' && typeof s.tanim === 'string'
      if (s.oyun === 'anlatim')
        return (
          typeof s.cumle === 'string' &&
          typeof s.duzeltme === 'string' &&
          typeof s.bozuklukTuru === 'string'
        )
      // Sayı tam kare olmamalı: olsaydı aralık sorusunun cevabı yok demektir.
      if (s.oyun === 'koklu')
        return (
          typeof s.sayi === 'number' &&
          s.sayi > 1 &&
          !Number.isInteger(Math.sqrt(s.sayi))
        )
      if (s.oyun === 'cumle-turleri' || s.oyun === 'fiiller' || s.oyun === 'isim-soylu') {
        const soru = s.dilbilgisi
        return !!soru && [soru.soru, soru.dogru, soru.aciklama].every(dolu) &&
          (soru.zorluk === 'kolay' || soru.zorluk === 'orta' || soru.zorluk === 'zor') &&
          Array.isArray(soru.celdiriciler) && soru.celdiriciler.length === 3 &&
          soru.celdiriciler.every(dolu) && new Set([soru.dogru, ...soru.celdiriciler]).size === 4
      }
      // Şıklar kayıttan yeniden kuruluyor; eksik çeldirici üç şıklı bir soru
      // demek olurdu.
      if (s.oyun === 'ortak' || s.oyun === 'siniflandirma')
        return (
          typeof s.biyoloji?.soru === 'string' &&
          typeof s.biyoloji?.dogru === 'string' &&
          Array.isArray(s.biyoloji?.celdiriciler) &&
          s.biyoloji.celdiriciler.length === 3
        )
      // Soru ve çeldiriciler okunurken havuzdan bulunuyor (`kayittanSoru`);
      // kayıtta organel adı yetiyor. İpuçlu kart döneminin kayıtlarında
      // `soru` yok — onlar da bu yüzden düşürülmüyor.
      if (s.oyun === 'hucre') return typeof s.hucre?.organel === 'string'
      if (s.oyun === 'trigonometri')
        return typeof s.trig?.tur === 'string' && typeof s.trig?.oran === 'string'
      if (s.oyun === 'ucgen')
        return (
          typeof s.ucgen?.tur === 'string' &&
          typeof s.ucgen?.bilinmeyen === 'string' &&
          typeof s.ucgen?.hipotenus?.kat === 'number' &&
          typeof s.ucgen?.celdirici?.kat === 'number'
        )
      return false
    })
    .map((k) => ({
      ...k,
      kacKez: Math.max(1, sayi(k.kacKez)),
      eklenme: typeof k.eklenme === 'string' ? k.eklenme : '',
      sonYanlis: typeof k.sonYanlis === 'string' ? k.sonYanlis : '',
    }))
  return bankadakiSorulariGuncelle(suzulen).slice(-BANKA_SINIRI)
}

function sayi(deger: unknown): number {
  return typeof deger === 'number' && Number.isFinite(deger) && deger > 0 ? Math.floor(deger) : 0
}

/**
 * Yedekteki fotoğraf haritasını süzer — yalnızca içeriği bilinen bir raster
 * biçim olan (JPEG, PNG, WebP, GIF, HEIC/AVIF) değerler (`yedekResimTuru`).
 */
function resimHaritasi(ham: unknown): Record<string, string> | undefined {
  if (typeof ham !== 'object' || ham === null) return undefined
  const temiz: Record<string, string> = {}
  for (const [anahtar, deger] of Object.entries(ham as Record<string, unknown>)) {
    if (anahtar === '__proto__' || anahtar === 'constructor' || anahtar === 'prototype') continue
    if (yedekResimTuru(deger)) temiz[anahtar] = deger as string
  }
  return Object.keys(temiz).length > 0 ? temiz : undefined
}

/**
 * Yedeği localStorage'a yazar; çağıran taraf sayfayı yeniler.
 *
 * Fotoğraflar burada değil, `yedegiUygulaResimler` ile ayrı yazılıyor
 * (IndexedDB eşzamansız). Bu fonksiyon, fotoğrafı gelmemiş yanlış soru
 * kayıtlarını **eliyor**: görüntüsü olmayan kart galeride boş bir kare olurdu.
 */
export function yedegiUygula(
  yedek: Yedek,
  yazim: typeof yaz = yaz,
  okuHam: (anahtar: string) => string | null = (anahtar) => globalThis.localStorage?.getItem(anahtar) ?? null,
) {
  const gelenResimler = new Set(Object.keys(yedek.resimler ?? {}))

  yazim(ANAHTARLAR.denemeler, yedek.denemeler)
  yazim(ANAHTARLAR.sablonlar, yedek.sablonlar)
  yazim(ANAHTARLAR.okulYillari, yedek.okulYillari)
  yazim(ANAHTARLAR.gunlukKayitlar, yedek.gunlukKayitlar)
  yazim(ANAHTARLAR.devamsizlik, yedek.devamsizlik)
  yazim(ANAHTARLAR.rozetler, yedek.rozetler)
  yazim(ANAHTARLAR.oyunlar, yedek.oyunlar)
  yazim(ANAHTARLAR.oyunGecmisi, yedek.oyunGecmisi)
  yazim(ANAHTARLAR.oyunBankasi, yedek.oyunBankasi ?? [])
  yazim(ANAHTARLAR.bankaDusen, yedek.bankaDusen ?? 0)
  // Eski yedeklerde konu kaydı yok; boş yazmak okunan konuları silerdi.
  if (yedek.konuIlerleme) yazim(ANAHTARLAR.konuIlerleme, yedek.konuIlerleme)
  // Arşiv birleştiriliyor, üstüne yazılmıyor: bu cihazda biriken aylar
  // yedekteki eski aylarla yan yana durmalı.
  if (yedek.okumaGecmisi) yazim(ANAHTARLAR.okumaGecmisi, yedek.okumaGecmisi)
  if (yedek.aylikOzetler) {
    yazim(ANAHTARLAR.aylikOzetler, { ...oku<AylikOzetArsivi>(ANAHTARLAR.aylikOzetler, {}), ...yedek.aylikOzetler })
  }
  if (yedek.bilinmeyenKartlar) yazim(ANAHTARLAR.bilinmeyenKartlar, yedek.bilinmeyenKartlar)
  // Eski yedeklerde kaynak yok; boş yazmak eklenmiş kitapları silerdi.
  if (yedek.kaynakTakibi) yazim(ANAHTARLAR.kaynakTakibi, yedek.kaynakTakibi)
  if (yedek.soruBankasi) yazim(ANAHTARLAR.soruBankasi, yedek.soruBankasi)
  if (yedek.soruBankasiTestleri) yazim(ANAHTARLAR.soruBankasiTestleri, yedek.soruBankasiTestleri)
  // Yalnız arşiv içeren bir yedek mevcut görevleri değiştirmez.
  if (yedek.notlar !== undefined || yedek.eskiNotlar?.length) {
    const ham = okuHam(ANAHTARLAR.notlar)
    const mevcut: unknown = ham === null ? [] : JSON.parse(ham)
    if (!Array.isArray(mevcut)) throw new Error('Mevcut Yapılacaklar kayıtları okunamadı.')
    const notlar = eskiNotlariAyir(mevcut)
    const imza = (not: (typeof notlar)[number]) =>
      JSON.stringify([not.id, not.metin, not.gun, not.renk, not.x, not.y, not.bitti, not.olusturma])
    const gorulen = new Set(notlar.map(imza))
    for (const not of yedek.eskiNotlar ?? []) {
      const kimlik = imza(not)
      if (gorulen.has(kimlik)) continue
      gorulen.add(kimlik)
      notlar.push(not)
    }
    yazim(ANAHTARLAR.notlar, [...(yedek.notlar ?? mevcut.filter((kayit) => !eskiNotMu(kayit))), ...notlar])
  }
  yazim(ANAHTARLAR.pomodoroGecmis, yedek.pomodoroGecmis)
  // Eski yedeklerde alan yok; o zaman kullanıcının mevcut ayarı korunuyor.
  if (yedek.pomodoroAyar) {
    const ham = okuHam(ANAHTARLAR.pomodoroAyar)
    const mevcut: unknown = ham === null ? {} : JSON.parse(ham)
    if (typeof mevcut !== 'object' || mevcut === null || Array.isArray(mevcut)) {
      throw new Error('Mevcut Pomodoro ayarları okunamadı.')
    }
    yazim(
      ANAHTARLAR.pomodoroAyar,
      pomodoroAyariniNormalize({ ...mevcut, ...yedek.pomodoroAyar }),
    )
  }
  yazim(ANAHTARLAR.hedef, yedek.hedef)
  yazim(ANAHTARLAR.ayarlar, yedek.ayarlar)
  yazim(
    ANAHTARLAR.yanlisSorular,
    yedek.yanlisSorular.flatMap((s) => {
      if (!s) return []
      const kalan = mevcutSoruResimleri(s, (id) => gelenResimler.has(id))
      if (!kalan) return []
      const { cozumResimId: _cozum, yalnizCozum: _yalniz, ...diger } = s
      return [{ ...diger, ...kalan }]
    }),
  )
}
/** Başarısız yazımı gizleme; önceki değerleri mümkünse geri yükle. */
export function yedegiDenetimliUygula(
  yedek: Yedek,
  saklama: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage,
): void {
  const onceki = new Map<string, { eski: string | null; yeni: string }>()
  try {
    yedegiUygula(yedek, (anahtar, deger) => {
      const eski = saklama.getItem(anahtar)
      const yeni = JSON.stringify(deger)
      if (eski === yeni) return
      saklama.setItem(anahtar, yeni)
      onceki.set(anahtar, { eski, yeni })
    }, (anahtar) => saklama.getItem(anahtar))
  } catch (hata) {
    // Yeni anahtarları kaldırıp alan aç; var olan bir anahtarı silmeden
    // atomik setItem ile geri dön. Kota yine engellerse en azından yeni
    // değer okunabilir kalır. Fotoğraf başvuruları en son yazılıyor.
    for (const [anahtar, { eski }] of onceki) {
      if (eski === null) {
        try { saklama.removeItem(anahtar) } catch { /* depo erişilemiyor */ }
      }
    }
    const geriYazilacak = [...onceki].filter(([, v]) => v.eski !== null)
      .sort(([, a], [, b]) => ((a.eski?.length ?? 0) - a.yeni.length) - ((b.eski?.length ?? 0) - b.yeni.length))
    for (const [anahtar, { eski }] of geriYazilacak) {
      if (eski !== null) {
        try { saklama.setItem(anahtar, eski) } catch { /* asıl hata çağırana iletilir */ }
      }
    }
    throw hata
  }
}


/** Geri yüklemede elenen yanlış soru sayısı — kullanıcıya söylemek için. */
export function elenenSoruSayisi(yedek: Yedek): number {
  const gelen = new Set(Object.keys(yedek.resimler ?? {}))
  return yedek.yanlisSorular.filter((s) => !s || !mevcutSoruResimleri(s, (id) => gelen.has(id))).length
}

/** Silmeden önce yerel depoya erişimi ve sıfırlama kapsamını denetle. */
export function veriSilmeIsleminiHazirla(
  saklama: Pick<Storage, 'length' | 'key' | 'removeItem'> = localStorage,
): () => void {
  /*
    Tanıtım turu bayrakları (ana tur + mini turlar) ve tur animasyon ayarı
    (ana turun sürüm kaydı dahil) ve cevaplanmamış çökme bayrağı
    `ANAHTARLAR` tablosunda değil, `lib/tanitim*.ts` / `lib/cokme-karari.ts`
    içinde tanımlı; burada
    elle eklenmezse sıfırlanan uygulama turu "görülmüş" sanıp başlatmıyordu.
  */
  const tanitimAnahtarlari = [...Object.values(TUR_ANAHTARLARI), ANA_TUR_SURUM_ANAHTARI, TANITIM_TERCIH_ANAHTARI, ANIMASYON_ANAHTARI, CEVAPSIZ_COKME_ANAHTARI, 'rabi-oda-turu', 'rabi-oda-kapanis', HATIRLATMA_ANAHTARI]
  const anahtarlar = new Set([...Object.values(ANAHTARLAR), ...ESKI_ANAHTARLAR, KELIME_TEKRAR_ANAHTARI, ...tanitimAnahtarlari])
  for (let i = 0; i < saklama.length; i++) {
    const anahtar = saklama.key(i)
    if (anahtar !== null && ESKI_DESENLER.some((desen) => desen.test(anahtar))) anahtarlar.add(anahtar)
  }
  return () => {
    let silmeBasarisiz = false
    for (const anahtar of anahtarlar) {
      try {
        saklama.removeItem(anahtar)
      } catch {
        silmeBasarisiz = true
      }
    }
    if (silmeBasarisiz) throw new Error('Yerel kayıtların tamamı silinemedi.')
  }
}

export function tumVeriyiSil(): void {
  veriSilmeIsleminiHazirla()()
}
