/**
 * Rabi'nin sabit cevap havuzu ("Rabi'ye anlat" sohbeti).
 *
 * Kullanıcı Rabi'nin hep aynı cümleleri söylemesinden şikâyet etti (2026-12-11):
 * her sabit cevap bir **aile**dir ve ailede en az 12 söyleyiş bulunur. Seçim
 * rastgele değil, deterministiktir (`cevapSec`): testler kararlı kalır, aynı
 * sohbette art arda iki mesaj aynı aileden aynı cümleyi almaz.
 *
 * Yazım kuralları (docs/kurallar/sesli-giris.md → "Sohbet niyeti"):
 * - Kısa, sıcak, arkadaşça; lise öğrencisine uygun. Emoji, argo, vaaz yok.
 *   Çeviri kokan ("seni görmek güzel"), bürokratik ("kayıt dışı", "ait",
 *   "güncelleyeyim") ve yazılımcı ("sığmıyor", "eşleştiremedim") söz kullanılmaz.
 * - Aile içinde tek sözcüğü değişen ikiz cümle olmaz: her söyleyiş başka bir
 *   açıdan ya da başka bir kalıpla söyler.
 * - Bilgi taşıyan cümlede bilgi aynen kalır: sayılar, ders adları, yönlendirme
 *   hedefi (Denemeler / Soru Takibi), düğme adları (‘Kaydet’, ‘Denemeye geç’).
 * - Veri kullanıcı "Kaydet" demeden yazılmaz; bu yüzden özetlerde "kaydettim"
 *   değil "not aldım / özete ekledim" denir; Rabi "hemen denemeye eklerim",
 *   "gerisini hallederim" gibi yapmadığı bir şeyi vaat etmez.
 * - Öğrenci yazarak da konuşarak da anlatabilir: "yaz" yerine "söyle / anlat".
 * - Evet/hayır sorusu yalnız "evet"in doğru yere gittiği yerde sorulur: "evet"
 *   onay niyetidir ve Rabi sıradaki sonucu sorar. "Pomodoro ister misin?",
 *   "Sen nasılsın?" gibi sorular öğrenciyi anlaşılmayan bir cevaba iter.
 * - Selam, hâl, teşekkür ve veda cevapları veri özetinin başına da gelebilir
 *   (sesli-sohbet.ts → `karsilama`): "anlat bakalım" gibi, öğrenci zaten
 *   anlattığında tuhaf kaçan söz içermez.
 * - Yer tutucuya ek gelmez (ünlü uyumu bozulur); ekli biçim gerekiyorsa çağıran
 *   hazırlar (`{dersDen}` = "Matematik'ten", `{dersDe}` = "Kimya'da"). Çoğul
 *   olabilen `{liste}` için tekil zamir ("onu") kullanılmaz.
 * - Örnek cümledeki sayı dersin soru sayısını aşmaz: `{ornekYanlis}` çağıranca
 *   dersin kalan sorusuna göre hesaplanır.
 * - "Anlaşılmayan" ailelerinin her cümlesinde "anlayamadım" geçer: öğrenci
 *   neyin yazılmadığını hemen görür, testler de bu işarete bakar.
 * - "Buradayım" yalnız `orada` ailesinde geçer (varlık yoklamasına ayrılmış).
 */

/** Özet cümlelerinin sonu: veri başta kalır, yalnız kapanış sözü değişir. */
const OZET_SONLARI = [
  'Not aldım.',
  'Özete ekledim.',
  'Tamamdır, yazdım.',
  'Eline sağlık, not aldım.',
  'Peki, listeye ekledim.',
  'Not ettim, listede.',
  'Emeğine sağlık, özete ekledim.',
  'Yazdım, özette görebilirsin.',
  'Oldu, özete geçti.',
  'Güzel, özete aldım.',
  'Özette yerini aldı.',
  'Aşağıdaki özete yazdım.',
  'Anladım, yazdım.',
] as const

/**
 * Düzeltmeden sonraki özet sonu (sesli-giris.md → "Doğal akış"): öğrenci kaydı
 * düzeltti, yeni ders eklemedi; "eline sağlık, özete ekledim" iki kayıt açılmış
 * gibi duruyordu.
 */
const DUZELTME_SONLARI = [
  'Düzelttim.',
  'Tamam, düzelttim.',
  'Değiştirdim.',
  'Peki, yeni hâli bu.',
  'Düzelttim, özette de değişti.',
  'Oldu, değiştirdim.',
  'Haklısın, düzelttim.',
  'Özette de yeni hâli duruyor.',
  'Tamamdır, değişti.',
  'Düzeltme tamam.',
  'İyi ki söyledin, düzelttim.',
  'Yeni hâliyle özette.',
  'Hallettim, özet güncel.',
] as const

