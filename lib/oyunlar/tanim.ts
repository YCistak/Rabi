import type { OyunId, OyunIstatistigi, OyunKayitlari } from '../types'
import { istatistigiTamamla } from './tur'

/**
 * Mini oyun listesi.
 *
 * Oyunlar tek bir kayıt tablosundan besleniyor: istatistikler `rabi-oyunlar`
 * altında oyun kimliğine göre tutuluyor, rozetler de bütün oyunların toplamına
 * bakıyor. Yeni bir oyun eklemek için buraya bir satır ve bir ekran yetiyor —
 * depo ve rozet mantığına dokunmak gerekmiyor.
 */

/**
 * Oyun kategorisi = ders.
 *
 * Oyunlar sekmesi önce dersleri gösteriyor, ders seçilince o dersin oyunları
 * geliyor. Üç oyunla bu fazladan bir dokunuş demek; ama oyun sayısı arttıkça
 * tek bir ızgaraya sığmayacak ve hangi oyunun hangi derse çalıştığı
 * kaybolacaktı. Sınıflandırma sonradan değil, şimdi kuruluyor.
 */
export type DersId = 'turkce' | 'matematik' | 'cografya' | 'tarih' | 'biyoloji' | 'kimya' | 'din'
/*
  Renk ayrı bir alanda tutulmuyor: ders kimliği konu haritasının ders
  kimliğiyle aynı ve renk oradan okunuyor (`--konu-<ders>-*`, `globals.css`).
  Bir süre her dersin bir "ailesi" vardı (`yzm`, `isl`…) ve harita kendi
  paletini kullanıyordu; aynı ders iki ekranda iki renkte duruyordu.
*/

export type DersTanimi = {
  id: DersId
  ad: string
  aciklama: string
  ikon: string
}

export const DERSLER: DersTanimi[] = [
  /*
    Türkçe ile Edebiyat tek ders: ÖSYM'de de tek test var (AYT Türk Dili ve
    Edebiyatı) ve ayrıyken kullanıcı "Edebiyat Eşleştirme"yi ararken iki
    kategoriyi birden açıyordu. Birinde beş, ötekinde tek oyun duran iki
    kategori, ayrı durmayı hak edecek kadar da dolu değildi.
  */
  {
    id: 'turkce',
    ad: 'Türk Dili ve Edebiyatı',
    aciklama: 'Yazım, dil bilgisi, edebiyat',
    ikon: '✍️',
  },
  {
    id: 'matematik',
    ad: 'Matematik',
    aciklama: 'İşlem hızı, denklem',
    ikon: '🧮',
  },
  {
    id: 'cografya',
    ad: 'Coğrafya',
    aciklama: 'Harita, yer şekilleri',
    ikon: '🗺️',
  },
  {
    id: 'tarih',
    ad: 'Tarih',
    aciklama: 'Antlaşma, madde, kavram',
    ikon: '🏛️',
  },
  {
    id: 'biyoloji',
    ad: 'Biyoloji',
    aciklama: 'Canlılar, sınıflandırma, hücre',
    ikon: '🧬',
  },
  {
    id: 'kimya',
    ad: 'Kimya',
    aciklama: 'Periyodik tablo, formül, tepkime',
    ikon: '🧪',
  },
  { id: 'din', ad: 'Din Kültürü', aciklama: '9 ve 10. sınıf kavramları', ikon: '📘' },
]

/**
 * Ders içindeki alt bölüm.
 *
 * Bir dersin oyunları çoğaldıkça hepsi tek ızgarada yan yana duruyordu ve
 * aralarındaki akrabalık kayboluyordu: "Açı Tamamlama" ile "Özel Üçgenler"
 * aynı konunun iki yüzü, "Zihinden İşlem" ise bambaşka bir şey. Bölüm bu
 * yakınlığı taşıyor — açılınca içindeki oyunlar geliyor.
 *
 * Bölümün kendi kaydı yok: rekor da istatistik de oyunlara ait, bölüm yalnızca
 * bir kapak.
 */
export type BolumId = 'geometri'

export type BolumTanimi = {
  id: BolumId
  ders: DersId
  ad: string
  aciklama: string
  ikon: string
}

export const BOLUMLER: BolumTanimi[] = [
  {
    id: 'geometri',
    ders: 'matematik',
    ad: 'Geometri',
    aciklama: 'Açı, dik üçgen',
    ikon: '📐',
  },
]

