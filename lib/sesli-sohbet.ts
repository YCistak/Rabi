/**
 * Rabi sesli sohbetinin durum birikimi ve kurallı cevap mantığı.
 *
 * Kullanıcının art arda girdiği sesli/yazılı mesajlar birikimde toplanır,
 * Rabi yalnızca anladığı bilgileri özetleyen ve uydurma yapmayan kurallı
 * yanıtlar döner (yapay zekâ veya dış ağ bağımlılığı yoktur).
 */

import type { Sablon } from './types'
import {
  sayilariRakamaCevir,
  sesliMetniCoz,
  type SesliCozum,
  type SesliDeneme,
  type SesliKip,
  type SesliSoru,
  type TopluGrup,
  RABI_ADLARI,
} from './sesli-giris'
import { SESLI_AD_TABLOSU, type SesliAd } from './sesli-adlar'
import { sadelestir } from './metin'
import { klavyeYazimiSade } from './sesli-onisleme'
import { dersinGrubu, TOPLU_GRUP_ADI } from './toplu-grup'

export type SohbetBirikimi = { sorular: SesliSoru[]; deneme: SesliDeneme | null }

export const BOS_BIRIKIM: SohbetBirikimi = {
  sorular: [],
  deneme: null,
}

/** Rabi'nin pencere açılınca ilk sorusu. */
export const ACILIS_SORUSU = 'Bugün ne çözdün?'

/** Denemeler sohbeti, tür seçilmeden sonuç anlatımına başlamaz. */
export const DENEME_ACILIS_SORUSU = 'Hangi denemeye girdin?'

/** Seviye tespit seçildiğinde sınıfı sorar. */
export const SEVIYE_SINIF_SORUSU = 'Kaçıncı sınıf seviye tespiti?'

/** 11 veya 12. sınıf seviye tespitinde alan seçilmemişse alanı sorar. */
export const SEVIYE_ALAN_SORUSU = 'Hangi alan?'

/** Seçilen deneme türünü kısa ve değişmeyen bir cümleyle onaylar. */
export function denemeTuruSecildi(sablonAdi: string): string {
  return `${sablonAdi}, tamam. Ders ders doğru ve yanlışlarını anlat.`
}

const KAPANIS_SORULARI = [
  'Başka?',
  'Başka ne çözdün?',
  'Eklemek istediğin başka bir şey var mı?',
] as const

const DENEME_KAPANIS_SORULARI = [
  'Başka ders var mı?',
  'Kalan dersleri de söyler misin?',
  "Bitince Denemeye geç'e basabilirsin.",
] as const

/**
 * Sayı söylenmiş ama çözücü onu bilerek kayıt dışı bırakmış (kıyas, ortalama, puan,
 * yüzdelik, geçmiş): mesaj anlaşıldı, yalnız kayda girecek bir şey yok. "Anlayamadım"
 * yerine sayının neden yazılmadığı söylenip asıl sonuç sorulur.
 */
const KAYIT_DISI_SAYI_CEVABI = 'Bu sayıyı kayda geçirmiyorum; bugün çözdüğün soruları yazıyorum. Hangi dersten kaç soru çözdün?'
const DENEME_KAYIT_DISI_SAYI_CEVABI =
  'Bu sayıyı kayda geçirmiyorum; denemeyi ders ders doğru ve yanlışla yazıyorum. Hangi derste kaç doğru, kaç yanlış yaptın?'

const ANLASILMAYAN_ORNEK_CEVAP =
  'Bunu anlayamadım. Mesela “80 matematik” ya da “TYT Türkçe 33 doğru 4 yanlış” diyebilirsin.'

export type SohbetNiyeti =
  | 'selam'
  | 'orada'
  | 'hal'
  | 'tesekkur'
  | 'veda'
  | 'cozmedim'
  | 'moral'
  | 'yardim'
  | 'onay'
  | 'bitti'
  | 'plan'
  | 'bilmiyorum'
  | 'gec'
  | 'bekle'
  | 'kayit'
  | 'net'
  | 'sil'
  | 'kapatma'
  | 'ozet'
  | 'sitem'
  | 'duzelt'
  | 'gecmis'
  | 'hedef'
  | 'tur'
  | 'bos'
  | 'okut'
  | 'sevinc'
  | 'kip'

const SOHBET_CEVAPLARI: Record<SohbetNiyeti, readonly string[]> = {
  selam: [
    'Merhaba!',
    'Selam!',
    'Merhaba, anlat bakalım.',
    'Selam, hoş geldin.',
    'Merhaba, dinliyorum.',
  ],
  orada: [
    'Buradayım!',
    'Buradayım, dinliyorum.',
    'Evet, buradayım.',
    'Buradayım, seni dinliyorum.',
  ],
  hal: [
    'İyiyim, teşekkür ederim. Sen nasılsın?',
    'İyiyim, sağ ol. Senin günün nasıl geçiyor?',
    'İyiyim. Bugün ne yaptın?',
    'Hazırım, sen nasılsın?',
    'Gayet iyiyim. Sende durumlar nasıl?',
  ],
  tesekkur: [
    'Rica ederim!',
    'Ne demek, her zaman.',
    'Rica ederim, kolay gelsin.',
    'İşe yaradıysa ne mutlu.',
    'Bir şey değil, her zaman.',
  ],
  veda: [
    'Görüşürüz, kolay gelsin.',
    'İyi dinlenmeler.',
    'Görüşürüz, yarın devam ederiz.',
    'Hoşça kal, iyi çalışmalar.',
    'Kendine iyi bak, görüşürüz.',
  ],
  cozmedim: [
    'Olsun, her gün aynı geçmez. Yarın küçük bir hedefle başlayalım mı?',
    'Bugün dinlenmek de gerekliydi. Yarın 10 soruyla başlayabilirsin.',
    'Bir gün boş geçmesi her şeyi bozmaz. Yarın yeniden başlarız.',
    'Kendine yüklenme. Küçük bir başlangıç yeter.',
    'Canın sağ olsun. Yarın kaldığımız yerden devam ederiz.',
  ],
  moral: [
    'Mola vermek de çalışmanın parçası. Kısa bir Pomodoro denemek ister misin?',
    'Zorlanman normal. Beş dakika ara verip küçük bir soruyla dönebilirsin.',
    'Bugünü kusursuz yapmak zorunda değilsin. Biraz nefes al.',
    'Yalnız değilsin. En kolay dersten kısa bir turla başlayalım mı?',
    'Bazen yorulmak çok doğal. Biraz dinlenip öyle devam edebilirsin.',
  ],
  // Yardım isteyen öğrenci ne söyleyeceğini bilmiyor: her cevapta örnek cümle olur.
  yardim: [
    'Çözdüğün soruları ders ders söyle; mesela “matematikten 40 soru çözdüm, 5’i yanlış”.',
    'Mesela “fizik 20 soru 15 doğru 5 yanlış” de, ben not alırım.',
    'Ders adı ve soru sayısı yeter; mesela “Türkçe 30, kimya 20”.',
  ],
  onay: [
    'Tamam! Hangi dersten kaç soru çözdün?',
    'Tamam. Ders ders kaç soru çözdüğünü söyler misin?',
    'Peki! Hangi dersten kaç soru?',
  ],
  bitti: [
    'Tamam. Bitince özetteki ‘Kaydet’e basabilirsin.',
    'Peki. Özeti kontrol edip ‘Kaydet’e basabilirsin.',
  ],
  plan: [
    'Kolay gelsin! Çözünce buraya anlatırsın.',
    'Kolay gelsin, bitince bana anlat.',
  ],
  // Sayıyı hatırlamıyor ya da sonraya bırakıyor: kayıt değişmez, uydurulmaz.
  bilmiyorum: [
    'Sorun değil, hatırlayınca söylersin.',
    'Olsun, aklına gelince eklersin.',
  ],
  gec: [
    'Tamam, geçiyorum. Başka ne çözdün?',
    'Peki, onu geçelim. Başka?',
  ],
  bekle: [
    'Tabii, bekliyorum.',
    'Acele etme, buradayım.',
  ],
  // "Kaydettin mi?": söylenenler kendiliğinden kaydolmaz (özet kartı atlanmaz kuralı);
  // Rabi birikimi göremediği için kartta ne olduğunu iddia etmez, nasıl kaydolduğunu söyler.
  kayit: [
    'Söylediklerin özet kartında durur; ‘Kaydet’e basınca kaydolur.',
    'Anlattıkların özet kartına gelir; kontrol edip ‘Kaydet’e basman yeter.',
  ],
  // "Kaç net yaptım sence?": soru kipinde net yoktur; ne çözüldüğü sorulur.
  net: [
    'Net denemede hesaplanır. Bugün hangi dersten kaç soru çözdün?',
  ],
  // Rabi'ye istek ve sorular (12. tur): Rabi sohbetten kayıt silemez, birikimi göremez;
  // yapamadığını uydurmaz, işin yapıldığı yeri söyler ve sohbeti sürdürür.
  sil: [
    "Buradan silemiyorum; özet kartında satırın ✕ işaretine dokunarak silebilirsin. Kaydettiğin günleri Soru Takibi'nde düzeltebilirsin. Başka ne çözdün?",
  ],
  kapatma: [
    '‘Kaydet’e basmadan kapatırsan anlattıkların silinir; kapatırken ayrıca sorarım.',
  ],
  ozet: [
    'Anlattıklarını aşağıdaki özet kartında topluyorum; oradan bakıp düzeltebilirsin.',
  ],
  sitem: [
    'Kusura bakma! Ders adını ve sayıyı birlikte söylersen daha iyi anlarım; mesela “matematik 40 soru 5 yanlış”.',
  ],
  duzelt: [
    'Özet kartında satıra dokunup sayıyı düzeltebilirsin; bana “fiziği 25 yap” da diyebilirsin.',
  ],
  gecmis: [
    "Burada bugünü anlatıyorsun; geçmiş günlerini Soru Takibi'nde görebilirsin.",
  ],
  hedef: [
    'Hedefini şu an göremiyorum. Bugün hangi dersten kaç soru çözdün?',
  ],
  tur: [
    "Deneme türünü Denemeler'deki ‘Rabi'ye anlat’ı açınca seçersin; burada günlük soruları yazıyorum.",
  ],
  bos: [
    'Toplam soruyu söylediysen gerek yok; söylemediysen boşları da söyle ki toplamı doğru yazayım.',
  ],
  okut: [
    "Burada sesle ya da yazarak anlatıyorsun; kâğıdı okutmak için deneme eklerken ‘Okut’ düğmesini kullanabilirsin.",
  ],
  // Olumlu duygu (18. tur): sevinç paylaşılır, veri yoksa ne çözdüğü sorulur.
  sevinc: [
    'Ne güzel! Bugün hangi dersten kaç soru çözdün?',
    'Harika, sevindim! Anlat bakalım, neler çözdün?',
  ],
  // "Deneme mi soru mu seçeyim" (18. tur): hangi sohbette olduğunu ve öbür işin yerini söyler.
  kip: [
    "Burası Soru Takibi: günlük çözdüğün soruları yazıyorum. Deneme sonucunu Denemeler'deki ‘Rabi'ye anlat’tan girersin.",
  ],
}

/** Deneme kipinde aynı niyetin denemeye uygun söylenişi; olmayanlar genel cevabı kullanır. */
const DENEME_SOHBET_CEVAPLARI: Partial<Record<SohbetNiyeti, readonly string[]>> = {
  yardim: [
    'Ders ders doğru ve yanlışlarını söyle; mesela “Türkçe 30 doğru 5 yanlış, matematik 25 doğru 8 yanlış”.',
    'Mesela “fen 12 doğru 4 yanlış” ya da “Türkçe 32 4” diyebilirsin.',
  ],
  onay: [
    'Tamam! Hangi derste kaç doğru, kaç yanlış?',
    'Peki. Ders ders doğru ve yanlışlarını söyler misin?',
  ],
  bitti: [
    "Tamam. Bitince Denemeye geç'e basabilirsin.",
    "Peki. Özeti kontrol edip Denemeye geç'e basabilirsin.",
  ],
  plan: [
    'Kolay gelsin! Bitince sonuçlarını burada anlatırsın.',
    'Kolay gelsin, sonuçlar çıkınca bana anlat.',
  ],
  gec: [
    'Tamam, geçiyorum. Başka ders var mı?',
    'Peki, onu geçelim. Kalan dersler?',
  ],
  kayit: [
    "Sonuçların özet kartında durur; Denemeye geç'e basınca denemeye yazılır.",
    "Anlattıkların özet kartına gelir; kontrol edip Denemeye geç'e basman yeter.",
  ],
  // Net ders ders doğru/yanlıştan hesaplanır; Rabi tahmin etmez, eksik olanı ister.
  net: [
    'Neti ders ders doğru ve yanlışından hesaplarım; mesela “Türkçe 32 doğru 4 yanlış” de.',
  ],
  sil: [
    'Buradan silemiyorum; özet kartında satırın ✕ işaretine dokunarak silebilirsin. Başka ders var mı?',
  ],
  kapatma: [
    "Denemeye geç'e basmadan kapatırsan anlattıkların silinir; kapatırken ayrıca sorarım.",
  ],
  sitem: [
    'Kusura bakma! Ders adını ve sayıları birlikte söylersen daha iyi anlarım; mesela “Türkçe 32 doğru 4 yanlış”.',
  ],
  duzelt: [
    'Özet kartında satıra dokunup düzeltebilirsin; bana “yanlış 6 olacak” da diyebilirsin.',
  ],
  gecmis: [
    "Burada bu denemeyi yazıyorum; önceki denemelerini Denemeler'de görebilirsin.",
  ],
  hedef: [
    'Hedefini şu an göremiyorum. Hangi derste kaç doğru, kaç yanlış yaptın?',
  ],
  tur: [
    'Tür bu sohbet boyunca sabit. Başka türü girmek için pencereyi kapatıp yeniden açınca o türü seçebilirsin.',
  ],
  bos: [
    'Gerek yok; denemede doğru ve yanlış yeter, boşları ben ayırırım.',
  ],
  okut: [
    "Burada sesle ya da yazarak anlatıyorsun; kâğıdı okutmak istersen deneme eklerken ‘Okut’ düğmesini kullanabilirsin.",
  ],
  sevinc: [
    'Ne güzel, sevindim! Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Harika! Anlat bakalım, ders ders nasıl geçti?',
  ],
  kip: [
    "Burası Denemeler: deneme sonucunu ders ders yazıyorum. Günlük soruları Soru Takibi'ndeki ‘Rabi'ye anlat’tan girersin.",
  ],
}

