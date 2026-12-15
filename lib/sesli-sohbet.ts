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
import { aileSoyleyisleri, cevapUret, OTURUM_HAFIZASI, oturumdaKacinarak, type CevapAilesi } from './sesli-cevap-havuzu'
import { net as netHesapla } from './hesap'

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

/**
 * Seçilen deneme türünü onaylar. Cümle havuzdan gelir (`lib/sesli-cevap-havuzu.ts`);
 * bileşen sıra vermezse seçim tür adına göre sabittir.
 */
export function denemeTuruSecildi(sablonAdi: string, sira = 0, gecmis?: readonly (readonly string[])[]): string {
  return oturumdaKacinarak(gecmis, () => cevapUret('denemeTuruSecildi', sira, sablonAdi, { sablon: sablonAdi }))
}

/**
 * Öğrenci yukarıdan deneme türünü değiştirdi; önceki türün sonuçları silindiyse bu
 * söylenir. Eskiden bileşende tek sabit cümleydi, artık havuzdan (oturum hafızasıyla).
 */
export function denemeTuruDegisti(sablonAdi: string, sifirlandi: boolean, sira = 0, gecmis?: readonly (readonly string[])[]): string {
  const aile: CevapAilesi = sifirlandi ? 'denemeTuruDegistiSifirlandi' : 'denemeTuruDegisti'
  return oturumdaKacinarak(gecmis, () => cevapUret(aile, sira, sablonAdi, { sablon: sablonAdi }))
}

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

/** Her niyetin cevap ailesi; cümleler `lib/sesli-cevap-havuzu.ts` içindedir. */
const SOHBET_AILESI: Record<SohbetNiyeti, CevapAilesi> = {
  selam: 'selam',
  orada: 'orada',
  hal: 'hal',
  tesekkur: 'tesekkur',
  veda: 'veda',
  cozmedim: 'cozmedim',
  moral: 'moral',
  yardim: 'yardim',
  onay: 'onay',
  bitti: 'bitti',
  plan: 'plan',
  bilmiyorum: 'bilmiyorum',
  gec: 'gec',
  bekle: 'bekle',
  kayit: 'kayit',
  net: 'net',
  // Rabi'ye istek ve sorular (12. tur): Rabi sohbetten kayıt silemez, birikimi göremez;
  // yapamadığını uydurmaz, işin yapıldığı yeri söyler.
  sil: 'sil',
  kapatma: 'kapatma',
  ozet: 'ozet',
  sitem: 'sitem',
  duzelt: 'duzelt',
  gecmis: 'gecmis',
  hedef: 'hedef',
  tur: 'tur',
  bos: 'bos',
  okut: 'okut',
  // Olumlu duygu ve "deneme mi soru mu" (18. tur): veri yanında söylenmez.
  sevinc: 'sevinc',
  kip: 'kip',
}

/** Deneme kipinde aynı niyetin denemeye uygun ailesi; olmayanlar genel aileyi kullanır. */
const DENEME_SOHBET_AILESI: Partial<Record<SohbetNiyeti, CevapAilesi>> = {
  yardim: 'denemeYardim',
  onay: 'denemeOnay',
  bitti: 'denemeBitti',
  plan: 'denemePlan',
  gec: 'denemeGec',
  kayit: 'denemeKayit',
  net: 'denemeNet',
  sil: 'denemeSil',
  kapatma: 'denemeKapatma',
  sitem: 'denemeSitem',
  duzelt: 'denemeDuzelt',
  gecmis: 'denemeGecmis',
  hedef: 'denemeHedef',
  tur: 'denemeTur',
  bos: 'denemeBos',
  okut: 'denemeOkut',
  sevinc: 'denemeSevinc',
  kip: 'denemeKip',
}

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
  /(?:\b(?:soylesem|desem|yazsam)\b(?: \w+){0,3} (?:olur|yeter|anlar|anliyor)\w*|ne yapabilirsin|nasil kullan|yardim|\bne (?:yaz(?!ik)\w*|soyle\w*|diy\w*|deyi\w*|demem\w*|demeli\w*|dicem)|\bnasil (?:yap(?:iyoruz|iyorum|ilir|iliyor|acagim|icam|alim)|calisiyor|yaz\w*|soyle\w*|anlat\w*)|^anlamadim\b|^ne oldu(?: ki)?$|ornek ver)/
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
/** Teşekkür sözünün tamamı (ekleriyle); "yok teşekkürler"den geriye "yok" kalsın diye. */
const TESEKKUR_SOZCUKLERI =
  /(?:\bcok )?(?:\bsag ?ol\w*|\bsaol\w*|\btesekkur\w*(?: ederim| ederiz)?|\beyvallah\b|\beyv\w*|\beyw\b|\btsk\w*|\bthx\b|\bthanks\b)/g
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
  /\b(?:sil|silebilir|silsene|siler|temizle|kaldir|iptal|sifirla)\w*|\bgeri al\w*|\bbastan (?:al|basla|basl)\w*|\b(?:listeden|karttan|ozetten|kayittan|kayitlardan) cikar\w*/
/**
 * "vazgeçtim" tek başına son söyleneni geri almak ister; vedayla ("vazgeçtim ben kaçtım")
 * ya da atlamayla ("vazgeçtim boşver") gelince silme isteği değildir.
 */
const VAZGEC = /\bvazgec\w*/
const VAZGEC_SILME_DEGIL = /\b(?:bos ?ver|gec|gecelim|pas|atla\w*)\b/
/**
 * "kaç soru yazdın", "az önce ne kaydettin", "hangi dersleri ekledin", "toplam kaç soru oldu",
 * "hangi dersler eksik kaldı"; "özetle", "hangi dersleri girdim bir sayar mısın", "neleri
 * kaydettiğini söyler misin" (18. tur). Tek başına "ne oldu" özet sorusu değildir: "oldu"
 * yalnız kaç/hangi/toplam ile sorulur.
 */
const OZET_SORUSU =
  /\b(?:kac|ne|neler\w*|hangi\w*)\b(?: \w+){0,4} (?:yazdin|kaydettin|kaydettigin\w*|ekledin|aldin|girdin|girdim|girmis\w*|eksik|gorun\w*|soylemedim)\b|\b(?:kac|hangi\w*|toplam)\b(?: \w+){0,4} (?:oldu|oldum)\b|\blistele\w*|\bozet(?:le\w*| cikar\w*| ver\w*| gec\w*)|\b(?:sayar|soyler|okur) m[iu]s[iu]n\b|\b(?:bir|bi) oku(?:r musun|sana)?\b/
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
  if (VAZGEC.test(sade) && !VEDA_SOZU.test(sade) && !VAZGEC_SILME_DEGIL.test(sade)) return 'sil'
  if (HEDEF_SORUSU.test(sade)) return 'hedef'
  if (GECMIS_SORUSU.test(sade)) return 'gecmis'
  if (SITEM_SOZU.test(sade)) return 'sitem'
  // "Kaç net oldu", "netim kaç oldu": net sorusudur, söylenen derslerden hesaplanır.
  if (OZET_SORUSU.test(sade) && !NET_SORUSU.test(sade)) return 'ozet'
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
  if (TESEKKUR_SOZU.test(sade)) {
    // "yok teşekkürler", "sağ ol tamam bu kadar", "teşekkürler görüşürüz": teşekkür kapanışı
    // ya da vedayı yutmaz (‘Kaydet’ hatırlatması kaçıyordu); cevap teşekkürle başlar (niyetCevabi).
    const kalan = sade.replace(TESEKKUR_SOZCUKLERI, ' ').replace(/\s+/g, ' ').trim()
    if (kalan && VEDA_SOZU.test(kalan)) return 'veda'
    if (kalan && BITTI_SOZU.test(kalan)) return 'bitti'
    return 'tesekkur'
  }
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

