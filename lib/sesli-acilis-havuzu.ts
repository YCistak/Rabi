/**
 * "Rabi'ye anlat" sohbetinin açılış soruları ve canlı anlama kartının
 * davet/ipucu metinleri için söyleyiş havuzu.
 *
 * Neden var: Kullanıcı Rabi'nin tek düze konuşmasını istemedi (2026-12-11);
 * her sabit metnin 12–15 söyleyişi olur. Anlam aynı kalır, yanlış bilgi
 * ("kaydettim" gibi) verilmez: kart yalnız önizlemedir.
 *
 * Seçim deterministiktir: pencere açılırken bir kez `yeniTohum()` alınır,
 * bütün aileler o tohumdan seçilir. Böylece sohbetten sohbete değişir ama
 * render sırasında titremez; testte tohum sabitlenir.
 *
 * Rabi'nin kurallı cevap havuzu ayrı dosyadadır (`sesli-sohbet.ts` ve başka
 * dalda `sesli-cevap-havuzu.ts`); bu dosya yalnız açılış ve davet metinleri içindir.
 */

export const ACILIS_HAVUZU = {
  /** Soru kipinin ilk balonu (eski `ACILIS_SORUSU`). Geçmiş gün de açılabilir: "bugün" az kullanılır. */
  soruAcilis: [
    'Bugün ne çözdün?',
    'Anlat bakalım, neler çözdün?',
    'Hangi derslerden soru çözdün?',
    'Kaç soru çözdün, hangi derslerden?',
    'Hangi derse ağırlık verdin?',
    'Sorular nasıl gitti, neler çözdün?',
    'Merak ettim, kaç soru çözdün?',
    'Masada hangi dersler vardı?',
    'Kulağım sende, neler çözdün?',
    'Çözdüğün soruları ders ders anlatır mısın?',
    'Hadi, sayıları duyalım: hangi dersten kaç soru?',
    'Çalışma nasıl geçti? Hangi dersten kaç soru çözdün?',
    'Matematik mi, Türkçe mi; hangi dersten kaç soru?',
  ],
  /**
   * Deneme kipinin ilk balonu, tür seçimi (eski `DENEME_ACILIS_SORUSU`). Öğrenci önce
   * türü seçer: "Deneme nasıl geçti?" gibi o an cevaplanamayan soru sorulmaz; deneme
   * sonucu net değil doğru/yanlışla anlatıldığı için "netler" denmez.
   */
  denemeAcilis: [
    'Hangi denemeye girdin?',
    'Hangi denemenin sonucunu anlatacaksın?',
    'Önce türünü seçelim: hangi deneme?',
    'Hangi denemeyi anlatıyoruz?',
    'Sonuçlara geçmeden önce türünü seçer misin?',
    'Başlayalım mı? Hangi denemeyi çözdün?',
    'TYT mi, AYT mi, başka bir deneme mi?',
    'Merak ettim, hangi denemeydi?',
    'Hangi denemeden geliyorsun?',
    'Deneme günü demek! Hangisiydi?',
    'Hadi bakalım, hangi deneme?',
    'Hangi denemeyi masaya yatırıyoruz?',
  ],
  /** Seviye Tespit seçilince sınıf sorusu (eski `SEVIYE_SINIF_SORUSU`). */
  seviyeSinif: [
    'Kaçıncı sınıf seviye tespiti?',
    'Hangi sınıfın seviye tespitine girdin?',
    'Sınıfını seçer misin?',
    'Seviye tespiti hangi sınıf içindi?',
    'Önce sınıfı seçelim, kaçıncı sınıf?',
    'Kaçıncı sınıfın denemesine girdin?',
    'Güzel, seviye tespiti! Hangi sınıfın?',
    'Hangi sınıfın sorularıydı?',
    'Sınıfı seçersen ona göre devam ederiz.',
    'Tamam, sınıfı da söyle bakalım.',
    'Kaçıncı sınıfa göre hazırlanmıştı?',
    'Bir de sınıf lazım, hangisi?',
  ],
  /** 11–12. sınıf seviye tespitinde alan sorusu (eski `SEVIYE_ALAN_SORUSU`). */
  seviyeAlan: [
    'Hangi alan?',
    'Hangi alandan girdin?',
    'Alanını seçer misin?',
    'Bu deneme hangi alandan?',
    'Hangi alanın seviye tespiti?',
    'Alanı da seçelim, hangisi?',
    'Hangi alanla devam edelim?',
    'Hangi alanın sorularıydı?',
    'Alanı seçersen hazırız.',
    'Peki, hangi alanda okuyorsun?',
    'Son bir şey: hangi alan?',
    'Alanına göre dersler değişiyor; hangisi?',
  ],
  /**
   * Dinlerken hiçbir şey anlaşılmamışken kartın daveti, soru kipi. Kart yalnız
   * önizlemedir: "not alıyorum / yazıyorum / topluyorum" denmez, "burada görünecek" denir.
   */
  soruDavet: [
    'Hangi dersten kaç soru çözdün? Söyledikçe burada görünecek.',
    'Dinliyorum: hangi dersten kaç soru?',
    'Başlayabilirsin, kulağım sende.',
    'Rahatça anlat; anladığım dersler burada belirecek.',
    'Mesela “matematik 40 soru” diyebilirsin.',
    'Çözdüğün soruları ders ders söyle.',
    'Hazırım, hangi dersten kaç soru çözdün?',
    'Konuşur gibi anlat, ders ve sayıları ben ayıklarım.',
    'Yanlışların varsa onları da söyleyebilirsin.',
    'Durunca söylediklerin kutuya düşer, sonra gönderirsin.',
    'Acele etme, ben dinliyorum.',
    'Hangi derslerle uğraştın? Sırayla söyle.',
    'Sayıları duyunca burada göstereceğim.',
  ],
  /** Dinlerken hiçbir şey anlaşılmamışken kartın daveti, deneme kipi. Önizleme: "not alıyorum" denmez. */
  denemeDavet: [
    'Ders ders doğru ve yanlışlarını söyle, burada görünecek.',
    'Dinliyorum: ders ders doğru ve yanlış.',
    'Hangi dersten kaç doğru, kaç yanlış?',
    'Başla bakalım, kulağım sende.',
    'Hazırım, derslerin doğru ve yanlışlarını anlat.',
    'Mesela “Türkçe 30 doğru 5 yanlış” diyebilirsin.',
    'Rahatça anlat; anladığım sonuçlar burada belirecek.',
    'Ders adını, doğrusunu ve yanlışını söylemen yeter.',
    'Hangi derste kaç doğru, kaç yanlış çıktı? Dinliyorum.',
    'İki sayı da olur: önce doğru, sonra yanlış.',
    'Boşları söylemene gerek yok, doğru ve yanlış yeter.',
    'Acele etme, sırayla anlatabilirsin.',
    'Konuşman bitince metin kutuya düşer; bakıp gönderirsin.',
  ],
  /**
   * Yazarken (dinlemiyorken) kutudan henüz bir şey çıkmadıysa. İki kipte de kullanılır:
   * denemede yalnız "ders ve sayı" yetmediği için "ders ve sayıyı yazınca görünür" denmez.
   */
  yaziBos: [
    'Henüz bir sonuç çıkaramadım.',
    'Şimdilik bir ders ve sayı bulamadım.',
    'Yazdıklarından henüz bir sonuç çıkmadı.',
    'Henüz ders adı ve sayı göremedim.',
    'Anladıklarım burada görünecek.',
    'Ders adıyla sayıları yazınca burada belirir.',
    'Yazında henüz tanıdığım bir ders yok.',
    'Bir ders adı arıyorum, henüz yok.',
    'Henüz elimde bir şey yok.',
    'Şimdilik boş; yazmaya devam edebilirsin.',
    'Göndermeden önce ne anladığımı burada görürsün.',
    'Devam et, anladıkça burada göstereceğim.',
  ],
  /** Çözülemeyen parça varken (eski `EKSIK_IPUCU`); ham metin gösterilmez, parçanın boyu varsayılmaz. */
  eksik: [
    'Bir kısmını tam çıkaramadım.',
    'Arada anlaşılmayan bir yer kaldı.',
    'Bazı yerleri tam yakalayamadım.',
    'Bir yerde takıldım.',
    'Bir kısım bana karışık geldi.',
    'Her şeyi anlayamadım, bir yer eksik kaldı.',
    'Bir parçası kulağıma tam gelmedi.',
    'Bir yerini anlamadım; gönderince ne olduğunu söylerim.',
    'Anlamadığım bir bölüm var.',
    'Bir kısmını okuyamadım.',
    'Arada bir şey kaçırdım.',
    'Bazı sözcükleri tam çözemedim.',
  ],
  /** Soru kipinde deneme anlatılınca yön notu (eski `yanlisYerIpucu('deneme')`). Bir yerde anlatılır: "Denemeler’den anlat" denmez. */
  yanlisYerDeneme: [
    'Deneme sonuçlarını Denemeler’de anlatabilirsin.',
    'Deneme sonuçları için Denemeler’e geçebilirsin.',
    'Burası günlük sorular için; denemeyi Denemeler’de anlat.',
    'Denemeler’deki sohbet tam deneme sonuçları için.',
    'Deneme sonucu duydum; onun yeri Denemeler.',
    'Denemeyi burada değil, Denemeler’de anlatalım.',
    'Denemeleri ayrı tutuyoruz, karışmasın.',
    'Deneme sonuçlarını Denemeler’den ekleyebilirsin.',
    'Deneme kısmı buraya girmez, Denemeler’de anlatırsın.',
    'Deneme için doğru yer Denemeler.',
    'Deneme varsa Denemeler ekranına uğra.',
    'Günlük soruyla denemeyi karıştırmayalım; deneme Denemeler’de.',
  ],
  /** Deneme kipinde günlük soru anlatılınca yön notu (eski `yanlisYerIpucu('soru')`). */
  yanlisYerSoru: [
    'Günlük soruları Soru Takibi’nde anlatabilirsin.',
    'Günlük soru sayıları için Soru Takibi’ne geçebilirsin.',
    'Burası denemeler için; günlük soruları Soru Takibi’nde anlat.',
    'Soru Takibi’ndeki sohbet tam günlük sorular için.',
    'Günlük soru duydum; onun yeri Soru Takibi.',
    'Günlük soruları burada değil, Soru Takibi’nde anlatalım.',
    'Günlük soruları ayrı tutuyoruz, karışmasın.',
    'Günlük soruları Soru Takibi’nden ekleyebilirsin.',
    'Günlük soru kısmı buraya girmez, Soru Takibi’nde anlatırsın.',
    'Günlük sorular için doğru yer Soru Takibi.',
    'Günlük soru çözdüysen Soru Takibi ekranına uğra.',
    'Denemeyle günlük soruyu karıştırmayalım; günlük sorular Soru Takibi’nde.',
  ],
} as const satisfies Record<string, readonly string[]>

export type AcilisAilesi = keyof typeof ACILIS_HAVUZU

const AILELER = Object.keys(ACILIS_HAVUZU) as AcilisAilesi[]

/** 32 bitlik karıştırma (mulberry32 adımı): yakın tohumlar ve aileler farklı söyleyişe düşsün. */
function karistir(sayi: number): number {
  let t = (sayi + 0x6d2b79f5) >>> 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return (t ^ (t >>> 14)) >>> 0
}

/** Pencere açılışında bir kez alınır; sohbet boyunca aynı kalır. */
export function yeniTohum(): number {
  return Math.floor(Math.random() * 0x7fffffff)
}

/** Aynı tohum ve aile her zaman aynı söyleyişi verir. */
export function soyleyisSec(aile: AcilisAilesi, tohum: number): string {
  const havuz = ACILIS_HAVUZU[aile]
  const aileNo = AILELER.indexOf(aile)
  return havuz[karistir((tohum >>> 0) ^ Math.imul(aileNo + 1, 0x9e3779b9)) % havuz.length]!
}