/** Kötü geçen deneme moral bozukluğunun en sık sebebi; Pomodoro önermek yerine denemeye değinilir. */
const DENEME_MORAL_CEVAPLARI = [
  'Bir deneme seni tanımlamaz. Yanlışlarına bakınca bir sonraki daha iyi geçer.',
  'Kötü geçen deneme de çok şey öğretir. Biraz dinlen, sonra yanlışlarına bakarız.',
  'Moralini bozma, her deneme bir prova. Asıl gün henüz gelmedi.',
] as const

/** Sorulan şeyi yapmadığını söylüyor ama gün boş değil (konu çalışmış vb.). */
const KONU_CALISTIM_CEVAPLARI = [
  'Konu çalışmak da çalışmak! Soru çözünce buraya anlatırsın.',
  'Güzel, konu da önemli. Soru çözdüğünde bana anlat.',
] as const

/** Yalnız deneme yapılmadıysa sorun yok; günlük soru veya sonraki deneme için kapı açık kalır. */
const DENEME_YOK_CEVAPLARI = [
  'Tamam, sorun değil. Denemeye girince sonuçlarını burada anlatırsın.',
  'Olsun. Girdiğin gün sonuçlarını bana anlatırsın.',
] as const

/**
 * Karşılaştırma için sadeleştirir: küçük harf, Türkçe harfler ASCII, emoji ve
 * noktalama boşluk. Konuşma tanıma da klavye de aynı sözcüğü iki yazımla
 * verebildiği için (`çözmedim`/`cozmedim`) kurallar tek yazıma bakar.
 */
function sohbetSade(metin: string): string {
  const sade = sadelestir(metin)
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  // Klavye kısaltmaları ("bgn", "kdr", "çözmedm") sohbet kurallarında da açık yazımla okunur.
  return klavyeYazimiSade(sade)
}

/** Harf ya da rakam yoksa mesaj yalnız emoji/işarettir. */
function yalnizIsaretMi(metin: string): boolean {
  return metin.trim().length > 0 && !/[\p{L}\p{N}]/u.test(metin)
}

// "hiç soru açmadım", "kimyaya hiç dokunmadım" da aynı ailedendir (18. tur).
const OLUMSUZ_CALISMA =
  /\b(?:coz|calis|bak|gir|yap|oku|ugras|otur|ac|dokun)(?:[ea]m[ea]d[iu]m|m[ea]d[iu]m|m[ea]d[iu]k|[ea]m[ea]d[iu]k)\b/
// Kök listesi yalnız çalışma fiilleri değildir: "kasacağım", "başlayacağım", "tekrar edeceğim"
// da plandır (18. tur). Gelecek eki taşıyan ad (`bacağım`, `kucağım`) dışarıda kalır.
const GELECEK_ZAMAN =
  /\b(?!(?:bacag|kucag|ocag|sacag|yatag|bucag|tokag)\w*\b)[a-z]{2,}?y?(?:[ea]c[ea]g[iu]m|[ea]c[ea]m|[iu]c[ea]m|[ea]c[ea]z|[iu]c[ea]z|[ea]c[ea]g[iu]z)\b/
// Varsayım ("yarın 50 fizik çözsem yeter mi") da henüz yapılmamış işi anlatır: plandır.
// Çalışma fiilinin geniş zamanı ("birazdan 40 soru çözerim") da yapılmamış işi anlatır (18. tur).
const GENIS_ZAMAN_PLAN = /\b(?:cozer|yapar|bakar|bitirir|halleder|calisir|okur|ugrasir)(?:im|iz)\b/
const VARSAYIM = /\b(?:coz|calis|bak|gir|yap|oku|bitir|ugras|otur)s[ea](?:m|k)\b/
// "Bugün soru yok, konu çalıştım": soru çözülmediğini söyler; tek başına "soru yok"
// ise "Başka?" sorusuna kapanış olabileceğinden zaman/hiç sözü aranır.
const SORU_YOK = /\b(?:bugun|hic)(?: de)? (?:soru|test) yok\b/
// "çoğu doğru geldi ama kaç yanlışım var bakmadım": sonuç sözüyle gelen olumsuz yüklem
// çalışmadım demek değildir; sonuç sayısının eksik olduğunu söyler (16. tur).
const SONUC_SOZU = /\b(?:dogru|yanlis)\w*/

// Veri taşımayan kısa cevaplar (sesli-konusma-kaliplari.md → SOHBET). Klavye
// kısaltmaları (`slm`, `tşk`, `tmm`, `eyv`) aynı niyetin yazımıdır.
const MORAL_SOZU =
  /(?:moral\w* (?:yerlerde|yerde|dibe vurdu|dipte|alt ust)|\w+(?:asim|esim) gelmiyor|yoruldum|sikildim|canim sikkin|yapamiyorum|motivasyonum yok|stresliyim|moral\w* (?:\w+ )?bozu|moralim sifir|\w+(?:asim|esim) (?:hic |pek )?yok|panikli\w*|kaygili\w*|cildiracag\w*|yetismeyecek|basim catli\w*|devam edemeyecegim|kafam basmadi|kotu gecti|berbat|rezalet|felaket|uzgunum|uzuldum|bunaldim|daraldim|mahvoldum|tukendim|beceremiyorum|kafam karisik)/
// "sadece ders adını söylesem olur mu", "konu adını desem anlar mısın": nasıl anlatacağını soruyor (18. tur).
const YARDIM_SOZU =
  /(?:\b(?:soylesem|desem|yazsam)\b(?: \w+){0,3} (?:olur|yeter|anlar|anliyor)\w*|ne yapabilirsin|nasil kullan|yardim|\bne (?:yaz(?!ik)\w*|soyle\w*|diy\w*|deyi\w*|demem\w*|demeli\w*|dicem)|\bnasil (?:yap(?:iyoruz|iyorum|ilir|iliyor|acagim|icam|alim)|calisiyor|yaz\w*|soyle\w*|anlat\w*)|^anlamadim\b|ornek ver)/
/** Sayıyı hatırlamıyor ya da sonraya bırakıyor ("kaç yanlış hatırlamıyorum", "yanlışları sonra söylerim"). */
const BILMIYORUM_SOZU =
  /\b(?:bilmiyorum|bilemiyorum|bilmiyom|hatirlamiyorum|hatirlayamiyorum|hatirlamiyom|hatirlamadim|unuttum|saymadim|sayamadim|emin degilim)\b|\bsonra (?:soylerim|soyleyecegim|soylicem|soyleyeyim|derim|bakarim|eklerim|yazarim)\b/
/*
 * Olumlu duygu (18. tur): "harika gitti", "kendimle gurur duyuyorum", "keyfim yerinde",
 * "kafama yattı", "enerjim tavan". Olumsuzlanmış biçim ("iyi geçmedi") buraya düşmez:
 * desenler olumlu yüklemle biter.
 */
const SEVINC_SOZU =
  /\b(?:harika|super|sahane|muhtesem|mukemmel|bomba|cok iyi|acayip iyi|iyi|verimli|guzel)\b(?: \w+){0,2} (?:gitti|gecti|gectim|bir gun\w*|bir deneme\w*|bir sinav\w*|gibiydim|gibi gecti|hissediyorum)\b|\bgurur duy\w*|\bkeyf\w* (?:\w+ )?(?:yerinde|tavan)|\benerji\w* (?:\w+ )?tavan|\bkafama yatt\w*|\b(?:cok )?mutluyum\b|\bguven\w* geldi|\bbekledigimden (?:cok |daha )?iyi|\bistedigim gibi gecti|\bakip gitti|\bucuyorum\b|\buctum\b/
const TESEKKUR_SOZU = /(?:sag ?ol|saol|tesekkur|eyvallah|\beyv\w*|\beyw\b|\btsk\w*|\bthx\b|\bthanks\b)/
const VEDA_SOZU =
  /(?:gorusuruz|iyi geceler|bay bay|hosca kal|\bkactim\b|\bkaciyorum\b|\bkacayim\b|\bgidiyorum\b|\bgitmem lazim\b|\byatiyorum\b|\bbye\b)/
const SELAM_SOZU = /(?:merhaba|selam|naber|\bhey\b|gunaydin|iyi aksamlar|\babi\b|\bkanka\b|\bhocam\b|\bslm\b|\bmrb\b|\bmrhb\b)/
const BITTI_KAPANISI =
  '(?:(?:bugunluk\\s+|simdilik\\s+)?(?:bu|o)\\s+kadar(?:di)?(?:\\s+yeter)?|(?:bugunluk\\s+|simdilik\\s+)?bitti|baska(?:\\s+(?:bir\\s+sey|ders|soru))?\\s+yok|(?:yok|hayir)\\s+baska(?:\\s+(?:bir\\s+sey|ders|soru))?|hepsi\\s+bu(?:\\s+kadar)?|yok(?:\\s+yok)?|hayir)'
// İki kapanış art arda da gelir: "şimdilik bu kadar başka soru yok", "başka bir şey yok bugünlük bu kadar".
// Sonda bir onay da gelebilir: "başka bir şey yok bugünlük bu kadar tamam" (17. tur).
const BITTI_SOZU = new RegExp(
  `^(?:(?:tamam|tamamdir|tmm|ok|peki|evet|yok|hayir|simdilik|bugunluk|su an|yani|ee+)\\s+){0,2}${BITTI_KAPANISI}(?:\\s+${BITTI_KAPANISI})?(?:\\s+(?:tamam|tamammi|peki|o kadar))?$`,
)
/** "bu kadar yeter başka eklemeyeceğim şimdilik": kapanış sözü ardından ekleme olmadığını söyleyen yüklem (18. tur). */
const BITTI_GENIS = /\b(?:bu|o) kadar yeter\b|\bbaska (?:bir sey |ders |soru )?(?:ekle|soyle|yaz|gir)m[ea]y[ea]c[ea]g[iu]m\b/
/** Denemede kalan dersleri boş bırakmak ("diğerlerini boş bıraktım") kapanıştır; boş ders kaydı yazılmaz. */
const KALANI_BOS_SOZU = /\b(?:digerleri\w*|otekiler\w*|kalanlar\w*|kalan dersler\w*|diger dersler\w*|gerisi\w*|geri kalan\w*)\s+(?:(?:hep|hepsi\w*|de|da|tamamen)\s+)?bos\b/
const ONAY_KOKU = '(?:evet|evt|tamam|tamamdir|tmm|tm|tmam|ok|okey|okay|oki|okk|olur|peki|anladim|anlastik|aynen(?: oyle)?|he|hee|hi hi|tabi|tabii)'
// Onay sözleri dörde kadar art arda gelebilir: "peki tamam", "evet evet tamam anlaştık".
const ONAY_SOZU = new RegExp(`^${ONAY_KOKU}(?:\\s+${ONAY_KOKU}){0,3}$`)
/** Sorulan dersi atlamak ("geç", "onu geç", "pas"): bağlamı da kapatır. */
// Atlama sözleri art arda da gelir: "boşver onu geçelim", "onu boşver geçelim".
const GEC_KOKU = '(?:gec|gecelim|gec gitsin|pas|pas gec|pas gecelim|pasla|atla|atlayalim|bos ver|bosver|sonrakine gec)'
const GEC_SOZU = new RegExp(`^(?:(?:onu|bunu|sunu|o|bu|tamam|neyse)\\s+)*${GEC_KOKU}(?:\\s+(?:onu|bunu|sunu|${GEC_KOKU}))*$`)
/** Bekleme ve dolgu ("hmm", "bi dakika", "dur bakayım", "tamam buldum karneyi"). */
const BEKLE_DOLGU = /^(?:(?:h?m+|i+|e+|e+m+|hi+|a+h?|ha+|sey|ya+)\s*)+$/
const BEKLE_SOZU =
  /\b(?:bi|bir) (?:dakika|dk|saniye|sn)\b|^(?:dur|bekle)(?:\s|$)|\bbekle(?:r misin|yin|sene)\b|\b(?:bakayim|bakiyim|bakiyorum|dusuneyim|dusunuyorum|hatirlayayim|ariyorum|bulayim|buldum)\b/
/** "tarih coğrafya yok", "fen yok": yalnız ders/grup adları ve sonda "yok". */
// Sonda zaman sözü kalabilir: "tarih coğrafya yok bugün" (17. tur).
const AD_LISTESI_YOK = /^(.+?)\s+(?:yok|yoktu|hic yok)(?:\s+(?:bugun|bugunluk|simdilik))?$/
const AD_BAGLACI = new Set(['ve', 'ile', 'da', 'de', 'hem', 'hic', 'o', 'bu', 'iki', 'ikisi', 'ikisinde', 'abi', 'bugun'])

/** Yalnız ders/grup adlarından (bağlaçlarla) oluşan söz "yok" ile bitiyorsa o adlar yapılmadı demektir. */
function adListesiYokMu(sade: string): boolean {
  if (/\d/.test(sade)) return false
  const es = AD_LISTESI_YOK.exec(sade)
  if (!es) return false
  const adlar = adlariAyir(es[1]!.split(' ').filter((s) => !AD_BAGLACI.has(s)), true)
  return adlar !== null && adlar.length > 0
}