/**
 * Veri özetinin başındaki karşılamada olmayacak sözler: öğrenci zaten anlattı
 * ("Merhaba, dinliyorum. Matematik 40 soru." tuhaf), ilk balonda soru da sorulmaz.
 */
const VERIYLE_UYMAYAN_KARSILAMA = /\?|dinliyorum|kulağım sende|hazır|başla|bakalım|devam edebilirsin/i

type NiyetEki = {
  /** Bu mesaj işlendikten sonraki birikim; verilmezse birikime bağlı cevaplar seçilmez. */
  birikim?: SohbetBirikimi
  sablonlar?: readonly Sablon[]
  /** Cevap veri özetinin başına (karşılama) ya da sonuna (veda) geliyor. */
  veriyle?: boolean
}

function birikimDolu(birikim: SohbetBirikimi): boolean {
  const d = birikim.deneme
  return birikim.sorular.length > 0 || (d !== null && (d.dersler.length > 0 || (d.toplu?.length ?? 0) > 0 || d.toplamNet !== null))
}

/** Özetteki deneme derslerinin neti (doğru − yanlış / katsayı); sonuç yoksa `null`. */
function birikimNeti(birikim: SohbetBirikimi | undefined, sablonlar: readonly Sablon[] | undefined): number | null {
  const d = birikim?.deneme
  const sablon = d && sablonlar?.find((s) => s.id === d.sablonId)
  if (!d || !sablon || d.dersler.length + (d.toplu?.length ?? 0) === 0) return null
  let toplam = 0
  for (const s of [...d.dersler, ...(d.toplu ?? [])]) toplam += netHesapla(s.dogru, s.yanlis, sablon.yanlisKatsayi)
  return Math.round(toplam * 100) / 100
}

function niyetCevabi(niyet: SohbetNiyeti, mesajSirasi: number, metin?: string, kip?: SesliKip, ek: NiyetEki = {}): string {
  const tohum = metin ?? ''
  const uygun = ek.veriyle ? (s: string) => !VERIYLE_UYMAYAN_KARSILAMA.test(s) : undefined
  const baslangic = tohum.trim().toLocaleLowerCase('tr-TR')
  // "merhaba"/"selam" ile başlayan mesajın karşılığı aynı sözle başlar (sesli-giris.md).
  if (niyet === 'selam' && /^(?:merhaba)(?:\s|$)/.test(baslangic)) return cevapUret('selamMerhaba', mesajSirasi, tohum, {}, uygun)
  if (niyet === 'selam' && /^(?:selam)(?:\s|$)/.test(baslangic)) return cevapUret('selamSelam', mesajSirasi, tohum, {}, uygun)
  const sade = sohbetSade(tohum)
  const denemeSozu = /\bdeneme/.test(sade)
  let aile: CevapAilesi = (kip === 'deneme' ? DENEME_SOHBET_AILESI[niyet] : undefined) ?? SOHBET_AILESI[niyet]
  if (niyet === 'moral' && (kip === 'deneme' || denemeSozu)) aile = 'denemeMoral'
  if (niyet === 'cozmedim') {
    // "Test çözmedim konu çalıştım" boş gün değildir; teselli değil takdir ister.
    if (/\bkonu\w* (?:calis|cal|tekrar|ozet)\w*|\bkonu anlatim/.test(sade)) aile = 'konuCalistim'
    else if (denemeSozu) aile = 'denemeYok'
    else {
      // Denemede "kimya yapmadım", "tarih coğrafya yok": o testler boş geçer, sıradaki ders sorulur.
      const adlar = metindekiAdlar(sade)
      if (adlar.length > 0) {
        return cevapUret(kip === 'deneme' ? 'denemedeDersYapilmadi' : 'soruDersYapilmadi', mesajSirasi, tohum, {
          liste: adlariSirala(adlar),
        })
      }
    }
  }
  if (niyet === 'bekle' && /\bbuldum\b/.test(sade)) aile = 'bekleBuldum'
  // "Sesimi neden kesiyorsun": dinlemeyi telefon keser; kısa parça ya da yazı önerilir.
  if (niyet === 'sitem' && /\b(?:ses\w*|kes\w*|duy\w*|mikrofon\w*)\b/.test(sade)) aile = 'sitemSes'
  if (niyet === 'plan' && kip !== 'deneme' && denemeSozu) aile = 'denemePlaniSoruKipinde'
  // Birikimi bilen cevaplar: boş özette ‘Kaydet’ten söz edilmez, kaydedilmemiş sayı varken
  // vedada hatırlatılır, denemede net söylenen derslerden hesaplanır.
  const dolu = ek.birikim ? birikimDolu(ek.birikim) : undefined
  if (niyet === 'veda' && (ek.veriyle || dolu)) {
    const sorularVar = ek.birikim ? ek.birikim.sorular.length > 0 : kip !== 'deneme'
    aile = kip === 'deneme' || (kip === undefined && !sorularVar) ? 'denemeVedaVeriyle' : 'vedaVeriyle'
  }
  if (niyet === 'bitti' && dolu === false) aile = 'bittiBos'
  if (niyet === 'kayit' && dolu === false) aile = 'kayitBos'
  // "Ne yazdın?": özet boşsa kart yoktur (ondan söz edilmez); soru kipinde toplam söylenir
  // (kart ders ders gösterir, toplamı göstermez); denemede kart düzenlenmez, söz verilmez.
  if (niyet === 'ozet' && dolu === false) aile = 'kayitBos'
  else if (niyet === 'ozet' && ek.birikim && kip === 'soru' && ek.birikim.sorular.length > 0) {
    return cevapUret('ozetToplam', mesajSirasi, tohum, { toplam: ek.birikim.sorular.reduce((t, s) => t + s.toplam, 0) })
  } else if (niyet === 'ozet' && kip === 'deneme') aile = 'denemeOzet'
  if (niyet === 'net' && kip === 'deneme') {
    const net = birikimNeti(ek.birikim, ek.sablonlar)
    if (net !== null) return cevapUret('denemeNetHesap', mesajSirasi, tohum, { net: netMetni(net) })
  }
  // Özet boşken "asıl emek senin" denmez: ortada anlatılmış bir emek yok.
  const emeksiz = dolu === false ? (s: string) => !EMEK_OVGUSU.test(s) : undefined
  const cevap = cevapUret(aile, mesajSirasi, tohum, {}, aile === 'tesekkur' && emeksiz ? (s) => emeksiz(s) && (!uygun || uygun(s)) : uygun)
  // "Teşekkürler görüşürüz", "yok sağ ol": teşekküre de karşılık verilir.
  if ((niyet === 'veda' || niyet === 'bitti') && TESEKKUR_SOZU.test(sade)) return `${cevapUret('tesekkur', mesajSirasi, tohum, {}, emeksiz)} ${cevap}`
  return cevap
}