export type OyunTanimi = {
  id: OyunId
  /** Hangi derse çalışıyor — Oyunlar sekmesi bu alana göre grupluyor. */
  ders: DersId
  /** Varsa dersin hangi bölümünün altında duruyor. */
  bolum?: BolumId
  /**
   * Konunun adı, oyunun değil ("Yazım Kuralları", "Periyodik Tablo"). Bir
   * süre "Doğru Yazımı Bul", "Harita Avı" gibi oyun adlarıydı ve kart ile
   * tanıtım iki ayrı ad taşıyordu; öğrenci kartta hangi konuya çalışacağını
   * arıyor. Kart iki satıra bölünmüş hâlini `BASLIK_SATIRLARI`ndan
   * (`oyunlar.tsx`) okuyor — ikisi birlikte değişir.
   */
  ad: string
  /** Yalnızca tur ayarları ekranında; kartta açıklama yok, ad yetiyor. */
  kisaAciklama: string
  ikon: string
  /**
   * Tanıtım penceresindeki özet — bir ya da iki cümle.
   *
   * Önce sekiz maddelik bir "nasıl oynanır" listesiydi ve kimse okumuyordu:
   * pencere turu başlatan yer, ders kitabı değil. Maddelerin çoğu zaten
   * pencerenin kendisinde yazıyor — turun süresi kartın altındaki çipte,
   * kuralın kendisi de her turda aynı (`lib/oyunlar/mod.ts`). Geriye kalan tek
   * soru "ben ne yapacağım"; cevabı burada duruyor.
   *
   * Havuz boyu, çeldirici mantığı, kural listesi gibi ayrıntılar bilerek
   * yok: hiçbiri ilk turu oynamak için gerekmiyor.
   */
  ozet: string
  /**
   * Kaldırılmış ama silinmemiş oyun: hiçbir listede görünmüyor.
   *
   * Tanımı, ekranı ve soru üreteci yerinde duruyor — soruları ileride başka
   * bir yerde kullanılabilir ve bankada bu oyundan kalmış kayıtlar hâlâ
   * okunabilmeli. Tanım listeden silinseydi `oyunBul` o kayıtlarda patlardı.
   */
  kapali?: true
}