/** "Kaydettin mi?", "yazdın mı hepsini": kaydın durumunu soruyor. */
// "bu nereye kaydoluyor", "doğru almış mısın" da kaydın durumunu sorar (18. tur).
const KAYIT_SORUSU =
  /\b(?:kaydett?|yazd|ekled|not ald|isled)(?:in|iniz) m[iu]\b|\b(?:kaydedildi|kaydoldu|yazildi|eklendi) m[iu]\b|\bnereye (?:\w+ )?(?:kayd|kaydol|yazil|gid|gidi|ekleni)\w*/
/** "Kaç net yaptım sence?": neti Rabi'ye soruyor. */
const NET_SORUSU = /\bkac net\b|\bnetim kac\b|\bnet\w* (?:\w+ ){0,3}hesapl\w*/

/*
 * Rabi'ye istek ve sorular (sesli-konusma-kaliplari.md → SOHBET, 12. tur). Hepsi sayısız
 * mesajda geçerlidir; sayı varsa takip/düzeltme kurallarına bırakılır.
 */
/** "kaydetmeden kapatırsam gider mi", "kaydetmeden çıkarsam silinir mi". */
const KAPATMA_SORUSU = /\bkaydet\w*m[ea]d[ea]n (?:\w+ )?(?:kapat|cik)\w*|\b(?:kapat|cik)\w*s[ea]m (?:\w+ ){0,2}(?:gider|silin|kaybol|ucar|ucup)\w*/
/** "dünkünü sil", "son eklediğimi silebilir misin", "hepsini temizle", "iptal eder misin". */
// Geri alma, baştan başlama ve sıfırlama da aynı istektir; "listeden çıkar" yalnız liste/kart sözüyle (18. tur).
const SIL_ISTEGI =
  /\b(?:sil|silebilir|silsene|siler|temizle|kaldir|iptal|vazgec|sifirla)\w*|\bgeri al\w*|\bbastan (?:al|basla|basl)\w*|\b(?:listeden|karttan|ozetten|kayittan|kayitlardan) cikar\w*/
/** "kaç soru yazdın", "az önce ne kaydettin", "hangi dersleri ekledin", "toplam kaç soru oldu", "hangi dersler eksik kaldı". */
// "özetle", "hangi dersleri girdim bir sayar mısın", "neleri kaydettiğini söyler misin" (18. tur).
const OZET_SORUSU =
  /\b(?:kac|ne|neler\w*|hangi\w*)\b(?: \w+){0,4} (?:yazdin|kaydettin|kaydettigin\w*|ekledin|aldin|girdin|girdim|girmis\w*|oldu|oldum|eksik|gorun\w*|soylemedim)\b|\blistele\w*|\bozet(?:le\w*| cikar\w*| ver\w*| gec\w*)|\b(?:sayar|soyler|okur) m[iu]s[iu]n\b|\b(?:bir|bi) oku(?:r musun|sana)?\b/
/** "neden anlamadın", "beni hep yanlış anlıyorsun", "sesimi neden kesiyorsun". */
/*
 * "yine anlamadın", "hep eksik yazıyorsun", "beni hiç dinlemiyorsun", "ses gitti", "mikrofon
 * bozuldu": Rabi'ye sitem ve ses yakınması (18. tur). Fiil ikinci tekil kişide olmalı
 * ("anlamıyorum bu konuyu" sitem değil); ses sözü yakınma fiiliyle gelir.
 */
const SITEM_SOZU = new RegExp(
  [
    '\\b(?:neden|niye|nicin)\\b(?: \\w+){0,3} (?:anla\\w*|kes\\w*|duy\\w*)',
    '\\byanlis anl\\w*',
    '\\b(?:anlam|duym|dinlem|alm|yazm)(?:iyor|i?yo|uyor)(?:sun|musun|sunuz| m[iu]s[iu]n)\\b',
    '\\b(?:anlama|duyma|dinleme|yazma)d[iu]n\\b',
    '\\b(?:eksik|yanlis) (?:yaz|duy|kaydet|al|anl)\\w*(?:sun|sin|din|dun)\\b',
    '\\b(?:ses\\w*|mikrofon\\w*)\\b(?: \\w+){0,4} (?:gitti|kesil\\w*|kapan\\w*|algila\\w*|bozu\\w*|yazmiyor|gelmiyor|calismiyor)',
    '\\b(?:yarida |surekli )?kesiliyor\\b|\\byarida kes\\w*',
  ].join('|'),
)
/** "nasıl düzeltebilirim", "düzeltebilir miyim". */
// "nereden değiştireceğim", "güncelleyebilir misin", "düzeltebilir miyiz" (18. tur).
const DUZELT_SORUSU =
  /\b(?:nasil|nereden|nerden) (?:\w+ ){0,2}(?:duzelt|degistir|guncelle)\w*|\b(?:duzelt|guncelle|degistir)\w* (?:m[iu]|miyim|miyiz|misin|misiniz|nasil|istiyorum)\b/
/** "dünkü kayıtlarımı görebilir miyim", "önceki denememle kıyaslar mısın". */
// Başka güne yazma isteği ("dünküne ekler misin", "dün olarak kaydedebilir miyiz") da geçmiş
// kaydın yerini sorar: Rabi açık günü yazar, öbür günler kendi ekranındadır (18. tur).
const GECMIS_SORUSU =
  /\b(?:dunku\w*|onceki\w*|gecen\w*|eski\w*)\b(?: \w+){0,4} (?:gor|bak|kiyas|karsilastir|goster|ekle|yaz|kaydet|kaydedebil)\w*|\bdun olarak\b|\byanlis gune\b/
/** "hedefime ne kadar kaldı", "hedefim kaç". */
const HEDEF_SORUSU = /\bhedef\w*\b(?: \w+){0,2} (?:kaldi|kac|ne kadar|tamam m[iu])\b/
/** "deneme türünü değiştirebilir miyim". */
const TUR_SORUSU = /\b(?:tur|turu|turunu|sablon\w*)\b(?: \w+)? degis\w*/
/** "boşları da söylemem gerekiyor mu". */
const BOS_SORUSU = /\bbos\w*\b(?: \w+){0,5} (?:soyle|gerek|yaz|gir)\w*(?: \w+){0,3} m[iu](?:y[iu]m|s[iu]n)?\b/
/** "karneyi okutup girebilir miyim", "kâğıdı tarasam olur mu". */
/** "deneme mi soru mu seçeyim", "burası doğru yer mi" (18. tur). */
const KIP_SORUSU = /\bdeneme mi soru mu\b|\bsoru mu deneme mi\b|\bdogru yer m[iu]\b/
const OKUT_SORUSU = /\b(?:karne\w*|kagid\w*|kagit\w*|optig\w*|optik\w*|sonuc belges\w*)\b(?: \w+){0,2} (?:okut|tara|fotograf)\w*|\bokut\w* (?:\w+ )?m[iu]\b/

/** Sayısız istek/soru mesajının niyeti; sıra önemlidir (kapatma sorusu "silinir" de içerir). */
function istekNiyeti(sade: string): SohbetNiyeti | null {
  if (/\d/.test(sade)) return null
  if (KAPATMA_SORUSU.test(sade)) return 'kapatma'
  if (KIP_SORUSU.test(sade)) return 'kip'
  if (TUR_SORUSU.test(sade)) return 'tur'
  if (OKUT_SORUSU.test(sade)) return 'okut'
  if (DUZELT_SORUSU.test(sade)) return 'duzelt'
  if (BOS_SORUSU.test(sade)) return 'bos'
  if (OZET_SORUSU.test(sade) && /\bozet/.test(sade)) return 'ozet'
  if (SIL_ISTEGI.test(sade)) return 'sil'
  if (HEDEF_SORUSU.test(sade)) return 'hedef'
  if (GECMIS_SORUSU.test(sade)) return 'gecmis'
  if (SITEM_SOZU.test(sade)) return 'sitem'
  if (OZET_SORUSU.test(sade)) return 'ozet'
  return null
}

const SON_PARCACIKLAR: ReadonlySet<string> = new Set(['ya', 'yaa', 'be', 'yav', 'valla', 'vallahi'])

/**
 * Baştaki ve sondaki hitabı ("rabi kaydettin mi", "kaydettin mi rabi") atar: başa/sona
 * bağlı niyet desenleri (onay, geç, bitti) hitapla bozulmasın.
 */
function hitapsiz(sade: string): string {
  const sozcukler = sade.split(' ')
  while (sozcukler.length > 1 && RABI_ADLARI.has(sozcukler[0]!)) sozcukler.shift()
  while (sozcukler.length > 1 && RABI_ADLARI.has(sozcukler.at(-1)!)) sozcukler.pop()
  // Sondaki ünlem parçacığı ("boşver onu geçelim ya", "tamam be") niyeti değiştirmez (17. tur).
  while (sozcukler.length > 1 && SON_PARCACIKLAR.has(sozcukler.at(-1)!)) sozcukler.pop()
  while (sozcukler.length > 1 && RABI_ADLARI.has(sozcukler.at(-1)!)) sozcukler.pop()
  // Hitap kısa bir açılış sözünden sonra da gelir ("tamam rabi bu kadar", "iyi akşamlar rabi
  // görüşürüz"); ilk iki sözcükten sonraki hitap niyet kalıplarını bölmesin diye düşer (16. tur).
  for (const i of [2, 1]) if (sozcukler.length > i + 1 && RABI_ADLARI.has(sozcukler[i]!)) sozcukler.splice(i, 1)
  return sozcukler.join(' ')
}

/** Gündelik sohbeti, veriyi çözmeye çalışmadan kısa niyetlere ayırır. */
export function sohbetNiyeti(metin: string): SohbetNiyeti | null {
  if (yalnizIsaretMi(metin)) {
    // Emoji tek başına gönderilebilir; anlamı açık olanlar karşılık bulur.
    if (/🙏/u.test(metin)) return 'tesekkur'
    if (/[😢😭😔😩😞😫😣😖🥲😓☹🙁💔]/u.test(metin)) return 'moral'
    if (/^[\s?¿.…!]*\?[\s?¿.…!]*$/u.test(metin)) return 'yardim'
    return 'onay'
  }
  const sade = hitapsiz(sohbetSade(metin))
  if (/(?:hic soru cozmedim|bir sey yapmadim|bos gecti)/.test(sade) || SORU_YOK.test(sade) || (OLUMSUZ_CALISMA.test(sade) && !SONUC_SOZU.test(sade)) || adListesiYokMu(sade)) return 'cozmedim'
  const istek = istekNiyeti(sade)
  if (istek) return istek
  if (MORAL_SOZU.test(sade)) return 'moral'
  if (SEVINC_SOZU.test(sade)) return 'sevinc'
  if (YARDIM_SOZU.test(sade)) return 'yardim'
  if (KAYIT_SORUSU.test(sade)) return 'kayit'
  if (NET_SORUSU.test(sade)) return 'net'
  if (BILMIYORUM_SOZU.test(sade)) return 'bilmiyorum'
  if (TESEKKUR_SOZU.test(sade)) return 'tesekkur'
  if (VEDA_SOZU.test(sade)) return 'veda'
  if (/(?:or(?:a)?da misin|bur(?:a)?da misin|(?:duyuyor|dinliyor) musun)/.test(sade)) return 'orada'
  if (/(?:nasilsin|ne haber|iyi misin)/.test(sade)) return 'hal'
  if (GEC_SOZU.test(sade)) return 'gec'
  if (BEKLE_DOLGU.test(sade) || BEKLE_SOZU.test(sade)) return 'bekle'
  if (SELAM_SOZU.test(sade)) return 'selam'
  // Kısa kapanış kalıpları ("tamam bu kadar", "hayır başka yok", "yok o kadar", "şimdilik bu kadar").
  if (BITTI_SOZU.test(sade) || (!/\d/.test(sade) && (KALANI_BOS_SOZU.test(sade) || BITTI_GENIS.test(sade)))) return 'bitti'
  if (ONAY_SOZU.test(sade)) return 'onay'
  if (GELECEK_ZAMAN.test(sade) || VARSAYIM.test(sade) || GENIS_ZAMAN_PLAN.test(sade)) return 'plan'
  return null
}

/** Gelecek zamanlı söz (ör. "yarın denemeye gireceğim") sonuç değil, plandır. */
function gelecekZamanMi(metin: string): boolean {
  return GELECEK_ZAMAN.test(sohbetSade(metin))
}

/** Yalnız sohbet edilen (veri taşımayan) cümlede kalan niyetler; veri özetinin başına gelmez. */
const YALNIZ_VERISIZ_NIYETLER: ReadonlySet<SohbetNiyeti> = new Set([
  'cozmedim', 'moral', 'yardim', 'onay', 'bitti', 'plan', 'bilmiyorum', 'gec', 'bekle', 'kayit', 'net',
  'sil', 'kapatma', 'ozet', 'sitem', 'duzelt', 'gecmis', 'hedef', 'tur', 'bos', 'okut', 'sevinc', 'kip',
])