/** Emeği öven teşekkür karşılıkları; özet boşken seçilmez. */
const EMEK_OVGUSU = /emek|çalışmıyorsun/i

/** Bundan uzun anlaşılmayan parça tamamıyla anılmaz; ilk sözcükleri söylenir. */
const KISA_PARCA_SOZCUK = 4
const KISA_PARCA_HARF = 32

/**
 * Anlaşılmayan parçayı doğal bir cümleyle söyler. Kısa parça tırnaksız, olduğu gibi
 * anılır; uzun parçanın yalnız ilk sözcükleri söylenir. Öğrenci hangi parçanın
 * yazılmadığını yine görür.
 */
function anlasilmayanMetni(parca: string, sira: number, tohum: string): string {
  const temiz = parca.trim().replace(/[.,;:!?]+$/, '')
  const sozcukler = temiz.split(/\s+/)
  if (sozcukler.length <= KISA_PARCA_SOZCUK && temiz.length <= KISA_PARCA_HARF) {
    return cevapUret('anlasilmayanKisa', sira, tohum, { parca: temiz })
  }
  let bas = sozcukler.slice(0, 3).join(' ')
  if (Array.from(bas).length > KISA_PARCA_HARF) bas = Array.from(bas).slice(0, KISA_PARCA_HARF).join("").trimEnd()
  return cevapUret('anlasilmayanUzun', sira, tohum, { bas: `${bas}…` })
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

/**
 * Çözülen soru listesini tek veya çok ders kurallarına göre metne döker; veri başta, kapanış sözü havuzdan.
 * `duzeltme`: takip mesajı tek kaydı düzeltti; sonu "düzelttim" olur, "özete ekledim" denmez.
 */
function soruOzetiUret(sorular: readonly SesliSoru[], sira: number, tohum: string, duzeltme = false): string {
  if (sorular.length === 0) return ''

  if (sorular.length === 1) {
    const s = sorular[0]!
    if (s.dogru > 0 || s.yanlis > 0) {
      return cevapUret(duzeltme ? 'soruTekDersSonucluDuzeltme' : 'soruTekDersSonuclu', sira, tohum, {
        ders: s.ders,
        toplam: s.toplam,
        dogru: s.dogru,
        yanlis: s.yanlis,
      })
    }
    return cevapUret(duzeltme ? 'soruTekDersDuzeltme' : 'soruTekDers', sira, tohum, { ders: s.ders, toplam: s.toplam })
  }

  const ilkDersler = sorular.slice(0, 4)
  const dersMetinleri = ilkDersler.map((s) => `${s.ders} ${s.toplam}`).join(', ')
  const kalanDersSayisi = sorular.length - ilkDersler.length

  if (kalanDersSayisi > 0) {
    return cevapUret('soruCokDersFazla', sira, tohum, { dersler: dersMetinleri, kalan: kalanDersSayisi })
  }

  return cevapUret('soruCokDers', sira, tohum, { dersler: dersMetinleri })
}

/**
 * Deneme çözümünü ders doğru/yanlışları veya toplam nete göre özetler. `son`:
 * `duzeltme` → "düzelttim"; `yok` → kapanış sözü yok (ardından gelen
 * `topluVeAyriDers` zaten "ikisini de özete ekledim" der, iki kez söylenmesin).
 */
function denemeOzetiUret(
  deneme: SesliDeneme,
  sablonlar: readonly Sablon[],
  sira: number,
  tohum: string,
  kip?: SesliKip,
  son: 'ozet' | 'duzeltme' | 'yok' = 'ozet',
): string {
  const baslik = sablonBasligiBul(sablonlar, deneme.sablonId)

  if (deneme.dersler.length === 0 && (deneme.toplu?.length ?? 0) === 0) {
    if (deneme.toplamNet !== null) {
      const net = netMetni(deneme.toplamNet)
      return kip === 'deneme'
        ? cevapUret('denemeToplamNet', sira, tohum, { net })
        : cevapUret('denemeToplamNetBaslikli', sira, tohum, { baslik, net })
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
  if (son === 'yok') return kip === 'deneme' ? ozet : `${baslik}: ${ozet}`
  if (son === 'duzeltme') {
    return kip === 'deneme'
      ? cevapUret('denemeDersOzetiDuzeltme', sira, tohum, { ozet })
      : cevapUret('denemeDersOzetiBaslikliDuzeltme', sira, tohum, { baslik, ozet })
  }
  return kip === 'deneme'
    ? cevapUret('denemeDersOzeti', sira, tohum, { ozet })
    : cevapUret('denemeDersOzetiBaslikli', sira, tohum, { baslik, ozet })
}

function yanlisYerYonu(yanlisYer: SesliCozum['yanlisYer'], sira: number, tohum: string): string {
  if (yanlisYer === 'deneme') return cevapUret('yanlisYerDeneme', sira, tohum)
  if (yanlisYer === 'soru') return cevapUret('yanlisYerSoru', sira, tohum)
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

export type RabiCevabiSecenegi = {
  sablonlar: Sablon[]
  mesajSirasi: number
  hedefeKalan?: number | null
  metin?: string
  kip?: SesliKip
  /** Bu mesaj işlendikten sonraki birikim: boş özette ‘Kaydet’ denmez, tamamlanan denemede kalan ders sorulmaz. */
  birikim?: SohbetBirikimi
  /** Bu mesajdan önceki bağlam: bağlanamayan düzeltmede son kaydın dersi anılır. */
  baglam?: SohbetBaglami
  /** Rabi'nin bir önceki cevabının balonları: açılışı ve cümlesi bu cevapta tekrarlanmaz. */
  oncekiCevap?: readonly string[]
  /**
   * Rabi'nin bu oturumdaki son cevapları (eskiden yeniye): cümleleri yeniden seçilmez
   * (`oturumdaKacinarak`). `oncekiCevap` bunun son elemanı değilse sona eklenir.
   */
  gecmis?: readonly (readonly string[])[]
  /**
   * Bu mesajla özetteki soru toplamının net artışı (takip ve düzeltme dahil). Verilmezse
   * bu mesajda çözülen soru sayılır; günlük hedefin bu mesajla dolup dolmadığına bakılır.
   */
  eklenenSoru?: number
  /** Takip mesajı var olan kaydı düzeltti (yeni kayıt değil): tek balon, "düzelttim". */
  duzeltme?: boolean
}

/** Bir soru balonunda tek soru kalır: soru taşıyan son parçanın öncesindeki soru cümleleri atılır. */
function tekSoruylaBirlestir(parcalar: readonly string[]): string {
  const sirali = [...parcalar.filter((p) => !p.includes('?')), ...parcalar.filter((p) => p.includes('?'))]
  const sonSoru = sirali.length - 1
  return sirali
    .map((p, i) => (i < sonSoru && p.includes('?') ? (p.match(/[^.!?…]+(?:[.!?…]+|$)/g) ?? []).filter((c) => !c.includes('?')).join('').trim() : p))
    .filter(Boolean)
    .join(' ')
}

/** Seçili denemenin her dersi ya ayrı ya da toplu grubuyla söylendi mi? */
function denemeTamamMi(birikim: SohbetBirikimi | undefined, sablonlar: readonly Sablon[]): boolean {
  const d = birikim?.deneme
  const sablon = d ? sablonlar.find((s) => s.id === d.sablonId) : undefined
  if (!d || !sablon || sablon.dersler.length === 0) return false
  const gruplar = new Set((d.toplu ?? []).map((t) => t.grup))
  return sablon.dersler.every((sd) => {
    const grup = dersinGrubu(sd.id)
    return d.dersler.some((x) => x.dersId === sd.id) || (grup !== null && gruplar.has(grup))
  })
}

/** Bu mesaja Rabi'nin cevabı: 1–2 kısa balon döner. */
export function rabiCevabi(cozum: SesliCozum, secenek: RabiCevabiSecenegi): string[] {
  return oturumdaKacinarak(oturumGecmisi(secenek.gecmis, secenek.oncekiCevap), () => cevapBalonlari(cozum, secenek))
}

/** Oturum geçmişi + son cevap (geçmişin sonunda değilse), en çok `OTURUM_HAFIZASI` cevap. */
function oturumGecmisi(gecmis: readonly (readonly string[])[] | undefined, onceki: readonly string[] | undefined): readonly (readonly string[])[] {
  const liste = [...(gecmis ?? [])]
  const son = liste.at(-1)
  if (onceki?.length && !(son && son.length === onceki.length && son.every((b, i) => b === onceki[i]))) liste.push(onceki)
  return liste.slice(-OTURUM_HAFIZASI)
}

function cevapBalonlari(cozum: SesliCozum, secenek: RabiCevabiSecenegi): string[] {
  const sira = secenek.mesajSirasi
  const tohum = secenek.metin ?? ''
  const niyetEki: NiyetEki = { birikim: secenek.birikim, sablonlar: secenek.sablonlar }
  const tekKayit = cozum.sorular.length + (cozum.deneme?.dersler.length ?? 0) + (cozum.deneme?.toplu?.length ?? 0) === 1
  const duzeltme = secenek.duzeltme === true && tekKayit
  const topluVeAyri =
    cozum.deneme?.toplu?.some((toplu) => cozum.deneme!.dersler.some((ders) => dersinGrubu(ders.dersId) === toplu.grup)) ?? false
  const soruOzeti = soruOzetiUret(cozum.sorular, sira, tohum, duzeltme)
  const denemeOzeti = cozum.deneme
    ? denemeOzetiUret(cozum.deneme, secenek.sablonlar, sira, tohum, secenek.kip, duzeltme ? 'duzeltme' : topluVeAyri ? 'yok' : 'ozet')
    : ''
  const anlasilanVar = soruOzeti.length > 0 || denemeOzeti.length > 0
  const niyet = secenek.metin ? sohbetNiyeti(secenek.metin) : null
  // "Yarın denemeye gireceğim" bir plandır: sonuç anlatılmadığı için yanlış yere yönlendirme gereksiz.
  const plan = !anlasilanVar && niyet !== 'plan' && secenek.metin !== undefined && gelecekZamanMi(secenek.metin)
  const yanlisYer = cozum.yanlisYer ?? (!anlasilanVar ? kipDisiIstek(secenek.metin, secenek.kip) : undefined)
  const yonlendirme = plan || niyet === 'plan' ? '' : yanlisYerYonu(yanlisYer, sira, tohum)
  const denemedeYokUyarisi = cozum.denemedeYok?.length
    ? cevapUret('denemedeYok', sira, tohum, { liste: cozum.denemedeYok.join(', ') })
    : ''
  const fazlaSoruUyarisi = cozum.fazlaSoru?.length
    ? cevapUret('fazlaSoru', sira, tohum, {
        liste: cozum.fazlaSoru.map((ders) => `${ders.ad} en fazla ${ders.soruSayisi} soru`).join(', '),
      })
    : ''

  if (!anlasilanVar) {
    if (denemedeYokUyarisi || fazlaSoruUyarisi) return [[denemedeYokUyarisi, fazlaSoruUyarisi].filter(Boolean).join(' ')]
    // "Hedefime ne kadar kaldı": kalan sayı Soru Takibi'nden geliyorsa söylenir, yoksa uydurulmaz.
    const hedefKalani = niyet === 'hedef' && typeof secenek.hedefeKalan === 'number' ? secenek.hedefeKalan : null
    const niyetMetni =
      hedefKalani !== null
        ? hedefKalani > 0
          ? cevapUret('hedefKalan', sira, tohum, { kalan: hedefKalani })
          : cevapUret('hedefBitti', sira, tohum)
        : niyet ? niyetCevabi(niyet, secenek.mesajSirasi, secenek.metin, secenek.kip, niyetEki) : ''
    const planMetni = plan && !YALNIZ_VERISIZ_NIYETLER.has(niyet!) ? niyetCevabi('plan', secenek.mesajSirasi, secenek.metin, secenek.kip) : ''
    const eksik = secenek.metin
      ? eksikBilgiSorusu(secenek.metin, secenek.kip, secenek.sablonlar, cozum.deneme?.sablonId, sira, secenek.baglam)
      : null
    const turOnayi =
      !eksik && secenek.kip === 'deneme' && secenek.metin && cozum.anlasilmayan.length === 0 && !yonlendirme
        ? denemeTurOnayi(secenek.metin, secenek.sablonlar, cozum.deneme?.sablonId, sira)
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
        return [cevapUret('grupNetYerineDogruYanlis', sira, tohum, { grup })]
      }
      if (/(?:sosyal|fen)/i.test(anlasilmayan) && /(?:20|30|40|50|60|70|80|90)/.test(anlasilmayan) && /(?:deneme|tyt|ayt|ydt)/i.test(secenek.metin ?? '')) {
        const grup = /sosyal/i.test(anlasilmayan) ? 'Sosyal' : 'Fen'
        return [cevapUret('grupSoruSayisiniAsiyor', sira, tohum, { grup })]
      }
      // "fende neredeyse hepsi doğru": grup adı belli, eksik olan sayıdır; hangi ders diye sorulmaz (16. tur).
      if (/(?:sosyal|fen)/i.test(anlasilmayan) && !/(?:neredeyse|nerdeyse|hemen hemen|çoğu|cogu|birkaç|birkac|bayağı|bayagi|yarısı|yarisi)/i.test(anlasilmayan)) {
        return [cevapUret('grupHangiDers', sira, tohum, { grup: /(?:sosyal)/i.test(anlasilmayan) ? 'Sosyal' : 'Fen' })]
      }
      return [anlasilmayanMetni(anlasilmayan, sira, tohum)]
    }
    if (secenek.metin && takipSozcukleri(secenek.metin).some((sozcuk) => /\d/.test(sozcuk))) {
      return [cevapUret(secenek.kip === 'deneme' ? 'denemeKayitDisiSayi' : 'kayitDisiSayi', sira, tohum)]
    }
    // Örnek kipte geçerli olmalı: soru kipinde deneme örneği, denemede günlük soru örneği reddedilirdi.
    return [cevapUret(secenek.kip === 'deneme' ? 'denemeAnlasilmayanOrnek' : 'anlasilmayanOrnek', sira, tohum)]
  }

  // Veda veriyle birlikteyse ("fizik 15 çözdüm iyi geceler") veriden sonra gelir ve
  // "Başka var mı?" yerine geçer: önce vedalaşıp sonra sayı okumak, giden öğrenciye soru sormak tuhaftı.
  const veda = niyet === 'veda'
  const karsilama =
    niyet && !veda && !YALNIZ_VERISIZ_NIYETLER.has(niyet)
      ? niyetCevabi(niyet, secenek.mesajSirasi, secenek.metin, secenek.kip, { ...niyetEki, veriyle: true })
      : ''
  let ilkBalon = [karsilama, soruOzeti, denemeOzeti].filter(Boolean).join(' ')
  if (denemedeYokUyarisi) ilkBalon += ` ${denemedeYokUyarisi}`

  const buMesajdakiToplamSoru = secenek.eklenenSoru ?? cozum.sorular.reduce((toplam, s) => toplam + s.toplam, 0)
  if (
    typeof secenek.hedefeKalan === 'number' &&
    secenek.hedefeKalan > 0 &&
    buMesajdakiToplamSoru >= secenek.hedefeKalan
  ) {
    ilkBalon += ` ${cevapUret('hedefTamam', sira, tohum)}`
  }
  if (yonlendirme) ilkBalon += ` ${yonlendirme}`
  if (topluVeAyri) ilkBalon += ` ${cevapUret('topluVeAyriDers', sira, tohum)}`

  // Eksik ya da hatalı parçanın sorusu ikinci balondur ve kapanış sorusunun yerine geçer:
  // "Fen için kaç doğru?" ile "Başka ders var mı?" art arda iki soruydu.
  const takipSorulari: string[] = []
  if (fazlaSoruUyarisi) takipSorulari.push(fazlaSoruUyarisi)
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
      takipSorulari.push(cevapUret('grupNetYerineDogruYanlis', sira, tohum, { grup }))
    } else if (/(?:sosyal|fen)/i.test(anlasilmayan) && /(?:20|30|40|50|60|70|80|90)/.test(anlasilmayan)) {
      const grup = /sosyal/i.test(anlasilmayan) ? 'Sosyal' : 'Fen'
      takipSorulari.push(cevapUret('grupSoruSayisiniAsiyor', sira, tohum, { grup }))
    } else if (eksikAd && eksikDersKimlik) {
      const ad = gorunenAd(eksikAd, secenek.kip, sablon)
      takipSorulari.push(eksikDersCevabi(ad, secenek.kip === 'deneme', sira, tohum))
    } else {
      takipSorulari.push(anlasilmayanMetni(anlasilmayan, sira, tohum))
    }
  }
  if (takipSorulari.length > 0) return [ilkBalon, tekSoruylaBirlestir(takipSorulari)]

  // Düzeltmeye "Başka var mı?" eklenmez: öğrenci aynı kaydın üstünde, yeni ders anlatmıyor.
  if (duzeltme) return [ilkBalon]
  if (veda) return [ilkBalon, niyetCevabi('veda', secenek.mesajSirasi, secenek.metin, secenek.kip, { ...niyetEki, veriyle: true })]
  if (secenek.kip === 'deneme' && denemeTamamMi(secenek.birikim, secenek.sablonlar)) {
    return [ilkBalon, cevapUret('denemeTamamKapanis', sira, tohum)]
  }
  // Her veri mesajına ikinci balonda "Başka …?" sorulunca sohbet metronom gibi işliyordu:
  // bir önceki cevap zaten kapanış sorusuyla bittiyse bu kez sorulmaz.
  const sonBalon = oturumGecmisi(secenek.gecmis, secenek.oncekiCevap).at(-1)?.at(-1)
  const kapanisAilesi: CevapAilesi = secenek.kip === 'deneme' ? 'denemeKapanis' : 'kapanis'
  if (sonBalon && (aileSoyleyisleri('kapanis').includes(sonBalon) || aileSoyleyisleri('denemeKapanis').includes(sonBalon))) {
    return [ilkBalon]
  }
  return [ilkBalon, cevapUret(kapanisAilesi, sira, tohum)]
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

/** Rakamların okunuşu: ek, rakamın yazılışına değil okunuşuna uyar (Coğrafya-1'de, Tarih-3'te). */
const RAKAM_OKUNUSU = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']
const ONLUK_OKUNUSU = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']

/** Sayının okunuşunun son sözcüğü: ek yalnız ona bakar ("12" → "iki", "40" → "kırk", "100" → "yüz"). */
function sayiSonSozcugu(rakamlar: string): string {
  const birler = Number(rakamlar.at(-1))
  if (birler !== 0) return RAKAM_OKUNUSU[birler]!
  const onlar = Number(rakamlar.at(-2) ?? '0')
  if (onlar !== 0) return ONLUK_OKUNUSU[onlar]!
  if (rakamlar.length === 1 || /^0+$/.test(rakamlar)) return 'sıfır'
  return Number(rakamlar.at(-3) ?? '0') !== 0 ? 'yüz' : 'bin'
}

/** Türkçe ayrılma (-den) ya da bulunma (-de) ekini kesme işaretiyle ekler: Kimya'dan, Fizik'te, Din Kültürü'nde, Coğrafya-1'de. */
export function adaEkle(ad: string, ek: 'den' | 'de'): string {
  const rakamlar = /\d+$/.exec(ad)?.[0]
  // Rakamla biten adda ek rakamın okunuşuna göre gelir; önceki sözcüğe bakılırsa "Coğrafya-1'da" çıkıyordu.
  const kucuk = rakamlar ? sayiSonSozcugu(rakamlar) : ad.toLocaleLowerCase('tr-TR')
  const sonUnlu = kucuk.match(/[aeıioöuü]/g)?.at(-1) ?? 'e'
  const sonHarf = kucuk.at(-1) ?? ''
  // "Sosyal" ince l'li alıntıdır, ek ince ünlü alır: Sosyal'de, Sosyal'den.
  const unlu = 'aıou'.includes(sonUnlu) && !/sosyal$/.test(kucuk) ? 'a' : 'e'
  const unluyleBiter = 'aeıioöuü'.includes(sonHarf)
  // Tamlama (Din Kültürü) iyelik "n"si alır; tek sözcük ünlüyle bitse de almaz (Kimya'da). Sayı iyelik almaz.
  const n = !rakamlar && unluyleBiter && /\s/.test(ad) ? 'n' : ''
  const d = !n && 'çfhkpsşt'.includes(sonHarf) ? 't' : 'd'
  return `${ad}'${n}${d}${unlu}${ek === 'den' ? 'n' : ''}`
}

/** Yalnız ders (ya da grup) söylendi: denemede doğru/yanlış, soru kipinde soru sayısı sorulur. */
function eksikDersCevabi(ad: string, deneme: boolean, sira: number, tohum: string): string {
  return deneme
    ? cevapUret('dersDogruYanlis', sira, tohum, { dersDe: adaEkle(ad, 'de') })
    : cevapUret('dersSoruSayisi', sira, tohum, { dersDen: adaEkle(ad, 'den') })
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
  sira = 0,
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
    // Tohum mesaj metnidir: tür çipinin cümlesi (tohum = tür adı) burada birebir tekrarlanıyordu.
    return cevapUret('denemeTuruSecildi', sira, metin, { sablon: sablon.ad })
  }
  return cevapUret('denemeTuruFarkli', sira, metin, { sablon: sablon.ad })
}