export const CEVAP_HAVUZU = {
  // ── Sohbet niyetleri (soru kipi ve ortak) ──────────────────────────────
  /** Mesaj "merhaba" ile başlıyorsa karşılık da "Merhaba" ile başlar (sesli-giris.md). */
  selamMerhaba: [
    'Merhaba!',
    'Merhaba, hoş geldin!',
    'Merhaba, iyi ki geldin.',
    'Merhaba! Hazırım.',
    'Merhaba, dinliyorum.',
    'Merhaba, kolay gelsin.',
    'Merhaba, kulağım sende.',
    'Merhaba, günün güzel geçsin.',
    'Merhaba! Tam zamanında geldin.',
    'Merhaba, geldiğine sevindim.',
    'Merhaba! Ne iyi ettin de geldin.',
    'Merhaba, hazırsan ben de hazırım.',
  ],
  /** Mesaj "selam" ile başlıyorsa karşılık da "Selam" ile başlar. */
  selamSelam: [
    'Selam!',
    'Selam, hoş geldin!',
    'Selam, iyi ki geldin.',
    'Selam! Hazırım.',
    'Selam, dinliyorum.',
    'Selam, kolay gelsin.',
    'Selam, kulağım sende.',
    'Selam, günün güzel geçsin.',
    'Selam! Tam zamanında geldin.',
    'Selam, geldiğine sevindim.',
    'Selam! Çalışma modundayız demek.',
    'Selam, hazırsan ben de hazırım.',
  ],
  selam: [
    'Merhaba!',
    'Selam!',
    'Hoş geldin!',
    'Selam, hoş geldin.',
    'Merhaba, dinliyorum.',
    'Hey, selam!',
    'Selam, kulağım sende.',
    'Merhaba, iyi ki geldin.',
    'Hoş geldin, hazırım.',
    'Selam, kolay gelsin.',
    'Merhaba, geldiğine sevindim.',
    'Selam! Tam zamanında geldin.',
    'Merhaba, hazırsan başlayalım.',
  ],
  orada: [
    'Buradayım!',
    'Buradayım, dinliyorum.',
    'Evet, buradayım.',
    'Buradayım, bir yere gitmedim.',
    'Buradayım, söyle bakalım.',
    'Tabii buradayım, anlat bakalım.',
    'Buradayım, kulağım sende.',
    'Hep buradayım, merak etme.',
    'Buradayım, devam edebilirsin.',
    'Buradayım, hazırım.',
    'Buradayım! Bir an kaybettin mi beni?',
    'Buradayım, aklım sende.',
  ],
  /** "Nasılsın"a karşılık soru sorulmaz: "iyiyim ben de" niyet değildir, anlaşılmayana düşerdi. */
  hal: [
    'İyiyim, sağ ol!',
    'Gayet iyiyim, sorduğun için sağ ol.',
    'İyiyim, teşekkür ederim.',
    'Çok iyiyim, sen gelince daha da iyi oldum.',
    'İyiyim, kulaklarım dimdik.',
    'Harika hissediyorum, sağ ol.',
    'İyiyim, enerjim yerinde.',
    'Sağ ol, iyiyim. Seni dinlemeye hazırım.',
    'İyiyim, bir havuç yedim, keyfim yerinde.',
    'İyiyim, iyi ki sordun.',
    'İyiyim, her zamanki gibi hazırım.',
    'Gayet iyiyim. Umarım senin günün de güzel geçiyordur.',
    'İyiyim, teşekkürler. Senin için de iyi bir gün olsun.',
  ],
  tesekkur: [
    'Rica ederim!',
    'Ne demek!',
    'Sen sağ ol!',
    'Önemli değil, her zaman.',
    'Lafı mı olur!',
    'Asıl emek senin.',
    'İşine yaradıysa ne mutlu!',
    'Teşekküre gerek yok, birlikte çalışıyoruz.',
    'Asıl sen az çalışmıyorsun!',
    'Bir şey değil.',
    'Seninle çalışmak keyifli!',
    'Her zaman yanındayım.',
  ],
  /** "İyi geceler", "yatıyorum" da vedadır: "iyi çalışmalar", "kolay gelsin" denmez. */
  veda: [
    'Görüşürüz!',
    'Hoşça kal!',
    'Kendine iyi bak.',
    'Yarın görüşürüz.',
    'Görüşmek üzere!',
    'İyi dinlenmeler.',
    'Kendine iyi bak, dinlenmeyi unutma.',
    'Görüşürüz, sonra yine anlatırsın.',
    'Tamam, yarın kaldığımız yerden devam.',
    'Görüşürüz, emeğine sağlık.',
    'Bay bay!',
    'Güle güle!',
  ],
  /** Evet/hayır sorusu yok: "evet" onaydır ve Rabi soru sayısını sorardı. */
  cozmedim: [
    'Olsun, her gün aynı geçmez.',
    'Kendine yüklenme, dinlenmek de gerekiyor.',
    'Canın sağ olsun. Yarın kaldığın yerden devam edersin.',
    'Peki, yarın taze bir başlangıç yaparsın.',
    'Olur öyle günler, kafana takma.',
    'Kendine kızma, yarın kısa bir testle dönersin.',
    'Tamam. Yarın çözdüklerini bana anlatırsın.',
    'Hiç sorun değil, yarın küçük bir adımla başlarsın.',
    'Olsun, mola günü say.',
    'Dert etme, dinlenmiş kafayla daha iyi çözersin.',
    'Ara vermek de işin parçası.',
    'Tek bir boş gün emeğini silmez.',
    'Önemli olan bırakmamak, yarın devam.',
  ],
  /** Evet/hayır sorusu yok ("Pomodoro ister misin?" → "evet" Pomodoro açmaz, soru sorgusuna düşer). */
  moral: [
    'Kendine haksızlık etme, buraya kadar çok emek verdin.',
    'Zorlanman normal. Kolay bir soruyla ısınıp devam edebilirsin.',
    'Bugün her şey dört dörtlük olmak zorunda değil. Biraz nefes al.',
    'Yalnız değilsin, bu yolda herkes yoruluyor.',
    'Böyle hissetmen çok normal, biraz ara ver.',
    'Sıkma canını, bu his geçer.',
    'Su içip beş dakika nefes al, sonra bakarsın.',
    'Bugün çok üstüne gitme; sevdiğin bir dersten hafifçe bakabilirsin.',
    'Tıkanmak doğal. Biraz dinlenince kafan açılır.',
    'Her gün aynı verimde geçmez, bu da normal.',
    'İstersen 25 dakikalık tek bir Pomodoro ile başla, gerisine sonra bakarsın.',
    'Moralini bozma. Küçük bir adım bile bugünü kurtarır.',
  ],
  /** Yardım isteyen öğrenci ne söyleyeceğini bilmiyor: her cümlede tırnaklı örnek olur. */
  yardim: [
    'Çözdüğün soruları ders ders söyle; mesela “matematikten 40 soru çözdüm, 5’i yanlış”.',
    'Ders adı ve soru sayısı yeter; mesela “Türkçe 30, kimya 20”.',
    'Doğru ve yanlışı da ekleyebilirsin; mesela “kimya 25 soru 20 doğru 5 yanlış”.',
    'Konuşur gibi anlatabilirsin; mesela “bugün 50 Türkçe çözdüm”.',
    'Kısaltma da olur; mesela “30 mat 25 Türkçe”.',
    'Hepsi doğruysa öyle söyle; mesela “kimya 20 soru hepsi doğru”.',
    'Bütün günü tek cümlede anlatabilirsin; mesela “Türkçe 40, matematik 50 soru”.',
    'Dersleri tek tek de söyleyebilirsin; önce “biyoloji 30 soru”, sonra öteki.',
    'Test adedi değil soru sayısı lazım; mesela “2 test” yerine “fizik 24 soru”.',
    'Sayıyı önce de söyleyebilirsin; mesela “40 matematik, 5 yanlış”.',
    'Söylediklerin özette görünür, ‘Kaydet’e basınca güne yazılır; mesela “coğrafya 15 soru”.',
    'Yalnız yanlışı söylersen kalanını doğru sayarım; mesela “matematik 40 soru 6 yanlış”.',
    'Yanlış duyduysam düzeltebilirsin; mesela “25 değil 30”.',
  ],
  onay: [
    'Tamam! Hangi dersten kaç soru çözdün?',
    'Peki, ders ders kaç soru çözdüğünü söyler misin?',
    'Anlaştık! Ders adıyla soru sayısını söylemen yeter.',
    'Güzel, dinliyorum. Hangi dersle başlayalım?',
    'Olur, dersleri sırayla sayabilirsin.',
    'Kulağım sende, anlat bakalım.',
    'Hadi bakalım, hangi dersler vardı?',
    'Anladım. Hangi dersler, kaçar soru?',
    'Hazırım, sayıları ders ders anlat.',
    'Oldu. Hangi dersin sorularını çözdün, kaç tane?',
    'Süper, hazırım. Mesela matematikle başlayabilirsin.',
    'Dinliyorum, ders ders söyle.',
    'Harika, ne çözdüğünü anlat bakalım.',
  ],
  /** Öğrenci zaten bitirdiğini söyledi: "bitince", "bu kadarsa" denmez. */
  bitti: [
    'Tamam. Özetteki ‘Kaydet’e basabilirsin.',
    'Peki. Özeti kontrol edip ‘Kaydet’e basabilirsin.',
    'Eline sağlık! Sayılar doğruysa ‘Kaydet’e dokun.',
    'Harika, bitirmek için ‘Kaydet’e basman yeter.',
    'Anlaşıldı. Bir göz atıp ‘Kaydet’e basman yeter.',
    'Eksik yoksa ‘Kaydet’e basabilirsin.',
    'Güzel iş! Yanlış bir sayı görürsen dokunup düzelt, sonra ‘Kaydet’.',
    'Hepsi özette; ‘Kaydet’e basınca güne yazılır.',
    'Oldu. Son bir kez bakıp ‘Kaydet’e basman yeterli.',
    'Emeğine sağlık! Aşağıdaki ‘Kaydet’ ile bitiriyoruz.',
    'Kaydetmeden kapatırsan bunlar gider; ‘Kaydet’e basmayı unutma.',
    'Şimdi sıra ‘Kaydet’te.',
    'Süper, ‘Kaydet’e basarsan iş tamam.',
  ],
  plan: [
    'Kolay gelsin! Çözünce buraya anlatırsın.',
    'Şimdiden kolay gelsin, bitince haber ver.',
    'İyi çalışmalar! Çözdükten sonra gel anlat.',
    'Güzel plan! Bitirince kaç soru olduğunu söylersin.',
    'Başarılar şimdiden! Bitince özete ekleriz.',
    'Tamam, bitirdiğinde sayıları konuşuruz.',
    'Hadi bakalım, çözüp gelince sayıları birlikte yazarız.',
    'Güzel hedef, tutturunca haber verirsin.',
    'Bakalım ne kadar çözeceksin, merak ediyorum.',
    'Unutma, bitince sayıları bana söyle.',
    'Planın güzel. Çözerken takıldığın soruları da işaretle.',
    'Bitirince nasıl geçtiğini anlatırsın, kolay gelsin!',
    'Süper! Yaptıkça gel, ekleyelim.',
  ],
  /** Sayıyı hatırlamıyor ya da sonraya bırakıyor: kayıt değişmez, uydurulmaz. İki kipte de kullanılır. */
  bilmiyorum: [
    'Sorun değil, hatırlayınca söylersin.',
    'Olsun, aklına gelince eklersin.',
    'Tahminle yazmayalım; emin olunca söylersin.',
    'Tamam, bakıp öğrenince söylersin.',
    'Acele yok, ben bir yere kaçmıyorum.',
    'Hiç sorun değil, şimdilik bildiklerini söyle.',
    'Peki, o sayıyı sonraya bırakalım.',
    'Olur, sayılar elinde olunca devam ederiz.',
    'Kafana takma, sayı kaçmaz.',
    'Önemli değil, karneye ya da kitaba bakınca söylersin.',
    'Anladım, o zaman şimdilik geçelim.',
    'Normal, herkes unutur.',
  ],
  gec: [
    'Tamam, geçiyorum. Başka ne çözdün?',
    'Peki, onu geçelim. Sıradaki ne?',
    'Geçtik bile. Başka ne var?',
    'Olur, onu bırakalım. Başka ders var mı?',
    'Geçiyorum. Başka hangi derse baktın?',
    'Onu geçtik, devam edelim.',
    'Yazmıyorum onu. Başka çözdüğün var mı?',
    'Anlaşıldı, atlıyorum. Sıradakini söyleyebilirsin.',
    'Olur, o kalsın. Başka neler çözdün?',
    'Saymıyoruz onu, diğerlerine bakalım.',
    'Geçtim. Ekleyeceğin başka bir ders var mı?',
    'Boş ver onu. Başka ne vardı?',
    'Atladım bile, kaldığımız yerden devam.',
  ],
  /** "Hmm", "bi dakika", "dur bakayım": öğrencinin ne yaptığı varsayılmaz. İki kipte de kullanılır. */
  bekle: [
    'Tabii, bekliyorum.',
    'Acele etme.',
    'Rahat ol, zaman var.',
    'Acelesi yok, hazır olunca söylersin.',
    'Tabii, bakabilirsin.',
    'Sen düşün, ben buralardayım.',
    'Tamam, ben bir yere gitmiyorum.',
    'Hiç acele etme, ben sabırlı bir tavşanım.',
    'Olur, bir nefes al.',
    'Peki, sen toparla, ben dinlemeye hazırım.',
    'Sen bak, ben bekliyorum.',
    'Düşün düşün, hiç sıkıntı yok.',
  ],
  /** Bekleme sözünde "buldum" geçiyorsa: öğrenci hazır. */
  bekleBuldum: [
    'Süper, dinliyorum.',
    'Harika, söyle bakalım!',
    'Güzel, anlatabilirsin.',
    'Süper! Kulağım sende.',
    'Hadi bakalım, başla.',
    'Çok iyi, sayıları söyleyebilirsin.',
    'Tamam, hazırım.',
    'Güzel, devam edelim!',
    'Oh, iyi oldu. Anlat bakalım.',
    'Bulmana sevindim! Neler var?',
    'Harika, şimdi sırayla say.',
    'Buldun demek, haydi söyle.',
  ],
  /** "Test çözmedim konu çalıştım" boş gün değildir; teselli değil takdir ister. */
  konuCalistim: [
    'Konu çalışmak da çalışmak! Soru çözünce buraya anlatırsın.',
    'Güzel, konu da önemli. Soru çözdüğünde bana anlat.',
    'Eline sağlık, konu çalışmak da emek. Soruları çözünce eklersin.',
    'Güzel, konuyu oturtman çok iyi. Testlere geçince anlatırsın.',
    'Harika, konu çalışmak çok değerli.',
    'Boş geçmemiş günün, konu da şart.',
    'Süper! Konuyu bilmeden soru çözmek zaten zor.',
    'İyi yapmışsın, konu eksiğini kapatmak önemli.',
    'Konu çalıştığın gün boş sayılmaz, emeğine sağlık!',
    'Çok iyi, önce konu sonra soru.',
    'Konuyu çalışmışsın, şimdi sorular daha kolay gelir.',
    'Konu da en az soru kadar önemli, iyi iş.',
  ],
  /** Soru kipinde gelecek zamanlı deneme sözü: sonuçlar Denemeler'den girilir. "‘Rabi'ye anlat’a anlatırsın" denmez. */
  denemePlaniSoruKipinde: [
    "Kolay gelsin! Bitince sonuçlarını Denemeler'deki ‘Rabi'ye anlat’ sohbetinden girersin.",
    "Şimdiden başarılar! Sonuçları Denemeler'deki ‘Rabi'ye anlat’ sohbetine söylersin.",
    "İyi geçsin! Sonuçlar için Denemeler'deki ‘Rabi'ye anlat’ı açarsın.",
    "Bol şans! Deneme bitince Denemeler'deki ‘Rabi'ye anlat’ seni bekliyor.",
    "Güzel plan. Sonuçlarını Denemeler'deki ‘Rabi'ye anlat’ sohbetinde konuşuruz.",
    "Umarım güzel geçer; doğru ve yanlışlarını Denemeler'deki ‘Rabi'ye anlat’ sohbetine söylersin.",
    "Zihnin açık olsun! Deneme sonuçları buraya değil, Denemeler'deki ‘Rabi'ye anlat’ sohbetine.",
    "Başarılar! Çıkınca Denemeler'deki ‘Rabi'ye anlat’ düğmesine dokunman yeter.",
    "Şimdiden kolay gelsin. Denemeyi Denemeler'deki ‘Rabi'ye anlat’ ile ekleriz.",
    "İyi şanslar! Sonuçlar belli olunca Denemeler'deki ‘Rabi'ye anlat’ sohbetinde görüşürüz.",
    "Hadi bakalım! Bitince Denemeler'deki ‘Rabi'ye anlat’ sohbetinde ders ders söylersin.",
    "Şimdiden iyi denemeler! Sonuçlarını Denemeler'deki ‘Rabi'ye anlat’ sohbetinde topluyoruz.",
  ],

  // ── Deneme kipi niyetleri ──────────────────────────────────────────────
  denemeYardim: [
    'Ders ders doğru ve yanlışlarını söyle; mesela “Türkçe 30 doğru 5 yanlış, matematik 25 doğru 8 yanlış”.',
    'Mesela “fen 12 doğru 4 yanlış” ya da “Türkçe 32 4” diyebilirsin.',
    'Ders, doğru ve yanlış yeter; mesela “matematik 28 doğru 6 yanlış”.',
    'İki sayıyı art arda da söyleyebilirsin; mesela “Türkçe 34 3”, önce doğru sonra yanlış.',
    'Fen ya da sosyali toplu da söyleyebilirsin; mesela “sosyal 15 doğru 3 yanlış”.',
    'Yanlışın yoksa yalnız doğruyu söyle; mesela “din kültürü 5 doğru”.',
    'Birkaç dersi tek mesajda verebilirsin; mesela “fizik 5 doğru 2 yanlış, kimya 6 doğru 1 yanlış”.',
    'Doğrun yoksa yalnız yanlışı söyle; mesela “coğrafya 2 yanlış”.',
    'Söylediklerin özette görünür, ‘Denemeye geç’le forma taşınır; mesela “biyoloji 4 doğru 2 yanlış”.',
    'Boşları söylemene gerek yok; mesela “tarih 4 doğru 1 yanlış”.',
    'Dersleri ayrı mesajlarla da verebilirsin; önce “matematik 27 doğru 5 yanlış”, sonra öteki.',
    'Mesela “felsefe 4 doğru 1 yanlış” de, özete eklerim.',
    'Net değil, doğru ve yanlış lazım; mesela “Türkçe 31 doğru 6 yanlış”.',
  ],
  denemeOnay: [
    'Tamam! Hangi derste kaç doğru, kaç yanlış?',
    'Peki. Ders ders doğru ve yanlışlarını söyler misin?',
    'Hangi ders geliyor?',
    'Güzel, kulağım sende.',
    'Anlaştık. Dersleri doğru ve yanlışlarıyla söyle bakalım.',
    'Hadi bakalım, hangi ders?',
    'Harika, sırayla gidelim.',
    'Dinliyorum, hangi dersin sonucunu yazalım?',
    'Olur, aklına gelen dersten başla.',
    'Süper, ders adıyla doğru ve yanlışlarını söyle.',
    'Hazırım, sayıları duyalım.',
    'Sonuçları bekliyorum, söyleyebilirsin.',
    'Oldu, doğrular ve yanlışlarla devam.',
  ],
  /** Öğrenci zaten bitirdiğini söyledi: "bitince", "işin bittiyse" denmez. */
  denemeBitti: [
    'Tamam. ‘Denemeye geç’e basabilirsin.',
    'Peki. Özeti kontrol edip ‘Denemeye geç’e basabilirsin.',
    'Aşağıdaki ‘Denemeye geç’ ile devam edebilirsin.',
    'Hepsi tamamsa ‘Denemeye geç’e dokun.',
    'Süper, derslere son kez bakıp ‘Denemeye geç’e bas.',
    'Eline sağlık! ‘Denemeye geç’e basman yeter.',
    'Emeğine sağlık! Sırada ‘Denemeye geç’ var.',
    'Oldu. ‘Denemeye geç’e basınca sonuçlar deneme formuna taşınır.',
    'Bir sayı yanlışsa dokunup düzelt, sonra ‘Denemeye geç’.',
    'Sayılar hazırsa ‘Denemeye geç’ seni bekliyor.',
    'Şimdi sıra ‘Denemeye geç’te.',
    'Güzel iş! Formu ‘Denemeye geç’le açabilirsin.',
    'Anlaşıldı, son adım ‘Denemeye geç’.',
  ],
  denemePlan: [
    'Kolay gelsin! Bitince sonuçlarını burada anlatırsın.',
    'Şimdiden başarılar, denemeden çıkınca anlatırsın.',
    'Zihnin açık olsun, sonuçları alınca bana söylersin.',
    'İyi geçsin, sonuçların belli olunca konuşuruz.',
    'Başarılar, bitirince ders ders anlatırsın.',
    'Şimdiden kolay gelsin! Çıkınca doğru ve yanlışlarını eklersin.',
    'Güzel plan, bitince sonuçlarını dinlerim.',
    'Umarım güzel geçer, bitince anlatırsın.',
    'Tamam, girdiğin gün sonuçlarını birlikte yazarız.',
    'Bol şans! Sakin kal, zamanı iyi kullan.',
    'Hadi bakalım, optiği dikkatli doldur.',
    'Başarılar! Sonuçlar gelince ilk bana söyle.',
    'Nasıl geçeceğini merak ediyorum; çıkınca anlatırsın.',
  ],
  denemeGec: [
    'Tamam, geçiyorum. Başka ders var mı?',
    'Peki, onu geçelim. Kalan dersler?',
    'Atladım bile. Sırada hangi ders var?',
    'Olur, onu yazmayalım. Diğer derslere bakalım.',
    'Geçiyorum. Başka çözdüğün ders var mı?',
    'Geçtik bile, diğer dersleri söyle bakalım.',
    'Onu bırakalım, diğerleriyle devam edelim.',
    'Anlaşıldı, geçiyorum. Hangi dersi yazalım?',
    'Onu atladım; sıradaki ders hangisi?',
    'Bıraktık onu. Başka ders kaldı mı?',
    'O dersi saymıyoruz. Başka ne var?',
    'Geçtim. Başka ders yoksa ‘Denemeye geç’e basabilirsin.',
    'Boş ver onu, sıradaki derse geçelim.',
  ],
  /**
   * "Kaydettin mi?": söylenenler kendiliğinden kaydolmaz (özet kartı atlanmaz kuralı).
   * Rabi birikimi göremediği için kartta ne olduğunu iddia etmez, nasıl kaydolduğunu söyler.
   */
  kayit: [
    'Söylediklerin özet kartında duruyor; ‘Kaydet’e basınca kaydolur.',
    'Anlattıkların özet kartına geliyor; kontrol edip ‘Kaydet’e basman yeter.',
    'Henüz değil; özete bir bak, doğruysa ‘Kaydet’e bas.',
    'Özet kartında bekliyor. ‘Kaydet’e bastığında takvime işlenir.',
    'Ben özete yazıyorum, kaydı sen yaparsın: ‘Kaydet’e basman yeterli.',
    'Kartı bir kontrol et; her şey yerindeyse ‘Kaydet’e bas, tamamdır.',
    'Son sözü sen söylüyorsun: özete bak, uygunsa ‘Kaydet’e bas.',
    'Özette duruyor. Eksik yoksa ‘Kaydet’le kaydolur.',
    'Kaydı ‘Kaydet’ düğmesi yapar; önce özete bir göz at.',
    'Kartta hazır bekliyor; ‘Kaydet’e basınca bitti demektir.',
    'Daha kaydolmadı. Özet doğruysa ‘Kaydet’e basabilirsin.',
    'Anlattığın her şey özet kartında; ‘Kaydet’e basınca kaydolur.',
  ],
  denemeKayit: [
    'Sonuçların özet kartında; ‘Denemeye geç’e basınca denemeye yazılır.',
    'Anlattıkların özet kartına geliyor; kontrol edip ‘Denemeye geç’e basman yeter.',
    'Henüz değil; özete bir bak, doğruysa ‘Denemeye geç’e bas.',
    'Özet kartında bekliyor. ‘Denemeye geç’e bastığında denemeye işlenir.',
    'Ben özete yazıyorum, gerisi sende: ‘Denemeye geç’e basman yeterli.',
    'Kartı bir kontrol et; her şey yerindeyse ‘Denemeye geç’e bas.',
    'Son sözü sen söylüyorsun: özete bak, uygunsa ‘Denemeye geç’e bas.',
    'Özette duruyor. Eksik yoksa ‘Denemeye geç’le denemeye geçer.',
    'Denemeye ‘Denemeye geç’ düğmesiyle yazılır; önce özete bir göz at.',
    'Kartta hazır bekliyor; ‘Denemeye geç’e basınca tamamdır.',
    'Daha yazılmadı. Özet doğruysa ‘Denemeye geç’e basabilirsin.',
    'Söylediğin dersler özet kartında; ‘Denemeye geç’e basınca denemene eklenir.',
  ],
  /** "Kaç net yaptım sence?" soru kipinde: net yoktur, ne çözüldüğü sorulur. */
  net: [
    'Net denemede hesaplanır. Bugün hangi dersten kaç soru çözdün?',
    'Burada net tutmuyorum, soruları sayıyorum. Hangi dersten kaç soru çözdün?',
    'Net deneme işi. Sen bugün hangi dersten kaç soru çözdüğünü söyle.',
    'Netini Denemeler’de hesaplarım. Burada hangi dersten kaç soru çözdüğünü anlat.',
    'Burası soru sayma yeri; net için Denemeler var. Bugün neler çözdün?',
    'Neti denemede konuşuruz. Bugün hangi dersten kaç soru var?',
    'Net hesabı denemelerde. Şimdilik bugün çözdüğün soruları söyler misin?',
    'Burada net değil soru sayısı tutuyorum. Hangi derse baktın?',
    'Net için Denemeler’e uğra. Bugün kaç soru çözdün, hangi dersten?',
    'Onu denemede hesaplarız. Sen bugünün sorularını anlat, hangi dersten kaç tane?',
    'Net burada çıkmıyor, denemede çıkıyor. Bugün ne çözdün?',
    'Burada soruları sayıyorum, neti denemede. Hangi dersten başlayalım?',
  ],
  /** Deneme kipinde net sorusu: net ders ders doğru/yanlıştan hesaplanır; Rabi tahmin etmez. */
  denemeNet: [
    'Neti ders ders doğru ve yanlışından hesaplarım; mesela “Türkçe 32 doğru 4 yanlış” de.',
    'Tahmin edemem ama hesaplarım: her dersin doğru ve yanlışını söyle yeter.',
    'Doğru ve yanlışlarını söylersen neti özette görürsün. Hangi dersten başlayalım?',
    'Net, doğru ve yanlıştan çıkar. Ders ders kaç doğru kaç yanlış yaptın?',
    'Söylersen hesaplarım: hangi derste kaç doğru, kaç yanlış?',
    'Neti tahmin etmeyeyim; doğru ve yanlışlarını söyle, özet hesaplasın.',
    'Dört yanlış bir doğruyu götürür; sen doğru ve yanlışları söyle, gerisi bende.',
    'Ders ders doğru ve yanlışını anlatırsan net kendiliğinden çıkar.',
    'Hesaplamak için doğru ve yanlışlarına ihtiyacım var. Hangi dersten başlayalım?',
    'Netini bilmek için önce doğru ve yanlışları duymam lazım. Hangi derste kaç doğru var?',
    'Doğru ve yanlışlarını söyle, neti özette birlikte görelim.',
    'Neti uydurmayayım; hangi derste kaç doğru, kaç yanlış yaptın?',
  ],
  /*
   * Rabi'ye istek ve sorular (12. tur): Rabi sohbetten kayıt silemez, birikimi göremez;
   * yapamadığını uydurmaz, işin yapıldığı yeri söyler ve sohbeti sürdürür.
   */
  sil: [
    "Buradan silemiyorum; özet kartında satırın ✕ işaretine dokunarak silebilirsin. Kaydedilmiş günleri Soru Takibi'nde düzeltebilirsin. Başka ne çözdün?",
    "Silmeyi ben yapamıyorum ama özet kartındaki ✕ işaretiyle sen silebilirsin. Önceki günler için Soru Takibi'ne bak. Sonra hangi dersi çözdün?",
    "O satırı özet kartındaki ✕ işaretinden silebilirsin; kaydedilmiş günler Soru Takibi'nde düzeltilir. Başka hangi dersten soru çözdün?",
    "Ben silemem, sen silersin: özet kartında satırın yanındaki ✕ işareti. Eski günler Soru Takibi'nde. Devamında ne var?",
    "Özet kartında silmek istediğin satırın ✕ işaretine dokunman yeter. Geçmiş günleri Soru Takibi'nde düzeltebilirsin. Sıradaki ders hangisi?",
    "Buradan silme yetkim yok; özet kartında ✕ işaretine dokun. Kaydedilmiş günler için Soru Takibi'ni aç. Başka neler çözdün?",
    "Silmek için özet kartındaki ✕ işaretini kullan. Önceki günlerin Soru Takibi'nde duruyor. Kalan dersler neler?",
    "Kolay: özet kartında o satırın ✕ işaretine dokun. Dünkü kayıtlar Soru Takibi'nden düzeltilir. Başka ne anlatmak istersin?",
    "Ben silemiyorum ama özetteki ✕ işareti siler. Önceden kaydedilmiş günleri Soru Takibi'nde bulursun. Sırada hangi ders var?",
    "Özet kartındaki satırın ✕ işaretine dokunursan gider. Eski günler için Soru Takibi'ne geçebilirsin. Bugün başka ne çözdün?",
    "O iş özet kartında: satırın ✕ işaretine dokun. Kaydedilmiş bir günü Soru Takibi'nde değiştirebilirsin. Diğer dersler nasıl geçti?",
    "Silemiyorum, kusura bakma; özet kartında ✕ işaretine dokunarak silebilirsin. Geçmiş günler Soru Takibi'nde. Şimdi hangi derse geçelim?",
  ],
  denemeSil: [
    'Buradan silemiyorum; özet kartında satırın ✕ işaretine dokunarak silebilirsin. Sıradaki ders hangisi?',
    'Silmeyi ben yapamıyorum ama özet kartındaki ✕ işaretiyle sen silebilirsin. Kalan dersler nasıl geçti?',
    'O dersi özet kartındaki ✕ işaretinden silebilirsin. Diğer derslerde kaç doğru, kaç yanlış?',
    'Ben silemem, sen silersin: özet kartında satırın yanındaki ✕ işareti. Sırada hangi ders var?',
    'Özet kartında silmek istediğin satırın ✕ işaretine dokunman yeter. Devamında hangi ders var?',
    'Buradan silme yetkim yok; özet kartında ✕ işaretine dokun. Başka hangi dersi anlatacaksın?',
    "Silmek için özet kartındaki ✕ işaretini kullan. Kaydedilmiş denemeler Denemeler'de düzeltilir. Şimdi hangi derse geçelim?",
    'Kolay: özet kartında o dersin ✕ işaretine dokun. Diğer dersler nasıl?',
    'Ben silemiyorum ama özetteki ✕ işareti siler. Kalan derslerin sonucu ne?',
    'Özet kartındaki satırın ✕ işaretine dokunursan gider. Sonraki ders hangisi?',
    "O iş özet kartında: satırın ✕ işaretine dokun. Eski denemeleri Denemeler'de değiştirebilirsin. Diğer derslerde durum ne?",
    'Silemiyorum, kusura bakma; özet kartında ✕ işaretine dokunarak silebilirsin. Hangi dersle devam edelim?',
  ],
  kapatma: [
    '‘Kaydet’e basmadan kapatırsan anlattıkların silinir; kapatırken ayrıca sorarım.',
    'Kapatırsan gider, evet. Ama önce sana sorarım; ‘Kaydet’e basarsan kalır.',
    '‘Kaydet’e basmazsan anlattıkların kaybolur; kapatmadan önce seni uyarırım.',
    'Kaydetmeden çıkarsan silinir. Merak etme, çıkarken bir kez daha sorarım; ‘Kaydet’ yeterli.',
    'Anlattıkların ‘Kaydet’e basana kadar geçici; kapatırsan gider, ama önce sorarım.',
    'Kapatırken seni uyarırım; ‘Kaydet’e basmadıysan anlattıkların silinir.',
    '‘Kaydet’e basınca kalıcı olur; basmadan kapatırsan silinir, çıkarken de hatırlatırım.',
    'Evet, ‘Kaydet’ demeden kapatırsan kaybolur. Kapatmaya çalışınca ayrıca soruyorum.',
    'Özetteki ‘Kaydet’e basmadan çıkarsan anlattıkların gider; çıkışta sana sorarım.',
    'Kaybolmasın istiyorsan ‘Kaydet’e bas; basmadan kapatırsan silinir, önce uyarırım.',
    'Kapatırsan anlattıkların silinir, ‘Kaydet’e basarsan kalır. Kapatmadan önce soruyorum zaten.',
    '‘Kaydet’e basmadan kapatma; basmazsan gider. Yine de kapatırken bir kez sorarım.',
  ],
  denemeKapatma: [
    "Denemeye geç'e basmadan kapatırsan anlattıkların silinir; kapatırken ayrıca sorarım.",
    "Kapatırsan gider, evet. Ama önce sana sorarım; Denemeye geç'e basarsan kalır.",
    "Denemeye geç'e basmazsan anlattıkların kaybolur; kapatmadan önce seni uyarırım.",
    "Denemeye geç demeden çıkarsan silinir. Merak etme, çıkarken bir kez daha sorarım.",
    "Anlattıkların Denemeye geç'e basana kadar geçici; kapatırsan gider, ama önce sorarım.",
    "Kapatırken seni uyarırım; Denemeye geç'e basmadıysan anlattıkların silinir.",
    "Denemeye geç'e basınca denemeye yazılır; basmadan kapatırsan silinir, çıkarken de hatırlatırım.",
    "Evet, Denemeye geç demeden kapatırsan kaybolur. Kapatmaya çalışınca ayrıca soruyorum.",
    "Özetteki Denemeye geç'e basmadan çıkarsan anlattıkların gider; çıkışta sana sorarım.",
    "Kaybolmasın istiyorsan Denemeye geç'e bas; basmadan kapatırsan silinir, önce uyarırım.",
    "Kapatırsan anlattıkların silinir, Denemeye geç'e basarsan kalır. Kapatmadan önce soruyorum zaten.",
    "Denemeye geç'e basmadan kapatma; basmazsan gider. Yine de kapatırken bir kez sorarım.",
  ],
  ozet: [
    'Anlattıklarını aşağıdaki özet kartında topluyorum; oradan bakıp düzeltebilirsin.',
    'Hepsi aşağıdaki özet kartında; bir göz atıp gerekirse düzeltebilirsin.',
    'Özet kartına bakarsan ne anlattığını ders ders görürsün.',
    'Aşağıdaki özet kartında yazıyor; yanlış bir şey varsa oradan düzeltirsin.',
    'Söylediklerin özet kartında sıralı duruyor, oradan kontrol edebilirsin.',
    'Özet kartı tam olarak bunun için var: anlattıklarının hepsi orada.',
    'Aşağı bakarsan özet kartını görürsün; ne söylediysen orada.',
    'Bütün dersler aşağıdaki özet kartında; eksik varsa söylemen yeter.',
    'Özet kartında ne varsa o: oradan bakıp istediğini düzeltebilirsin.',
    'Anlattıkların aşağıda, özet kartında birikiyor; kontrol etmek istersen orada.',
    'Özet kartına bir bak; eksik ya da yanlış görürsen bana söyle ya da oradan düzelt.',
    'Ne yazdığımı aşağıdaki özet kartında görebilirsin, ders ders orada.',
  ],
  sitem: [
    'Kusura bakma! Ders adını ve sayıyı birlikte söylersen daha iyi anlarım; mesela “matematik 40 soru 5 yanlış”.',
    'Haklısın, kusura bakma. En iyi böyle anlıyorum: “fizik 20 soru 3 yanlış”.',
    'Özür dilerim! Ders ve sayıyı aynı cümlede söylersen kaçırmam; mesela “Türkçe 30 soru”.',
    'Kusura bakma, bazen kaçırıyorum. Şöyle dersen kolayca anlarım: “kimya 25 soru 4 yanlış”.',
    'Pardon! Dersi ve sayıyı yan yana söyle, mesela “biyoloji 15 soru 2 yanlış”.',
    'Haklısın, bu sefer kaçırdım. “Tarih 20 soru” gibi kısa söylersen anlarım.',
    'Kusura bakma! Kısa ve ders adıyla söylersen daha iyi oluyor; mesela “matematik 35 soru”.',
    'Özür dilerim, bir daha deneyelim. Mesela “coğrafya 18 soru 2 yanlış” de.',
    'Haklısın, kusura bakma. Ders adı başta olursa daha iyi anlarım: “fizik 25 soru”.',
    'Pardon, kaçırdım! Şöyle söyle, hemen anlarım: “Türkçe 40 soru 6 yanlış”.',
    'Kusura bakma, ben de öğreniyorum. “Kimya 30 soru 5 yanlış” gibi söylersen sorun olmaz.',
    'Özür dilerim! Ders ve sayı birlikte olunca kolay anlıyorum; mesela “matematik 20 soru 1 yanlış”.',
  ],
  denemeSitem: [
    'Kusura bakma! Ders adını ve sayıları birlikte söylersen daha iyi anlarım; mesela “Türkçe 32 doğru 4 yanlış”.',
    'Haklısın, kusura bakma. En iyi böyle anlıyorum: “matematik 25 doğru 6 yanlış”.',
    'Özür dilerim! Dersi ve doğru yanlışı aynı cümlede söylersen kaçırmam; mesela “fizik 5 doğru 1 yanlış”.',
    'Kusura bakma, bazen kaçırıyorum. Şöyle dersen kolayca anlarım: “Türkçe 30 doğru 5 yanlış”.',
    'Pardon! Dersi ve sayıları yan yana söyle, mesela “kimya 4 doğru 2 yanlış”.',
    'Haklısın, bu sefer kaçırdım. “Türkçe 32 4” gibi kısa söylersen de anlarım.',
    'Kusura bakma! Ders adıyla kısa söylersen daha iyi oluyor; mesela “matematik 28 doğru 3 yanlış”.',
    'Özür dilerim, bir daha deneyelim. Mesela “biyoloji 4 doğru 1 yanlış” de.',
    'Haklısın, kusura bakma. Ders adı başta olursa daha iyi anlarım: “Türkçe 35 doğru 2 yanlış”.',
    'Pardon, kaçırdım! Şöyle söyle, hemen anlarım: “fizik 6 doğru 1 yanlış”.',
    'Kusura bakma, ben de öğreniyorum. “Matematik 20 doğru 5 yanlış” gibi söylersen sorun olmaz.',
    'Özür dilerim! Ders ve sayılar birlikte olunca kolay anlıyorum; mesela “Türkçe 33 doğru 3 yanlış”.',
  ],
  // "Sesimi neden kesiyorsun": dinlemeyi telefon keser; kısa parça ya da yazı önerilir.
  sitemSes: [
    'Kusura bakma; uzun konuşmada telefon dinlemeyi kesebiliyor. Kısa parçalar hâlinde söyleyebilir ya da yazabilirsin.',
    'Haklısın, telefon uzun konuşmada dinlemeyi kesebiliyor. Birkaç dersi söyleyip dur, sonra devam et; yazmak da olur.',
    'Özür dilerim! Dinlemeyi telefon kesiyor, uzun cümlede oluyor bu. Kısa kısa söylersen ya da yazarsan kaçmaz.',
    'Kusura bakma, uzun konuşunca telefon dinlemeyi bitiriyor. Her seferinde bir iki ders söylemek işe yarar.',
    'Pardon! Telefon sessizlik ya da uzun konuşma görünce dinlemeyi kesiyor. Parça parça söyleyebilir ya da yazabilirsin.',
    'Haklısın, bu telefonun dinleme sınırından oluyor. Kısa cümlelerle anlatırsan ya da yazarsan sorun çıkmaz.',
    'Özür dilerim, dinlemeyi telefon kesiyor. Bir iki ders söyle, sonra mikrofona yeniden dokun; yazmak da olur.',
    'Kusura bakma! Uzun konuşmada telefon dinlemeyi kesebiliyor; kısa parçalar en iyisi, yazarak da anlatabilirsin.',
    'Haklısın, sinir bozucu. Telefon uzun konuşmada dinlemeyi kesiyor; kısa kısa ya da yazarak devam edebilirsin.',
    'Pardon! Kesen telefonun ses tanıması; kısa parçalar hâlinde söylersen bütün sayılar gelir. Yazmak da olur.',
    'Kusura bakma, bu telefonun sınırı. Birkaç ders söyleyip bırak, sonra devam et; istersen yazabilirsin de.',
    'Özür dilerim! Uzun konuşmada telefon dinlemeyi kesebiliyor. Kısa söylemek ya da yazmak en sağlamı.',
  ],
  duzelt: [
    'Özet kartında satıra dokunup sayıyı düzeltebilirsin; bana “fiziği 25 yap” da diyebilirsin.',
    'İki yolu var: özet kartında satıra dokun ya da bana “matematik 40 değil 45” de.',
    'Özet kartındaki satıra dokunursan sayıyı değiştirebilirsin; “Türkçeyi 30 yap” demen de yeter.',
    'Kolay: bana “fiziği 25 yap” de ya da özet kartında satıra dokunup düzelt.',
    'Bana “kimya 20 değil 25” dersen düzeltirim; istersen özet kartında satıra dokunarak da olur.',
    'Söylemen yeter, mesela “pardon 6 yanlış”; özet kartındaki satıra dokunarak da düzeltebilirsin.',
    'Özet kartında satırın üstüne dokun, sayıyı değiştir. Ya da bana “matematiği 35 yap” de.',
    'Düzeltmek için bana “biyoloji 15 olacak” diyebilirsin; özet kartından da değiştirebilirsin.',
    'Özet kartında satıra dokunarak ya da “fizik 20 değil 25” diyerek düzeltebilirsin.',
    'Bana yeni sayıyı söyle, mesela “Türkçeyi 40 yap”; özet kartından düzeltmek de mümkün.',
    'Yanlışı bana “5 değil 6 yanlış” diye söyleyebilirsin; özet kartında satıra dokunmak da olur.',
    'İstersen özet kartında satıra dokun, istersen bana “tarihi 20 yap” de; ikisi de düzeltir.',
  ],
  denemeDuzelt: [
    'Özet kartında satıra dokunup düzeltebilirsin; bana “yanlış 6 olacak” da diyebilirsin.',
    'İki yolu var: özet kartında satıra dokun ya da bana “Türkçe 30 değil 32 doğru” de.',
    'Özet kartındaki satıra dokunursan sayıları değiştirebilirsin; “pardon 5 yanlış” demen de yeter.',
    'Kolay: bana “matematik 25 değil 28 doğru” de ya da özet kartında satıra dokunup düzelt.',
    'Bana “yanlış 4 olacak” dersen düzeltirim; istersen özet kartında satıra dokunarak da olur.',
    'Söylemen yeter, mesela “pardon 6 yanlış”; özet kartındaki satıra dokunarak da düzeltebilirsin.',
    'Özet kartında satırın üstüne dokun, sayıyı değiştir. Ya da bana “doğru 30 olacak” de.',
    'Düzeltmek için bana “fizik 5 değil 6 doğru” diyebilirsin; özet kartından da değiştirebilirsin.',
    'Özet kartında satıra dokunarak ya da “3 değil 4 yanlış” diyerek düzeltebilirsin.',
    'Bana yeni sayıyı söyle, mesela “28 doğruydu aslında”; özet kartından düzeltmek de mümkün.',
    'Yanlışı bana “5 değil 6 yanlış” diye söyleyebilirsin; özet kartında satıra dokunmak da olur.',
    'İstersen özet kartında satıra dokun, istersen bana “Türkçe 33 doğru olacak” de; ikisi de düzeltir.',
  ],
  gecmis: [
    "Burada bugünü anlatıyorsun; geçmiş günlerini Soru Takibi'nde görebilirsin.",
    "Önceki günler Soru Takibi'nde duruyor; burada yalnız bugünü yazıyoruz.",
    "Geçmişi buradan göremiyorum ama Soru Takibi'nde gün gün bakabilirsin.",
    "Eski kayıtların Soru Takibi'nde; bu sohbet bugün içindir.",
    "Dünü ve öncesini Soru Takibi'nde bulursun; burada bugünü topluyoruz.",
    "Kıyas için Soru Takibi'ne bak, günlerin orada sıralı.",
    "Burası bugünün defteri; önceki günler Soru Takibi'nde.",
    "Geçmiş günlerini Soru Takibi'nde görürsün; ben yalnız bugün anlattıklarını biliyorum.",
    "Soru Takibi'ni açarsan önceki günlerin hepsi orada.",
    "Ben geçmişi göremiyorum; Soru Takibi'nde günlerine tek tek bakabilirsin.",
    "Önceki kayıtlar için Soru Takibi'ne geç; burada bugünü anlatıyorsun.",
    "Bugünden öncesi Soru Takibi'nde; oradan bakıp kıyaslayabilirsin.",
  ],
  denemeGecmis: [
    "Burada bu denemeyi yazıyorum; önceki denemelerini Denemeler'de görebilirsin.",
    "Önceki denemeler Denemeler'de duruyor; burada yalnız bu denemeyi yazıyoruz.",
    "Eski denemeleri buradan göremiyorum ama Denemeler'de hepsine bakabilirsin.",
    "Geçmiş denemelerin Denemeler'de; bu sohbet yalnız bu deneme için.",
    "Kıyaslamak için Denemeler'e bak; önceki sonuçların orada.",
    "Burası bu denemenin defteri; öncekiler Denemeler'de.",
    "Ben yalnız bu denemeyi biliyorum; öncekileri Denemeler'de görürsün.",
    "Denemeler'i açarsan önceki sonuçların hepsi orada.",
    "Önceki denemeni Denemeler'de bulursun; orada ders ders kıyaslayabilirsin.",
    "Ben geçmişi göremiyorum; Denemeler'de eski denemelerine bakabilirsin.",
    "Eski denemeler için Denemeler'e geç; burada bu denemeyi anlatıyorsun.",
    "Bu denemeden öncekiler Denemeler'de; oradan bakıp kıyaslayabilirsin.",
  ],
  hedef: [
    'Hedefini şu an göremiyorum. Bugün hangi dersten kaç soru çözdün?',
    'Hedefini buradan göremiyorum. Bugün neler çözdün?',
    'Buradan hedefini göremiyorum ama çözdüklerini anlatırsan özete eklerim.',
    'Hedefine şu an bakamıyorum. Bugün hangi dersten kaç soru var?',
    'Hedefe buradan bakamıyorum. Sen çözdüklerini anlat, ben toplayayım.',
    'Hedefini bilmiyorum şu an; ben bugün ne çözdüğünü yazayım.',
    'Şu an hedefini bilmiyorum. Hangi dersten kaç soru çözdüğünü söyler misin?',
    'Hedefini göremiyorum ama bugünkü soruları burada topluyoruz.',
    'Buradan hedefini göremiyorum; bugün ne çözdüysen anlat yeter.',
    'Hedef bilgisi bana gelmedi. Hangi dersten başlayalım?',
    'Hedefine bakamıyorum ama çözdüklerin özete gelir. Neler çözdün?',
    'Hedefini göremiyorum; bugün çözdüğün soruları ders ders söyleyebilirsin.',
  ],
  // Kalan, Soru Takibi'nden gelen günlük hedefe kalan sorudur (bileşen verir); yoksa `hedef` ailesi.
  hedefKalan: [
    'Bugünkü hedefine {kalan} soru kaldı.',
    'Hedefe {kalan} soru kaldı, az kaldı sayılır.',
    'Bugün için {kalan} soru daha çözersen hedef tamam.',
    'Hedefine {kalan} soru var.',
    '{kalan} soru daha, sonra bugünkü hedef tamam.',
    'Hedefin dolmasına {kalan} soru kaldı.',
    'Bugünkü hedefe ulaşmak için {kalan} soru kaldı.',
    'Hesabıma göre hedefe {kalan} soru kaldı.',
    'Hedefine {kalan} soru uzaktasın.',
    'Kalan {kalan} soruyu da çözersen bugünkü hedef tamamlanır.',
    'Bugünkü hedefe daha {kalan} soru var.',
    'Hedefine kalan: {kalan} soru.',
  ],
  hedefBitti: [
    'Bugünkü hedefin tamam!',
    'Hedefini bugün çoktan doldurdun!',
    'Bugünkü hedef tamam, eline sağlık!',
    'Hedefe ulaştın bile!',
    'Bugünkü hedefin dolu, harika!',
    'Hedef tamamlandı, bugün iyi iş çıkardın!',
    'Bugün hedefini geçtin!',
    'Hedefin tamam; bundan sonrası bonus!',
    'Bugünkü hedefe ulaştın, tebrikler!',
    'Hedef bugün için tamam!',
    'Bugünün hedefini doldurdun!',
    'Hedefin tamam, gerisi artı!',
  ],
  denemeHedef: [
    'Hedefini şu an göremiyorum. Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Hedefini buradan göremiyorum. Deneme nasıl geçti, ders ders anlatır mısın?',
    'Buradan hedefine bakamıyorum ama sonuçlarını anlatırsan özete eklerim.',
    'Hedefini bilmiyorum şu an. Sen ders ders doğru ve yanlışlarını söyle.',
    'Hedefe buradan bakamıyorum. Denemeyi anlat, ben toplayayım.',
    'Şu an hedefini göremiyorum. Hangi dersten başlayalım?',
    'Hedefine bakamıyorum ama sonuçların özete gelir. Hangi derste kaç doğru var?',
    'Burada hedefini göremiyorum; denemede ne yaptıysan anlat yeter.',
    'Hedefini bilemiyorum ama denemeni yazabilirim. Ders ders söyler misin?',
    'Hedef bilgisi burada yok. Sonuçlarını anlatırsan özete eklerim.',
    'Buradan hedefini göremiyorum. Doğru ve yanlışlarını söyle, özete ekleyeyim.',
    'Hedefine bakamıyorum şu an; sen sonuçları anlat, ben yazayım.',
  ],
  tur: [
    "Deneme türünü Denemeler'deki ‘Rabi'ye anlat’ı açınca seçersin; burada günlük soruları yazıyorum.",
    "Burada günlük sorular var; deneme türünü Denemeler'deki ‘Rabi'ye anlat’ta seçersin.",
    "Tür seçimi Denemeler'deki ‘Rabi'ye anlat’ta; burası günlük sorular için.",
    "Deneme anlatmak istersen Denemeler'deki ‘Rabi'ye anlat’ı aç, tür orada seçiliyor.",
    "Burada tür yok, günlük soruları yazıyoruz; deneme için Denemeler'deki ‘Rabi'ye anlat’a geç.",
    "Deneme türünü Denemeler'deki ‘Rabi'ye anlat’ı açtığında seçebilirsin.",
    "Burası Soru Takibi; deneme türü Denemeler'deki ‘Rabi'ye anlat’ta seçilir.",
    "Tür, Denemeler'deki ‘Rabi'ye anlat’ı açınca çıkar; burada yalnız günlük sorular var.",
    "Denemeler'deki ‘Rabi'ye anlat’tan girersen türü orada seçersin.",
    "Burada deneme türü seçilmiyor; Denemeler'deki ‘Rabi'ye anlat’ı açman gerek.",
    "Günlük soruları burada, denemeleri Denemeler'deki ‘Rabi'ye anlat’ta yazıyoruz; tür de orada.",
    "Deneme türü için Denemeler'deki ‘Rabi'ye anlat’ı aç; burası bugünkü sorular için.",
  ],
  denemeTur: [
    'Tür bu sohbet boyunca sabit. Başka türü girmek için pencereyi kapatıp yeniden açınca o türü seçebilirsin.',
    'Bu sohbette tür değişmiyor; pencereyi kapatıp yeniden açarsan başka türü seçebilirsin.',
    'Tür sabit kalıyor. Farklı bir tür için pencereyi kapat, yeniden açınca seç.',
    'Bu sohbetin türü değişmez; yeniden açtığında istediğin türü seçebilirsin.',
    'Türü değiştirmek için pencereyi kapatıp yeniden açman yeter, başta seçiliyor.',
    'Tür sohbetin başında seçiliyor; başka tür için kapatıp yeniden aç.',
    'Burada tür sabit. Pencereyi yeniden açınca başka türü seçebilirsin.',
    'Bu sohbet seçtiğin türle sürer; diğer tür için pencereyi kapatıp yeniden aç.',
    'Türü buradan değiştiremiyorum; pencereyi kapatıp yeniden açınca seçim yeniden gelir.',
    'Tür sohbet boyunca aynı kalır. Başka bir türü yeniden açtığında seçersin.',
    'Farklı tür girmek istersen pencereyi kapat; yeniden açınca türü seçersin.',
    'Bu sohbette tür sabit; başka türü yeni bir sohbette seçebilirsin.',
  ],
  bos: [
    'Toplam soruyu söylediysen gerek yok; söylemediysen boşları da söyle ki toplamı doğru yazayım.',
    'Toplamı söylediysen boşlar kendiliğinden çıkar; söylemediysen boşları da ekle.',
    'Toplam soru sayısı yeterli; onu söylemediysen boşları da söyle ki toplam doğru olsun.',
    'Gerek yok, toplamı söylediysen boşları ben ayırırım; toplam yoksa boşları da söyle.',
    'Toplamı biliyorsam boşlar hesaplanır; toplam söylemediysen boşları da ekle.',
    'Toplam soruyu söylemen yeter; söylemediysen boşlar da lazım ki toplam doğru çıksın.',
    'Toplamı söylediysen boşlar bende; söylemediysen boşları da say.',
    'Boşları ayrıca söylemen gerekmez, toplamı söylediysen. Toplam yoksa boşları da söyle.',
    'Toplam soru belliyse boşlar kendiliğinden çıkar; değilse boşları da söyle.',
    'Toplamı söylersen yeter; söylemediysen boşları da eklersen toplam doğru yazılır.',
    'Toplam soru söylendiyse boşa gerek yok; söylenmediyse boşları da söyle.',
    'Toplamı verdiysen boşları ben bulurum; vermediysen boşları da söylemen iyi olur.',
  ],
  denemeBos: [
    'Gerek yok; denemede doğru ve yanlış yeter, boşları ben ayırırım.',
    'Boşlara gerek yok; doğru ve yanlışı söylemen yeter.',
    'Doğru ve yanlış yeterli, boşlar kendiliğinden çıkar.',
    'Gerek yok, boşları dersin soru sayısından ben hesaplarım.',
    'Sadece doğru ve yanlış yeter; boşları ben bulurum.',
    'Boşları söylemen gerekmiyor; doğru ve yanlışla hesaplanıyor.',
    'Doğru ve yanlış yeter; dersin soru sayısını bildiğim için boşlar çıkar.',
    'Gerek yok; doğru ve yanlış verince boş kalan kendiliğinden belli olur.',
    'Boşlar hesaplanıyor, sen doğru ve yanlışı söyle yeter.',
    'Doğru ve yanlış dışında bir şey gerekmez; boşları ben ayırırım.',
    'Boşları bana bırak; doğru ve yanlış yeterli.',
    'Gerek yok, doğru ve yanlış söylediğin an boşlar da belli.',
  ],
  okut: [
    "Burada sesle ya da yazarak anlatıyorsun; kâğıdı okutmak için deneme eklerken ‘Okut’ düğmesini kullanabilirsin.",
    "Kâğıt okutma burada yok; deneme eklerken ‘Okut’ düğmesi var. Burada anlatarak yazıyoruz.",
    "Okutmak istersen deneme eklerken ‘Okut’ düğmesine bas; burada sesle ya da yazarak anlatırsın.",
    "Burada okutma yok ama deneme eklerken ‘Okut’ düğmesiyle kâğıdı okutabilirsin.",
    "Kâğıdı okutmak için deneme eklerken ‘Okut’ düğmesini kullan; burası anlatmak için.",
    "Bu sohbette konuşarak ya da yazarak anlatıyorsun; okutma deneme eklerken ‘Okut’ düğmesinde.",
    "‘Okut’ düğmesi deneme eklerken çıkıyor; kâğıdı orada okutabilirsin.",
    "Okutma için deneme ekleme ekranındaki ‘Okut’ düğmesine bak; burada anlatarak gidiyoruz.",
    "Burada kâğıt okutamıyorum; deneme eklerken ‘Okut’ düğmesi işini görür.",
    "Kâğıdı okutmak istersen deneme eklerken ‘Okut’ düğmesini kullanabilirsin; burada anlatman yeter.",
    "Okutma deneme eklerken ‘Okut’ düğmesinde; burası sesle ya da yazıyla anlatmak için.",
    "Deneme eklerken ‘Okut’ düğmesine basarsan kâğıdı okutabilirsin; burada da anlatarak yazabiliriz.",
  ],
  denemeOkut: [
    "Burada sesle ya da yazarak anlatıyorsun; kâğıdı okutmak istersen deneme eklerken ‘Okut’ düğmesini kullanabilirsin.",
    "Kâğıt okutma burada yok; deneme eklerken ‘Okut’ düğmesi var. Burada sonuçları anlatarak yazıyoruz.",
    "Okutmak istersen deneme eklerken ‘Okut’ düğmesine bas; burada sesle ya da yazarak anlatırsın.",
    "Burada okutma yok ama deneme eklerken ‘Okut’ düğmesiyle karneyi okutabilirsin.",
    "Karneyi okutmak için deneme eklerken ‘Okut’ düğmesini kullan; burası anlatmak için.",
    "Bu sohbette konuşarak ya da yazarak anlatıyorsun; okutma deneme eklerken ‘Okut’ düğmesinde.",
    "‘Okut’ düğmesi deneme eklerken çıkıyor; karneyi orada okutabilirsin.",
    "Okutma için deneme ekleme ekranındaki ‘Okut’ düğmesine bak; burada anlatarak gidiyoruz.",
    "Burada kâğıt okutamıyorum; deneme eklerken ‘Okut’ düğmesi işini görür.",
    "Karneyi okutmak istersen deneme eklerken ‘Okut’ düğmesini kullanabilirsin; burada ders ders söylemen yeter.",
    "Okutma deneme eklerken ‘Okut’ düğmesinde; burası sesle ya da yazıyla anlatmak için.",
    "Deneme eklerken ‘Okut’ düğmesine basarsan karneyi okutabilirsin; burada da anlatarak yazabiliriz.",
  ],
  /**
   * Kötü geçen deneme moral bozukluğunun en sık sebebi; Pomodoro yerine denemeye
   * değinilir. Rabi soru inceleyemez: "yanlışlarına bakarız" gibi vaat yok.
   */
  denemeMoral: [
    'Tek bir deneme her şeyi belirlemez. Yanlışlarına bakınca bir sonraki daha iyi geçer.',
    'Kötü geçen deneme de çok şey öğretir. Biraz dinlen, sonra yanlışlarına bakarsın.',
    'Moralini bozma, her deneme bir prova. Sınava daha vakit var.',
    'Deneme kötü geçince üzülmek normal, ama bu senin seviyeni tek başına göstermez.',
    'Herkesin kötü denemesi olur; asıl önemli olan devam etmek.',
    'Deneme istediğin gibi geçmemiş olabilir; önemli olan yanlışların sebebini görmek.',
    'Deneme netleri iner çıkar, tek sonuca bakıp kendini üzme.',
    'Bu denemedeki yanlışlar sonraki denemede işine yarar.',
    'Biraz soluklan; denemeyi yarın sakin kafayla incelersin.',
    'Her deneme aynı geçmez, bunu bir ısınma say.',
    'Hangi soruda takıldığını görmek bile kazanç, deneme bunun için var.',
    'Moralini bozma. Bu deneme sana neyi çalışacağını gösterdi.',
  ],
  /** Yalnız deneme yapılmadıysa sorun yok; sonraki deneme için kapı açık kalır. */
  denemeYok: [
    'Tamam, sorun değil. Denemeye girince sonuçlarını burada anlatırsın.',
    'Olsun, deneme her gün olmaz zaten.',
    'Sorun değil, bir dahaki denemeye girince eklersin.',
    'Olsun, girdiğin zaman sonuçları birlikte yazarız.',
    'Hiç dert değil, soru çözmek de önemli.',
    'Anlaşıldı, yeni deneme olunca haber verirsin.',
    'Sıkıntı yok, deneme günü gelince konuşuruz.',
    'Olur öyle, denemeyi zamanı gelince çözersin.',
    'Sorun değil, hazır hissettiğinde girersin.',
    'Peki, sonraki denemeni merak ediyorum.',
    'Tamamdır, bugünlük deneme yok o zaman.',
    'Anladım, denemesiz gün de verimli geçebilir.',
  ],
  /**
   * Denemede "kimya yapmadım", "tarih coğrafya yok": o testler boş kalır. {liste} = "Tarih ve Coğrafya".
   * "Boş geçti" denmez (öğrenci dilinde "ders yapılmadı" demek).
   */
  denemedeDersYapilmadi: [
    'Tamam, {liste} yok. Başka ders var mı?',
    'Anlaştık, {liste} boş kalıyor. Sıradaki ders?',
    '{liste} boş kaldı, diğer derslere bakalım.',
    'Peki, {liste} boş. Sırada hangi ders var?',
    'Oldu, {liste} yok. Kalan derslerden söyleyeceğin var mı?',
    'Demek {liste} boş. Başka ders anlatacak mısın?',
    'Anlaşıldı, {liste} için bir şey yazmıyorum. Devam edelim.',
    'Sorun değil, {liste} boş kalsın. Ekleyeceğin başka ders var mı?',
    'Olsun, {liste} atlandı. Diğer derslere geçelim.',
    '{liste} olmadan devam ediyoruz.',
    'Not ettim, {liste} yok. Başka dersin varsa dinliyorum.',
    'Anladım, {liste} bu sefer yok. Kalanları söyle bakalım.',
  ],
  /** Soru kipinde "fizik çözmedim", "tarih coğrafya yok". */
  soruDersYapilmadi: [
    'Tamam, {liste} başka güne kaldı. Çözdüğün başka ders var mı?',
    'Olur, {liste} yarına kalsın. Başka ne çözdün?',
    '{liste} bugün yok demek. Hangi dersleri çözdün?',
    'Peki, {liste} bu sefer yok. Başka derse baktın mı?',
    'Anlaştık, {liste} bugün yok. Başka neler var?',
    'Sorun değil, {liste} başka zamana kaldı. Neler çözdün peki?',
    'Olsun, {liste} sonra hallolur. Diğer derslere geçelim.',
    'Hiç dert etme, {liste} kaçmıyor. Diğerlerini söyle.',
    'Anlaşıldı, {liste} bugünlük yok. Başka dersin var mı?',
    '{liste} başka güne kalsın. Çözdüğün dersleri söyle bakalım.',
    'Bugünlük {liste} dinlensin biraz. Sırada ne var?',
    'Anladım, {liste} olmadan da gün geçer. Başka hangi ders vardı?',
  ],

  // ── Kapanış soruları (veri özetinden sonraki ikinci balon) ─────────────
  /** "Bu kadar mı?" gibi "evet"in bitti demek olduğu soru yok: "evet" onaydır, Rabi devamını sorar. */
  kapanis: [
    'Başka var mı?',
    'Başka ne çözdün?',
    'Eklemek istediğin başka bir şey var mı?',
    'Sırada başka ders var mı?',
    'Üstüne eklediğin bir ders var mı?',
    'Devamı varsa dinliyorum.',
    'Unuttuğun bir ders kaldı mı?',
    'Farklı bir derse de baktın mı?',
    'Sırada ne var?',
    'Hepsi bu kadarsa ‘Kaydet’e basabilirsin.',
    'Çözdüğün diğer dersler varsa onları da anlat.',
    'Kalanları da anlatır mısın?',
  ],
  denemeKapanis: [
    'Başka ders var mı?',
    'Kalan dersleri de söyler misin?',
    'Bitirdiysen ‘Denemeye geç’e basabilirsin.',
    'Sırada hangi ders var?',
    'Diğer derslerin doğru ve yanlışları nasıl?',
    'Başka ders ekleyecek misin?',
    'Devamı varsa dinliyorum, yoksa ‘Denemeye geç’e basabilirsin.',
    'Unuttuğun bir ders kaldı mı?',
    'Kalan derslerden hangisiyle devam edelim?',
    'Hepsi bu kadarsa sıra ‘Denemeye geç’te.',
    'Diğer dersleri de alalım mı?',
    'Bir sonraki dersi söyle bakalım.',
  ],
  /** Seçili denemenin bütün dersleri (ya da grupları) söylendi: kalan ders sorulmaz (YDT tek derslidir). */
  denemeTamamKapanis: [
    'Bütün dersler tamam görünüyor; kontrol edip ‘Denemeye geç’e basabilirsin.',
    'Hepsi geldi! Bir göz atıp ‘Denemeye geç’e bas.',
    'Denemenin tüm dersleri özette; sıra ‘Denemeye geç’te.',
    'Eksik ders kalmadı. Sayılar doğruysa ‘Denemeye geç’e dokun.',
    'Tüm dersler yerinde, ‘Denemeye geç’le forma taşıyabilirsin.',
    'Bu denemedeki her ders özette; düzeltecek yer yoksa ‘Denemeye geç’.',
    'Hepsini söyledin, eline sağlık! ‘Denemeye geç’e basman yeter.',
    'Dersler tamamlandı; son bir bakış, sonra ‘Denemeye geç’.',
    'Tamamı özette. Hazırsan ‘Denemeye geç’e basabilirsin.',
    'Kalan ders yok; ‘Denemeye geç’ seni bekliyor.',
    'Bütün sonuçlar elimde; ‘Denemeye geç’le devam edebilirsin.',
    'Her şey tamam gibi; yanlış bir sayı görürsen dokunup düzelt, sonra ‘Denemeye geç’.',
  ],

  // ── Birikime bağlı niyet cevapları ─────────────────────────────────────
  /** Veda edildi ama özette kaydedilmemiş sayı var: pencere kapanınca birikim gider. */
  vedaVeriyle: [
    '‘Kaydet’e basmayı unutma, görüşürüz!',
    'Kapatmadan önce ‘Kaydet’e bas, sonra görüşürüz.',
    'Görüşürüz! Çıkmadan ‘Kaydet’e dokunmayı unutma.',
    'Hoşça kal! Sayılar kaybolmasın, önce ‘Kaydet’e bas.',
    'Kendine iyi bak; gitmeden ‘Kaydet’e basarsan hepsi güne yazılır.',
    'Önce ‘Kaydet’, sonra dinlenme. Görüşürüz!',
    'Emeğine sağlık! ‘Kaydet’e basıp çıkabilirsin.',
    'Yarın görüşürüz; ‘Kaydet’e basmadan kapatırsan bunlar gider.',
    'İyi dinlenmeler! Son iş: ‘Kaydet’.',
    'Görüşmek üzere! Kapatmadan ‘Kaydet’e bir dokun.',
    'Hadi sana iyi dinlenmeler; ‘Kaydet’e basmayı unutma.',
    'Güle güle! Özettekiler ‘Kaydet’le güne yazılır, unutma.',
  ],
  denemeVedaVeriyle: [
    '‘Denemeye geç’e basmayı unutma, görüşürüz!',
    'Kapatmadan önce ‘Denemeye geç’e bas, sonra görüşürüz.',
    'Görüşürüz! Çıkmadan ‘Denemeye geç’e dokunmayı unutma.',
    'Hoşça kal! Sonuçlar kaybolmasın, önce ‘Denemeye geç’e bas.',
    'Kendine iyi bak; gitmeden ‘Denemeye geç’le sonuçları forma taşı.',
    'Önce ‘Denemeye geç’, sonra dinlenme. Görüşürüz!',
    'Emeğine sağlık! ‘Denemeye geç’e basıp devam edebilirsin.',
    'Yarın görüşürüz; ‘Denemeye geç’e basmadan kapatırsan bunlar gider.',
    'İyi dinlenmeler! Son iş: ‘Denemeye geç’.',
    'Görüşmek üzere! Kapatmadan ‘Denemeye geç’e bir dokun.',
    'Hadi sana iyi dinlenmeler; ‘Denemeye geç’e basmayı unutma.',
    'Güle güle! Sonuçlar ‘Denemeye geç’le denemene geçer, unutma.',
  ],
  /** "Bu kadar" dendi ama özet boş: ekranda ‘Kaydet’ düğmesi yoktur, ondan söz edilmez. İki kipte de. */
  bittiBos: [
    'Tamam, bugünlük özete bir şey girmedi; istersen kapatabilirsin.',
    'Peki. Özette bir şey yok, böyle kapatabilirsin.',
    'Anlaştık, bu sefer yazacak bir şey çıkmadı.',
    'Olsun, özet boş kaldı. Anlatmak istediğinde beni açman yeter.',
    'Sorun değil, bir şey eklemedik. Sonra yine gel.',
    'Tamamdır, özete bir şey yazmadım. Hazır olunca anlatırsın.',
    'Hiç dert değil, yazacak bir şey yoksa kapatabilirsin.',
    'Bugün özet boş; ne zaman istersen anlatırsın.',
    'Şimdilik yazılacak bir şey yok, kapatabilirsin.',
    'Anladım, özete bir şey girmedi; pencereyi kapatabilirsin.',
    'Olur, bir dahakine anlatırsın.',
    'Sorun yok, özet boş; kapatınca bir şey kaybolmaz.',
  ],
  /** "Kaydettin mi?" ama özet boş: kart henüz yoktur. İki kipte de. */
  kayitBos: [
    'Henüz özete bir şey girmedi; anlattıkça özet kartı açılır.',
    'Daha yazılacak bir şey yok. Ne çözdüğünü söylersen özete eklerim.',
    'Şu an özet boş; bir şey anlatınca kart burada açılır.',
    'Kaydedecek bir şey yok henüz; önce sayıları anlatman lazım.',
    'Özet kartı daha açılmadı, çünkü henüz bir sonuç söylemedin.',
    'Ortada henüz bir şey yok; dersleri ve sayıları anlatınca özete eklenir.',
    'Henüz değil, çünkü özete bir şey girmedi. Anlatmaya başlayabilirsin.',
    'Özet boş duruyor; söylediklerin oraya gelince kaydedebilirsin.',
    'Daha bir şey söylemedin ki; anlatınca özette görürsün.',
    'Kart henüz boş. İlk dersi söylersen dolmaya başlar.',
    'Şimdilik özette bir şey yok; anlattıkların orada birikir.',
    'Boş bir özeti kaydetmeye gerek yok; önce neler yaptığını anlat.',
  ],
  /** Denemede "kaç net yaptım?" ve özette sonuç var: net, söylenen derslerin doğru/yanlışından hesaplanır. */
  denemeNetHesap: [
    'Söylediğin derslerle {net} net ediyor.',
    'Şu ana kadar anlattıklarınla toplam {net} net.',
    'Hesapladım: söylediğin dersler toplam {net} net.',
    'Doğru ve yanlışlarına göre {net} net yapmışsın.',
    'Söylediklerin {net} net tutuyor.',
    'Toplamda {net} net; eksik ders varsa onu da ekleyince değişir.',
    'Özetteki derslerle {net} net çıkıyor.',
    'Şimdilik {net} net; başka ders eklersen değişir.',
    '{net} net! Söylediğin derslerin toplamı bu.',
    'Anlattığın dersleri topladım: {net} net.',
    'Doğrulardan yanlışların payını düşünce {net} net kalıyor.',
    'Bu sonuçlarla {net} net yapıyorsun.',
  ],

  // ── Kayıt dışı sayı ve anlaşılmayan ────────────────────────────────────
  kayitDisiSayi: [
    'Bu sayıyı yazmıyorum; ben çözdüğün soruları tutuyorum. Hangi dersten kaç soru çözdün?',
    'Bunu not almıyorum, bana çözdüğün soru sayısı lazım. Hangi dersten kaç soru?',
    'O sayı buraya girmiyor; hangi dersten kaç soru çözdüğünü söyler misin?',
    'Bu sayıyı buraya eklemiyorum. Hangi dersten kaç soru çözdün?',
    'Ben yalnız çözdüğün soruları sayıyorum. Hangi dersten kaç soru oldu?',
    'Bunu bir kenara bırakalım; hangi dersten kaç soru çözdün?',
    'Bu sayı özete girmiyor. Çözdüğün soruları ders ders söyler misin?',
    'Onu yazamıyorum ama soru sayılarını yazarım. Hangi dersten kaç soru?',
    'Güzel bilgi ama özete yalnız soru sayıları giriyor. Hangi dersten kaç soru çözdün?',
    'Bunu tutmuyorum; bana soru sayın lazım. Ders adıyla söyler misin?',
    'Ben burada yalnız çözdüğün soruları topluyorum. Hangi dersten kaç tane?',
    'O sayıyı geçiyorum; asıl merak ettiğim, hangi dersten kaç soru çözdün?',
  ],
  /** Öğrencinin ne söylediği varsayılmaz (puan, sıralama, kıyas olabilir); toplam net ise kabul edilir, adı geçmez. */
  denemeKayitDisiSayi: [
    'Bu sayıyı yazmıyorum; denemeyi ders ders doğru ve yanlışla tutuyorum. Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Bu sayı özete girmiyor, ben derslerin doğru ve yanlışını yazıyorum. Hangi derste kaç doğru, kaç yanlış?',
    'Bunu not almıyorum; bana ders adı, doğru ve yanlış lazım. Hangi derste kaç doğru, kaç yanlış?',
    'Anladım ama o sayıyı yazmıyorum. Ders ders kaç doğru, kaç yanlış yaptın?',
    'Deneme için her dersin doğru ve yanlışı lazım. Hangi derste kaç doğru, kaç yanlış?',
    'Bunu eklemiyorum. Deneme sonucunu ders ders, kaç doğru kaç yanlış diye anlatır mısın?',
    'Özete yalnız doğru ve yanlış sayıları giriyor. Hangi derste kaç doğru, kaç yanlış?',
    'Bu sayı burada işime yaramıyor; her ders için kaç doğru, kaç yanlış?',
    'Tamam ama bana ders ders sonuç lazım: kaç doğru, kaç yanlış?',
    'Onu yazamıyorum. Hangi dersten başlayalım, kaç doğru kaç yanlış?',
    'Bunu bir kenara koyalım; derslerde kaç doğru, kaç yanlış var?',
    'O sayıyı geçiyorum, ders ders gidelim: kaç doğru, kaç yanlış?',
  ],
  /** Soru kipinde hiçbir veri, niyet ya da eksik bilgi bulunamadı: yalnız soru kipinde geçerli örnekler. */
  anlasilmayanOrnek: [
    'Bunu anlayamadım. Mesela “80 matematik” ya da “Türkçe 30 soru 4 yanlış” diyebilirsin.',
    'Bunu tam anlayamadım. Mesela “40 matematik” gibi ders ve soru sayısı söyleyebilirsin.',
    'Tam anlayamadım. Örneğin “fizik 25 soru” diyebilirsin.',
    'Kusura bakma, anlayamadım. Mesela “kimya 30 soru 4 yanlış” gibi söyleyebilirsin.',
    'Orayı kaçırdım, anlayamadım. Kısaca “50 matematik” ya da “biyoloji 20 soru” yeter.',
    'Ne demek istediğini anlayamadım. Mesela “tarih 20” diye dener misin?',
    'Söylediğin yeri anlayamadım, bir daha söyler misin? Mesela “Türkçe 40 soru”.',
    'Dersle sayıyı çıkaramadım, anlayamadım; mesela “coğrafya 25” yeter.',
    'Ne dediğini tam anlayamadım. Mesela “60 geometri, 5 yanlış” diyebilirsin.',
    'Hmm, anlayamadım. Birkaç dersi de sayabilirsin: “edebiyat 35, felsefe 20”.',
    'Pardon, bunu anlayamadım. “Matematikten 40 soru çözdüm” gibi anlatabilirsin.',
    'Burayı anlayamadım. Doğrusu yanlışıyla da olur: “kimya 20 soru 15 doğru 5 yanlış”.',
    'Kafam karıştı, anlayamadım. Sayıyı önce de söyleyebilirsin: “25 tarih”.',
  ],
  /** Deneme kipinde hiçbir veri bulunamadı: yalnız deneme kipinde geçerli (doğru/yanlışlı) örnekler. */
  denemeAnlasilmayanOrnek: [
    'Bunu anlayamadım. Mesela “Türkçe 30 doğru 4 yanlış” diyebilirsin.',
    'Bunu tam anlayamadım. Ders ders söyle; mesela “matematik 25 doğru 6 yanlış”.',
    'Tam anlayamadım. Örneğin “fizik 5 doğru 1 yanlış” diyebilirsin.',
    'Kusura bakma, anlayamadım. İki sayı da olur: “Türkçe 32 5”, önce doğru sonra yanlış.',
    'Sonuçları ayıramadım, anlayamadım. Mesela “kimya 6 doğru 1 yanlış, biyoloji 4 doğru 2 yanlış”.',
    'Ne demek istediğini anlayamadım. “tarih 4 doğru 1 yanlış” gibi söyler misin?',
    'Orasını anlayamadım, tekrar eder misin? Mesela “sosyal 15 doğru 3 yanlış”.',
    'Hmm, anlayamadım. Yanlışın yoksa “coğrafya 5 doğru” demen yeter.',
    'Kulaklarım kaçırdı galiba, anlayamadım. Fen ya da sosyali toplu da söyleyebilirsin: “fen 12 doğru 4 yanlış”.',
    'Burayı anlayamadım. Önce dersi, sonra doğru ve yanlışı söyle: “biyoloji 5 doğru 1 yanlış”.',
    'Affedersin, anlayamadım. Mesela “din kültürü 4 doğru 1 yanlış” diyebilirsin.',
    'Doğru ve yanlışı çıkaramadım, anlayamadım. Kısaca “geometri 10 doğru 2 yanlış” yeter.',
  ],
  /**
   * Kısa anlaşılmayan parça (birkaç sözcük): tırnaksız, iki noktadan sonra anılır
   * (cümlenin ortasına gömülünce sözdizimi dağılıyordu). Parça küçük harfle
   * başlayabileceği için hiçbir söyleyiş yer tutucuyla başlamaz. İki kipte de
   * kullanılır: "ders ve sayıyla söyle" denmez (denemede doğru/yanlış gerekir).
   */
  anlasilmayanKisa: [
    'Şurayı anlayamadım: {parca}.',
    'Kusura bakma, şunu anlayamadım: {parca}.',
    'Şu kısmı anlayamadım: {parca}. Bir daha söyler misin?',
    'Bir yeri anlayamadım: {parca}. Başka türlü söyleyebilir misin?',
    'Şurada takıldım, anlayamadım: {parca}.',
    'Bunu anlayamadım: {parca}. Onu yazmadım.',
    'Şunu tam anlayamadım: {parca}. Biraz daha açık söyler misin?',
    'Bir parçayı anlayamadım: {parca}.',
    'Kulağıma takıldı, anlayamadım: {parca}.',
    'Şu kısım bana karışık geldi, anlayamadım: {parca}.',
    'Yalnız şunu anlayamadım: {parca}.',
    'Hmm, şunu anlayamadım: {parca}. Tekrar eder misin?',
  ],
  /** Uzun anlaşılmayan parça: yalnız ilk birkaç sözcüğü anılır ({bas} "…" ile biter, hep sonda durur). */
  anlasilmayanUzun: [
    'Şurayı anlayamadım: {bas}',
    'Bir yeri anlayamadım: {bas}',
    'Kusura bakma, şu kısmı anlayamadım: {bas}',
    'Şunu tam anlayamadım: {bas}',
    'Şununla başlayan yeri anlayamadım: {bas}',
    'Mesajının bir kısmını anlayamadım: {bas}',
    'Şuradan sonrasını anlayamadım: {bas}',
    'Uzun bir kısmı anlayamadım, şöyle başlıyordu: {bas}',
    'Bir yerde takıldım, anlayamadım: {bas}',
    'Şu kısmı anlayamadım, onu yazmadım: {bas}',
    'Bir daha söyler misin? Şurayı anlayamadım: {bas}',
    'Hmm, şurası karışık geldi, anlayamadım: {bas}',
  ],

  // ── Veri özetleri (veri başta, kapanış sözü değişir) ───────────────────
  soruTekDersSonuclu: OZET_SONLARI.map((son) => `{ders} {toplam} soru, {dogru} doğru {yanlis} yanlış. ${son}`),
  // Veri noktayla ayrılır: "Matematik 40 soru, tamam, yazdım." gibi virgül yığılması olmasın.
  soruTekDers: OZET_SONLARI.map((son) => `{ders} {toplam} soru. ${son}`),
  soruCokDers: OZET_SONLARI.map((son) => `{dersler} soru. ${son}`),
  soruCokDersFazla: OZET_SONLARI.map((son) => `{dersler} soru ve {kalan} ders daha. ${son}`),
  denemeToplamNet: OZET_SONLARI.map((son) => `Toplam {net} net. ${son}`),
  denemeToplamNetBaslikli: OZET_SONLARI.map((son) => `{baslik}, toplam {net} net. ${son}`),
  denemeDersOzeti: OZET_SONLARI.map((son) => `{ozet} ${son}`),
  denemeDersOzetiBaslikli: OZET_SONLARI.map((son) => `{baslik}: {ozet} ${son}`),
  soruTekDersSonucluDuzeltme: DUZELTME_SONLARI.map((son) => `{ders} {toplam} soru, {dogru} doğru {yanlis} yanlış. ${son}`),
  soruTekDersDuzeltme: DUZELTME_SONLARI.map((son) => `{ders} {toplam} soru. ${son}`),
  denemeDersOzetiDuzeltme: DUZELTME_SONLARI.map((son) => `{ozet} ${son}`),
  denemeDersOzetiBaslikliDuzeltme: DUZELTME_SONLARI.map((son) => `{baslik}: {ozet} ${son}`),

  // ── Yönlendirme ve uyarılar ────────────────────────────────────────────
  /** Soru Takibi'nde deneme anlatıldı: hedef Denemeler'deki ‘Rabi'ye anlat’. */
  yanlisYerDeneme: [
    "Burası günlük sorular için; denemeni Denemeler'deki ‘Rabi'ye anlat’ sohbetinden ekleyebilirsin.",
    "Deneme sonuçlarını Denemeler'deki ‘Rabi'ye anlat’ sohbetinde topluyoruz.",
    "Denemeyi buraya yazamıyorum; Denemeler'deki ‘Rabi'ye anlat’ sohbetinden girebilirsin.",
    "Soru Takibi denemeyi almıyor; denemen için Denemeler'deki ‘Rabi'ye anlat’a geçebilirsin.",
    "Denemeler için ayrı bir sohbet var: Denemeler'deki ‘Rabi'ye anlat’.",
    "Deneme sonuçların için doğru yer Denemeler'deki ‘Rabi'ye anlat’.",
    "Bu bir deneme sonucu gibi; Denemeler'deki ‘Rabi'ye anlat’ sohbetinde ders ders eklersin.",
    "Denemeyi burada tutamıyorum; Denemeler'deki ‘Rabi'ye anlat’ tam bunun için var.",
    "Günlük sorularla denemeyi karıştırmayalım; denemeyi Denemeler'deki ‘Rabi'ye anlat’ sohbetine söylersin.",
    "Deneme için Denemeler'deki ‘Rabi'ye anlat’ı kullanman yeterli.",
    "Denemen kaybolmasın; Denemeler'deki ‘Rabi'ye anlat’ sohbetinden eklersen orada durur.",
    "Bunu Denemeler'deki ‘Rabi'ye anlat’ sohbetine söylersen deneme olarak eklenir.",
  ],
  /** Denemeler'de günlük soru anlatıldı: hedef Soru Takibi'ndeki ‘Rabi'ye anlat’. */
  yanlisYerSoru: [
    "Burası denemeler için; günlük sorularını Soru Takibi'ndeki ‘Rabi'ye anlat’ sohbetinden ekleyebilirsin.",
    "Günlük soruları Soru Takibi'ndeki ‘Rabi'ye anlat’ sohbetinde topluyoruz.",
    "Günlük soru sayılarını buraya yazamıyorum; Soru Takibi'ndeki ‘Rabi'ye anlat’ sohbetinden girebilirsin.",
    "Denemeler günlük soruyu almıyor; onlar için Soru Takibi'ndeki ‘Rabi'ye anlat’a geçebilirsin.",
    "Günlük sorular için ayrı bir sohbet var: Soru Takibi'ndeki ‘Rabi'ye anlat’.",
    "Günlük çözdüklerin için doğru yer Soru Takibi'ndeki ‘Rabi'ye anlat’.",
    "Bu günlük soru gibi; Soru Takibi'ndeki ‘Rabi'ye anlat’ sohbetinde ders ders eklersin.",
    "Buraya yalnız deneme yazıyorum; Soru Takibi'ndeki ‘Rabi'ye anlat’ tam günlük sorular için var.",
    "Denemeyle günlük soruları karıştırmayalım; onları Soru Takibi'ndeki ‘Rabi'ye anlat’ sohbetine söylersin.",
    "Soru Takibi'ndeki ‘Rabi'ye anlat’ı açarsan günlük sorularını oradan ekleyebilirsin.",
    "Emeğin boşa gitmesin; günlük soruları Soru Takibi'ndeki ‘Rabi'ye anlat’ sohbetinden eklersen orada durur.",
    "Bunu Soru Takibi'ndeki ‘Rabi'ye anlat’ sohbetine söylersen günlük soru olarak eklenir.",
  ],
  /** Seçili denemede olmayan ders: kaydedilmez. {liste} = "Edebiyat, Felsefe" (çoğul olabilir: "onu" denmez). */
  denemedeYok: [
    '{liste} bu denemede yok.',
    'Bu denemede {liste} yok, yazmadım.',
    'Seçili denemede {liste} yok.',
    'Bu denemenin dersleri arasında {liste} yok.',
    'Eklemedim, çünkü seçili türde {liste} yok.',
    'Seçtiğin denemede {liste} yok, geçtim.',
    'O kısmı atladım; bu denemede {liste} yok.',
    'Bu deneme türünde {liste} yok; tür doğruysa o kısmı geçebilirsin.',
    'Seçtiğin türde {liste} yok; farklı bir denemeyse türü yukarıdan değiştirebilirsin.',
    'Seçili türde {liste} yok, o kısım özete girmedi.',
    'Ders listesinde {liste} yok, o yüzden geçtim.',
    'Seçili denemenin listesinde {liste} yok.',
  ],
  /** Dersin soru sayısını aşan sonuç kaydedilmez. {liste} = "Türkçe en fazla 40 soru, Matematik en fazla 40 soru". */
  fazlaSoru: [
    '{liste}.',
    'Bir kontrol eder misin? {liste}.',
    'Sayı fazla görünüyor: {liste}.',
    'Yazamadım, soru sayısını aşıyor: {liste}.',
    'Yanlış duymuş olabilirim: {liste}.',
    'Ekleyemedim, sınırı geçiyor: {liste}.',
    'Bir bakar mısın? Sayı yüksek kaldı: {liste}.',
    'Bu kadar soru yok: {liste}.',
    'Yazmadım, çünkü sınır şöyle: {liste}.',
    'Tekrar söyler misin? {liste}.',
    'Herhalde bir sayı karıştı: {liste}.',
    'Sayılara bir daha bakalım: {liste}.',
  ],
  /** Denemede Fen/Sosyal için yalnız net söylendi: doğru ve yanlış istenir. {grup} = "Fen" | "Sosyal" (cümle başında). */
  grupNetYerineDogruYanlis: [
    '{grup} için doğru ve yanlışlarını söyler misin?',
    '{grup} netini değil, doğru ve yanlışını yazıyorum. Kaçar tane?',
    'Net yerine {grup} doğru ve yanlışını söyler misin?',
    '{grup} testinde kaç doğru, kaç yanlış vardı?',
    'Özete net değil doğru-yanlış yazıyorum; {grup} kaç doğru, kaç yanlış?',
    'Yalnız net yetmiyor; {grup} doğru ve yanlışlarını ayrı ayrı söyler misin?',
    '{grup} kısmında kaç doğru, kaç yanlış yaptın?',
    'Burada {grup} netini değil, doğru ve yanlış sayılarını tutuyorum; kaçar tane?',
    'Söylersen özete eklerim: {grup} testinde kaç doğru, kaç yanlış var?',
    'Netten geri gidemem; {grup} kısmında kaç doğru, kaç yanlış çıktı?',
    '{grup} sonucunu net yerine doğru ve yanlışla söyler misin?',
    '{grup} kaç doğru, kaç yanlış? Net zaten ondan çıkar.',
  ],
  /** Fen/Sosyal için doğru + yanlış, grubun soru sayısını aşıyor. */
  grupSoruSayisiniAsiyor: [
    '{grup} için doğru ve yanlış toplamı soru sayısını aşıyor.',
    'Bir sayı karışmış olabilir: {grup} toplamı soru sayısını aşıyor.',
    '{grup} testinde o kadar soru yok; toplam fazla geldi.',
    '{grup} sonuçları denemedeki soru sayısını aşıyor.',
    'Bir kontrol eder misin? {grup} toplamı biraz fazla görünüyor.',
    '{grup} kısmında sayılar fazla geldi, yanlış mı duydum?',
    'Yazamadım, {grup} doğru ve yanlış toplamı soru sayısından fazla.',
    '{grup} toplamı soruları geçiyor; bir sayı karışmış olabilir.',
    'Yanlış duymuş olabilirim; {grup} sonuçları soru sayısını aşıyor.',
    'Sayılara bir daha bakalım: {grup} doğru artı yanlış fazla çıktı.',
    'Bu kadar soru yok; {grup} için söylediklerin sınırı geçiyor.',
    '{grup} sonucu bu hâliyle fazla; doğru ve yanlışı tekrar söyler misin?',
  ],
  /** Soru kipinde ya da belirsiz yerde yalnız "Fen"/"Sosyal": hangi ders olduğu sorulur. {grup} hep cümle başında. */
  grupHangiDers: [
    '{grup} derslerinden hangisi olduğunu söyler misin?',
    'Hangi dersti, {grup} içinden hangisi?',
    '{grup} derken hangi dersi kastettin?',
    'Her dersi ayrı tutuyorum; {grup} derslerinden hangisini çözdün?',
    '{grup} sorularını hangi derse yazayım?',
    '{grup} yerine dersin adını söyleyebilir misin?',
    '{grup} içinde birkaç ders var; hangisiydi?',
    '{grup} biraz geniş kaldı, hangi ders olduğunu söyler misin?',
    '{grup} dersleri ayrı ayrı yazılıyor; hangisiydi?',
    'Söylersen özete eklerim: {grup} derslerinden hangisi?',
    '{grup} dediğin ders tam olarak hangisi?',
    '{grup} demişsin; hangi ders olduğunu da söyler misin?',
  ],
  /** Bu mesajla günlük hedef tamamlanıyor; sayılar ‘Kaydet’e basılınca güne yazılır. */
  hedefTamam: [
    'Bugünkü hedefin tamam!',
    'Kaydedince bugünkü hedefin tamamlanıyor!',
    'Bugünkü hedefi tutturdun, eline sağlık!',
    'Hedef tamam, harika iş! ‘Kaydet’e basmayı unutma.',
    'Tebrikler, hedefi geçtin!',
    'Günlük hedefe ulaştın, kutlarım!',
    'Hedefini tamamladın, emeğine sağlık!',
    'Bu sayılarla günlük hedefini yakaladın!',
    'Hedefin tamam; ‘Kaydet’le güne yazalım!',
    'Bugün için koyduğun hedef tamam!',
    'Hedef cebinde, tebrikler!',
    'İşte bu! Hedefin tamam.',
  ],
  /** Denemede hem toplu grup sonucu hem o gruptan ayrı ders söylendi. Öğrenci "toplu grup sonucu" terimini bilmez. */
  topluVeAyriDers: [
    'Hem genel sonucu hem ayrı söylediğin dersi özete ekledim.',
    'Grubun toplamını da ayrıca söylediğin dersi de not aldım.',
    'Toplu sonuç ve ayrı ders, ikisi de özette.',
    'Genel sonucu ve tek dersi ayrı satırlarda yazdım.',
    'İkisini de aldım: grubun genel sonucu ve tek ders.',
    'Toplamı ve ayrı dersi özette görebilirsin.',
    'Genel sonucun yanında ayrı söylediğin ders de duruyor.',
    'Hem grup toplamı hem tek ders özete girdi.',
    'Grubun toplamını da, ayrı söylediğin dersi de kaçırmadım.',
    'Genel sonuç ve tek ders birlikte özette; kontrol etmek istersen aşağıda.',
    'Toplu sonucu da ayrı dersi de aldım, özette ikisi de var.',
    'Grubun genel sonucunu ve ayrı söylediğin dersi özete koydum.',
  ],

  // ── Deneme türü ────────────────────────────────────────────────────────
  /** Tür seçildi ya da seçili tür söylendi. {sablon} = "TYT". */
  denemeTuruSecildi: [
    '{sablon}, tamam. Ders ders doğru ve yanlışlarını anlat.',
    '{sablon} seçili. Ders ders doğru ve yanlışlarını söyle.',
    'Tamamdır, {sablon}. Şimdi ders ders anlat bakalım.',
    '{sablon} için hazırım. Hangi derste kaç doğru, kaç yanlış?',
    'Güzel, {sablon}. Derslerin doğru ve yanlışlarını bekliyorum.',
    '{sablon}, anlaşıldı. Ders ders sonuçlarını sayabilirsin.',
    '{sablon} tamam, kulağım sende.',
    'Peki, {sablon}. Aklına gelen dersten başla.',
    'Anlaştık, {sablon}. Ders sonuçlarını anlat bakalım.',
    'Tamam, {sablon}. İstediğin sırayla anlatabilirsin.',
    '{sablon} hazır. İlk dersin sonucu ne?',
    'Oldu, {sablon}. Nasıl geçti, sayılarla anlat.',
  ],
  /** Seçili türden farklı bir tür söylendi: tür değişmez, seçili olan söylenir. */
  denemeTuruFarkli: [
    'Şu an {sablon} seçili. Ders ders doğru ve yanlışlarını anlat ya da yukarıdan türü değiştir.',
    'Yukarıda {sablon} seçili. İstersen türü değiştir ya da ders sonuçlarını söyle.',
    'Seçili olan şu an {sablon}. Başka bir denemeyse yukarıdan değiştir, değilse dersleri anlat.',
    'Ben {sablon} seçili diye biliyorum; farklıysa türü yukarıdan değiştirebilirsin.',
    'Dikkat, burada {sablon} seçili. Farklı bir denemeyse önce türü değiştir.',
    '{sablon} seçiliyken başka tür ekleyemem; yukarıdan değiştirebilirsin.',
    'Hangisi doğru? Üstte {sablon} seçili; gerekirse türü değiştir.',
    'Seçili tür şu an {sablon}. Aynıysa derslere geç, farklıysa yukarıdan değiştir.',
    'Karışmasın: seçili tür {sablon}. Başka bir denemeye girdiysen türü yukarıdan değiştir.',
    'Bu sohbette {sablon} seçili; tür yanlışsa yukarıdan düzeltebilirsin.',
    'Tür olarak {sablon} seçili; değiştirmek istersen yukarıya bak.',
    'Şu an seçili olan {sablon}; farklı bir denemeyse yukarıdan değiştir.',
  ],

  // ── Eksik bilgi soruları ───────────────────────────────────────────────
  /** Süre söylendi; özete soru sayısı girer. */
  sureYerineSoru: [
    'Emeğine sağlık! Süreyi değil soru sayısını not alıyorum; hangi dersten kaç soru çözdün?',
    'Güzel çalışmışsın! Süreyi yazmıyorum, soru sayısını alayım: hangi dersten kaç soru?',
    'Eline sağlık! O sürede hangi dersten kaç soru çözdün?',
    'Vay, epey oturmuşsun! Peki kaç soru çözdün, hangi derslerden?',
    'Süre güzel ama bana soru sayısı lazım. Hangi dersten kaç soru?',
    'Ben saatleri değil soruları sayıyorum; hangi dersten kaç tane?',
    'Helal olsun! Şimdi sayılara geçelim: hangi dersten kaç soru?',
    'Emeğine sağlık! Süre yerine soru sayısını söyle: hangi dersten kaç tane?',
    'Çalışma süren güzel. Özete ise soru sayısı giriyor; hangi dersten kaç soru?',
    'Süreyi geçiyorum; hangi dersten kaç soru çözdün?',
    'Bu kadar sürede kaç soru çözdün, hangi derslerden?',
    'Süper! Peki bu sürede kaç soruya baktın, ders ders?',
  ],
  /** Test adedi söylendi; özete soru sayısı girer. */
  testYerineSoru: [
    'Test sayısını değil soru sayısını not alıyorum. Toplam kaç soruydu, hangi dersten?',
    'Güzel! O testler toplam kaç soruydu, hangi dersten?',
    'Özete test değil soru sayısı giriyor. Hangi dersten toplam kaç soru çözdün?',
    'Testlerin soru sayısı farklı olabiliyor; toplam kaç soruydu, hangi dersten?',
    'Test adedini tutmuyorum, soru sayısı lazım. Hangi dersten toplam kaç soru?',
    'Eline sağlık! Hepsini toplayınca kaç soru oluyor, hangi dersten?',
    'Test sayısını yazamıyorum; hangi dersten kaç soru çözdün?',
    'Mesela 20 soruluk iki test 40 soru eder; seninkiler kaç soruydu, hangi dersten?',
    'Süper! Toplam soru sayısını ve dersi söyler misin?',
    'Kaç test çözdüğünü anladım; şimdi toplam soru sayısını ve dersi söyler misin?',
    'Testler güzel! Soru olarak kaç tane, hangi dersten?',
    'Test sayısı yerine soru sayısını söylersen özete eklerim: hangi dersten kaç soru?',
  ],
  /** Soru kipinde yalnız ders söylendi. {dersDen} = "Matematik'ten". */
  dersSoruSayisi: [
    '{dersDen} kaç soru çözdün?',
    'Peki, {dersDen} kaç soru oldu?',
    '{dersDen} toplam kaç soru yaptın?',
    'Güzel! {dersDen} kaç soru çözdüğünü söyler misin?',
    'Bugün {dersDen} kaç soruya baktın?',
    'Söyle bakalım, {dersDen} kaç soru hallettin?',
    'Yanlışların varsa onları da ekle; {dersDen} kaç soru çözdün?',
    'Özete {dersDen} kaç soru yazayım?',
    'Tamam, {dersDen} kaç tane soru?',
    'Harika! {dersDen} kaç soruyla uğraştın?',
    'Süper, {dersDen} kaç soru topladın?',
    '{dersDen} çözdüğün soruları say bakalım, kaç tane?',
  ],
  /** Deneme kipinde yalnız ders/grup söylendi. {dersDe} = "Kimya'da". */
  dersDogruYanlis: [
    '{dersDe} kaç doğru, kaç yanlış yaptın?',
    'Sonuçlar nasıl geldi, {dersDe} kaç doğru kaç yanlış çıktı?',
    'Peki, {dersDe} doğru ve yanlışların kaç?',
    '{dersDe} durum nasıl, kaç doğru kaç yanlış?',
    'Dinliyorum, {dersDe} kaç doğrun, kaç yanlışın var?',
    'Güzel, {dersDe} kaç doğru ve kaç yanlış yaptığını söyler misin?',
    '{dersDe} nasıl geçti, kaç doğru kaç yanlış?',
    'Hadi {dersDe} sayıları alalım: kaç doğru, kaç yanlış?',
    'Tamam, {dersDe} sonuç ne: kaç doğru, kaç yanlış?',
    '{dersDe} kaçta kaç, yani kaç doğru kaç yanlış?',
    '{dersDe} doğru ve yanlışını söylersen özete eklerim: kaç doğru, kaç yanlış?',
    'Söyle bakalım, {dersDe} kaç doğru vardı, kaç yanlış?',
  ],
  /**
   * Denemede ders + tek çıplak sayı: doğru mu diye sorulur ("evet" cevabı doğru sayılır).
   * {ornekYanlis} örneğin dersin soru sayısını aşmaması için çağıranca hesaplanır.
   */
  dersTekSayiDogruMu: [
    '{ders} {sayi} doğru mu? Yanlışla birlikte söyler misin, mesela “{ders} {sayi} doğru {ornekYanlis} yanlış”.',
    '{ders} için {sayi} doğru mu? Mesela “{ders} {sayi} doğru {ornekYanlis} yanlış” diyebilirsin.',
    'Söylediğin {sayi}, {ders} doğru sayısı mı? Öyleyse “{ders} {sayi} doğru {ornekYanlis} yanlış” gibi söyle.',
    'Tek sayı geldi: {ders} {sayi} doğru mu? Yanlışını da ekle, mesela “{ders} {sayi} doğru {ornekYanlis} yanlış”.',
    'Bu {sayi}, {ders} doğrusu mu? Yanlışını da söyler misin, mesela “{ders} {sayi} doğru {ornekYanlis} yanlış”.',
    'Emin olmak için soruyorum: {ders} {sayi} doğru mu? Mesela “{ders} {sayi} doğru {ornekYanlis} yanlış” de.',
    'Eğer {ders} {sayi} doğruysa yanlış kaç? Mesela “{ders} {sayi} doğru {ornekYanlis} yanlış” diyebilirsin.',
    'Yanlış anlamayayım, {ders} {sayi} doğru mu? Mesela “{ders} {sayi} doğru {ornekYanlis} yanlış” diye anlatabilirsin.',
    'Bir sorayım: {ders} {sayi} doğru mu? Yanlışın da varsa “{ders} {sayi} doğru {ornekYanlis} yanlış” diyebilirsin.',
    'Karışmasın diye soruyorum, {ders} {sayi} doğru mu? “{ders} {sayi} doğru {ornekYanlis} yanlış” gibi söylersen özete eklerim.',
    'Acaba {ders} {sayi} doğru sayısını mı kastettin? İkisini birlikte “{ders} {sayi} doğru {ornekYanlis} yanlış” diye söyle.',
    'Buradaki {sayi}, {ders} doğrusu mu? Yanlışla beraber “{ders} {sayi} doğru {ornekYanlis} yanlış” diyebilirsin.',
  ],
  /** Denemede bağlanamayan sayı düzeltmesi. {ornekYanlis} örnek 40 soruluk matematiği aşmasın diye hesaplanır. */
  duzeltmeHangiDersDeneme: [
    'Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Bu {sayi} hangi dersin? Ders adıyla söyler misin, mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Neyi düzelteceğimi bilemedim. Hangi ders? Mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Hangi dersin doğrusunu ya da yanlışını değiştireyim? Mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Bu düzeltme hangi ders için? Şöyle söyle: “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Hangi derste değişiklik yapalım? Mesela “matematik {sayi} doğru {ornekYanlis} yanlış” diyebilirsin.',
    'Önce hangi ders olduğunu söyler misin? Mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Bunu hangi derse yazayım? Dersiyle anlat, mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Düzeltmeyi hangi derse yapayım? Şöyle söyleyebilirsin: “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Sayı tamam, ders eksik. Hangisiydi? Mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Karışmasın, dersiyle birlikte söyler misin? Mesela “matematik {sayi} doğru {ornekYanlis} yanlış”.',
    'Hangi ders olduğunu bilmeden dokunmayayım; mesela “matematik {sayi} doğru {ornekYanlis} yanlış” der misin?',
  ],
  /** Soru kipinde bağlanamayan sayı düzeltmesi. */
  duzeltmeHangiDersSoru: [
    'Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik {sayi}”.',
    'Hangi dersin sayısını {sayi} yapayım? Mesela “matematik {sayi}” diyebilirsin.',
    'Bu {sayi} hangi ders içindi? Mesela “matematik {sayi}”.',
    'Neyi düzelteceğimi bilemedim. Hangi ders? Mesela “matematik {sayi}”.',
    'Hangi derste değişiklik yapalım? Mesela “matematik {sayi}” de.',
    'Önce dersin adını söyler misin? Mesela “matematik {sayi}”.',
    'Düzeltme hangi ders için? Kısaca “matematik {sayi}” yeter.',
    'Bunu hangi derse yazayım? Kısaca “matematik {sayi}” diyebilirsin.',
    'Sayı tamam, ders eksik. Hangisiydi? Mesela “matematik {sayi}”.',
    'Karışmasın, dersiyle söyler misin? “Matematik {sayi}” gibi.',
    'Hangi ders olduğunu bilmeden dokunmayayım; mesela “matematik {sayi}” der misin?',
    'Doğru dersi düzelteyim: hangisiydi? Mesela “matematik {sayi}”.',
  ],
  /**
   * Bağlanamayan tek sayılık düzeltme ama son kaydın dersi belli ("Matematik 25 doğru
   * 5 yanlış" → "35 olacak"): "hangi ders?" diye sorulmaz, sayının hangi alana ait
   * olduğu sorulur. {dersDe} = "Matematik'te".
   */
  duzeltmeHangiAlanSoru: [
    '{dersDe} {sayi} neyin sayısı: toplam soru mu, doğru mu, yanlış mı?',
    '{dersDe} hangisini {sayi} yapayım: toplamı mı, doğruyu mu, yanlışı mı?',
    'Karışmasın: {dersDe} {sayi} toplam mı, doğru mu, yoksa yanlış mı?',
    '{dersDe} {sayi} olan ne, toplam soru mu, doğru mu, yanlış mı?',
    'Bu {sayi}, {dersDe} toplam soru mu, doğru sayısı mı, yanlış sayısı mı?',
    'Hangisi {sayi} olacak, {dersDe} toplam mı, doğru mu, yanlış mı?',
    '{dersDe} {sayi} olacak olan hangisi: toplam, doğru, yanlış?',
    'Tam anlayayım: {dersDe} {sayi} toplam soru mu, doğru mu, yanlış mı?',
    'Yanlış yere yazmayayım; {dersDe} {sayi} toplam mı, doğru mu, yanlış mı?',
    '{sayi} sayısını {dersDe} nereye yazayım: toplama mı, doğruya mı, yanlışa mı?',
    'Bir sorayım, {dersDe} {sayi} toplam soru mu, doğru mu, yanlış mı?',
    '{dersDe} {sayi} derken toplamı mı, doğruyu mu, yanlışı mı kastettin?',
  ],
  duzeltmeHangiAlanDeneme: [
    '{dersDe} {sayi} doğru mu, yanlış mı?',
    '{dersDe} hangisini {sayi} yapayım, doğruyu mu yanlışı mı?',
    'Karışmasın: {dersDe} {sayi} doğru mu, yoksa yanlış mı?',
    'Bu {sayi}, {dersDe} doğru sayısı mı, yanlış sayısı mı?',
    'Hangisi {sayi} olacak, {dersDe} doğru mu yanlış mı?',
    '{dersDe} {sayi} olan ne, doğrular mı yanlışlar mı?',
    'Tam anlayayım: {dersDe} {sayi} doğru mu, yanlış mı?',
    'Yanlış yere yazmayayım; {dersDe} {sayi} doğru mu, yanlış mı?',
    '{sayi} sayısını {dersDe} nereye yazayım, doğruya mı yanlışa mı?',
    'Bir sorayım, {dersDe} {sayi} doğru mu yoksa yanlış mı?',
    '{dersDe} {sayi} derken doğruyu mu, yanlışı mı kastettin?',
    '{dersDe} {sayi} hangisi için: doğru mu, yanlış mı?',
  ],
  /** Soru kipinde yalnız sayı ("40", "40 soru"). Az sayıda da yerinde kalsın diye "güzel" denmez. */
  derssizSayi: [
    '{sayi} soru hangi dersten?',
    'Eline sağlık! {sayi} soru hangi dersten?',
    'Hangi dersten {sayi} soru çözdün?',
    'Anladım, bu {sayi} soru hangi dersten?',
    '{sayi} soruyu hangi derse yazayım?',
    'Sayı tamam da, {sayi} soru hangi dersin?',
    'Ders adı eksik kaldı: {sayi} soru hangi dersten?',
    'Hangi dersti bu {sayi} soru?',
    'Dersini söylemedin: {sayi} soru hangi derstendi?',
    'Hangi derse yazayım bu {sayi} soruyu?',
    'Peki {sayi} soru hangi derstendi?',
    'Bu {sayi} soruyu hangi dersten çözdün?',
  ],
  /** Denemede ders adı olmadan sonuç. */
  denemeDerssizSonuc: [
    'Hangi dersin sonucu bu? Dersiyle söyler misin, mesela “matematik 30 doğru 5 yanlış”.',
    'Bu sonuç hangi dersin? Dersiyle söyle, mesela “matematik 30 doğru 5 yanlış”.',
    'Ders adını kaçırdım; hangi dersti? Mesela “matematik 30 doğru 5 yanlış” diyebilirsin.',
    'Doğru ve yanlış tamam ama hangi ders? Mesela “Türkçe 32 doğru 4 yanlış”.',
    'Sayılar tamam ama ders yok. Hangi ders? Mesela “fizik 5 doğru 1 yanlış”.',
    'Bunu hangi derse yazayım? Dersiyle söyler misin, mesela “matematik 30 doğru 5 yanlış”.',
    'Hangi dersten bu sonuç? Şöyle söyleyebilirsin: “sosyal 15 doğru 3 yanlış”.',
    'Önce dersin adı lazım; mesela “kimya 6 doğru 1 yanlış” gibi söyler misin?',
    'Bu doğru ve yanlışlar hangi dersin? “Matematik 30 doğru 5 yanlış” gibi söyleyebilirsin.',
    'Ders olmadan yazamıyorum. Hangi ders? Mesela “matematik 30 doğru 5 yanlış”.',
    'Hangi derste bu sonucu aldın? Dersiyle söyle: “tarih 4 doğru 1 yanlış”.',
    'Dersin adı eksik kaldı; “matematik 30 doğru 5 yanlış” gibi söyler misin?',
  ],
  /** Soru kipinde ders adı olmadan sonuç. */
  soruDerssizSonuc: [
    'Hangi dersten? Dersiyle söyler misin, mesela “matematik 40 soru 5 yanlış”.',
    'Hangi dersin soruları bunlar? Dersiyle söyle, mesela “matematik 40 soru 5 yanlış”.',
    'Ders adını da ekler misin? Mesela “fizik 20 soru 3 yanlış” diyebilirsin.',
    'Bunu hangi derse yazayım? Mesela “matematik 40 soru 5 yanlış”.',
    'Sayılar tamam ama ders yok. Hangi ders? Mesela “matematik 40 soru 5 yanlış”.',
    'Hangi dersten çözdün bunları? Mesela “Türkçe 30 soru 4 yanlış”.',
    'Ders adı eksik kaldı. Hangi ders? Mesela “matematik 40 soru 5 yanlış”.',
    'Bu sonuç hangi dersin? Şöyle söyleyebilirsin: “kimya 25 soru 2 yanlış”.',
    'Hangi dersti bu? Dersiyle söylersen hemen özete eklerim: “matematik 40 soru 5 yanlış”.',
    'Dersini söylemedin; hangisiydi? Mesela “tarih 15 soru 1 yanlış”.',
    'Ders olmadan bir yere yazamıyorum; mesela “matematik 40 soru 5 yanlış” der misin?',
    'Bir ders adı lazım; “matematik 40 soru 5 yanlış” gibi söyler misin?',
  ],
} as const satisfies Record<string, readonly string[]>