function niyetCevabi(niyet: SohbetNiyeti, mesajSirasi: number, metin?: string, kip?: SesliKip): string {
  const baslangic = metin?.trim().toLocaleLowerCase('tr-TR') ?? ''
  if (niyet === 'selam' && /^(?:merhaba)(?:\s|$)/.test(baslangic)) return 'Merhaba!'
  if (niyet === 'selam' && /^(?:selam)(?:\s|$)/.test(baslangic)) return 'Selam!'
  const sade = sohbetSade(metin ?? '')
  const denemeSozu = /\bdeneme/.test(sade)
  let cevaplar: readonly string[] = (kip === 'deneme' ? DENEME_SOHBET_CEVAPLARI[niyet] : undefined) ?? SOHBET_CEVAPLARI[niyet]
  if (niyet === 'moral' && (kip === 'deneme' || denemeSozu)) cevaplar = DENEME_MORAL_CEVAPLARI
  if (niyet === 'cozmedim') {
    // "Test çözmedim konu çalıştım" boş gün değildir; teselli değil takdir ister.
    if (/\bkonu\w* (?:calis|cal|tekrar|ozet)\w*|\bkonu anlatim/.test(sade)) cevaplar = KONU_CALISTIM_CEVAPLARI
    else if (denemeSozu) cevaplar = DENEME_YOK_CEVAPLARI
    else if (kip === 'deneme') {
      // Denemede "kimya yapmadım", "tarih coğrafya yok": o testler boş geçer, sıradaki ders sorulur.
      const adlar = metindekiAdlar(sade)
      if (adlar.length > 0) return `Tamam, ${adlariSirala(adlar)} yok. Başka ders var mı?`
    } else {
      const adlar = metindekiAdlar(sade)
      if (adlar.length > 0) return `Tamam, ${adlariSirala(adlar)} başka güne kaldı. Çözdüğün başka ders var mı?`
    }
  }
  if (niyet === 'bekle' && /\bbuldum\b/.test(sade)) return 'Süper, dinliyorum.'
  // "Sesimi neden kesiyorsun": dinlemeyi telefon keser; kısa parça ya da yazı önerilir.
  if (niyet === 'sitem' && /\b(?:ses\w*|kes\w*|duy\w*|mikrofon\w*)\b/.test(sade)) {
    return 'Kusura bakma; uzun konuşmada telefon dinlemeyi kesebiliyor. Kısa parçalar hâlinde söyleyebilir ya da yazabilirsin.'
  }
  if (niyet === 'plan' && kip !== 'deneme' && denemeSozu) {
    cevaplar = ["Kolay gelsin! Bitince sonuçlarını Denemeler'deki ‘Rabi'ye anlat’tan girersin."]
  }
  return cevaplar[Math.floor(Math.abs(mesajSirasi)) % cevaplar.length]!
}

/** Anlaşılmayan parçayı en çok 40 karakter olacak şekilde tırnak içinde biçimlendirir. */
function anlasilmayanMetni(parca: string): string {
  const kirpilmis = parca.trim()
  const gorunen = kirpilmis.length > 40 ? `${kirpilmis.slice(0, 40)}…` : kirpilmis
  return `“${gorunen}” kısmını anlayamadım.`
}

/** Şablon adını bulur; 'deneme' içermiyorsa sonuna 'denemesi' ekler. Bulunamazsa kimliği kullanır. */
function sablonBasligiBul(sablonlar: readonly Sablon[], sablonId: string): string {
  const sablon = sablonlar.find((s) => s.id === sablonId)
  const hamAd = sablon?.ad ?? sablonId
  const kucuk = hamAd.toLocaleLowerCase('tr-TR')
  if (kucuk.includes('deneme')) {
    return hamAd
  }
  return `${hamAd} denemesi`
}

/** Net sayısını Türkçe ondalık virgülle biçimlendirir (ör. 85.5 -> "85,5"). */
function netMetni(net: number): string {
  return String(net).replace('.', ',')
}

/** Çözülen soru listesini tek veya çok ders kurallarına göre metne döker. */
function soruOzetiUret(sorular: readonly SesliSoru[]): string {
  if (sorular.length === 0) return ''

  if (sorular.length === 1) {
    const s = sorular[0]!
    if (s.dogru > 0 || s.yanlis > 0) {
      return `${s.ders} ${s.toplam} soru, ${s.dogru} doğru ${s.yanlis} yanlış. Not aldım.`
    }
    return `${s.ders} ${s.toplam} soru, not aldım.`
  }

  const ilkDersler = sorular.slice(0, 4)
  const dersMetinleri = ilkDersler.map((s) => `${s.ders} ${s.toplam}`).join(', ')
  const kalanDersSayisi = sorular.length - ilkDersler.length

  if (kalanDersSayisi > 0) {
    return `${dersMetinleri} soru ve ${kalanDersSayisi} ders daha. Not aldım.`
  }

  return `${dersMetinleri} soru. Not aldım.`
}

/** Deneme çözümünü ders doğru/yanlışları veya toplam nete göre özetler. */
function denemeOzetiUret(deneme: SesliDeneme, sablonlar: readonly Sablon[], kip?: SesliKip): string {
  const baslik = sablonBasligiBul(sablonlar, deneme.sablonId)

  if (deneme.dersler.length === 0 && (deneme.toplu?.length ?? 0) === 0) {
    if (deneme.toplamNet !== null) {
      return kip === 'deneme'
        ? `Toplam ${netMetni(deneme.toplamNet)} net.`
        : `${baslik}, toplam ${netMetni(deneme.toplamNet)} net.`
    }
    return ''
  }

  const sablon = sablonlar.find((s) => s.id === deneme.sablonId)
  const parcalar = deneme.dersler.map((d) => {
    const sablonDersi = sablon?.dersler.find((sd) => sd.id === d.dersId)
    const dersAdi = sablonDersi?.ad ?? d.dersId
    return `${dersAdi} ${d.dogru} doğru ${d.yanlis} yanlış`
  })

  const grupAdi: Record<TopluGrup, string> = { sosyal: 'Sosyal', fen: 'Fen' }
  for (const sonuc of deneme.toplu ?? []) {
    parcalar.push(`${grupAdi[sonuc.grup]} ${sonuc.dogru} doğru ${sonuc.yanlis} yanlış (toplu)`)
  }
  const toplamEk = deneme.toplamNet !== null ? `, toplam ${netMetni(deneme.toplamNet)} net` : ''
  const ozet = `${parcalar.join(', ')}${toplamEk}.`
  return kip === 'deneme' ? ozet : `${baslik}: ${ozet}`
}

function yanlisYerYonu(yanlisYer: SesliCozum['yanlisYer']): string {
  if (yanlisYer === 'deneme') return "Denemeleri buradan giremezsin, Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin."
  if (yanlisYer === 'soru') return "Günlük çözdüğün soruları Soru Takibi'ndeki ‘Rabi'ye anlat’tan ekleyebilirsin."
  return ''
}

/** Denemeler sohbetinde günlük soru girme isteği ("bugün çözdüğüm soruları da gireyim"). */
const GUNLUK_SORU_ISTEGI =
  /\bsoru takib\w*|\b(?:cozdugum|cozdugumuz|cozdugun|gunluk|bugunku) (?:soru|test)\w*|\bsoru\w* (?:da |de )?(?:gir|ekle|yaz|kaydet)\w*/

/** Veri taşımayan mesajda öbür kipin işini isteme; kayıt yoksa yönlendirme cümlesi seçilir. */
function kipDisiIstek(metin: string | undefined, kip: SesliKip | undefined): SesliCozum['yanlisYer'] {
  if (kip !== 'deneme' || !metin) return undefined
  const sade = sohbetSade(metin)
  return !/\d/.test(sade) && !/\bdeneme/.test(sade) && GUNLUK_SORU_ISTEGI.test(sade) ? 'soru' : undefined
}

/** Yeni çözümü birikime ekler (saf fonksiyon, girdileri değiştirmez). */
export function birikimeEkle(birikim: SohbetBirikimi, cozum: SesliCozum): SohbetBirikimi {
  const yeniSorular: SesliSoru[] = birikim.sorular.map((s) => ({ ...s }))

  for (const soru of cozum.sorular) {
    const indeks = yeniSorular.findIndex((s) => s.ders === soru.ders)
    if (indeks !== -1) {
      const eski = yeniSorular[indeks]!
      yeniSorular[indeks] = {
        ders: eski.ders,
        toplam: eski.toplam + soru.toplam,
        dogru: eski.dogru + soru.dogru,
        yanlis: eski.yanlis + soru.yanlis,
      }
    } else {
      yeniSorular.push({ ...soru })
    }
  }

  let yeniDeneme: SesliDeneme | null = null

  if (cozum.deneme === null) {
    yeniDeneme = birikim.deneme
      ? {
          sablonId: birikim.deneme.sablonId,
          dersler: birikim.deneme.dersler.map((d) => ({ ...d })),
          toplu: (birikim.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc })),
          toplamNet: birikim.deneme.toplamNet,
        }
      : null
  } else if (birikim.deneme === null) {
    yeniDeneme = {
      sablonId: cozum.deneme.sablonId,
      dersler: cozum.deneme.dersler.map((d) => ({ ...d })),
      toplu: (cozum.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc })),
      toplamNet: cozum.deneme.toplamNet,
    }
  } else if (birikim.deneme.sablonId === cozum.deneme.sablonId) {
    const yeniDersler = birikim.deneme.dersler.map((d) => ({ ...d }))
    const yeniToplu = (birikim.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc }))
    for (const d of cozum.deneme.dersler) {
      const dIndeks = yeniDersler.findIndex((x) => x.dersId === d.dersId)
      if (dIndeks !== -1) {
        yeniDersler[dIndeks] = { ...d }
      } else {
        yeniDersler.push({ ...d })
      }
    }
    for (const sonuc of cozum.deneme.toplu ?? []) {
      const indeks = yeniToplu.findIndex((eski) => eski.grup === sonuc.grup)
      if (indeks === -1) yeniToplu.push({ ...sonuc })
      else yeniToplu[indeks] = { ...sonuc }
    }
    yeniDeneme = {
      sablonId: birikim.deneme.sablonId,
      dersler: yeniDersler,
      toplu: yeniToplu,
      toplamNet: cozum.deneme.toplamNet !== null ? cozum.deneme.toplamNet : birikim.deneme.toplamNet,
    }
  } else {
    // Farklı şablon geldiğinde yeni şablon eskisinin yerine geçer
    yeniDeneme = {
      sablonId: cozum.deneme.sablonId,
      dersler: cozum.deneme.dersler.map((d) => ({ ...d })),
      toplu: (cozum.deneme.toplu ?? []).map((sonuc) => ({ ...sonuc })),
      toplamNet: cozum.deneme.toplamNet,
    }
  }

  return {
    sorular: yeniSorular,
    deneme: yeniDeneme,
  }
}