export const OYUNLAR: OyunTanimi[] = [
  {
    id: 'yazim',
    ders: 'turkce',
    ad: 'Yazım Kuralları',
    kisaAciklama: 'TYT tarzı yazım sorularını çöz',
    ikon: '✍️',
    ozet: `Cümle veya kısa parçadaki yazımı **beş seçenekle** değerlendir. Cevabından sonra gerekçeyi oku. Süre baskısı istemiyorsan Rahat modu seç.`,
  },
  /*
    Noktalama bir süre Yazım Ustası'nın içinde ikinci bir soru türüydü ve
    sorular sırayla harmanlanıyordu. Ayrıldı: biri kelimeye, öteki cümleye
    bakıyor ve biri doğruya, öteki yanlışa dokunduruyor — aynı turda art arda
    gelince oyuncu her soruda yönergeyi yeniden okumak zorunda kalıyordu.
    Yazım Ustası kimliğini (ve rekorunu) korudu; noktalama yeni bir kimlikle
    sıfırdan başlıyor.
  */
  {
    id: 'noktalama',
    ders: 'turkce',
    ad: 'Noktalama İşaretleri',
    kisaAciklama: 'TYT tarzı noktalama sorularını çöz',
    ikon: '❗',
    ozet: `Parçada **yanlış kullanılan işareti**, işaretin görevini veya boşluklara gelecek işaretleri bul. Cevabından sonra her sorunun gerekçesini oku.`,
  },
  {
    id: 'ses',
    ders: 'turkce',
    ad: 'Ses Olayları',
    kisaAciklama: 'Sözcükteki ses olayını bul',
    ikon: '🔤',
    ozet: `Gelen sözcükte hangi ses olayının yaşandığını dört şıktan seçersin. Şaşırınca kökü bul: *kitabı* → **kitap + ı**.`,
  },
  {
    id: 'oge',
    ders: 'turkce',
    ad: 'Cümlenin Ögeleri',
    kisaAciklama: 'Vurgulu bölüm hangi öge?',
    ikon: '🧩',
    ozet: `Cümlede vurgulanan bölümün hangi öge olduğunu dört şıktan seçersin. Şaşırınca yükleme sor: “kim” özneyi, “neyi” nesneyi verir.`,
  },
  {
    id: 'soz',
    ders: 'turkce',
    ad: 'Deyimler ve Atasözleri',
    kisaAciklama: 'Anlamını doğru şıkta bul',
    ikon: '💬',
    ozet: `Gelen deyim ya da atasözünün anlamını dört şıktan seçersin. Tur bitince yanlış bildiklerin anlamlarıyla listelenir.`,
  },
  {
    id: 'bolunme',
    ders: 'matematik',
    ad: 'Bölünebilme Kuralları',
    kisaAciklama: 'Bölünür mü, kalan kaç?',
    ikon: '➗',
    ozet: `Gelen sayı için ya **kalanı** tuş takımıyla yazarsın ya da **bölünür mü** diye cevaplarsın. Hangi bölenlerin (2–10) geleceğini aşağıdan seçebilirsin.`,
  },
  {
    id: 'islem',
    ders: 'matematik',
    ad: 'Hızlı Hesap',
    kisaAciklama: 'İşlem hızını aç, sonucu tuşla yaz',
    ikon: '🧮',
    ozet: `Ekrana gelen işlemin sonucunu tuş takımıyla yazıp onaylarsın; sonuçlar hep tam sayı. Hangi işlemlerle çalışacağını aşağıdan seçersin.`,
  },
  {
    id: 'aci',
    ders: 'matematik',
    bolum: 'geometri',
    ad: 'Üçgende Açılar',
    kisaAciklama: 'Şekildeki x kaç derece?',
    ikon: '📐',
    ozet: `Şekilde **x** ile gösterilen açının kaç derece olduğunu tuş takımıyla yazarsın. Şekiller ölçekli — takıldığında bakmak işe yarar.`,
  },
  {
    id: 'ucgen',
    ders: 'matematik',
    bolum: 'geometri',
    ad: 'Özel Üçgenler',
    kisaAciklama: 'İki kenar verili, üçüncüsü kaç?',
    ikon: '📏',
    ozet: `Dik üçgende **x** ile gösterilen kenarı iki şıktan seçersin. Pisagor üçlüleri, 30-60-90 ve 45-45-90 dönüşümlü gelir; kenarlar ölçekli çizilir.`,
  },
  {
    id: 'trigonometri',
    ders: 'matematik',
    bolum: 'geometri',
    ad: 'Trigonometrik Oranlar',
    // Kaldırıldı (kullanıcı istedi), soruları ileride kullanılabilir diye silinmedi.
    kapali: true,
    kisaAciklama: 'sin, cos, tan, cot kaç?',
    ikon: '🔺',
    ozet: `Dik üçgende **α** açısının istenen oranını dört şıktan seçersin: sin = karşı/hipotenüs, cos = komşu/hipotenüs, tan = karşı/komşu. Seviye yükseldikçe özel açılar, eksik kenar ve tümler açı gelir. 10. sınıf konusu.`,
  },
  {
    id: 'edebiyat',
    ders: 'turkce',
    ad: 'Eserler ve Yazarlar',
    // Kaldırıldı (kullanıcı istedi), soruları ileride kullanılabilir diye silinmedi.
    kapali: true,
    kisaAciklama: 'Eseri yazarıyla eşleştir',
    ikon: '📚',
    ozet: `Üstteki esere, sonra alttaki yazarına dokunursun — sıra fark etmez. Altı çift bitince yeni altılı gelir.`,
  },
  {
    id: 'harita',
    ders: 'cografya',
    ad: "Türkiye'nin İlleri",
    kisaAciklama: 'İli haritada bul',
    ikon: '🗺️',
    ozet: `**“Ankara’yı bul”** dendiğinde ili haritada gösterirsin; il yanıp söndüğünde adını dört şıktan seçersin. Harita iki parmakla yakınlaştırılabilir.`,
  },
  {
    id: 'iklim',
    ders: 'cografya',
    ad: 'İklim Tipleri',
    kisaAciklama: 'Bu bölgede hangi iklim görülür?',
    ikon: '🌍',
    ozet: `Dünya haritasında bir bölge işaretlenir, sen orada görülen iklim tipini dört şıktan seçersin. Haritadaki kesikli çizgiler dönenceler ve kutup dairesi — iklimin çoğu **enlemden** okunur.`,
  },
  {
    id: 'izohips',
    ders: 'cografya',
    ad: 'İzohips Haritaları',
    kisaAciklama: 'Daire içindeki yer şekli hangisi?',
    ikon: '⛰️',
    ozet: `Eş yükselti eğrileriyle çizilmiş haritada daire içine alınan yerdeki şekli dört şıktan seçersin. Eğrilerin üstündeki **sayılara** bak: tepe ile kapalı çukurun çizimi aynı, sayıları ters.`,
  },
  {
    id: 'antlasma',
    ders: 'tarih',
    ad: 'Tarihî Antlaşmalar',
    kisaAciklama: 'Bu madde hangi antlaşmadan?',
    ikon: '📜',
    ozet: `Üstteki maddeyi ait olduğu antlaşmayla eşleştirirsin — sıra fark etmez. El bitince yenisi gelir. Parantezdeki yıl **imza yılıdır**; aynı adlı antlaşmalar (İstanbul, Ankara) ayrıdır, yanlarında taraf yazar.`,
  },
  {
    id: 'kavram',
    ders: 'tarih',
    ad: 'Tarih Kavramları',
    kisaAciklama: 'Kavramı tanımıyla eşleştir',
    ikon: '🧭',
    ozet: `Soldaki kavrama, sonra sağdaki tanımına dokunursun. Tanımların birkaçının karşılığı yok; tahta bitince açıkta kalırlar.`,
  },
  {
    id: 'cumle-turleri',
    ders: 'turkce',
    ad: 'Cümle Türleri',
    kisaAciklama: 'Dört ölçüte göre cümleyi sınıflandır',
    ikon: '🔤',
    ozet: 'Cümleyi anlamına, yapısına, yüklemin türüne ya da yerine göre sınıflandır. Her cevaptan sonra gerekçesini görürsün.',
  },
  {
    id: 'fiiller',
    ders: 'turkce',
    ad: 'Fiiller',
    kisaAciklama: 'Kip, ek fiil, yapı, fiilimsi ve çatı',
    ikon: '✍️',
    ozet: 'Fiili cümle içinde incele. Kip, kişi, yapı, ek fiil, fiilimsi veya çatıyla ilgili dört seçenekten doğru olanı seç.',
  },
  {
    id: 'isim-soylu',
    ders: 'turkce',
    ad: 'İsim Soylu Sözcükler',
    kisaAciklama: 'Sözcüğün görevini bağlamda bul',
    ikon: '📚',
    ozet: 'Sözcüğün cümledeki görevini bul: ad, sıfat, zamir, zarf, edat, bağlaç ve ünlemi ayırt et; tamlamaları çöz.',
  },
  {
    id: 'anlatim',
    ders: 'turkce',
    ad: 'Anlatım Bozuklukları',
    kisaAciklama: 'Cümle bozuk — sebebi hangisi?',
    ikon: '🚧',
    ozet: `Gelen **bozuk** cümlede bozukluğun sebebini dört şıktan seçersin — cümleyi düzeltmen değil, hatayı adlandırman isteniyor.`,
  },
  {
    id: 'koklu',
    ders: 'matematik',
    ad: 'Köklü Sayılar',
    kisaAciklama: 'Köklü sayı hangi iki sayı arasında?',
    ikon: '🔢',
    ozet: `Çubuğun iki ucunu sürükleyip köklü sayının hangi iki sayı arasında olduğunu gösterirsin; yalnızca **en dar** aralık doğru (√50 → 7 – 8). Doğru bilirsen kısa bir bonus soru gelir.`,
  },
  {
    id: 'ortak',
    ders: 'biyoloji',
    ad: 'Canlıların Ortak Özellikleri',
    kisaAciklama: 'Canlıları canlı yapan nedir?',
    ikon: '🌱',
    ozet: `Canlıların ortak özellikleri üzerine gelen soruyu dört şıktan cevaplarsın. Konu 9. sınıfın ilk ünitesi.`,
  },
  {
    id: 'siniflandirma',
    ders: 'biyoloji',
    ad: 'Canlıların Sınıflandırılması',
    kisaAciklama: 'Âlemler, birimler, ikili adlandırma',
    ikon: '🔬',
    ozet: `Gelen soruyu dört şıktan cevaplarsın. Konu 9. sınıf “Canlılar Dünyası”: taksonomi, ikili adlandırma ve altı âlem.`,
  },
  {
    id: 'hucre',
    ders: 'biyoloji',
    ad: 'Hücre ve Organeller',
    kisaAciklama: 'Organelleri görevleriyle tanı',
    ikon: '🧫',
    ozet: `Hücrenin yapıları ve organelleri üzerine gelen soruyu dört şıktan cevaplarsın. Konu 9. sınıf “Hücre” ünitesi: ökaryot ve prokaryot hücre.`,
  },
  {
    id: 'sirala',
    ders: 'tarih',
    ad: 'Tarihî Kronoloji',
    kisaAciklama: 'Olayları eskiden yeniye diz',
    ikon: '⏳',
    ozet: `Karışık gelen olay kartlarını sürükleyerek **eskiden yeniye** dizip onaylarsın. Puan kısmi: doğru sıralanan her komşu çift bir puan.`,
  },
  {
    id: 'tuzak',
    ders: 'matematik',
    ad: 'Sayılar ve Cebir',
    kisaAciklama: 'Eşitlik doğru mu, yanlış mı?',
    ikon: '🪤',
    ozet: `Gelen eşitlik doğruysa kartı **sağa**, yanlışsa **sola** atarsın. Yarım itip bırakırsan kart yerine döner, cevap sayılmaz.`,
  },
  {
    id: 'periyodik',
    ders: 'kimya',
    ad: 'Periyodik Tablo',
    kisaAciklama: 'Elementi tabloda bul',
    ikon: '⚛️',
    ozet: `**“Kalsiyum’u bul”** dendiğinde elementi tabloda gösterirsin; hücre yanıp söndüğünde adını ya da ailesini dört şıktan seçersin. Tabloda yalnızca sınavda karşılığı olan elementler yazılı.`,
  },
  {
    id: 'formul',
    ders: 'kimya',
    ad: 'Kimyasal Formüller',
    kisaAciklama: 'Formülü adıyla eşleştir',
    ikon: '⚗️',
    ozet: `Üstteki formüle, sonra alttaki adına dokunursun — sıra fark etmez. El mümkün oldukça tek türden kuruluyor: altı asit, altı tuz.`,
  },
  {
    id: 'tepkime',
    ders: 'kimya',
    ad: 'Tepkime Türleri',
    kisaAciklama: 'Denklemin türünü bul',
    ikon: '🔥',
    ozet: `Denklemi okur, türünü dört şıktan seçersin: yanma, sentez, analiz, asit-baz, çökelme, yer değiştirme ya da redoks. Bir denklem birden çok türe girebilir; şıklarda yalnızca biri durur.`,
  },
  {
    id: 'din-dokuz',
    ders: 'din',
    ad: '9. Sınıf Din Kültürü',
    kisaAciklama: '9. sınıf kavramlarını tanımlarıyla eşleştir',
    ikon: '📚',
    ozet: 'Üç kavramı beş tanımla eşleştir. İki tanım açıkta kalır; yeni tahtalarda 9. sınıfın beş ünitesinden kavramlar gelir.',
  },
  {
    id: 'din-on',
    ders: 'din',
    ad: '10. Sınıf Din Kültürü',
    kisaAciklama: '10. sınıf kavramlarını tanımlarıyla eşleştir',
    ikon: '📚',
    ozet: 'Üç kavramı beş tanımla eşleştir. İki tanım açıkta kalır; yeni tahtalarda 10. sınıfın beş ünitesinden kavramlar gelir.',
  },
]