export type CevapAilesi = keyof typeof CEVAP_HAVUZU

/** Basit 32 bit FNV-1a karması: aynı girdi her zaman aynı sayıyı verir. */
function karma(metin: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < metin.length; i++) {
    h ^= metin.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/**
 * Aileden bir söyleyiş seçer; rastgelelik yok, aynı girdi aynı cümleyi verir.
 *
 * Çift sıralı mesajlar havuzun çift, tek sıralılar tek konumlarından seçer: art
 * arda iki mesaj (sıra n ve n+1) aynı aileden asla aynı cümleyi almaz. Konum
 * içindeki seçimi (aile + tohum) karması ve sıra kaydırır; tohum mesaj metnidir,
 * böylece her sohbetin ilk cevabı da hep aynı olmaz.
 */
export function cevapSec(aile: CevapAilesi, sira: number, tohum = ''): string {
  const { tek, j } = secimKonumu(aile, sira, tohum)
  return CEVAP_HAVUZU[aile][2 * j + tek]!
}

/** Sıranın tek/çift konum kümesi, kümenin boyu ve kümedeki ilk aday. */
function secimKonumu(aile: CevapAilesi, sira: number, tohum: string): { tek: number; adet: number; j: number } {
  const havuz: readonly string[] = CEVAP_HAVUZU[aile]
  const s = Math.floor(Math.abs(sira)) || 0
  const tek = s % 2
  const adet = tek ? Math.floor(havuz.length / 2) : Math.ceil(havuz.length / 2)
  return { tek, adet, j: (karma(`${aile}|${tohum}`) + Math.floor(s / 2)) % adet }
}

export type YerTutucular = Readonly<Record<string, string | number>>

/** `{ad}` yer tutucularını doldurur; verilmeyen yer tutucu olduğu gibi kalır (test yakalar). */
export function doldur(kalip: string, degerler: YerTutucular = {}): string {
  return kalip.replace(/\{(\w+)\}/g, (tum, ad: string) => (ad in degerler ? String(degerler[ad]) : tum))
}

/** Art arda gelince aynı duyulan onay açılışları tek açılış sayılır. */
const ONAY_ACILISLARI = new Set(['tamam', 'tamamdır', 'peki', 'oldu', 'olur', 'anlaştık', 'anlaşıldı', 'anladım'])

/** Cümlenin ilk sözcüğü (küçük harf); "Tamam/Tamamdır/Peki/Oldu…" hepsi `tamam`. */
export function acilisSozcugu(metin: string): string {
  const ilk = (metin.trim().split(/[\s,.!?;:…]+/)[0] ?? '').toLocaleLowerCase('tr-TR')
  return ONAY_ACILISLARI.has(ilk) ? 'tamam' : ilk
}

/** Rabi'nin bir önceki cevabı; yalnız `oncekiCevaptanKacinarak` çalışırken doludur. */
let oncekiCevap: { acilislar: ReadonlySet<string>; balonlar: readonly string[] } | null = null

/**
 * `uret` içindeki her seçim, Rabi'nin bir önceki cevabıyla aynı açılışı ("Tamam…"
 * → "Tamam…", "Başka…" → "Başka…") ve aynı cümleyi (tür çipinin cümlesi →
 * "tyt'ye girdim" cevabı) seçmez (kullanıcı istedi, 2026-12-12). Eşzamanlı ve
 * deterministik: aynı girdi aynı cevabı verir; bittiğinde eski durum geri gelir.
 */
export function oncekiCevaptanKacinarak<T>(onceki: readonly string[] | undefined, uret: () => T): T {
  if (!onceki?.length) return uret()
  const eski = oncekiCevap
  oncekiCevap = { acilislar: new Set(onceki.map(acilisSozcugu).filter(Boolean)), balonlar: onceki }
  try {
    return uret()
  } finally {
    oncekiCevap = eski
  }
}

/** Yer tutucuyla başlayan kalıbın açılışı veridir (ders adı, sayı): açılış denetimine girmez. */
function oncekiyleCakisir(kalip: string, metin: string): boolean {
  if (!oncekiCevap) return false
  if (oncekiCevap.balonlar.some((balon) => balon.includes(metin))) return true
  return !kalip.startsWith('{') && oncekiCevap.acilislar.has(acilisSozcugu(metin))
}

/**
 * Seç ve doldur. Aday, sıranın tek/çift kümesinden sırayla denenir: art arda iki
 * mesajın aynı aileden aynı cümleyi almaması (küme ayrımı) korunur. `uygun`
 * verilirse yalnız ona uyan söyleyiş seçilir (ör. veri yanındaki karşılamada
 * "dinliyorum" yok); hiçbiri uymazsa ilk aday kalır.
 */
export function cevapUret(
  aile: CevapAilesi,
  sira: number,
  tohum = '',
  degerler: YerTutucular = {},
  uygun?: (soyleyis: string) => boolean,
): string {
  const havuz: readonly string[] = CEVAP_HAVUZU[aile]
  const { tek, adet, j } = secimKonumu(aile, sira, tohum)
  let yedek: string | undefined
  for (let k = 0; k < adet; k++) {
    const kalip = havuz[2 * ((j + k) % adet) + tek]!
    const metin = doldur(kalip, degerler)
    if (uygun && !uygun(metin)) continue
    yedek ??= metin
    if (!oncekiyleCakisir(kalip, metin)) return metin
  }
  return yedek ?? doldur(havuz[2 * j + tek]!, degerler)
}

/** Ailenin doldurulmuş tüm söyleyişleri (testler "havuzdan biri mi" diye bakar). */
export function aileSoyleyisleri(aile: CevapAilesi, degerler: YerTutucular = {}): string[] {
  return CEVAP_HAVUZU[aile].map((kalip) => doldur(kalip, degerler))
}

/** Metin, ailenin (doldurulmuş) söyleyişlerinden birini içeriyor mu? */
export function aileyeAitMi(metin: string, aile: CevapAilesi, degerler: YerTutucular = {}): boolean {
  return aileSoyleyisleri(aile, degerler).some((soyleyis) => metin.includes(soyleyis))
}

/** Yer tutucusuz ailenin herhangi bir söyleyişini yakalayan desen (testlerdeki yönlendirme denetimi için). */
export function aileDeseni(aile: CevapAilesi): RegExp {
  const kacis = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(CEVAP_HAVUZU[aile].map(kacis).join('|'))
}

/** Bir balon parçası: aile adı ya da aile + yer tutucu değerleri. */
export type AileParcasi = CevapAilesi | readonly [CevapAilesi, YerTutucular]

/**
 * Balon, verilen ailelerin söyleyişlerinin sırayla (boşlukla) birleşimi mi?
 * Testler sabit metin yerine "doğru ailelerden, doğru bilgiyle" kurulduğunu sınar.
 */
export function havuzdanKuruluMu(metin: string, parcalar: readonly AileParcasi[]): boolean {
  if (parcalar.length === 0) return metin === ''
  const [ilk, ...kalan] = parcalar
  const [aile, degerler] = typeof ilk === 'string' ? [ilk, {}] : ilk!
  return aileSoyleyisleri(aile, degerler).some((soyleyis) =>
    kalan.length === 0 ? metin === soyleyis : metin.startsWith(`${soyleyis} `) && havuzdanKuruluMu(metin.slice(soyleyis.length + 1), kalan),
  )
}