/** Bu mesaja Rabi'nin cevabı: 1–2 kısa balon döner. */
export function rabiCevabi(
  cozum: SesliCozum,
  secenek: { sablonlar: Sablon[]; mesajSirasi: number; hedefeKalan?: number | null; metin?: string; kip?: SesliKip },
): string[] {
  const soruOzeti = soruOzetiUret(cozum.sorular)
  const denemeOzeti = cozum.deneme ? denemeOzetiUret(cozum.deneme, secenek.sablonlar, secenek.kip) : ''
  const anlasilanVar = soruOzeti.length > 0 || denemeOzeti.length > 0
  const niyet = secenek.metin ? sohbetNiyeti(secenek.metin) : null
  // "Yarın denemeye gireceğim" bir plandır: sonuç anlatılmadığı için yanlış yere yönlendirme gereksiz.
  const plan = !anlasilanVar && niyet !== 'plan' && secenek.metin !== undefined && gelecekZamanMi(secenek.metin)
  const yanlisYer = cozum.yanlisYer ?? (!anlasilanVar ? kipDisiIstek(secenek.metin, secenek.kip) : undefined)
  const yonlendirme = plan || niyet === 'plan' ? '' : yanlisYerYonu(yanlisYer)
  const denemedeYokUyarisi = cozum.denemedeYok?.length ? `${cozum.denemedeYok.join(', ')} bu denemede yok.` : ''
  const fazlaSoruUyarisi = cozum.fazlaSoru?.length ? `${cozum.fazlaSoru.map((ders) => `${ders.ad} en fazla ${ders.soruSayisi} soru`).join(', ')}.` : ''

  if (!anlasilanVar) {
    if (denemedeYokUyarisi || fazlaSoruUyarisi) return [[denemedeYokUyarisi, fazlaSoruUyarisi].filter(Boolean).join(' ')]
    // "Hedefime ne kadar kaldı": kalan sayı Soru Takibi'nden geliyorsa söylenir, yoksa uydurulmaz.
    const hedefKalani = niyet === 'hedef' && typeof secenek.hedefeKalan === 'number' ? secenek.hedefeKalan : null
    const niyetMetni =
      hedefKalani !== null
        ? hedefKalani > 0 ? `Bugünkü hedefine ${hedefKalani} soru kaldı.` : 'Bugünkü hedefin tamam!'
        : niyet ? niyetCevabi(niyet, secenek.mesajSirasi, secenek.metin, secenek.kip) : ''
    const planMetni = plan && !YALNIZ_VERISIZ_NIYETLER.has(niyet!) ? niyetCevabi('plan', secenek.mesajSirasi, secenek.metin, secenek.kip) : ''
    const eksik = secenek.metin ? eksikBilgiSorusu(secenek.metin, secenek.kip, secenek.sablonlar, cozum.deneme?.sablonId) : null
    const turOnayi =
      !eksik && secenek.kip === 'deneme' && secenek.metin && cozum.anlasilmayan.length === 0 && !yonlendirme
        ? denemeTurOnayi(secenek.metin, secenek.sablonlar, cozum.deneme?.sablonId)
        : null
    if (niyet || yonlendirme) {
      if (niyet && !YALNIZ_VERISIZ_NIYETLER.has(niyet) && !yonlendirme && (eksik || turOnayi)) {
        return [[niyetMetni, planMetni, eksik ?? turOnayi].filter(Boolean).join(' ')]
      }
      return [[niyetMetni, planMetni, yonlendirme].filter(Boolean).join(' ')]
    }
    if (eksik) return [eksik]
    if (turOnayi) return [turOnayi]
    if (cozum.anlasilmayan.length > 0) {
      const anlasilmayan = cozum.anlasilmayan[0]!
      if (/(?:sosyal|fen)\w*\s+\d+(?:[.,]\d+)?\s+net/i.test(secenek.metin ?? '')) {
        const grup = /sosyal/i.test(secenek.metin ?? '') ? 'Sosyal' : 'Fen'
        return [`${grup} için doğru ve yanlış sayısını söyler misin?`]
      }
      if (/(?:sosyal|fen)/i.test(anlasilmayan) && /(?:20|30|40|50|60|70|80|90)/.test(anlasilmayan) && /(?:deneme|tyt|ayt|ydt)/i.test(secenek.metin ?? '')) {
        const grup = /sosyal/i.test(anlasilmayan) ? 'Sosyal' : 'Fen'
        return [`${grup} için doğru ve yanlış toplamı soru sayısını aşıyor.`]
      }
      // "fende neredeyse hepsi doğru": grup adı belli, eksik olan sayıdır; hangi ders diye sorulmaz (16. tur).
      if (/(?:sosyal|fen)/i.test(anlasilmayan) && !/(?:neredeyse|nerdeyse|hemen hemen|çoğu|cogu|birkaç|birkac|bayağı|bayagi|yarısı|yarisi)/i.test(anlasilmayan)) {
        return [/(?:sosyal)/i.test(anlasilmayan) ? 'Sosyal derslerden hangisi olduğunu söyler misin?' : 'Fen derslerinden hangisi olduğunu söyler misin?']
      }
      return [anlasilmayanMetni(anlasilmayan)]
    }
    if (secenek.metin && takipSozcukleri(secenek.metin).some((sozcuk) => /\d/.test(sozcuk))) {
      return [secenek.kip === 'deneme' ? DENEME_KAYIT_DISI_SAYI_CEVABI : KAYIT_DISI_SAYI_CEVABI]
    }
    return [ANLASILMAYAN_ORNEK_CEVAP]
  }

  const karsilama = niyet && !YALNIZ_VERISIZ_NIYETLER.has(niyet) ? niyetCevabi(niyet, secenek.mesajSirasi, secenek.metin, secenek.kip) : ''
  let ilkBalon = [karsilama, soruOzeti, denemeOzeti].filter(Boolean).join(' ')
  if (denemedeYokUyarisi) ilkBalon += ` ${denemedeYokUyarisi}`
  if (fazlaSoruUyarisi) ilkBalon += ` ${fazlaSoruUyarisi}`

  const buMesajdakiToplamSoru = cozum.sorular.reduce((toplam, s) => toplam + s.toplam, 0)
  if (
    typeof secenek.hedefeKalan === 'number' &&
    secenek.hedefeKalan > 0 &&
    buMesajdakiToplamSoru >= secenek.hedefeKalan
  ) {
    ilkBalon += ' Bugünkü hedefin tamam!'
  }

  let eksikDersSorusu: string | null = null
  if (cozum.anlasilmayan.length > 0) {
    const anlasilmayan = cozum.anlasilmayan[0]!
    const sablon = cozum.deneme?.sablonId ? secenek.sablonlar.find((s) => s.id === cozum.deneme!.sablonId) : undefined
    const eksikAd =
      cozum.anlasilmayan.length === 1 && !/\b(?:sil|kaldir|iptal|cikar|vazgec)\b/.test(sohbetSade(secenek.metin ?? ''))
        ? yalnizDers(takipSozcukleri(anlasilmayan))
        : null
    const eksikDersKimlik = eksikAd ? baglamDersi(eksikAd, secenek.kip, sablon) : null

    if (/(?:sosyal|fen)\w*\s+\d+(?:[.,]\d+)?\s+net/i.test(secenek.metin ?? '')) {
      const grup = /sosyal/i.test(secenek.metin ?? '') ? 'Sosyal' : 'Fen'
      ilkBalon += ` ${grup} için doğru ve yanlış sayısını söyler misin?`
    } else if (/(?:sosyal|fen)/i.test(anlasilmayan) && /(?:20|30|40|50|60|70|80|90)/.test(anlasilmayan)) {
      const grup = /sosyal/i.test(anlasilmayan) ? 'Sosyal' : 'Fen'
      ilkBalon += ` ${grup} için bu doğru ve yanlış sayısı soru sayısını aşıyor.`
    } else if (eksikAd && eksikDersKimlik) {
      const ad = gorunenAd(eksikAd, secenek.kip, sablon)
      eksikDersSorusu =
        secenek.kip === 'deneme'
          ? `${adaEkle(ad, 'de')} kaç doğru, kaç yanlış yaptın?`
          : `${adaEkle(ad, 'den')} kaç soru çözdün?`
    } else {
      ilkBalon += ` ${anlasilmayanMetni(anlasilmayan)}`
    }
  }

  if (yonlendirme) ilkBalon += ` ${yonlendirme}`

  if (cozum.deneme?.toplu?.some((toplu) => cozum.deneme!.dersler.some((ders) => {
    return dersinGrubu(ders.dersId) === toplu.grup
  }))) {
    ilkBalon += ' Toplu grup sonucu ile ayrı ders sonucu birlikte kaydedildi.'
  }

  if (eksikDersSorusu) return [ilkBalon, eksikDersSorusu]

  const kapanisSorulari = secenek.kip === 'deneme' ? DENEME_KAPANIS_SORULARI : KAPANIS_SORULARI
  const sira = Math.floor(Math.abs(secenek.mesajSirasi)) % kapanisSorulari.length
  const kapanisSorusu = kapanisSorulari[sira]!

  return [ilkBalon, kapanisSorusu]
}

// --- Eksik bilgi ve çok mesajlı takip ---
//
// Sohbet çok mesajlıdır: öğrenci "matematik" deyip durabilir, Rabi sayıyı sorar,
// sonraki mesaj yalnız "40" olur. Çözücü her mesajı tek başına okur; bağlantıyı
// burada, yalnız tek anlamlı durumlarda kurarız (uydurma yok: emin olunmayan
// takip mesajı bağlanmaz, Rabi eksik olanı sorar).

/** Dolgu sözcükleri: takip mesajının anlamını değiştirmez. */
const DOLGU = new Set([
  'ya', 'yaa', 'abi', 'abla', 'hocam', 'rabi', 'kanka', 'sey', 'peki', 'tamam', 'e', 'ee', 'eee', 'i', 'ii', 'iii',
  'hmm', 'hm', 'of', 'iste', 'yani', 'aslinda', 'pardon', 'bugun', 'sadece', 'bu', 'da', 'de', 've', 'ama', 'onu', 'olarak',
  'ha', 'haa', 'aa',
])

/** Ders adına gelebilecek ekler (ünsüz yumuşaması ayrıca denenir): -den, -de, -e, -i, -dı, -ymış… */
const DERS_EKI = /^'?(?:n?[dt][ae]n?|[dt][iu]r?|y?[ae]|y?[iu]|n?[iu]n|y?[dt][iu]|y?m[iu]s)?$/

/** Bir sözcük öbeği yalnız bir ders adı (ya da istenirse grup adı; ekli olabilir) mı? En uzun ad önce denenir. */
function adMi(parca: string, grupDahil: boolean): SesliAd | null {
  for (const ad of SESLI_AD_TABLOSU) {
    if (ad.grup !== null ? !grupDahil : ad.soruDersi === null && ad.dersKimlikleri.length === 0) continue
    const govdeler = [ad.ad, ad.ad.replace(/k$/, 'g').replace(/p$/, 'b').replace(/t$/, 'd')]
    for (const govde of govdeler) {
      if (parca.startsWith(govde) && DERS_EKI.test(parca.slice(govde.length))) return ad
    }
  }
  return null
}

function dersAdiMi(parca: string): SesliAd | null {
  return adMi(parca, false)
}

/** Sözcüklerin tamamı art arda ad mı ("tarih coğrafya", "din kültürü fizik")? Değilse `null`. */
function adlariAyir(sozcukler: readonly string[], grupDahil: boolean): SesliAd[] | null {
  const adlar: SesliAd[] = []
  let i = 0
  while (i < sozcukler.length) {
    let bulunan: SesliAd | null = null
    for (const uzunluk of [3, 2, 1]) {
      if (i + uzunluk > sozcukler.length) continue
      bulunan = adMi(sozcukler.slice(i, i + uzunluk).join(' '), grupDahil)
      if (bulunan) {
        i += uzunluk
        break
      }
    }
    if (!bulunan) return null
    adlar.push(bulunan)
  }
  return adlar
}

/** Adın kullanıcıya görünen hâli: ders için kanonik ad, grup için "Fen"/"Sosyal". */
function adinGoruneni(ad: SesliAd): string {
  return ad.soruDersi ?? (ad.grup ? TOPLU_GRUP_ADI[ad.grup] : ad.ad)
}

/** Sade metinde geçen bütün ders ve grup adları, söylenme sırasıyla ve tekrarsız. */
function metindekiAdlar(sade: string): string[] {
  const sozcukler = sade.split(' ')
  const adlar: string[] = []
  for (let i = 0; i < sozcukler.length; i++) {
    for (const uzunluk of [3, 2, 1]) {
      if (i + uzunluk > sozcukler.length) continue
      const ad = adMi(sozcukler.slice(i, i + uzunluk).join(' '), true)
      if (!ad) continue
      const gorunen = adinGoruneni(ad)
      if (!adlar.includes(gorunen)) adlar.push(gorunen)
      i += uzunluk - 1
      break
    }
  }
  return adlar
}

/** "Tarih", "Tarih ve Coğrafya", "Fizik, Kimya ve Biyoloji". */
function adlariSirala(adlar: readonly string[]): string {
  return adlar.length <= 1 ? (adlar[0] ?? '') : `${adlar.slice(0, -1).join(', ')} ve ${adlar.at(-1)}`
}

/** Sade metinde geçen ilk ders adı (cevapta "Kimya başka güne kaldı" demek için). */
function metindekiIlkDers(sade: string): SesliAd | null {
  const sozcukler = sade.split(' ')
  for (let i = 0; i < sozcukler.length; i++) {
    for (const uzunluk of [3, 2, 1]) {
      const parca = sozcukler.slice(i, i + uzunluk).join(' ')
      if (sozcukler.length - i < uzunluk) continue
      const ad = dersAdiMi(parca)
      if (ad) return ad
    }
  }
  return null
}

/** Takip mesajlarının okunacağı biçim: yazıyla sayılar rakam, dolgular atılmış. */
function takipSozcukleri(metin: string): string[] {
  return sohbetSade(sayilariRakamaCevir(metin))
    .split(' ')
    .filter((s) => s && !DOLGU.has(s))
}

/** Mesajın tamamı tek ders adı mı ("matematik", "kimyaya", "din kültürü")? */
function yalnizDers(sozcukler: readonly string[]): SesliAd | null {
  if (sozcukler.length === 0 || sozcukler.length > 3) return null
  return dersAdiMi(sozcukler.join(' '))
}

const CALISMA_SOZLERI = new Set([
  'bir', 'ayrica', 'sonra', 'ondan', 'arti', 'ile', 'hem', 'ise', 'simdi', 'biraz', 'yalniz', 'tek',
  'merhaba', 'selam', 'rabi',
  'dun', 'bugun', 'sabah', 'oglen', 'ogle', 'ikindi', 'aksam', 'gece',
  'ders', 'dersi', 'dersim', 'dersini', 'dersinden', 'konu', 'konusu', 'konusunu', 'konusundan',
  'calistim', 'calistik', 'calistigim', 'cozdum', 'cozduk', 'baktim', 'baktik', 'yaptim', 'yaptik',
  'bitirdim', 'bitirdik', 'hallettim', 'halletim', 'hallettik', 'okudum', 'okuduk', 'ugrastim', 'ugrastik',
])

/**
 * Bağlaç, zaman zarfı ve olumlu çalışma fiili eşliğindeki sayısız ders sözünü
 * ("bugün geometri çalıştım", "bir de kimya") tanır; "matematiği sil" gibi
 * komutlarda `null` döner.
 */
function sayisizDers(sozcukler: readonly string[]): SesliAd | null {
  const dogrudan = yalnizDers(sozcukler)
  if (dogrudan) return dogrudan
  const suzulmus = sozcukler.filter((s) => !CALISMA_SOZLERI.has(s))
  return suzulmus.length > 0 && suzulmus.length < sozcukler.length ? yalnizDers(suzulmus) : null
}

/**
 * Takip mesajında anlamını bozmadan atlanabilecek dolgu, "toplam"/"tane" ve
 * olumlu çalışma/sonuç fiilleri. Olumsuz/düzeltme sözleri (`yok`, `değil`) ve
 * süre/test/net birimleri asla burada yer almaz.
 */
const SONUC_ATLANAN = new Set([
  'tane', 'tanesi', 'tanesini', 'tanesinde', 'tanesinden',
  'soru', 'sorusu', 'soruyu', 'sorular', 'sorulari', 'sorunun', 'sorudan',
  'toplam', 'toplamda', 'kalan', 'kalani', 'kalanlari', 'kalanlar', 'geri', 'gerisi', 'gerisini', 'digerleri',
  'hepsi', 'ise', 'icinde', 'icinden', 'arasindan', 'yaklasik', 'civari', 'civarinda', 'kadar', 'falan', 'filan', 'gibi', 'daha',
  'bir', 'var', 'vardi',
  'cozdum', 'cozduk', 'yaptim', 'yaptik', 'baktim', 'baktik', 'bitirdim', 'bitirdik',
  'hallettim', 'halletim', 'hallettik', 'cikti', 'geldi', 'oldu', 'olmus', 'kaldi',
  'biraktim', 'biraktik', 'gectim', 'gectik', 'isaretledim', 'ettim', 'etti', 'okudum', 'ugrastim',
])

type SonucParcasi = {
  toplam?: number
  dogru?: number
  yanlis?: number
  bos?: number
  hepsiDogru: boolean
  ciplak: number[]
}

/**
 * Yalnız sayı ve sonuç sözcüklerinden oluşan mesajı okur ("5 yanlış", "40 soru
 * 3'ü yanlış", "hepsi doğru", "8 2"). Ders adı ya da tanınmayan bir sözcük varsa
 * `null`: o mesaj takip değil, çözücünün işi.
 */