export function dersBul(id: DersId): DersTanimi {
  const ders = DERSLER.find((d) => d.id === id)
  if (!ders) throw new Error(`Bilinmeyen ders: ${id}`)
  return ders
}

/** Bir dersin bütün oyunları (bölüm içindekiler dahil), listedeki sırayla. */
export function dersinOyunlari(id: DersId): OyunTanimi[] {
  return OYUNLAR.filter((o) => o.ders === id && !o.kapali)
}

export function bolumBul(id: BolumId): BolumTanimi {
  const bolum = BOLUMLER.find((b) => b.id === id)
  if (!bolum) throw new Error(`Bilinmeyen bölüm: ${id}`)
  return bolum
}

/** Dersin ızgarasında kart olarak duran bölümler. */
export function dersinBolumleri(id: DersId): BolumTanimi[] {
  return BOLUMLER.filter((b) => b.ders === id)
}

export function bolumunOyunlari(id: BolumId): OyunTanimi[] {
  return OYUNLAR.filter((o) => o.bolum === id && !o.kapali)
}

/** Dersin doğrudan altındaki oyunlar — bölüme girenler burada görünmüyor. */
export function bolumsuzOyunlar(id: DersId): OyunTanimi[] {
  return OYUNLAR.filter((o) => o.ders === id && o.bolum === undefined && !o.kapali)
}

