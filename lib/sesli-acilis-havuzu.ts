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
 * Rabi'nin kurallı cevap havuzu ayrı dosyadadır (`sesli-cevap-havuzu.ts`, seçimi
 * mesaj sırasına bağlı); bu dosya yalnız açılış ve davet metinleri içindir. Açılış
 * metinlerinin tek kaynağı burasıdır, `sesli-sohbet.ts`te karşılığı yoktur.
 */

export const ACILIS_HAVUZU = {
  /** Soru kipinin ilk balonu (eski `ACILIS_SORUSU`). */
  soruAcilis: [
    'Bugün ne çözdün?',
    'Anlat bakalım, neler çözdün?',
    'Bugün hangi derslerden soru çözdün?',
    'Kaç soru çözdün, hangi derslerden?',
    'Hadi anlat, bugün neler çözdün?',
    'Bugün hangi derse ağırlık verdin?',
    'Sorular nasıl geçti, neler çözdün?',
    'Merak ettim, bugün kaç soru çözdün?',
    'Hangi derslerle uğraştın, kaç soru oldu?',
    'Dinliyorum, bugün neler çözdün?',
    'Bugün masada hangi dersler vardı?',
    'Çözdüğün soruları ders ders anlatır mısın?',
    'Soru hesabını yapalım mı? Neler çözdün?',
    'Çalışma nasıl geçti? Hangi dersten kaç soru çözdün?',
  ],
  /** Deneme kipinin ilk balonu, tür seçimi (eski `DENEME_ACILIS_SORUSU`). */
  denemeAcilis: [
    'Hangi denemeye girdin?',
    'Hangi denemeyi çözdün?',
    'Hangi denemenin sonucunu anlatacaksın?',
    'Önce türünü seçelim: hangi denemeye girdin?',
    'Hangi denemeyi anlatıyoruz?',
    'Deneme nasıl geçti? Önce hangisi olduğunu seç.',
    'Hangi deneme sınavına girdin?',
    'Başlayalım mı? Hangi denemeyi çözdün?',
    'Hangi denemenin netlerine bakıyoruz?',
    'Merak ettim, hangi denemeye girdin?',
    'Hangi denemeyi konuşalım?',
    'Anlatmadan önce seçelim: hangi deneme?',
    'Hangisine girdin, türünü seçer misin?',
  ],
  /** Seviye Tespit seçilince sınıf sorusu (eski `SEVIYE_SINIF_SORUSU`). */
  seviyeSinif: [
    'Kaçıncı sınıf seviye tespiti?',
    'Hangi sınıfın seviye tespitine girdin?',
    'Bu seviye tespiti kaçıncı sınıf için?',
    'Kaçıncı sınıfın seviye tespiti bu?',
    'Hangi sınıf düzeyindeydi?',
    'Sınıfını seçer misin?',
    'Seviye tespiti hangi sınıf içindi?',
    'Tamam, kaçıncı sınıfın seviye tespitiydi?',
    'Hangi sınıfın seviye tespitini anlatacaksın?',
    'Önce sınıfı seçelim, kaçıncı sınıf?',
    'Bu deneme hangi sınıfa ait?',
    'Kaçıncı sınıfın denemesine girdin?',
  ],
  /** 11–12. sınıf seviye tespitinde alan sorusu (eski `SEVIYE_ALAN_SORUSU`). */
  seviyeAlan: [
    'Hangi alan?',
    'Hangi alandan girdin?',
    'Alanını seçer misin?',
    'Peki hangi alandan?',
    'Bu deneme hangi alana ait?',
    'Hangi alanın seviye tespiti?',
    'Alanı da seçelim, hangisi?',
    'Hangi alanla devam edelim?',
    'Alan olarak hangisini seçelim?',
    'Bu sınav hangi alandandı?',
    'Hangi alanın derslerini açayım?',
    'Son bir şey: hangi alan?',
  ],
  /** Dinlerken hiçbir şey anlaşılmamışken kartın daveti, soru kipi. */
  soruDavet: [
    'Hangi dersten kaç soru çözdün? Ben buraya not alıyorum.',
    'Hangi dersten kaç soru çözdüğünü söyle, buraya not alayım.',
    'Dersleri ve soru sayılarını anlat, buraya yazıyorum.',
    'Dinliyorum: hangi dersten kaç soru?',
    'Ders adını ve soru sayısını söyle, ben burada topluyorum.',
    'Başlayabilirsin, söyledikçe burada görünecek.',
    'Hangi derslerden kaç soru çözdün? Tek tek not alıyorum.',
    'Söyle bakalım, hangi dersten kaç soru?',
    'Rahatça anlat, anladıklarım burada belirecek.',
    'Çözdüğün soruları ders ders söyle, ben buraya yazıyorum.',
    'Hazırım, hangi dersten kaç soru çözdün?',
    'Hangi dersten ne kadar çözdün? Dinliyorum.',
    'Ders ders anlat, sayıları burada toplarım.',
  ],
  /** Dinlerken hiçbir şey anlaşılmamışken kartın daveti, deneme kipi. */
  denemeDavet: [
    'Ders ders doğru ve yanlışlarını söyle, ben buraya not alıyorum.',
    'Ders ders doğrularını ve yanlışlarını anlat, buraya not alayım.',
    'Hangi dersten kaç doğru, kaç yanlış? Buraya yazıyorum.',
    'Dinliyorum: ders ders doğru ve yanlış.',
    'Sen ders ders anlat, ben burada topluyorum.',
    'Başla bakalım, söyledikçe burada görünecek.',
    'Hazırım, derslerin doğru ve yanlışlarını anlat.',
    'Söyle bakalım, ders ders kaç doğru, kaç yanlış?',
    'Ders adını, doğrusunu ve yanlışını söyle, burada listeliyorum.',
    'Rahatça anlat, anladıklarım burada çıkacak.',
    'Hangi derste kaç doğru, kaç yanlış çıktı? Dinliyorum.',
    'Denemedeki doğru ve yanlışlarını ders ders söyle.',
    'Ders ders sonuçlarını anlat, netleri buraya toplarım.',
  ],
  /** Yazarken (dinlemiyorken) kutudan henüz ders ve sayı çıkmadıysa. */
  yaziBos: [
    'Henüz bir ders ve sayı çıkaramadım.',
    'Şimdilik bir ders ve sayı yakalayamadım.',
    'Yazdıklarından henüz bir ders ve sayı çıkmadı.',
    'Henüz ders adı ve sayı göremedim.',
    'Ders ve sayıyı yazınca burada görünecek.',
    'Bir ders adı ve sayı yazınca burada belirecek.',
    'Şimdilik bir ders ve sayı eşleştiremedim.',
    'Yazında henüz bir ders ve sayı bulamadım.',
    'Dersle birlikte sayı yazınca hemen buraya alırım.',
    'Şu an gözüme çarpan bir ders ve sayı yok.',
    'Henüz anlaşılır bir ders ve sayı çıkmadı.',
    'Ders adını ve sayıyı yazınca hemen not düşerim.',
  ],
  /** Çözülemeyen parça varken (eski `EKSIK_IPUCU`); ham metin gösterilmez. */
  eksik: [
    'Bir kısmını tam çıkaramadım.',
    'Bir kısmını tam anlayamadım.',
    'Arada tam çıkaramadığım bir yer kaldı.',
    'Bazı yerleri tam yakalayamadım.',
    'Bir kısmını net çıkaramadım.',
    'Aradan bir parçayı tam seçemedim.',
    'Küçük bir kısmı tam anlaşılmadı.',
    'Bir yerini tam toparlayamadım.',
    'Arada bir bölüm tam oturmadı.',
    'Bir parçasını netleştiremedim.',
    'Kısa bir bölümü tam çözemedim.',
    'Bazı kısımlar tam netleşmedi.',
  ],
  /** Soru kipinde deneme anlatılınca yön notu (eski `yanlisYerIpucu('deneme')`). */
  yanlisYerDeneme: [
    'Deneme sonuçlarını Denemeler’de anlatabilirsin.',
    'Deneme sonuçları için Denemeler’e geçebilirsin.',
    'Burası günlük sorular için; denemeyi Denemeler’de anlat.',
    'Deneme netlerini Denemeler’deki sohbette anlatabilirsin.',
    'Bu bir deneme gibi; Denemeler’de anlatabilirsin.',
    'Deneme anlatmak için Denemeler’e geçmen yeterli.',
    'Denemeleri ayrı tutuyoruz; Denemeler’de anlatabilirsin.',
    'Denemeyi buradan değil, Denemeler’den anlatabilirsin.',
    'Deneme sonuçlarını Denemeler’den ekleyebilirsin.',
    'Deneme kısmını Denemeler’e sakla, orada anlatırsın.',
    'Netlerini Denemeler’de konuşalım.',
    'Deneme için doğru yer Denemeler.',
  ],
  /** Deneme kipinde günlük soru anlatılınca yön notu (eski `yanlisYerIpucu('soru')`). */
  yanlisYerSoru: [
    'Günlük soruları Soru Takibi’nde anlatabilirsin.',
    'Günlük soru sayıları için Soru Takibi’ne geçebilirsin.',
    'Burası denemeler için; günlük soruları Soru Takibi’nde anlat.',
    'Günlük sorularını Soru Takibi’ndeki sohbette anlatabilirsin.',
    'Bu günlük soru gibi; Soru Takibi’nde anlatabilirsin.',
    'Günlük soruları anlatmak için Soru Takibi’ne geçmen yeterli.',
    'Günlük soruları ayrı tutuyoruz; Soru Takibi’nde anlatabilirsin.',
    'Günlük soruları buradan değil, Soru Takibi’nden anlatabilirsin.',
    'Günlük soruları Soru Takibi’nden ekleyebilirsin.',
    'Günlük soruları Soru Takibi’ne sakla, orada anlatırsın.',
    'Çözdüğün soruları Soru Takibi’nde konuşalım.',
    'Günlük sorular için doğru yer Soru Takibi.',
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