function sonucParcala(sozcukler: readonly string[]): SonucParcasi | null {
  const s: SonucParcasi = { hepsiDogru: false, ciplak: [] }
  let anlamli = false
  for (let i = 0; i < sozcukler.length; i++) {
    const sozcuk = sozcukler[i]!
    const kisa = /^(\d+)([dyb])$/.exec(sozcuk)
    if (kisa) {
      const n = Number(kisa[1])
      if (kisa[2] === 'd') s.dogru = n
      else if (kisa[2] === 'y') s.yanlis = n
      else s.bos = n
      anlamli = true
      continue
    }
    const sayi = /^(\d+)(?:'?[a-z]{0,6})?$/.exec(sozcuk)
    if (sayi) {
      const n = Number(sayi[1])
      let j = i + 1
      while (j < sozcukler.length && /^(?:tane(?:si(?:n[iu]|nd[ae])?)?|s?[iu](?:n[iu]|nd[ae])?|ise)$/.test(sozcukler[j]!)) {
        j++
      }
      const sonraki = sozcukler[j] ?? ''
      if (/^soru/.test(sonraki)) s.toplam = n
      else if (/^(?:dogru|d)$|^dogru/.test(sonraki)) s.dogru = n
      else if (/^(?:yanlis|y)$|^yanlis/.test(sonraki)) s.yanlis = n
      else if (/^(?:bos|b)$|^bos/.test(sonraki)) s.bos = n
      else if (/^(?:net|test|saat|dakika|dk|sayfa|sinif)\w*$/.test(sonraki)) return null
      else {
        s.ciplak.push(n)
        j = i
      }
      i = j
      anlamli = true
      continue
    }
    if (sozcuk === 'hepsi' && /^dogru/.test(sozcukler[i + 1] ?? '')) {
      s.hepsiDogru = true
      anlamli = true
      i++
      continue
    }
    if (/^(?:yanlis|bos)\w*$/.test(sozcuk) && (sozcukler[i + 1] === 'yok' || sozcukler[i + 1] === 'yoktu')) {
      if (sozcuk.startsWith('yanlis')) s.yanlis = 0
      else s.bos = 0
      anlamli = true
      i++
      continue
    }
    if (SONUC_ATLANAN.has(sozcuk)) continue
    return null
  }
  return anlamli ? s : null
}

/** Soru kipi kuralları (sesli-giris.md): yalnız yanlış → doğru = toplam − yanlış − boş; yalnız doğru → yanlış 0. */
function soruSonucu(toplam: number, s: SonucParcasi): { dogru: number; yanlis: number } | null {
  const bos = s.bos ?? 0
  if (s.hepsiDogru) return s.dogru === undefined && s.yanlis === undefined ? { dogru: toplam, yanlis: 0 } : null
  const { dogru, yanlis } = s
  if (dogru !== undefined && yanlis !== undefined) return dogru + yanlis + bos <= toplam ? { dogru, yanlis } : null
  if (yanlis !== undefined) return yanlis + bos <= toplam ? { dogru: toplam - yanlis - bos, yanlis } : null
  if (dogru !== undefined) {
    if (dogru + bos > toplam) return null
    return { dogru, yanlis: s.bos !== undefined ? toplam - dogru - bos : 0 }
  }
  return { dogru: 0, yanlis: 0 }
}

/** Deneme kipi kuralı: yalnız doğru → yanlış 0, yalnız yanlış → doğru 0, iki çıplak sayı = doğru yanlış. */
function denemeSonucu(s: SonucParcasi): { dogru: number; yanlis: number } | null {
  if (s.toplam !== undefined || s.hepsiDogru) return null
  if (s.ciplak.length === 2 && s.dogru === undefined && s.yanlis === undefined) return { dogru: s.ciplak[0]!, yanlis: s.ciplak[1]! }
  if (s.ciplak.length > 0) return null
  if (s.dogru === undefined && s.yanlis === undefined) return null
  return { dogru: s.dogru ?? 0, yanlis: s.yanlis ?? 0 }
}

/** Deneme kipinde ders adını seçili şablonun tek dersine bağlar; birden çok aday varsa belirsizdir. */
function sablonDersi(ad: SesliAd, sablon: Sablon | undefined): Sablon['dersler'][number] | null {
  if (!sablon) return null
  const adaylar = sablon.dersler.filter((d) => ad.dersKimlikleri.includes(d.id))
  return adaylar.length === 1 ? adaylar[0]! : null
}

/** Türkçe ayrılma (-den) ya da bulunma (-de) ekini kesme işaretiyle ekler: Kimya'dan, Fizik'te, Din Kültürü'nde. */
function adaEkle(ad: string, ek: 'den' | 'de'): string {
  const kucuk = ad.toLocaleLowerCase('tr-TR')
  const sonUnlu = kucuk.match(/[aeıioöuü]/g)?.at(-1) ?? 'e'
  const sonHarf = kucuk.at(-1) ?? ''
  // "Sosyal" ince l'li alıntıdır, ek ince ünlü alır: Sosyal'de, Sosyal'den.
  const unlu = 'aıou'.includes(sonUnlu) && !/sosyal$/.test(kucuk) ? 'a' : 'e'
  const unluyleBiter = 'aeıioöuü'.includes(sonHarf)
  // Tamlama (Din Kültürü) iyelik "n"si alır; tek sözcük ünlüyle bitse de almaz (Kimya'da).
  const n = unluyleBiter && /\s/.test(ad) ? 'n' : ''
  const d = !n && 'çfhkpsşt'.includes(sonHarf) ? 't' : 'd'
  return `${ad}'${n}${d}${unlu}${ek === 'den' ? 'n' : ''}`
}

/** Rabi'nin ders için kullanacağı görünen ad: denemede şablondaki ad, soruda kanonik ad. */
function gorunenAd(ad: SesliAd, kip: SesliKip | undefined, sablon: Sablon | undefined): string {
  if (kip === 'deneme') {
    const ders = sablonDersi(ad, sablon)
    if (ders) return ders.ad
  }
  return ad.soruDersi ?? ad.ad
}

const DUZELTME_SAYI = /^(?:yok |hayir )?(\d+)(?: soru| tane| dogru| yanlis)? degil(?: de)? (\d+)(?: soru| tane| dogru| yanlis)?$/

/** Kayıttaki bir sayının alanı. */
type SayiAlani = 'toplam' | 'dogru' | 'yanlis'

// --- Sayı düzeltmesi ("45 olacak", "pardon 5 yanlış", "28 doğruydu aslında", "yanlışlar 6'ydı") ---
//
// Tek sayı + düzeltme işareti son kaydın bir alanını değiştirir. İşaret şarttır:
// işaretsiz "3 yanlış" ikinci sonuç mu düzeltme mi belirsizdir (bağlanmaz).
// Alan sözü yoksa son kayıtta en son söylenen alan düzeltilir; o da bilinmiyorsa
// ya da yeni sayı kayda sığmıyorsa bağlanmaz, Rabi sorar.

/** İki sözcüklü düzeltme işaretleri; "yanlış söyledim"deki "yanlış" alan sözü değildir. */
const DUZELTME_IKILISI =
  /\b(?:yanlis (?:soyledim|dedim|yazdim|yazmisim|yazmissin|yazdin|girdim|girmisim)|ozur dilerim|kusura bakma)\b/g
const DUZELTME_ISARETI = new Set([
  'yok', 'hayir', 'pardon', 'aslinda', 'aslen', 'olacak', 'olacakti', 'olsun', 'olmali', 'olmaliydi',
  'yap', 'yaz', 'duzelt', 'degistir', 'dogrusu',
])
const DUZELTME_DOLGUSU = new Set([...DOLGU, 'o', 'ki', 'sayisi', 'sayisini', 'sayim'])
/** Sayı ve ekleri: "45", "45'ti", "6'ydı", "5'i". */
const DUZELTME_SAYISI = /^(\d+)('?[a-z]{0,4})$/
const GECMIS_EKI = /^'?y?[dt][iu]$/
const IYELIK_EKI = /^'?s?[iu]$/
/** Alan sözü ve isteğe bağlı geçmiş eki: "yanlış", "yanlışlar", "doğruydu", "yanlıştı", "sorular". */
const ALAN_SOZCUGU = /^(dogru|yanlis|soru|tane|toplam)(?:lar)?(?:[iu]m|m|[iu]|s[iu])?(y?[dt][iu])?$/

function sayiDuzeltmesi(metin: string): { sayi: number; alan?: SayiAlani } | null {
  let isaret = false
  const sade = sohbetSade(sayilariRakamaCevir(metin)).replace(DUZELTME_IKILISI, () => {
    isaret = true
    return ' '
  })
  let sayi: number | undefined
  let alan: SayiAlani | undefined
  for (const s of sade.split(' ')) {
    if (!s) continue
    if (DUZELTME_ISARETI.has(s)) {
      isaret = true
      continue
    }
    if (DUZELTME_DOLGUSU.has(s)) continue
    const sayiEs = DUZELTME_SAYISI.exec(s)
    if (sayiEs) {
      const ek = sayiEs[2]!
      if (sayi !== undefined || (ek && !GECMIS_EKI.test(ek) && !IYELIK_EKI.test(ek))) return null
      if (ek && GECMIS_EKI.test(ek)) isaret = true
      sayi = Number(sayiEs[1])
      continue
    }
    const alanEs = ALAN_SOZCUGU.exec(s)
    if (!alanEs) return null
    const yeniAlan: SayiAlani = alanEs[1] === 'dogru' ? 'dogru' : alanEs[1] === 'yanlis' ? 'yanlis' : 'toplam'
    if (alan !== undefined && alan !== yeniAlan) return null
    alan = yeniAlan
    if (alanEs[2]) isaret = true
  }
  return isaret && sayi !== undefined ? { sayi, alan } : null
}

/** Son kayıtta en son söylenen alan ("biyoloji 35 soru 25 doğru" → doğru, "matematik 40" → toplam). */
function sonAlanBul(sozcukler: readonly string[], kip: SesliKip | undefined): SayiAlani | undefined {
  let son: SayiAlani | 'bos' | undefined
  let ciplak = 0
  for (const s of sozcukler) {
    const kisa = /^\d+([dyb])$/.exec(s)
    if (kisa) son = kisa[1] === 'd' ? 'dogru' : kisa[1] === 'y' ? 'yanlis' : 'bos'
    else if (/^(?:soru|tane|toplam)/.test(s)) son = 'toplam'
    else if (/^dogru/.test(s)) son = 'dogru'
    else if (/^yanlis/.test(s)) son = 'yanlis'
    else if (/^bos/.test(s)) son = 'bos'
    else if (/^\d/.test(s)) ciplak++
  }
  // Boş kayda girmez; ondan sonraki tek sayının neyi düzelttiği bilinmez.
  if (son === 'bos') return undefined
  if (son) return son
  // Etiketsiz: denemede iki çıplak sayı doğru-yanlıştır (son söylenen yanlış), soruda tek sayı toplamdır.
  if (kip === 'deneme') return ciplak >= 2 ? 'yanlis' : undefined
  return ciplak === 1 ? 'toplam' : undefined
}

/** Soru kaydının bir alanını değiştirir; kayda sığmıyorsa `null`. */
function soruKaydiniDuzelt(eski: SesliSoru, alan: SayiAlani, yeni: number): SesliSoru | null {
  if (alan === 'toplam') {
    if (yeni <= 0) return null
    const sigar = eski.dogru + eski.yanlis <= yeni
    return { ...eski, toplam: yeni, dogru: sigar ? eski.dogru : 0, yanlis: sigar ? eski.yanlis : 0 }
  }
  if (alan === 'dogru') {
    if (yeni < 0 || yeni + eski.yanlis > eski.toplam) return null
    return { ...eski, dogru: yeni }
  }
  if (yeni < 0 || yeni > eski.toplam) return null
  // Boş bırakılmamışsa (ya da hiç sonuç yoksa) toplam sabit kalır, doğru yeniden hesaplanır
  // (soru kipi kuralı: yalnız yanlış söylenince kalanı doğrudur).
  if (eski.dogru + eski.yanlis === eski.toplam || (eski.dogru === 0 && eski.yanlis === 0)) {
    return { ...eski, dogru: eski.toplam - yeni, yanlis: yeni }
  }
  if (eski.dogru + yeni > eski.toplam) return null
  return { ...eski, yanlis: yeni }
}

type DenemeDersSonucu = { dersId: string; dogru: number; yanlis: number }

/** Deneme kaydının doğru ya da yanlışını değiştirir; dersin soru sayısını aşarsa `null`. */
function denemeKaydiniDuzelt(eski: DenemeDersSonucu, alan: SayiAlani, yeni: number, soruSayisi: number): DenemeDersSonucu | null {
  if (alan === 'toplam' || yeni < 0) return null
  const kayit = alan === 'dogru' ? { ...eski, dogru: yeni } : { ...eski, yanlis: yeni }
  return kayit.dogru + kayit.yanlis > soruSayisi ? null : kayit
}

// --- Ders düzeltmesi ("o fizik değil kimyaydı", "matematiği türkçe yap", "kimya yazmışsın biyoloji olacak") ---

const DERS_DUZELTME_ISARETI = new Set([
  'degil', 'yap', 'yapar', 'yapalim', 'yapsana', 'olacak', 'olacakti', 'olsun', 'olmali', 'olmaliydi',
  'yazmissin', 'yazdin', 'yazilmis', 'yazmisim', 'yazdim', 'dedim', 'demisim', 'soyledim',
  'cevir', 'degistir', 'duzelt', 'yerine',
])
const DERS_DUZELTME_DOLGUSU = new Set(['yok', 'hayir', 'o', 'su', 'misin', 'ile', 'diye', 'yanlis'])

/**
 * Yalnız iki ders adı ve düzeltme işaretinden oluşan söz. "değil" önceki adı
 * eski yapar ("fizik değil kimya", "kimyaydı fizik değil"); "değil" yoksa ilk ad
 * eskidir ("matematiği türkçe yap", "kimya yazmışsın biyoloji olacak").
 */
function dersDuzeltmesi(sozcukler: readonly string[]): { eski: SesliAd; yeni: SesliAd } | null {
  let isaret = false
  let degilKonumu = -1
  const kalan: string[] = []
  for (const s of sozcukler) {
    if (DERS_DUZELTME_ISARETI.has(s)) {
      isaret = true
      if (s === 'degil' && degilKonumu === -1) degilKonumu = kalan.length
      continue
    }
    if (!DERS_DUZELTME_DOLGUSU.has(s)) kalan.push(s)
  }
  if (!isaret || kalan.length === 0) return null
  if (degilKonumu !== -1) {
    const once = adlariAyir(kalan.slice(0, degilKonumu), false)
    const sonra = adlariAyir(kalan.slice(degilKonumu), false)
    if (once?.length === 1 && sonra?.length === 1) return { eski: once[0]!, yeni: sonra[0]! }
    if (once?.length === 2 && sonra?.length === 0) return { eski: once[1]!, yeni: once[0]! }
    return null
  }
  const adlar = adlariAyir(kalan, false)
  return adlar?.length === 2 ? { eski: adlar[0]!, yeni: adlar[1]! } : null
}

// --- Yarım cümle (dikte bölünmesi ve grup adı) ---

/** Takip mesajı sayı ya da sonuç sözüyle başlıyorsa yarım kalan önceki cümlenin devamı olabilir. */
const DEVAM_BASI = /^(?:\d|dogru|yanlis|bos|soru|tane|hepsi)/
/** Etiketsiz kalan son sayı ("matematik kırk soru beşi", "yirmi beş doğru altı"). */
const ASKIDA_SAYI = /^\d+(?:'?[a-z]{0,3})?$/

/** Deneme kipinde veri ve ders adı olmadan söylenen tür/deneme sözünü onaylar ("tyt'ye girdim"). */
function denemeTurOnayi(
  metin: string,
  sablonlar: readonly Sablon[],
  sablonId: string | undefined,
): string | null {
  const sade = sohbetSade(metin)
  if (!sade || /\d/.test(sade)) return null
  if (!/\b(?:tyt|ayt|ydt|deneme\w*|seviye\s+tespit\w*|okul\s+deneme\w*)\b/.test(sade)) return null
  if (metindekiIlkDers(sade)) return null
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  if (!sablon) return null
  const istenenTur = /\btyt\b/.test(sade)
    ? 'tyt'
    : /\bayt\b/.test(sade)
      ? 'ayt'
      : /\bydt\b/.test(sade)
        ? 'ydt'
        : /\b(?:seviye|okul)\b/.test(sade)
          ? 'okul'
          : null
  if (istenenTur === null || istenenTur === sablon.tur) {
    return denemeTuruSecildi(sablon.ad)
  }
  return `Şu an ${sablon.ad} seçili. Ders ders doğru ve yanlışlarını anlat ya da yukarıdan türü değiştir.`
}

/**
 * Veri çıkmayan kısa mesajda eksik olanı soran yönlendirici cevap. "Anlayamadım"
 * yerine öğrenciye ne söylemesi gerektiğini gösterir; bulunamazsa `null`.
 */
function eksikBilgiSorusu(
  metin: string,
  kip: SesliKip | undefined,
  sablonlar: readonly Sablon[],
  sablonId: string | undefined,
): string | null {
  const sozcukler = takipSozcukleri(metin)
  if (sozcukler.length === 0) return null
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  const sade = sozcukler.join(' ')
  const deneme = kip === 'deneme'

  // Süre ve test adedi soru sayısı değildir (sesli-giris.md); kayıt için gereken soru sayısını sor.
  if (!deneme && /\b\d+ (?:saat|dakika|dk)\b/.test(sade)) {
    return 'Emeğine sağlık! Süreyi değil soru sayısını not alıyorum; hangi dersten kaç soru çözdün?'
  }
  if (!deneme && /\b\d+ (?:tane )?test\b/.test(sade)) {
    return 'Test sayısını değil soru sayısını not alıyorum. Toplam kaç soruydu, hangi dersten?'
  }

  const ders = sayisizDers(sozcukler)
  if (ders) {
    const ad = gorunenAd(ders, kip, sablon)
    return deneme ? `${adaEkle(ad, 'de')} kaç doğru, kaç yanlış yaptın?` : `${adaEkle(ad, 'den')} kaç soru çözdün?`
  }
  // Denemede yalın "Fen" / "Sosyal" toplu sonuçtur (şablonda en az iki üyesi varsa): sonucu sorulur.
  const grup = deneme ? yalnizGrup(sozcukler) : null
  if (grup && sablon && sablon.dersler.filter((d) => dersinGrubu(d.id) === grup).length >= 2) {
    return `${adaEkle(TOPLU_GRUP_ADI[grup], 'de')} kaç doğru, kaç yanlış yaptın?`
  }

  // Ders + tek çıplak sayı denemede doğru mu net mi belirsizdir.
  if (deneme && sozcukler.length >= 2) {
    const sonSayi = /^\d+$/.test(sozcukler.at(-1)!) ? sozcukler.at(-1)! : null
    const dersParcasi = sonSayi ? yalnizDers(sozcukler.slice(0, -1)) : null
    if (sonSayi && dersParcasi) {
      const ad = gorunenAd(dersParcasi, kip, sablon)
      return `${ad} ${sonSayi} doğru mu? Doğruyla yanlışı birlikte söyler misin, mesela “${ad} ${sonSayi} doğru 5 yanlış”.`
    }
  }

  const sayiDuzeltme = DUZELTME_SAYI.exec(sade)
  if (sayiDuzeltme) {
    return deneme
      ? `Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik ${sayiDuzeltme[2]} doğru 5 yanlış”.`
      : `Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik ${sayiDuzeltme[2]}”.`
  }
  const dersDuzeltme = dersDuzeltmesi(sozcukler)
  if (dersDuzeltme) {
    const ad = gorunenAd(dersDuzeltme.yeni, kip, sablon)
    return deneme ? `${adaEkle(ad, 'de')} kaç doğru, kaç yanlış yaptın?` : `${adaEkle(ad, 'den')} kaç soru çözdün?`
  }

  const sonuc = sonucParcala(sozcukler)
  if (sonuc) {
    if (!deneme && sonuc.ciplak.length === 1 && sonuc.dogru === undefined && sonuc.yanlis === undefined && !sonuc.hepsiDogru) {
      return `${sonuc.ciplak[0]} soru hangi dersten?`
    }
    if (!deneme && sonuc.toplam !== undefined && sonuc.dogru === undefined && sonuc.yanlis === undefined) {
      return `${sonuc.toplam} soru hangi dersten?`
    }
    return deneme
      ? 'Hangi dersin sonucu bu? Dersiyle söyler misin, mesela “matematik 30 doğru 5 yanlış”.'
      : 'Hangi derste? Dersiyle söyler misin, mesela “matematik 40 soru 5 yanlış”.'
  }
  // Bağlanamayan tek sayılık düzeltme ("45 olacak"): neyin düzeltileceği bilinmiyor, sorulur.
  const duzeltme = sayiDuzeltmesi(metin)
  if (duzeltme) {
    return deneme
      ? `Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik ${duzeltme.sayi} doğru 5 yanlış”.`
      : `Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik ${duzeltme.sayi}”.`
  }
  return null
}

/** Mesajın tamamı tek grup adı mı ("fen", "Fen.", "sosyalden")? */
function yalnizGrup(sozcukler: readonly string[]): TopluGrup | null {
  if (sozcukler.length === 0 || sozcukler.length > 2) return null
  const adlar = adlariAyir(sozcukler, true)
  return adlar?.length === 1 ? adlar[0]!.grup : null
}

/**
 * Önceki mesajlardan kalan, bir sonraki kısa mesajın bağlanabileceği tek bilgi.
 * - `ders`: yalnız ders adı söylendi, Rabi sayısını sordu. `askida`: (deneme)
 *   ders + tek sayı söylendi, Rabi "N doğru mu?" diye sordu.
 * - `sayi`: (soru kipi) yalnız sayı söylendi, Rabi dersini sordu.
 * - `sonuc`: (deneme kipi) dersi söylenmemiş doğru/yanlış.
 * - `kayit`: son mesaj tam olarak tek derse kayıt yazdı; `sonAlan` en son
 *   söylenen alandır (alan sözsüz "pardon 45" ona uygulanır).
 * - `yarim`: veri çıkmayan yarım cümle (etiketsiz sayıyla biten dikte ya da
 *   yalın grup adı); sonraki mesajla birleşince tam çözülürse kaydedilir.
 * Soru kipinde `ders` kanonik ders adı, deneme kipinde şablondaki ders kimliğidir.
 */
export type SohbetBaglami =
  | { tur: 'ders'; ders: string; askida?: number }
  | { tur: 'sayi'; sayi: number }
  | { tur: 'sonuc'; dogru: number; yanlis: number }
  | { tur: 'kayit'; ders: string; sonAlan?: SayiAlani }
  | { tur: 'yarim'; metin: string; kismi?: SesliSoru }
  | null

type TakipGirdisi = {
  metin: string
  cozum: SesliCozum
  birikim: SohbetBirikimi
  baglam: SohbetBaglami
  kip: SesliKip | undefined
  sablonlar: readonly Sablon[]
}

/** Ders adını kipe göre bağlamda tutulan kimliğe çevirir. */
function baglamDersi(ad: SesliAd, kip: SesliKip | undefined, sablon: Sablon | undefined): string | null {
  if (kip === 'deneme') return sablonDersi(ad, sablon)?.id ?? null
  return ad.soruDersi
}

function veriVar(cozum: SesliCozum): boolean {
  return cozum.sorular.length > 0 || (cozum.deneme?.dersler.length ?? 0) > 0 || (cozum.deneme?.toplu?.length ?? 0) > 0 || cozum.deneme?.toplamNet != null
}

function soruCozumu(cozum: SesliCozum, soru: SesliSoru): SesliCozum {
  return { ...cozum, sorular: [soru], anlasilmayan: [] }
}

function denemeCozumu(cozum: SesliCozum, sablonId: string, ders: { dersId: string; dogru: number; yanlis: number }): SesliCozum {
  return {
    ...cozum,
    sorular: [],
    deneme: { sablonId, dersler: [ders], toplu: [], toplamNet: null },
    anlasilmayan: [],
  }
}

/** Birikimde bir soru kaydını yerine koyar (toplamaz). */
function soruyuDegistir(birikim: SohbetBirikimi, eskiDers: string, yeni: SesliSoru): SohbetBirikimi {
  return {
    sorular: birikim.sorular.map((s) => (s.ders === eskiDers ? { ...yeni } : { ...s })),
    deneme: birikim.deneme,
  }
}

/** Birikimde bir deneme dersini yerine koyar ya da başka derse taşır. */
function denemeDersiniDegistir(birikim: SohbetBirikimi, eskiId: string, yeni: { dersId: string; dogru: number; yanlis: number }): SohbetBirikimi {
  if (!birikim.deneme) return birikim
  return {
    sorular: birikim.sorular.map((s) => ({ ...s })),
    deneme: { ...birikim.deneme, dersler: birikim.deneme.dersler.map((d) => (d.dersId === eskiId ? { ...yeni } : { ...d })) },
  }
}


/** Askıdaki sayıyı onaylayan kısa cevaplar ("evet", "aynen doğru"). */
const ASKIDA_ONAY = new Set(['evet', 'evt', 'aynen', 'he', 'hee', 'tabi', 'tabii', 'dogru'])

/**
 * Rabi "Türkçe 32 doğru mu?" diye sorduktan sonra gelen cevap: onay → 32 doğru,
 * baştaki çıplak "doğru" sayıyı etiketler ("doğru 4 yanlış" → 32/4), yalnız yanlış
 * söylenirse sorulan sayı doğrudur ("dört yanlış" → 32/4). Başka biçim `null`.
 */
function askidaSonucu(askida: number, sozcukler: readonly string[]): { dogru: number; yanlis: number } | null {
  let i = 0
  while (i < sozcukler.length && ASKIDA_ONAY.has(sozcukler[i]!) && sozcukler[i] !== 'dogru') i++
  const kalan = sozcukler.slice(i)
  if (kalan.length === 0) return i > 0 ? { dogru: askida, yanlis: 0 } : null
  if (kalan[0] === 'dogru') {
    const sonuc = sonucParcala([String(askida), ...kalan])
    return sonuc ? denemeSonucu(sonuc) : null
  }
  if (i > 0) return null
  const sonuc = sonucParcala(kalan)
  if (!sonuc || sonuc.yanlis === undefined || sonuc.dogru !== undefined || sonuc.ciplak.length > 0) return null
  if (sonuc.toplam !== undefined || sonuc.hepsiDogru) return null
  return { dogru: askida, yanlis: sonuc.yanlis }
}

/**
 * Önceki mesaja bağlanan kısa takip mesajını çözer. Bağlanamıyorsa `null`
 * döner ve mesaj olduğu gibi `birikimeEkle` ile işlenir. Dönen `cozum` Rabi'nin
 * cevabı içindir (yalnız bu mesajla değişen ders), `birikim` yeni birikimdir.
 */
export function takipMesajiniBagla(girdi: TakipGirdisi): { cozum: SesliCozum; birikim: SohbetBirikimi } | null {
  const { metin, cozum, birikim, baglam, kip, sablonlar } = girdi
  const deneme = kip === 'deneme'
  const sablonId = cozum.deneme?.sablonId ?? birikim.deneme?.sablonId
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  const sozcukler = takipSozcukleri(metin)
  const sade = sozcukler.join(' ')

  // "fiziği 25 yap": kayıtlı dersin sayısını değiştirir, eklemez.
  if (!deneme && cozum.sorular.length === 1 && cozum.anlasilmayan.length === 0 && /\b(?:yap|olsun|olacak|olacakti|duzelt)\w*$/.test(sade)) {
    const yeni = cozum.sorular[0]!
    const eski = birikim.sorular.find((s) => s.ders === yeni.ders)
    if (!eski) return null
    const sonucVar = yeni.dogru > 0 || yeni.yanlis > 0
    const eskiSigar = eski.dogru + eski.yanlis <= yeni.toplam
    const kayit: SesliSoru = sonucVar
      ? { ...yeni }
      : { ders: yeni.ders, toplam: yeni.toplam, dogru: eskiSigar ? eski.dogru : 0, yanlis: eskiSigar ? eski.yanlis : 0 }
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, yeni.ders, kayit) }
  }

  if (veriVar(cozum) || sozcukler.length === 0) return null

  // "o fizik değil kimyaydı", "matematiği türkçe yap": kayıtlı dersi başka derse taşır.
  const dersDuzeltme = DUZELTME_SAYI.test(sade) ? null : dersDuzeltmesi(sozcukler)
  if (dersDuzeltme) {
    const eskiDers = baglamDersi(dersDuzeltme.eski, kip, sablon)
    const yeniDers = baglamDersi(dersDuzeltme.yeni, kip, sablon)
    if (!eskiDers || !yeniDers || eskiDers === yeniDers) return null
    if (deneme) {
      const eski = birikim.deneme?.dersler.find((d) => d.dersId === eskiDers)
      const yeniDersBilgisi = sablon?.dersler.find((d) => d.id === yeniDers)
      if (!eski || !sablonId || !yeniDersBilgisi || birikim.deneme!.dersler.some((d) => d.dersId === yeniDers)) return null
      if (eski.dogru + eski.yanlis > yeniDersBilgisi.soruSayisi) return null
      const kayit = { ...eski, dersId: yeniDers }
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eskiDers, kayit) }
    }
    const eski = birikim.sorular.find((s) => s.ders === eskiDers)
    if (!eski || birikim.sorular.some((s) => s.ders === yeniDers)) return null
    const kayit = { ...eski, ders: yeniDers }
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eskiDers, kayit) }
  }

  // "yok 30 değil 35": son kayıttaki tek eşleşen sayıyı düzeltir.
  const sayiDuzeltme = DUZELTME_SAYI.exec(sade)
  if (sayiDuzeltme) {
    if (baglam?.tur !== 'kayit') return null
    const eskiSayi = Number(sayiDuzeltme[1])
    const yeniSayi = Number(sayiDuzeltme[2])
    if (deneme) {
      const eski = birikim.deneme?.dersler.find((d) => d.dersId === baglam.ders)
      const ders = sablon?.dersler.find((d) => d.id === baglam.ders)
      if (!eski || !ders || !sablonId) return null
      const dogruEsit = eski.dogru === eskiSayi
      const yanlisEsit = eski.yanlis === eskiSayi
      if (dogruEsit === yanlisEsit) return null
      const kayit = denemeKaydiniDuzelt(eski, dogruEsit ? 'dogru' : 'yanlis', yeniSayi, ders.soruSayisi)
      if (!kayit) return null
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eski.dersId, kayit) }
    }
    const eski = birikim.sorular.find((s) => s.ders === baglam.ders)
    if (!eski) return null
    const esitler = (['toplam', 'dogru', 'yanlis'] as const).filter((alan) => eski[alan] === eskiSayi)
    if (esitler.length !== 1) return null
    const kayit = soruKaydiniDuzelt(eski, esitler[0]!, yeniSayi)
    if (!kayit) return null
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit) }
  }

  // Yarım kalan cümlenin devamı ("matematik kırk soru beşi" → "yanlış", "Fen." → "11 doğru 6 yanlış"):
  // iki mesaj tek cümle olarak yeniden çözülür; yalnız tamamı anlaşılırsa kaydedilir.
  if (baglam?.tur === 'yarim') {
    if (!DEVAM_BASI.test(sozcukler[0]!)) return null
    const birlesik = sesliMetniCoz(`${baglam.metin} ${metin}`, {
      sablonlar: [...sablonlar],
      varsayilanSablonId: sablonId ?? sablonlar[0]?.id ?? '',
      kip,
    })
    if (!veriVar(birlesik) || birlesik.anlasilmayan.length > 0 || birlesik.fazlaSoru?.length || birlesik.yanlisYer) return null
    // İlk yarıdan kayda yalnız toplam girmişti ("matematik kırk soru beşi" → Matematik 40):
    // birleşik çözüm o kaydın yerini alır, toplam iki kez sayılmaz.
    const kismi = baglam.kismi
    if (kismi && birlesik.sorular.length === 1 && birlesik.sorular[0]!.ders === kismi.ders) {
      const yeni = birlesik.sorular[0]!
      const eski = birikim.sorular.find((s) => s.ders === kismi.ders)
      if (eski) {
        const kayit: SesliSoru = {
          ...eski,
          toplam: eski.toplam - kismi.toplam + yeni.toplam,
          dogru: eski.dogru - kismi.dogru + yeni.dogru,
          yanlis: eski.yanlis - kismi.yanlis + yeni.yanlis,
        }
        return { cozum: birlesik, birikim: soruyuDegistir(birikim, kismi.ders, kayit) }
      }
    }
    return { cozum: birlesik, birikim: birikimeEkle(birikim, birlesik) }
  }

  // Ders sorulmuştu, şimdi sayı/sonuç geldi ("matematik" → "40", "kimya" → "8 doğru 2 yanlış").
  if (baglam?.tur === 'ders') {
    if (deneme) {
      const ders = sablon?.dersler.find((d) => d.id === baglam.ders)
      if (!ders || !sablonId) return null
      let ds = baglam.askida !== undefined ? askidaSonucu(baglam.askida, sozcukler) : null
      if (!ds) {
        const sonuc = sonucParcala(sozcukler)
        if (!sonuc) return null
        // "hepsi doğru": sorulan dersin bütün soruları doğru (şablondaki soru sayısı).
        const yalnizHepsi =
          sonuc.hepsiDogru && sonuc.dogru === undefined && sonuc.yanlis === undefined && sonuc.ciplak.length === 0 && sonuc.toplam === undefined
        ds = yalnizHepsi ? { dogru: ders.soruSayisi, yanlis: 0 } : denemeSonucu(sonuc)
      }
      if (!ds || ds.dogru + ds.yanlis > ders.soruSayisi) return null
      const kayit = { dersId: ders.id, ...ds }
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: birikimeEkle(birikim, denemeCozumu(cozum, sablonId, kayit)) }
    }
    const sonuc = sonucParcala(sozcukler)
    if (!sonuc) return null
    if (sonuc.ciplak.length > 1 || (sonuc.ciplak.length === 1 && sonuc.toplam !== undefined)) return null
    const toplam = sonuc.toplam ?? sonuc.ciplak[0]
    if (toplam === undefined || toplam <= 0) return null
    const ds = soruSonucu(toplam, sonuc)
    if (!ds) return null
    const yeni = soruCozumu(cozum, { ders: baglam.ders, toplam, ...ds })
    return { cozum: yeni, birikim: birikimeEkle(birikim, yeni) }
  }

  // Sayı ya da sonuç söylenmişti, şimdi dersi geldi ("40" → "matematik").
  if (baglam?.tur === 'sayi' || baglam?.tur === 'sonuc') {
    const ad = sayisizDers(sozcukler)
    if (!ad) return null
    const ders = baglamDersi(ad, kip, sablon)
    if (!ders) return null
    if (baglam.tur === 'sayi' && !deneme) {
      const yeni = soruCozumu(cozum, { ders, toplam: baglam.sayi, dogru: 0, yanlis: 0 })
      return { cozum: yeni, birikim: birikimeEkle(birikim, yeni) }
    }
    if (baglam.tur === 'sonuc' && deneme && sablonId) {
      const bilgi = sablon?.dersler.find((d) => d.id === ders)
      if (!bilgi || baglam.dogru + baglam.yanlis > bilgi.soruSayisi) return null
      const yeni = denemeCozumu(cozum, sablonId, { dersId: ders, dogru: baglam.dogru, yanlis: baglam.yanlis })
      return { cozum: yeni, birikim: birikimeEkle(birikim, yeni) }
    }
    return null
  }

  if (baglam?.tur !== 'kayit') return null

  // Son kayıttaki derse sonradan sonuç ("matematik 40" → "5 yanlış"). Yalnız soru
  // kipinde ve ders henüz sonuçsuzken: sonuç zaten varsa bu bir düzeltme mi yeni
  // sonuç mu bilinemez. Denemede dersi söylenmemiş sonuç bir sonraki dersin de olabilir.
  if (!deneme) {
    const sonuc = sonucParcala(sozcukler)
    const eski = birikim.sorular.find((s) => s.ders === baglam.ders)
    if (sonuc && sonuc.toplam === undefined && sonuc.ciplak.length === 0 && eski && eski.dogru === 0 && eski.yanlis === 0) {
      const ds = soruSonucu(eski.toplam, sonuc)
      if (ds && (ds.dogru > 0 || ds.yanlis > 0)) {
        const kayit = { ...eski, ...ds }
        return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit) }
      }
    }
  }

  // "45 olacak", "pardon 5 yanlış", "28 doğruydu aslında": düzeltme işaretli tek sayı son kaydın
  // söylenen (yoksa en son söylenmiş) alanını değiştirir; kayda sığmazsa bağlanmaz.
  const duzeltme = sayiDuzeltmesi(metin)
  const alan = duzeltme?.alan ?? baglam.sonAlan
  if (!duzeltme || !alan) return null
  if (deneme) {
    const eski = birikim.deneme?.dersler.find((d) => d.dersId === baglam.ders)
    const ders = sablon?.dersler.find((d) => d.id === baglam.ders)
    if (!eski || !ders || !sablonId) return null
    const kayit = denemeKaydiniDuzelt(eski, alan, duzeltme.sayi, ders.soruSayisi)
    if (!kayit) return null
    return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eski.dersId, kayit) }
  }
  const eski = birikim.sorular.find((s) => s.ders === baglam.ders)
  const kayit = eski ? soruKaydiniDuzelt(eski, alan, duzeltme.sayi) : null
  if (!eski || !kayit) return null
  return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit) }
}