/**
 * Ekranda gösterilecek dersler — oyunu olmayan ders listelenmiyor.
 *
 * Boş bir kategori "yakında" vaadi gibi duruyor; oyunu olmayan ders hiç
 * görünmesin, eklendiği gün kendiliğinden çıksın.
 */
export function doluDersler(): DersTanimi[] {
  return DERSLER.filter((d) => dersinOyunlari(d.id).length > 0)
}

/**
 * Oyun kimliklerinden ders kimlikleri — sıra korunuyor, tekrar eleniyor.
 *
 * Ana sayfadaki oyun kutucukları ders gösteriyor ve sıraları "en son
 * oynanan"dan geliyor. Ayrı bir "son açılan ders" listesi tutulmadı: aynı
 * bilgiyi ikinci kez saklamak olurdu ve iki liste zamanla birbirinden
 * ayrılırdı — oyunu açmakla dersi açmak zaten aynı hareket.
 */
export function oyunlarinDersleri(oyunlar: readonly string[]): DersId[] {
  const dersler: DersId[] = []
  for (const id of oyunlar) {
    const oyun = OYUNLAR.find((o) => o.id === id)
    // Kaldırılmış oyunun kaydı sessizce eleniyor.
    if (oyun && !dersler.includes(oyun.ders)) dersler.push(oyun.ders)
  }
  return dersler
}