/**
 * Örnek cümledeki yanlış sayısı: doğru + yanlış dersin soru sayısını aşmasın.
 * Sabit "5 yanlış" 7 soruluk Fizik'te "Fizik 6 doğru 5 yanlış" gibi olmayan bir
 * sonuç öneriyordu. Soru sayısı bilinmiyorsa küçük bir sayı yeter.
 */
function ornekYanlisSayisi(dogru: number, soruSayisi: number | undefined): number {
  if (soruSayisi === undefined) return 2
  return Math.max(0, Math.min(3, soruSayisi - dogru))
}

/** Soru kipindeki düzeltme örneğinin dersleri; hep "matematik" denince tek düze kalıyordu. */
const DUZELTME_ORNEK_DERSLERI = ['Türkçe', 'matematik', 'fizik', 'kimya', 'biyoloji', 'tarih', 'coğrafya', 'felsefe'] as const

/**
 * Hangi dersin düzeltileceği bilinmiyor; örnek ders mesajdan mesaja değişir. Denemede
 * örnek, seçili şablonda sayıyı alabilen bir derstir (yanlış sayısı dersi aşmaz);
 * şablon yoksa 40 soruluk matematik.
 */
function duzeltmeHangiDers(deneme: boolean, sira: number, metin: string, sayi: number, sablon?: Sablon): string {
  const kaydir = (adet: number) => (karmaSec(metin) + Math.max(0, sira)) % adet
  if (!deneme) {
    return cevapUret('duzeltmeHangiDersSoru', sira, metin, { sayi, ornekDers: DUZELTME_ORNEK_DERSLERI[kaydir(DUZELTME_ORNEK_DERSLERI.length)]! })
  }
  const adaylar = (sablon?.dersler ?? []).filter((d) => d.soruSayisi >= sayi)
  const ders = adaylar.length > 0 ? adaylar[kaydir(adaylar.length)]! : { ad: 'Matematik', soruSayisi: 40 }
  return cevapUret('duzeltmeHangiDersDeneme', sira, metin, { sayi, ornekDers: ders.ad, ornekYanlis: ornekYanlisSayisi(sayi, ders.soruSayisi) })
}