/** Bu mesajdan sonra bir sonraki mesajın bağlanabileceği bağlam. */
export function sonrakiBaglam(girdi: {
  onceki: SohbetBaglami
  metin: string
  cozum: SesliCozum
  kip: SesliKip | undefined
  sablonlar: readonly Sablon[]
}): SohbetBaglami {
  const { onceki, metin, cozum, kip, sablonlar } = girdi
  const deneme = kip === 'deneme'
  const sablonId = cozum.deneme?.sablonId
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  const sozcukler = takipSozcukleri(metin)
  if (veriVar(cozum)) {
    // "matematik kırk soru beşi": toplam kaydedildi, sonuç etiketsiz sayıyla yarım kaldı;
    // sonraki "yanlış" iki mesajı tek cümle yapar.
    if (
      !deneme &&
      cozum.sorular.length === 1 &&
      cozum.anlasilmayan.length === 1 &&
      ASKIDA_SAYI.test(sozcukler.at(-1) ?? '') &&
      metindekiAdlar(sozcukler.join(' ')).length > 0
    ) {
      return { tur: 'yarim', metin, kismi: cozum.sorular[0]! }
    }
    if (
      cozum.anlasilmayan.length === 1 &&
      !/\b(?:sil|kaldir|iptal|cikar|vazgec)\b/.test(sohbetSade(metin))
    ) {
      const eksikAd = yalnizDers(takipSozcukleri(cozum.anlasilmayan[0]!))
      const eksikDers = eksikAd ? baglamDersi(eksikAd, kip, sablon) : null
      if (eksikDers) return { tur: 'ders', ders: eksikDers }
    }
    const sonAlan = sonAlanBul(sozcukler, kip)
    if (deneme) {
      const dersler = cozum.deneme?.dersler ?? []
      return dersler.length === 1 && (cozum.deneme?.toplu?.length ?? 0) === 0 ? { tur: 'kayit', ders: dersler[0]!.dersId, sonAlan } : null
    }
    return cozum.sorular.length === 1 ? { tur: 'kayit', ders: cozum.sorular[0]!.ders, sonAlan } : null
  }
  const niyet = sohbetNiyeti(metin)
  // "geç": sorulan ders atlandı, sonraki sayı ona bağlanmaz.
  if (niyet === 'gec') return null
  if (niyet && YALNIZ_VERISIZ_NIYETLER.has(niyet)) return onceki
  const ad = sayisizDers(sozcukler)
  if (ad) {
    const ders = baglamDersi(ad, kip, sablon)
    return ders ? { tur: 'ders', ders } : null
  }
  // Denemede "türkçe 30" → "Türkçe 30 doğru mu?" sorusundan sonra gelecek cevabı derse bağla.
  if (deneme && sozcukler.length >= 2) {
    const sonSayi = /^\d+$/.test(sozcukler.at(-1)!) ? sozcukler.at(-1)! : null
    const dersParcasi = sonSayi ? yalnizDers(sozcukler.slice(0, -1)) : null
    if (sonSayi && dersParcasi) {
      const ders = baglamDersi(dersParcasi, kip, sablon)
      if (ders) return { tur: 'ders', ders, askida: Number(sonSayi) }
    }
  }
  // Yarım cümle: yalın grup adı ya da adı geçen ama etiketsiz sayıyla biten dikte.
  if (!niyet && (yalnizGrup(sozcukler) || (ASKIDA_SAYI.test(sozcukler.at(-1) ?? '') && metindekiAdlar(sozcukler.join(' ')).length > 0))) {
    return { tur: 'yarim', metin }
  }
  const sonuc = sozcukler.length > 0 ? sonucParcala(sozcukler) : null
  if (sonuc) {
    if (!deneme && sonuc.ciplak.length === 1 && sonuc.dogru === undefined && sonuc.yanlis === undefined && sonuc.toplam === undefined && !sonuc.hepsiDogru) {
      return { tur: 'sayi', sayi: sonuc.ciplak[0]! }
    }
    if (!deneme && sonuc.toplam !== undefined && sonuc.ciplak.length === 0 && sonuc.dogru === undefined && sonuc.yanlis === undefined) {
      return { tur: 'sayi', sayi: sonuc.toplam }
    }
    if (deneme) {
      const ds = denemeSonucu(sonuc)
      if (ds) return { tur: 'sonuc', ...ds }
    }
    return null
  }
  // Selam, teşekkür gibi sohbet sözleri bağlamı koparmaz.
  return niyet ? onceki : null
}