export function oyunBul(id: OyunId): OyunTanimi {
  const oyun = OYUNLAR.find((o) => o.id === id)
  // Kimlik tipten geliyor; bulunamaması ancak liste bozulursa mümkün.
  if (!oyun) throw new Error(`Bilinmeyen oyun: ${id}`)
  return oyun
}

export type OyunToplami = {
  oynananTur: number
  toplamDogru: number
  hatasizTur: number
  /** Bütün oyunlardaki en yüksek tek tur puanı. */
  enIyiDogru: number
  /** Bütün oyunlardaki en uzun ardışık doğru dizisi. */
  enIyiSeri: number
  /** En az bir tur oynanmış oyun sayısı. */
  denenenOyun: number
}

/** Rozetlerin baktığı toplam. Oyun ayrımı yok: hepsi "mini oyun" sayılıyor. */
export function oyunToplami(kayitlar: OyunKayitlari): OyunToplami {
  // Eski kayıtlarda sonradan eklenen alanlar eksik olabiliyor; tamamlanmadan
  // toplanırsa `Math.max(0, undefined)` bütün toplamı NaN yapar.
  const hepsi = Object.values(kayitlar)
    .filter(Boolean)
    .map((i) => istatistigiTamamla(i as Partial<OyunIstatistigi>))
  return {
    oynananTur: hepsi.reduce((t, i) => t + i.oynananTur, 0),
    toplamDogru: hepsi.reduce((t, i) => t + i.toplamDogru, 0),
    hatasizTur: hepsi.reduce((t, i) => t + i.hatasizTur, 0),
    enIyiDogru: hepsi.reduce((t, i) => Math.max(t, i.enIyiDogru), 0),
    enIyiSeri: hepsi.reduce((t, i) => Math.max(t, i.enIyiSeri), 0),
    // Kayıt var ama hiç tur bitmemiş olabilir (oyun açılıp çıkılmış);
    // "denedin" demek için en az bir tamamlanmış tur şart.
    denenenOyun: hepsi.filter((i) => i.oynananTur > 0).length,
  }
}

export function istatistikAl(kayitlar: OyunKayitlari, id: OyunId): OyunIstatistigi {
  return istatistigiTamamla(kayitlar[id])
}