/** Örnek seçimi için küçük, kararlı karma (aynı mesaj aynı örneği alır). */
function karmaSec(metin: string): number {
  let h = 7
  for (let i = 0; i < metin.length; i++) h = (h * 31 + metin.charCodeAt(i)) >>> 0
  return h
}

/**
 * Son kaydın dersi denemede belli ve tek sayılık düzeltme dersin soru sayısını aşıyor
 * (10 soruluk Tarih-1'de "15 olacak"): alan sorulmaz, sığmadığı söylenir. Sorulsaydı
 * "doğru" cevabı da sığmayıp "anlayamadım"a düşüyordu.
 */
function sigmayanDuzeltme(baglam: SohbetBaglami, sayi: number, sablon: Sablon | undefined): { ad: string; soruSayisi: number } | null {
  if (baglam?.tur !== 'kayit') return null
  const ders = sablon?.dersler.find((d) => d.id === baglam.ders)
  return ders && sayi > ders.soruSayisi ? { ad: ders.ad, soruSayisi: ders.soruSayisi } : null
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
  sira = 0,
  baglam: SohbetBaglami = null,
): string | null {
  const sozcukler = takipSozcukleri(metin)
  if (sozcukler.length === 0) return null
  const sablon = sablonId ? sablonlar.find((s) => s.id === sablonId) : undefined
  const sade = sozcukler.join(' ')
  const deneme = kip === 'deneme'

  // Süre ve test adedi soru sayısı değildir (sesli-giris.md); kayıt için gereken soru sayısını sor.
  if (!deneme && /\b\d+ (?:saat|dakika|dk)\b/.test(sade)) {
    return cevapUret('sureYerineSoru', sira, metin)
  }
  if (!deneme && /\b\d+ (?:tane )?test\b/.test(sade)) {
    return cevapUret('testYerineSoru', sira, metin)
  }

  const ders = sayisizDers(sozcukler)
  if (ders) {
    const ad = gorunenAd(ders, kip, sablon)
    return eksikDersCevabi(ad, deneme, sira, metin)
  }
  // Denemede yalın "Fen" / "Sosyal" toplu sonuçtur (şablonda en az iki üyesi varsa): sonucu sorulur.
  const grup = deneme ? yalnizGrup(sozcukler) : null
  if (grup && sablon && sablon.dersler.filter((d) => dersinGrubu(d.id) === grup).length >= 2) {
    return eksikDersCevabi(TOPLU_GRUP_ADI[grup], true, sira, metin)
  }

  // Ders + tek çıplak sayı denemede doğru mu net mi belirsizdir.
  if (deneme && sozcukler.length >= 2) {
    const sonSayi = /^\d+$/.test(sozcukler.at(-1)!) ? sozcukler.at(-1)! : null
    const dersParcasi = sonSayi ? yalnizDers(sozcukler.slice(0, -1)) : null
    if (sonSayi && dersParcasi) {
      const ad = gorunenAd(dersParcasi, kip, sablon)
      const soruSayisi = sablonDersi(dersParcasi, sablon)?.soruSayisi
      return cevapUret('dersTekSayiDogruMu', sira, metin, {
        ders: ad,
        sayi: sonSayi,
        ornekYanlis: ornekYanlisSayisi(Number(sonSayi), soruSayisi),
      })
    }
  }

  const sayiDuzeltme = DUZELTME_SAYI.exec(sade)
  if (sayiDuzeltme) {
    return duzeltmeHangiDers(deneme, sira, metin, Number(sayiDuzeltme[2]!), sablon)
  }
  const dersDuzeltme = dersDuzeltmesi(sozcukler)
  if (dersDuzeltme) {
    const ad = gorunenAd(dersDuzeltme.yeni, kip, sablon)
    return eksikDersCevabi(ad, deneme, sira, metin)
  }

  const sonuc = sonucParcala(sozcukler)
  if (sonuc) {
    if (!deneme && sonuc.ciplak.length === 1 && sonuc.dogru === undefined && sonuc.yanlis === undefined && !sonuc.hepsiDogru) {
      return cevapUret('derssizSayi', sira, metin, { sayi: sonuc.ciplak[0]! })
    }
    if (!deneme && sonuc.toplam !== undefined && sonuc.dogru === undefined && sonuc.yanlis === undefined) {
      return cevapUret('derssizSayi', sira, metin, { sayi: sonuc.toplam })
    }
    return cevapUret(deneme ? 'denemeDerssizSonuc' : 'soruDerssizSonuc', sira, metin)
  }
  // Bağlanamayan tek sayılık düzeltme ("45 olacak"): neyin düzeltileceği bilinmiyor, sorulur.
  const duzeltme = sayiDuzeltmesi(metin)
  if (duzeltme) {
    // Son kaydın dersi belliyse "hangi ders?" diye sorulmaz (öğrenci az önce söyledi):
    // sayının hangi alana gideceği sorulur, cevap `bekleyenSayi` ile bağlanır.
    const sigmayan = deneme ? sigmayanDuzeltme(baglam, duzeltme.sayi, sablon) : null
    if (sigmayan) return cevapUret('fazlaSoru', sira, metin, { liste: `${sigmayan.ad} en fazla ${sigmayan.soruSayisi} soru` })
    if (baglam?.tur === 'kayit' && duzeltme.alan === undefined) {
      const ad = deneme ? sablon?.dersler.find((d) => d.id === baglam.ders)?.ad : baglam.ders
      if (ad) {
        return cevapUret(deneme ? 'duzeltmeHangiAlanDeneme' : 'duzeltmeHangiAlanSoru', sira, metin, {
          dersDe: adaEkle(ad, 'de'),
          sayi: duzeltme.sayi,
        })
      }
    }
    return duzeltmeHangiDers(deneme, sira, metin, duzeltme.sayi, sablon)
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
 *   söylenen alandır (alan sözsüz "pardon 45" ona uygulanır). `bekleyenSayi`:
 *   alanı belirsiz düzeltme ("35 olacak") için Rabi "doğru mu, yanlış mı?" diye sordu.
 * - `yarim`: veri çıkmayan yarım cümle (etiketsiz sayıyla biten dikte ya da
 *   yalın grup adı); sonraki mesajla birleşince tam çözülürse kaydedilir.
 * Soru kipinde `ders` kanonik ders adı, deneme kipinde şablondaki ders kimliğidir.
 */
export type SohbetBaglami =
  | { tur: 'ders'; ders: string; askida?: number }
  | { tur: 'sayi'; sayi: number }
  | { tur: 'sonuc'; dogru: number; yanlis: number }
  | { tur: 'kayit'; ders: string; sonAlan?: SayiAlani; bekleyenSayi?: number }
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
export type TakipSonucu = {
  cozum: SesliCozum
  birikim: SohbetBirikimi
  /** Var olan kaydı değiştirdi (sayı/ders düzeltmesi); yeni ders ya da eksik bilgi eklemedi. */
  duzeltme: boolean
}

export function takipMesajiniBagla(girdi: TakipGirdisi): TakipSonucu | null {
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
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, yeni.ders, kayit), duzeltme: true }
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
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eskiDers, kayit), duzeltme: true }
    }
    const eski = birikim.sorular.find((s) => s.ders === eskiDers)
    if (!eski || birikim.sorular.some((s) => s.ders === yeniDers)) return null
    const kayit = { ...eski, ders: yeniDers }
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eskiDers, kayit), duzeltme: true }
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
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eski.dersId, kayit), duzeltme: true }
    }
    const eski = birikim.sorular.find((s) => s.ders === baglam.ders)
    if (!eski) return null
    const esitler = (['toplam', 'dogru', 'yanlis'] as const).filter((alan) => eski[alan] === eskiSayi)
    if (esitler.length !== 1) return null
    const kayit = soruKaydiniDuzelt(eski, esitler[0]!, yeniSayi)
    if (!kayit) return null
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit), duzeltme: true }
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
        return { cozum: birlesik, birikim: soruyuDegistir(birikim, kismi.ders, kayit), duzeltme: false }
      }
    }
    return { cozum: birlesik, birikim: birikimeEkle(birikim, birlesik), duzeltme: false }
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
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: birikimeEkle(birikim, denemeCozumu(cozum, sablonId, kayit)), duzeltme: false }
    }
    const sonuc = sonucParcala(sozcukler)
    if (!sonuc) return null
    if (sonuc.ciplak.length > 1 || (sonuc.ciplak.length === 1 && sonuc.toplam !== undefined)) return null
    const toplam = sonuc.toplam ?? sonuc.ciplak[0]
    if (toplam === undefined || toplam <= 0) return null
    const ds = soruSonucu(toplam, sonuc)
    if (!ds) return null
    const yeni = soruCozumu(cozum, { ders: baglam.ders, toplam, ...ds })
    return { cozum: yeni, birikim: birikimeEkle(birikim, yeni), duzeltme: false }
  }

  // Sayı ya da sonuç söylenmişti, şimdi dersi geldi ("40" → "matematik").
  if (baglam?.tur === 'sayi' || baglam?.tur === 'sonuc') {
    const ad = sayisizDers(sozcukler)
    if (!ad) return null
    const ders = baglamDersi(ad, kip, sablon)
    if (!ders) return null
    if (baglam.tur === 'sayi' && !deneme) {
      const yeni = soruCozumu(cozum, { ders, toplam: baglam.sayi, dogru: 0, yanlis: 0 })
      return { cozum: yeni, birikim: birikimeEkle(birikim, yeni), duzeltme: false }
    }
    if (baglam.tur === 'sonuc' && deneme && sablonId) {
      const bilgi = sablon?.dersler.find((d) => d.id === ders)
      if (!bilgi || baglam.dogru + baglam.yanlis > bilgi.soruSayisi) return null
      const yeni = denemeCozumu(cozum, sablonId, { dersId: ders, dogru: baglam.dogru, yanlis: baglam.yanlis })
      return { cozum: yeni, birikim: birikimeEkle(birikim, yeni), duzeltme: false }
    }
    return null
  }

  if (baglam?.tur !== 'kayit') return null

  // Son kaydın bir alanını değiştirir; kayda sığmazsa bağlanmaz.
  const alaniDuzelt = (alan: SayiAlani, sayi: number): TakipSonucu | null => {
    if (deneme) {
      const eski = birikim.deneme?.dersler.find((d) => d.dersId === baglam.ders)
      const ders = sablon?.dersler.find((d) => d.id === baglam.ders)
      if (!eski || !ders || !sablonId) return null
      const kayit = denemeKaydiniDuzelt(eski, alan, sayi, ders.soruSayisi)
      if (!kayit) return null
      return { cozum: denemeCozumu(cozum, sablonId, kayit), birikim: denemeDersiniDegistir(birikim, eski.dersId, kayit), duzeltme: true }
    }
    const eski = birikim.sorular.find((s) => s.ders === baglam.ders)
    const kayit = eski ? soruKaydiniDuzelt(eski, alan, sayi) : null
    if (!eski || !kayit) return null
    return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit), duzeltme: true }
  }

  // Rabi "Matematik'te 35 doğru mu, yanlış mı?" diye sordu: "doğru", "35 yanlış", "toplam soru".
  if (baglam.bekleyenSayi !== undefined) {
    const alan = bekleyenAlan(sozcukler, baglam.bekleyenSayi)
    if (alan) return alaniDuzelt(alan, baglam.bekleyenSayi)
  }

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
        return { cozum: soruCozumu(cozum, kayit), birikim: soruyuDegistir(birikim, eski.ders, kayit), duzeltme: false }
      }
    }
  }

  // "45 olacak", "pardon 5 yanlış", "28 doğruydu aslında": düzeltme işaretli tek sayı son kaydın
  // söylenen (yoksa en son söylenmiş) alanını değiştirir; kayda sığmazsa bağlanmaz.
  const duzeltme = sayiDuzeltmesi(metin)
  const alan = duzeltme?.alan ?? baglam.sonAlan
  if (!duzeltme || !alan) return null
  return alaniDuzelt(alan, duzeltme.sayi)
}

/**
 * "Doğru mu, yanlış mı?" sorusunun cevabındaki tek alan ("doğru", "35 yanlış",
 * "doğru olacak", "toplam soru"). Başka bir sayı ya da sözcük varsa `undefined`.
 */
function bekleyenAlan(sozcukler: readonly string[], bekleyen: number): SayiAlani | undefined {
  let alan: SayiAlani | undefined
  for (const s of sozcukler) {
    if (DUZELTME_ISARETI.has(s) || DUZELTME_DOLGUSU.has(s)) continue
    const sayi = DUZELTME_SAYISI.exec(s)
    if (sayi) {
      if (Number(sayi[1]) !== bekleyen) return undefined
      continue
    }
    const es = ALAN_SOZCUGU.exec(s)
    if (!es) return undefined
    const yeni: SayiAlani = es[1] === 'dogru' ? 'dogru' : es[1] === 'yanlis' ? 'yanlis' : 'toplam'
    if (alan !== undefined && alan !== yeni) return undefined
    alan = yeni
  }
  return alan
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
  // "35 olacak" son kayda sığmadı ve alanı söylenmedi: Rabi alanı soruyor, cevap o kayda bağlanır.
  if (onceki?.tur === 'kayit') {
    const duzeltme = sayiDuzeltmesi(metin)
    if (duzeltme && duzeltme.alan === undefined && !(deneme && sigmayanDuzeltme(onceki, duzeltme.sayi, sablon))) {
      return { ...onceki, bekleyenSayi: duzeltme.sayi }
    }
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

/** Sohbetin bir mesajdan ötekine taşınan durumu. */
export type SohbetDurumu = {
  birikim: SohbetBirikimi
  baglam: SohbetBaglami
  /** Rabi'nin son cevabının balonları (açılış ve cümle tekrarına karşı). */
  oncekiCevap: readonly string[]
  /**
   * Rabi'nin bu oturumdaki son cevapları, eskiden yeniye (en çok `OTURUM_HAFIZASI`):
   * uzun sohbette de aynı cümle yeniden gelmez. Eski çağıranlar vermeyebilir.
   */
  gecmis?: readonly (readonly string[])[]
}

export const BOS_SOHBET: SohbetDurumu = { birikim: BOS_BIRIKIM, baglam: null, oncekiCevap: [], gecmis: [] }

/**
 * Bir kullanıcı mesajının bütün akışı (bileşendeki `mesajGonder` bunu çağırır):
 * çöz → önceki mesaja bağla → sonraki bağlam → yeni birikim → Rabi'nin cevabı.
 * `gunlukHedefeKalan`: sohbet açılmadan önce günlük hedefe kalan soru (soru kipi).
 */
export function sohbetAdimi(
  durum: SohbetDurumu,
  metin: string,
  secenek: {
    sablonlar: Sablon[]
    varsayilanSablonId: string
    kip?: SesliKip
    mesajSirasi: number
    gunlukHedefeKalan?: number | null
  },
): { cevap: string[]; durum: SohbetDurumu } {
  const { sablonlar, kip } = secenek
  const ham = sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: secenek.varsayilanSablonId, kip })
  const takip = takipMesajiniBagla({ metin, cozum: ham, birikim: durum.birikim, baglam: durum.baglam, kip, sablonlar })
  const cozum = takip?.cozum ?? ham
  const baglam = sonrakiBaglam({ onceki: durum.baglam, metin, cozum, kip, sablonlar })
  const birikim = takip?.birikim ?? birikimeEkle(durum.birikim, cozum)
  // Kalan, bu mesajdan önceki birikim düşülerek verilir; bu mesajın payı özetteki toplamın
  // net artışıdır. "matematik" → "35" gibi takip de yeni soru ekler ve hedefi doldurabilir
  // (eskiden takipte hedef hiç kutlanmıyordu); düzeltme yalnız farkı sayar.
  const toplamSoru = (b: SohbetBirikimi) => b.sorular.reduce((t, s) => t + s.toplam, 0)
  const oncekiToplam = toplamSoru(durum.birikim)
  const hedefeKalan = kip === 'soru' && secenek.gunlukHedefeKalan != null ? Math.max(0, secenek.gunlukHedefeKalan - oncekiToplam) : null
  const gecmis = oturumGecmisi(durum.gecmis, durum.oncekiCevap)
  const cevap = rabiCevabi(cozum, {
    sablonlar,
    mesajSirasi: secenek.mesajSirasi,
    hedefeKalan,
    eklenenSoru: toplamSoru(birikim) - oncekiToplam,
    metin,
    kip,
    birikim,
    baglam: durum.baglam,
    gecmis,
    duzeltme: (takip?.duzeltme ?? false) || denemeDersiYenidenSoylendi(durum.birikim, cozum, takip !== null, kip),
  })
  return { cevap, durum: { birikim, baglam, oncekiCevap: cevap, gecmis: [...gecmis, cevap].slice(-OTURUM_HAFIZASI) } }
}

/**
 * Denemede özette olan ders yeniden söylendi ("türkçe 32 doğru 4 yanlış" ikinci kez):
 * birikim eskisinin yerine yazar, yani bu bir düzeltmedir; "özete ekledim" denmez.
 */
function denemeDersiYenidenSoylendi(birikim: SohbetBirikimi, cozum: SesliCozum, takip: boolean, kip: SesliKip | undefined): boolean {
  if (takip || kip !== 'deneme' || !cozum.deneme || !birikim.deneme || cozum.sorular.length > 0) return false
  if (cozum.deneme.sablonId !== birikim.deneme.sablonId || (cozum.deneme.toplu?.length ?? 0) > 0 || cozum.deneme.dersler.length !== 1) return false
  const yeni = cozum.deneme.dersler[0]!
  const eski = birikim.deneme.dersler.find((d) => d.dersId === yeni.dersId)
  return eski !== undefined && (eski.dogru !== yeni.dogru || eski.yanlis !== yeni.yanlis)
}
