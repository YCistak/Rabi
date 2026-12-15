/**
 * Rabi'nin sabit cevap havuzu ("Rabi'ye anlat" sohbeti).
 *
 * Kullanıcı Rabi'nin hep aynı cümleleri söylemesinden şikâyet etti (2026-12-11):
 * her sabit cevap bir **aile**dir ve ailede en az 12 söyleyiş bulunur. Seçim
 * rastgele değil, deterministiktir (`cevapSec`): testler kararlı kalır; oturum
 * hafızası (`oturumdaKacinarak`) Rabi'nin son cevaplarındaki cümleyi yeniden seçtirmez.
 * - Arayüzde olmayanı tarif etme: deneme kartı salt okunurdur ve tek ✕ bütün
 *   denemeyi kaldırır; deneme türü başlıktaki düğmeyle değişir.
 * - Rabi kural tabanlıdır: "öğreniyorum" gibi yapay zekâ sözü yok.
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
  'Listeye aldım.',
  'Eline sağlık, not aldım.',
  'Hemen özete ekledim.',
  'Not ettim, listede.',
  'Emeğine sağlık, özete ekledim.',
  'Yazdım, özette görebilirsin.',
  'Özete geçti bile.',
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
  'Şimdiki hâli bu.',
  'Düzelttim, özette de değişti.',
  'Hemen değiştirdim.',
  'Haklısın, düzelttim.',
  'Özette de yeni hâli duruyor.',
  'Tamamdır, değişti.',
  'Şimdi doğru oldu.',
  'İyi ki söyledin, düzelttim.',
  'Yeni hâliyle özette.',
  'Hallettim, yeni sayı yerinde.',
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
    'Bir sayı yanlışsa bana söyle düzelteyim, yoksa ‘Denemeye geç’e bas.',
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
    "Satırı özet kartındaki ✕ ile silebilirsin; daha önceki günler Soru Takibi'nde.",
    "Silmeyi ben yapamıyorum ama özet kartındaki ✕ işaretiyle sen silebilirsin; önceki günler Soru Takibi'nde.",
    "O satırı özet kartındaki ✕ işaretine basıp kaldırabilirsin; kayıtlı günler Soru Takibi'nde değişir.",
    "Ben silemem, sen silersin: özet kartında satırın yanındaki ✕ işareti. Eski günler için Soru Takibi'ne bak.",
    "Özet kartında kaldırmak istediğin satırın ✕ işaretine dokunman yeter; geçmiş günleri Soru Takibi'nde düzeltebilirsin.",
    "Ben silemiyorum ama özet kartında satırın ✕ işaretine basınca gider; eski günler Soru Takibi'nde.",
    "Silmek için özet kartındaki ✕ işaretini kullan; önceki günlerin Soru Takibi'nde duruyor.",
    "Kolay: özet kartında o satırın ✕ işaretine dokun. Kayıtlı günleri Soru Takibi'nden değiştirebilirsin.",
    "Buradan silemiyorum; özetteki satırın ✕ işaretine dokunabilirsin. Önceden kayıtlı günleri Soru Takibi'nde bulursun.",
    "Özet kartındaki satırın ✕ işaretine dokunursan gider; eski günler için Soru Takibi'ne geçebilirsin.",
    "O iş özet kartında: satırın ✕ işaretine dokun. Kayıtlı bir günü Soru Takibi'nde değiştirebilirsin.",
    "Silemiyorum, kusura bakma; özet kartındaki ✕ işaretine dokunarak kaldırabilirsin. Geçmiş günler Soru Takibi'nde.",
  ],
  denemeSil: [
    'Tek dersi buradan silemiyorum; özet kartındaki ✕ bütün denemeyi kaldırır. Tek dersi ‘Denemeye geç’ten sonra formda düzeltebilirsin.',
    'Özet kartındaki ✕ işareti tüm denemeyi siler, tek bir dersi değil. Yalnız bir dersi değiştireceksen bana yeni sayısını söyle.',
    'Buradan tek ders silemiyorum; karttaki ✕ bütün denemeyi sıfırlar. İstersen ‘Denemeye geç’le forma geçip o dersi boşaltabilirsin.',
    'Deneme kartında tek bir ✕ var, ona basınca bütün deneme gider. Tek dersi düzeltmek için yeni sonucunu söylemen yeter.',
    "Sohbette silme yapamıyorum; özet kartındaki ✕ tüm denemeyi kaldırır. Eski bir denemeyi sileceksen Denemeler'e bakabilirsin.",
    'Bütün denemeyi baştan almak istersen özet kartındaki ✕ işaretine dokun; tek ders için ‘Denemeye geç’ten sonraki form daha kolay.',
    'Karttaki ✕ işareti denemenin tamamını kaldırır. Sadece bir ders yanlışsa bana doğrusunu söyle, üstüne yazayım.',
    'Tek bir dersi kaldırmak burada yok; özet kartındaki ✕ tüm denemeyi siler. ‘Denemeye geç’ deyince formda istediğin dersi boşaltırsın.',
    'Hepsini sileceksen özet kartındaki ✕ işareti işini görür. Yalnız bir dersin sayısını değiştireceksen bana yeniden söylemen yeter.',
    'Dikkat, özet kartındaki ✕ tek dersi değil bütün denemeyi siler. Tek dersi ‘Denemeye geç’le formda düzenleyebilirsin.',
    "Önceki denemeleri Denemeler'den silebilirsin; bu sohbetteki ✕ ise anlattığın denemenin tamamını kaldırır.",
    'Benden silme çıkmıyor; özet kartındaki ✕ bütün denemeyi temizler. Yalnız bir dersi düzelteceksen yeni doğru ve yanlışını söyle.',
  ],
  kapatma: [
    '‘Kaydet’e basmadan kapatırsan anlattıkların silinir; çıkarken sana yine sorarım.',
    'Kapatırsan gider, evet. Ama önce sana sorarım; ‘Kaydet’e basarsan kalır.',
    '‘Kaydet’e basmazsan anlattıkların kaybolur; kapatmadan önce seni uyarırım.',
    'Kaydetmeden çıkarsan silinir. Merak etme, çıkarken bir kez daha sorarım; ‘Kaydet’ yeterli.',
    'Anlattıkların ‘Kaydet’e basana kadar geçici; kapatırsan gider, ama önce sorarım.',
    'Kapatırken seni uyarırım; ‘Kaydet’e basmadıysan anlattıkların silinir.',
    '‘Kaydet’e basınca kalıcı olur; basmadan kapatırsan silinir, çıkarken de hatırlatırım.',
    'Evet, ‘Kaydet’e basmazsan kaybolur; çıkarken bir kez daha soruyorum zaten.',
    'Özetteki ‘Kaydet’e basmadan çıkarsan anlattıkların gider; çıkışta sana sorarım.',
    'Kaybolmasın istiyorsan ‘Kaydet’e bas; basmadan kapatırsan silinir, önce uyarırım.',
    'Kapatırsan anlattıkların silinir, ‘Kaydet’e basarsan kalır. Kapatmadan önce soruyorum zaten.',
    'Çıkmadan önce ‘Kaydet’e bas; basmadan kapatırsan anlattıkların gider, yine de kapatırken sorarım.',
  ],
  denemeKapatma: [
    '‘Denemeye geç’e basmadan çıkarsan bu sonuçlar silinir; kapatırken sana yine sorarım.',
    'Sonuçları forma taşımadan pencereyi kapatırsan gider; önce ‘Denemeye geç’e dokun, zaten çıkarken uyarırım.',
    'Burada anlattıkların ‘Denemeye geç’ deyince forma geçer; demeden kapatırsan kaybolur, çıkarken hatırlatırım.',
    'Pencereyi ‘Denemeye geç’e basmadan kapatırsan sonuçlar gider; merak etme, kapatırken bir kez daha sorarım.',
    'Söylediğin dersler şimdilik bu ekranda; ‘Denemeye geç’ demeden çıkarsan silinir, ama önce sorarım.',
    'Çıkarken seni uyarırım; ‘Denemeye geç’e basmadıysan söylediğin sonuçlar kaybolur.',
    'Forma geçmeden çıkarsan hepsi silinir. Önce ‘Denemeye geç’e bas; yine de kapatırken soruyorum.',
    'Evet, ‘Denemeye geç’e dokunmadan çıkarsan sonuçlar gider; kapatırken mutlaka sorarım.',
    'Ders sonuçların boşa gitmesin; ‘Denemeye geç’e basmadan kapatırsan silinir, çıkarken uyarırım.',
    'Aşağıdaki ‘Denemeye geç’e basmadıkça sonuçlar formda değil; kapatınca kaybolur, çıkışta sorarım.',
    'Kapatınca bu deneme bilgileri gider; saklamak için ‘Denemeye geç’e bas, kapatırken zaten soruyorum.',
    'Önce ‘Denemeye geç’e bas ki sonuçlar forma geçsin; basmadan kapatırsan silinir.',
  ],
  ozet: [
    'Anlattıklarını aşağıdaki özet kartında topluyorum; oradan tek tek kontrol edebilirsin.',
    'Hepsi aşağıdaki özet kartında; bir göz at, yanlış bir sayı varsa bana söyle.',
    'Özet kartına bakarsan ne anlattığını ders ders görürsün.',
    'Aşağıdaki özet kartında yazıyor; eksik ya da yanlış bir şey görürsen bana söylemen yeter.',
    'Söylediklerin özet kartında sıralı duruyor, oradan kontrol edebilirsin.',
    'Anlattıklarının hepsi aşağıdaki özet kartında birikiyor.',
    'Aşağı bakarsan özet kartını görürsün; ne söylediysen orada.',
    'Bütün dersler aşağıdaki özet kartında; eksik varsa söylemen yeter.',
    'Şimdiye kadar söylediklerin aşağıdaki özet kartında sıralı duruyor.',
    'Anlattıkların aşağıda, özet kartında birikiyor; kontrol etmek istersen orada.',
    'Göz atmak istersen özet kartı aşağıda; bir sayı yanlışsa bana söyle, düzelteyim.',
    'Ne yazdığımı aşağıdaki özet kartında görebilirsin, ders ders orada.',
  ],
  /** Soru kipinde "toplam kaç soru oldu": kart ders ders gösterir, toplamı göstermez; toplam söylenir. */
  ozetToplam: [
    'Şu ana kadar toplam {toplam} soru; ders ders aşağıdaki özet kartında.',
    'Toplam {toplam} soru oldu; hangi dersten kaç tane olduğu özet kartında.',
    'Hepsini toplayınca {toplam} soru ediyor; ayrıntısı aşağıdaki özet kartında.',
    'Anlattıklarınla {toplam} soru oldu. Dersleri özet kartında görebilirsin.',
    'Bugün anlattığın soruların toplamı {toplam}; ders ders özet kartına bak.',
    'Saydım: {toplam} soru. Özet kartında her ders ayrı satırda.',
    '{toplam} soruya ulaştın; ders dağılımı aşağıdaki özet kartında.',
    'Özet kartındaki derslerin toplamı {toplam} soru.',
    'Şimdilik {toplam} soru; yanlış bir satır görürsen özet kartında dokunup düzeltebilirsin.',
    'Toplamda {toplam} soru anlattın; özet kartında tek tek duruyor.',
    'Hesapladım, {toplam} soru. Hangi dersten kaç tane, özet kartında yazıyor.',
    'Bütün derslerle {toplam} soru yapıyor; ayrıntılar özet kartında.',
  ],
  /** Denemede "ne yazdın": deneme kartı salt okunur, karttan düzeltme vaat edilmez. */
  denemeOzet: [
    'Anlattığın dersler aşağıdaki özet kartında; bir sayı yanlışsa bana söyle.',
    'Hepsi özet kartındaki deneme bölümünde duruyor, ders ders göz atabilirsin.',
    'Aşağıdaki özet kartında söylediğin derslerin doğru ve yanlışları var.',
    'Deneme sonuçların özet kartında birikiyor; değiştirmek istediğin dersi bana yeniden söyle.',
    'Özet kartına bakarsan hangi dersi söylediğini görürsün.',
    'Şimdiye kadar anlattığın dersler aşağıda, özet kartında sıralı.',
    'Söylediklerin özet kartında; eksik ders varsa onu da anlatabilirsin.',
    'Bütün sonuçlar aşağıdaki özet kartında; düzeltmeyi bana söyleyerek ya da ‘Denemeye geç’ten sonra formda yaparsın.',
    'Ders ders ne söylediysen özet kartında yazıyor.',
    'Göz atmak istersen özet kartı aşağıda; yanlış bir sayı görürsen söylemen yeter.',
    'Özet kartında bu denemenin dersleri duruyor; ‘Denemeye geç’ deyince forma taşınır.',
    'Anlattıklarının hepsi özet kartında; kalan dersleri de söyleyebilirsin.',
  ],
  sitem: [
    'Kusura bakma! Ders adını ve sayıyı birlikte söylersen daha iyi anlarım; mesela “matematik 40 soru 5 yanlış”.',
    'Orada takıldım, haklısın. En rahat şöyle anlıyorum: “fizik 20 soru 3 yanlış”.',
    'Özür dilerim! Ders ve sayıyı aynı cümlede söylersen kaçırmam; mesela “Türkçe 30 soru”.',
    'Bazen kaçırıyorum, kusura bakma. “Kimya 25 soru 4 yanlış” gibi söylersen hemen alırım.',
    'Pardon! Dersi ve sayıyı yan yana söyle, mesela “biyoloji 15 soru 2 yanlış”.',
    'Haklısın, bu sefer kaçırdım. “Tarih 20 soru” gibi kısa söylersen anlarım.',
    'Kısa ve ders adıyla söylersen yakalamam kolaylaşır; mesela “matematik 35 soru”.',
    'Bir daha deneyelim, bu sefer kaçırmayayım. Mesela “coğrafya 18 soru 2 yanlış” de.',
    'Ders adını başa koyarsan daha rahat anlıyorum: “fizik 25 soru”.',
    'Pardon, kaçırdım! Şöyle söyle, hemen anlarım: “Türkçe 40 soru 6 yanlış”.',
    'Aklım karıştı orada; “kimya 30 soru 5 yanlış” gibi net söylersen sorun olmaz.',
    'Benim hatam! Dersle sayı yan yana gelince kolay anlıyorum: “matematik 20 soru 1 yanlış”.',
  ],
  denemeSitem: [
    'Doğruyla yanlışı kaçırmışım, kusura bakma. Mesela “Türkçe 32 doğru 4 yanlış” diye söyleyebilirsin.',
    'Sayılar birbirine karıştı galiba. En net şöyle anlıyorum: “matematik 25 doğru 6 yanlış”.',
    'Haklısın, orada tökezledim. Dersi ve iki sayıyı peş peşe söyle: “fizik 5 doğru 1 yanlış”.',
    'Bir daha alalım: “Türkçe 30 doğru 5 yanlış” deyince hiç şaşırmıyorum.',
    'İki sayıyı art arda da söyleyebilirsin, kusura bakma: “Türkçe 32 4” gibi.',
    'Ders ve sayılar yan yana olunca daha iyi anlıyorum: “kimya 4 doğru 2 yanlış”.',
    'Benim hatam! Önce dersin adını, sonra doğru ve yanlışı söyle: “matematik 28 doğru 3 yanlış”.',
    'Bu sefer kaçırdım, pardon. “Biyoloji 4 doğru 1 yanlış” diye kısa söylersen hemen alırım.',
    'Yanlış anlamışım, haklısın. Mesela “tarih 4 doğru 1 yanlış” gibi tek cümlede anlatabilirsin.',
    'Özür dilerim, gözümden kaçtı. “Fizik 6 doğru 1 yanlış” diye söylersen kolayca alırım.',
    'Pardon, o kısmı toparlayamadım. “Matematik 20 doğru 5 yanlış” gibi dersen sorun çıkmaz.',
    'Deneme sonuçlarını şöyle verince şaşmıyorum: “coğrafya 4 doğru 1 yanlış”. Bir daha deneyelim.',
  ],
  // "Sesimi neden kesiyorsun": dinlemeyi telefon keser; kısa parça ya da yazı önerilir.
  sitemSes: [
    'Uzun konuşunca telefon dinlemeyi kendisi kesebiliyor. Parça parça söylersen ya da yazarsan hepsi gelir.',
    'Haklısın, telefon uzun konuşmada dinlemeyi kesebiliyor. Birkaç dersi söyleyip dur, sonra devam et; yazmak da olur.',
    'Özür dilerim! Dinlemeyi telefon kesiyor, uzun cümlede oluyor bu. Kısa kısa söylersen ya da yazarsan kaçmaz.',
    'Bazen telefon uzun cümlede mikrofonu kapatıyor. Her seferinde bir iki ders söylemek işe yarar.',
    'Pardon! Telefon sessizlik ya da uzun konuşma görünce dinlemeyi kesiyor. Parça parça söyleyebilir ya da yazabilirsin.',
    'Haklısın, bu telefonun dinleme sınırından oluyor. Kısa cümlelerle anlatırsan ya da yazarsan sorun çıkmaz.',
    'Dinlemeyi ben değil telefon kesiyor; bir iki ders söyleyip mikrofona yeniden dokunabilir ya da yazabilirsin.',
    'Kusura bakma, seni yarıda kesen telefon. Kısa kısa söylemek ya da yazmak en rahatı.',
    'Haklısın, sinir bozucu. Telefon uzun konuşmada dinlemeyi kesiyor; kısa kısa ya da yazarak devam edebilirsin.',
    'Telefon biraz sessizlik görünce dinlemeyi durduruyor. Dersleri bölerek söylersen ya da yazarsan kaçmaz.',
    'Bu telefonun sınırı; iki üç ders söyleyip devam edebilirsin, yazmak da olur.',
    'Sözünü kesen telefon, ben değilim. Kısa cümlelerle anlatmak ya da yazmak en sağlamı.',
  ],
  duzelt: [
    'Özet kartında satıra dokunup sayıyı düzeltebilirsin; bana “fiziği 25 yap” da diyebilirsin.',
    'İki yolu var: özet kartında satıra dokun ya da bana “matematik 40 değil 45” de.',
    'Özet kartındaki satıra dokunursan sayıyı değiştirebilirsin; “Türkçeyi 30 yap” demen de yeter.',
    'Kolay: bana “fiziği 25 yap” de ya da özet kartında satıra dokunup düzelt.',
    'Bana “kimya 20 değil 25” dersen düzeltirim; istersen özet kartında satıra dokunarak da olur.',
    'Söylemen yeter, mesela “pardon 6 yanlış”; özet kartındaki satıra dokunarak da düzeltebilirsin.',
    'Satırın üstüne özet kartında dokunup sayıyı değiştirebilirsin; ya da bana “matematiği 35 yap” de.',
    'Düzeltmek için bana “biyoloji 15 olacak” diyebilirsin; özet kartından da değiştirebilirsin.',
    'Hem özet kartında satıra dokunarak hem de “fizik 20 değil 25” diyerek düzeltebilirsin.',
    'Yeni sayıyı söylemen yeter, mesela “Türkçeyi 40 yap”; özet kartından da değiştirebilirsin.',
    'Yanlışı bana “5 değil 6 yanlış” diye söyleyebilirsin; özet kartında satıra dokunmak da olur.',
    'İstersen özet kartında satıra dokun, istersen bana “tarihi 20 yap” de; ikisi de düzeltir.',
  ],
  denemeDuzelt: [
    'Bana “yanlış 6 olacak” ya da “Türkçe 32 doğru 4 yanlış” dersen düzeltirim, özet kartında da değişir.',
    'Denemede özet kartındaki derslere dokunulmuyor; bana “Türkçe 30 değil 32 doğru” de ya da ‘Denemeye geç’ten sonra formda düzelt.',
    'Yeni sayıyı bana söylemen yeter, mesela “pardon 5 yanlış”; özet kartı hemen yenilenir.',
    'Dersi yeni doğru ve yanlışıyla tekrar söyle, özet kartında üstüne yazayım; istersen ‘Denemeye geç’le formda da değiştirirsin.',
    'Sohbette “matematik 25 değil 28 doğru” diyebilirsin, özet kartında hemen değişir.',
    'Özet kartında yalnız kontrol edebilirsin; düzeltmek için bana “doğru 30 olacak” de ya da formda değiştir.',
    'Hangi sayı yanlışsa bana “3 değil 4 yanlış” gibi söyle, özet kartına yeni hâli gelsin.',
    'İki yolun var: bana “fizik 5 değil 6 doğru” deyip özet kartını yenilemek ya da ‘Denemeye geç’ deyip formda düzenlemek.',
    'Yanlış çıkan dersi baştan söylemen de yeter, mesela “Türkçe 33 doğru 3 yanlış”; özet kartında hemen düzelir.',
    'Sadece “28 doğruydu aslında” de, özet kartındaki sayıyı değiştireyim; istersen formda da düzenlersin.',
    'Değiştirmek için bana yeni sonucu söyle, özet kartı hemen düzelsin; ‘Denemeye geç’ten sonra formda da olur.',
    'Özet kartı burada sadece gösteriyor; sayıyı değiştirmek için bana “yanlış 4 olacak” de ya da ‘Denemeye geç’le forma geç.',
  ],
  gecmis: [
    "Burada bugünü anlatıyorsun; geçmiş günlerini Soru Takibi'nde görebilirsin.",
    "Önceki günler Soru Takibi'nde duruyor; burada yalnız bugünü yazıyoruz.",
    "Geçmişi buradan göremiyorum ama Soru Takibi'nde gün gün bakabilirsin.",
    "Eski kayıtların Soru Takibi'nde duruyor; burada yalnız bugünü tutuyoruz.",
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
    'Eski sonuçlarını Denemeler listesinde görebilirsin; burada yalnız yeni denemeyi topluyoruz.',
    "Geçmiş denemelerinle kıyas yapmak için Denemeler'e geçebilirsin.",
    "Ben bu sohbette yalnız şu an anlattığın denemeyi görüyorum; öncekiler Denemeler'de.",
    "Bütün eski deneme sonuçların Denemeler'de sıralı duruyor.",
    'Kıyaslamak için Denemeler en doğru yer; orada geçmiş denemelerin tek tek duruyor.',
    "Bu pencere tek bir denemeyi anlatmak için; daha öncekileri Denemeler'de bulursun.",
    "Önceki netlerine Denemeler'den bakabilirsin, ben yalnız bu denemeyi not alıyorum.",
    "Denemeler'i açarsan önceki sonuçların hepsi orada.",
    "Daha önce girdiğin denemeler Denemeler'de duruyor; burada yalnız bunu ekliyoruz.",
    "Eski denemeleri buradan açamıyorum ama Denemeler'de hepsi hazır.",
    "Geçmiş sonuçlarını Denemeler'de tek tek görebilirsin.",
    "Önceki denemelerini görmek istersen Denemeler'e uğra; burada bu denemeyi konuşalım.",
  ],
  hedef: [
    'Hedefini şu an göremiyorum. Bugün hangi dersten kaç soru çözdün?',
    'Günlük hedefine buradan ulaşamıyorum. Bugün neler çözdün?',
    'Buradan hedefini göremiyorum ama çözdüklerini anlatırsan özete eklerim.',
    'Bende günlük hedefin görünmüyor; bugün hangi dersten kaç soru çözdün?',
    'Hedefe buradan bakamıyorum. Sen çözdüklerini anlat, ben toplayayım.',
    'Ne kadar hedefin var göremiyorum; sen bugün çözdüklerini söyle, özete alayım.',
    'Şu an hedefini bilmiyorum. Hangi dersten kaç soru çözdüğünü söyler misin?',
    'Hedefini göremiyorum ama bugünkü soruları burada topluyoruz.',
    'Sohbetten hedefine bakamıyorum; bugün ne çözdüysen anlat, ben not alayım.',
    'Elimde günlük hedefin yok ama çözdüğün soruları burada toplayabiliriz.',
    'Hedefine bakamıyorum ama çözdüklerin özete gelir. Neler çözdün?',
    'Kaç soru hedeflediğini göremiyorum; bugün çözdüklerini ders ders söyleyebilirsin.',
  ],
  // Kalan, Soru Takibi'nden gelen günlük hedefe kalan sorudur (bileşen verir); yoksa `hedef` ailesi.
  hedefKalan: [
    'Bugünkü hedefine {kalan} soru kaldı.',
    'Hedefe {kalan} soru kaldı, devam!',
    'Bugün için {kalan} soru daha çözersen hedef tamam.',
    'Hedefine {kalan} soru var.',
    '{kalan} soru daha, sonra bugünkü hedef tamam.',
    'Hedefin dolmasına {kalan} soru kaldı.',
    'Günlük hedefi doldurmana {kalan} soru kaldı.',
    'Şimdiye kadar çözdüklerinle hedefe {kalan} soru kaldı.',
    'Hedefi tutturmana {kalan} soru kaldı.',
    'Kalan {kalan} soruyu da çözersen bugünkü hedef tamamlanır.',
    'Önünde hedef için {kalan} soru daha var.',
    'Hedef çizgisine {kalan} soru var.',
  ],
  hedefBitti: [
    'Bugünkü hedefin tamam!',
    'Hedefini bugün çoktan doldurdun!',
    'Bugünkü hedef tamam, eline sağlık!',
    'Hedefe ulaştın bile!',
    'Harika, bugünkü hedefi doldurdun!',
    'Tebrikler, bugün iyi iş çıkardın; hedefin tamam!',
    'İşte bu, bugünkü hedefi tutturdun!',
    'Hedefin tamam; bundan sonrası bonus!',
    'Emeğine sağlık, günlük hedefe ulaştın!',
    'Günlük hedefin doldu bile!',
    'Süper, bugünlük hedefi kapattın!',
    'Aferin, hedefin doldu; bundan sonrası artı!',
  ],
  denemeHedef: [
    'Deneme sohbetinde hedefini göremiyorum; sen ders ders doğru ve yanlışlarını anlat.',
    'Sıralama ya da net hedefini burada göremiyorum. Derslerin sonuçları nasıl geldi?',
    'Hedefini bu ekranda göremiyorum ama deneme sonuçlarını anlatırsan hemen özete alırım.',
    'Net hedefin bende görünmüyor; doğru ve yanlışlarını söylersen bu denemeyi birlikte toparlarız.',
    'Burada hedefini takip edemiyorum. Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Elimde hedefin yok ama denemenin sonuçlarını tek tek not alabilirim.',
    'Hedefine bu pencereden bakamıyorum; sen derslerin doğru ve yanlışını söyle yeter.',
    'Bu sohbette hedefini göremiyorum; denemede yaptıklarını anlat, özete ekleyeyim.',
    'Hedefinin kaç olduğunu göremiyorum ama sonuçları anlatırsan netini çıkarabilirim.',
    'Sohbetten hedefine bakamıyorum, kusura bakma; ders ders doğru ve yanlışlarını söyleyebilirsin.',
    'Kaç net hedeflediğini bilemiyorum; bu denemenin derslerini anlat, ben yazayım.',
    'Hedeflerin burada görünmüyor; istersen deneme sonuçlarına bakalım, hangi derste kaç doğru var?',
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
    'Yukarıdaki deneme türüne dokunup değiştirebilirsin; ama bu sohbette anlattığın sonuçlar sıfırlanır.',
    'Başlıktaki tür düğmesine dokunursan seçenekler yeniden açılır; değişince önceki sonuçlar silinir.',
    'İstersen yukarıdaki tür adına dokunup başka deneme seçebilirsin; yalnız buradaki sonuçlar sıfırlanır.',
    'Türü değiştirmek için üstteki seçili tür düğmesine dokunman yeter; bu sohbetteki sonuçlar baştan başlar.',
    'Üstte seçili olan türe dokunup yenisini seçebilirsin; dikkat, şimdiye kadar söylediklerin sıfırlanır.',
    'Değiştirebilirsin: başlıktaki tür etiketine dokun, yeni türü seç. Yalnız önceki sonuçlar temizlenir.',
    'Sohbeti kapatmana gerek yok; yukarıdaki türe dokunup değiştirebilirsin ama anlattığın sonuçlar silinir.',
    'Başlıktaki seçili türe dokununca diğer türler açılır; yeni türe geçince bu sohbetteki dersler sıfırlanır.',
    'Kolay: yukarıdaki tür düğmesinden değiştirebilirsin. Önceki sonuçların sıfırlanacağını unutma.',
    'Başka bir denemeye geçeceksen üstteki tür adına dokun; anlattığın sonuçlar baştan alınır.',
    'Yukarıdan türü değiştirmek elinde; yalnız türü değiştirince buradaki deneme sonuçları sıfırlanır.',
    'Üstteki deneme türü düğmesine dokunup yenisini seçebilirsin; buradaki sonuçların silineceğini unutma.',
  ],
  bos: [
    'Toplam soruyu söylediysen gerek yok; söylemediysen boşları da söyle ki toplamı doğru yazayım.',
    'Toplamı söylediysen boşlar kendiliğinden çıkar; söylemediysen boşları da ekle.',
    'Kaç soru çözdüğünü söylediysen boşları saymana gerek yok; söylemediysen ekle ki toplam doğru olsun.',
    'Gerek yok, toplamı söylediysen boşları ben ayırırım; toplam yoksa boşları da söyle.',
    'Eğer toplam soru sayısını verdiysen boşlar zaten çıkar; vermediysen boşları da söyle.',
    'Yalnız doğru ve yanlışı anlatıyorsan boşları da ekle; toplamı söylediysen gerek kalmaz.',
    'Baştan toplam soru sayısını verdiysen boşlar bende; vermediysen boşları da söyle.',
    'Boşları ayrıca söylemen gerekmez, toplamı söylediysen. Toplam yoksa boşları da söyle.',
    'Soruların tamamını söylediysen boşları ben çıkarırım; değilse boşları da ekle.',
    'İstersen toplamı söyle, boşlar kendiliğinden çıksın; toplamı söylemeyeceksen boşları da ekle.',
    'Çözdüğün toplam soru belliyse boşları eklemene gerek yok; belli değilse boşları da söyle.',
    'Boşları yalnız toplam soru sayısını söylemediysen ekle; toplamı verdiysen ben bulurum.',
  ],
  denemeBos: [
    'Gerek yok; denemede doğru ve yanlış yeter, boşları ben ayırırım.',
    'Boşlara gerek yok; doğru ve yanlışı söylemen yeter.',
    'Doğru ve yanlış yeterli, boşlar kendiliğinden çıkar.',
    'Dersin soru sayısını bildiğim için boşları ben hesaplarım; sen doğru ve yanlışı söyle.',
    'Sadece doğru ve yanlış yeter; boşları ben bulurum.',
    'Boşları söylemen gerekmiyor; doğru ve yanlışla hesaplanıyor.',
    'Denemede boş saymana gerek kalmıyor; doğruyla yanlışı verince kalanı çıkar.',
    'Hiç uğraşma, doğru ve yanlışı söyleyince boşlar kendiliğinden belli olur.',
    'Boşlar hesaplanıyor, sen doğru ve yanlışı söyle yeter.',
    'Yalnız doğrularınla yanlışlarını anlat, boşları ben ayırırım.',
    'Boşları bana bırak; doğru ve yanlış yeterli.',
    'Sen doğru ve yanlışı ver yeter; boşlar soru sayısından düşülür.',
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
    'Karneyi okutmak istersen deneme ekleme ekranındaki ‘Okut’ düğmesini kullanabilirsin; burada konuşup yazıyoruz.',
    'Optik ya da karne okutma bu sohbette yok; deneme ekleme ekranında ‘Okut’ düğmesi seni bekliyor.',
    'Fotoğraftan sonuç okuma işi ‘Okut’ düğmesinde; bu sohbette sonuçları tek tek anlatıyoruz.',
    'Ben fotoğraf okuyamıyorum ama deneme eklerken ‘Okut’ düğmesiyle karneni okutabilirsin.',
    'Kamerayla okutmak için deneme ekleme ekranındaki ‘Okut’ düğmesine geçebilirsin; istersen burada da anlatabilirsin.',
    'Sohbette yalnız sesle ya da yazıyla alıyorum; karne okutmak için deneme ekleme ekranında ‘Okut’ var.',
    'Sonuç belgeni ‘Okut’ düğmesiyle deneme eklerken okutabilirsin; burada ders ders söylemen yeter.',
    'Burası konuşarak anlatma yeri; karneyi doğrudan okutmak istersen deneme eklerken ‘Okut’a dokun.',
    'Okutarak girmek için deneme ekleme ekranındaki ‘Okut’u aç; burada ben seni dinliyorum.',
    'Karneyi okutmak istiyorsan deneme eklerken ‘Okut’ düğmesi var, buradan okutamıyoruz.',
    'Burada kamera açılmıyor; optiği okutmak için deneme eklerken ‘Okut’ düğmesine basabilirsin.',
    'İstersen deneme ekleme ekranındaki ‘Okut’la karneni okut, istersen burada ders ders bana söyle.',
  ],
  /**
   * Olumlu duygu (18. tur): sevinç abartısız paylaşılır, veri yoksa ne çözdüğü açık
   * uçlu sorulur. Evet/hayır sorusu yok: "evet" onay niyetine düşer.
   */
  sevinc: [
    'Ne güzel! Bugün hangi dersten kaç soru çözdün?',
    'Harika, sevindim! Anlat bakalım, neler çözdün?',
    'Bunu duymak iyi geldi. Hangi derslere çalıştın?',
    'Sevindim! Günün nasıl geçti, ders ders anlatır mısın?',
    'Böyle günler güzel. Bugün kaç soru çözdün?',
    'Keyfin yerinde, belli oluyor. Hangi dersten başlayalım?',
    'Ne iyi! Bugün nelere çalıştığını anlatsana.',
    'Emeğinin karşılığını almak güzel. Hangi dersten kaç soru çıktı bugün?',
    'Süper, sevincine ortağım. Neler çözdüğünü anlat.',
    'Güzel haber! Bugünün sorularını ders ders söyler misin?',
    'İçim açıldı. Hangi derste kaç soru çözdün?',
    'Aferin sana! Bugün hangi derslere oturdun?',
  ],
  denemeSevinc: [
    'Ne güzel, sevindim! Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Harika! Anlat bakalım, ders ders nasıl geçti?',
    'Bunu duymak iyi geldi. Sonuçlarını ders ders söyler misin?',
    'Sevindim! Hangi dersten başlayalım?',
    'İyi geçen deneme insanı rahatlatır. Doğru ve yanlışlarını anlat.',
    'Emeğin karşılığını vermiş. İlk derste kaç doğru, kaç yanlış çıktı?',
    'Süper! Ders ders sonuçlarını dinliyorum, nereden başlayalım?',
    'Ne iyi! Hangi derste kaç doğru yaptın?',
    'Güzel haber! Sonuçları ders ders söylersen özete eklerim.',
    'Aferin! Hangi ders en iyi geçti, ondan başla istersen.',
    'Keyfin yerinde belli. Doğru ve yanlış sayılarını anlat bakalım.',
    'İçim açıldı. Hangi derste kaç doğru, kaç yanlış?',
  ],
  /**
   * "Deneme mi soru mu seçeyim" (18. tur): hangi sohbette olunduğu ve öbür işin yeri
   * söylenir. Soru Takibi günlük çözülen soruları, Denemeler deneme sonucunu tutar.
   */
  kip: [
    "Burası Soru Takibi: günlük çözdüğün soruları yazıyorum. Deneme sonucunu Denemeler'deki ‘Rabi'ye anlat’tan girersin.",
    "Bugün çözdüğün sorular buraya, Soru Takibi'ne. Deneme sonucun varsa Denemeler'deki ‘Rabi'ye anlat’ı aç.",
    "Burada günlük soruları tutuyoruz. Denemeye girdiysen sonucunu Denemeler'deki ‘Rabi'ye anlat’tan anlatırsın.",
    "Şu an Soru Takibi'ndesin; gün içinde çözdüğün soruları anlat. Deneme sonucu için Denemeler'e geç.",
    "Soru çözdüysen doğru yerdesin, burası Soru Takibi. Deneme sonucu Denemeler'deki ‘Rabi'ye anlat’ta girilir.",
    "Burası günlük soru sayıların için. Denemenin doğru ve yanlışlarını Denemeler'de ‘Rabi'ye anlat’tan söylersin.",
    "Soru Takibi günlük çözdüğün soruları tutar, Denemeler deneme sonucunu. Şu an Soru Takibi'ndesin.",
    "Bugün kaç soru çözdüğünü burada anlatırsın. Deneme sonucu ayrı yerde: Denemeler'deki ‘Rabi'ye anlat’.",
    "Burada günlük soruları yazıyorum. Deneme sonucunu Denemeler'e girersen netlerin de orada görünür.",
    "Burası Soru Takibi, test ve soru çözümün için. Deneme sonucun için Denemeler'deki ‘Rabi'ye anlat’ı kullan.",
    "Günlük çözdüğün soruları bana burada söyle. Deneme sonucunu Denemeler ekranındaki ‘Rabi'ye anlat’tan girebilirsin.",
    "Soru Takibi'ndesin: ders ders çözdüğün soruları anlatırsın. Deneme sonuçları Denemeler'deki ‘Rabi'ye anlat’ta.",
  ],
  denemeKip: [
    "Burası Denemeler: deneme sonucunu ders ders yazıyorum. Günlük soruları Soru Takibi'ndeki ‘Rabi'ye anlat’tan girersin.",
    "Deneme sonucun buraya, Denemeler'e. Gün içinde çözdüğün sorular için Soru Takibi'ndeki ‘Rabi'ye anlat’ı aç.",
    "Burada denemenin doğru ve yanlışlarını tutuyoruz. Günlük soruları Soru Takibi'nde anlatırsın.",
    "Şu an Denemeler'desin; deneme sonucunu ders ders anlat. Günlük soru çözümü için Soru Takibi'ne geç.",
    "Denemeye girdiysen doğru yerdesin, burası Denemeler. Günlük sorular Soru Takibi'ndeki ‘Rabi'ye anlat’ta girilir.",
    "Burası deneme sonuçların için. Bugün çözdüğün soruları Soru Takibi'nde ‘Rabi'ye anlat’tan söylersin.",
    "Denemeler deneme sonucunu tutar, Soru Takibi günlük çözdüğün soruları. Şu an Denemeler'desin.",
    "Denemede kaç doğru, kaç yanlış yaptığını burada anlatırsın. Günlük sorular ayrı yerde: Soru Takibi.",
    "Burada deneme sonucunu yazıyorum, netin de buradan çıkar. Günlük soruları Soru Takibi'ne girersin.",
    "Burası Denemeler, deneme sonucun için. Gün içinde çözdüğün testler için Soru Takibi'ndeki ‘Rabi'ye anlat’ı kullan.",
    "Deneme sonuçlarını bana burada ders ders söyle. Günlük soruları Soru Takibi ekranındaki ‘Rabi'ye anlat’tan girebilirsin.",
    "Denemeler'desin: ders ders doğru ve yanlışlarını anlatırsın. Günlük çözdüğün sorular Soru Takibi'nde.",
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
    'Yazmıyorum, {liste} boş kalıyor. Sıradaki ders?',
    '{liste} boş kaldı, diğer derslere bakalım.',
    'Bu denemede {liste} boş kalmış. Sırada hangi ders var?',
    'Geçelim o zaman, {liste} yok. Kalan derslerden söyleyeceğin var mı?',
    'Demek {liste} boş. Başka ders anlatacak mısın?',
    'O kısma dokunmuyorum, {liste} boş kalsın. Devam edelim.',
    'Sorun değil, {liste} boş kalsın. Ekleyeceğin başka ders var mı?',
    'Olsun, {liste} atlandı. Diğer derslere geçelim.',
    '{liste} olmadan devam ediyoruz.',
    'Not ettim, {liste} yok. Başka dersin varsa dinliyorum.',
    'Anladım, {liste} bu sefer yok. Kalanları söyle bakalım.',
  ],
  /** Soru kipinde "fizik çözmedim", "tarih coğrafya yok". */
  soruDersYapilmadi: [
    'Tamam, {liste} başka güne kaldı. Çözdüğün başka ders var mı?',
    'Yarına kalsın {liste}. Bugün başka ne çözdün?',
    '{liste} bugün yok demek. Hangi dersleri çözdün?',
    'Peki, {liste} bu sefer yok. Başka derse baktın mı?',
    'Demek {liste} bugün yok. Başka neler çözdün?',
    'Sorun değil, {liste} başka zamana kaldı. Neler çözdün peki?',
    'Olsun, {liste} sonra hallolur. Diğer derslere geçelim.',
    'Hiç dert etme, {liste} kaçmıyor. Diğerlerini söyle.',
    'Yazmıyorum o zaman, {liste} bugünlük yok. Başka dersin var mı?',
    '{liste} başka güne kalsın. Çözdüğün dersleri söyle bakalım.',
    'Bugünlük {liste} dinlensin biraz. Sırada ne var?',
    'Her gün her ders olmaz, {liste} sonraya kalsın. Başka hangi ders vardı?',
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
    'Tüm sonuçlar geldi; son bir bakış, sonra ‘Denemeye geç’.',
    'Tamamı özette. Hazırsan ‘Denemeye geç’e basabilirsin.',
    'Kalan ders yok; ‘Denemeye geç’ seni bekliyor.',
    'Bütün sonuçlar elimde; ‘Denemeye geç’le devam edebilirsin.',
    'Her şey tamam gibi; yanlış bir sayı görürsen bana söyle, yoksa ‘Denemeye geç’e bas.',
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
    'Çıkmadan ‘Denemeye geç’e dokun ki bu deneme kaybolmasın, görüşürüz!',
    'Sonuçlar forma geçsin diye önce ‘Denemeye geç’e bas, sonra kendine iyi bak.',
    'Görüşürüz! Bu denemenin emeği gitmesin, ‘Denemeye geç’e basmayı unutma.',
    'Deneme sonuçların seni bekliyor; ‘Denemeye geç’e basıp öyle çık, hoşça kal!',
    'İyi dinlen! Çıkmadan ‘Denemeye geç’e basarsan bütün dersler forma taşınır.',
    'Bay bay! Önce ‘Denemeye geç’e bas, sonra güzelce dinlen.',
    'Eline sağlık! ‘Denemeye geç’e dokunup denemeyi tamamlayabilirsin, görüşürüz.',
    'Kapatmadan önce ‘Denemeye geç’e bas, yoksa sonuçlar silinir. Görüşmek üzere!',
    'Dinlenmeyi hak ettin; yalnız önce ‘Denemeye geç’e bir dokun.',
    'Sonraki denemede görüşürüz! Çıkmadan ‘Denemeye geç’e basmayı unutma.',
    'Hoşça kal, güzel dinlen! Sonuçları ‘Denemeye geç’le forma aktarmayı unutma.',
    'Güle güle! ‘Denemeye geç’e basarsan bu sonuçlar yerini bulur.',
  ],
  /** "Bu kadar" dendi ama özet boş: ekranda ‘Kaydet’ düğmesi yoktur, ondan söz edilmez. İki kipte de. */
  bittiBos: [
    'Tamam, bugünlük bir şey yazmadık; istersen kapatabilirsin.',
    'Peki. Özette bir şey yok, böyle kapatabilirsin.',
    'Bu sefer yazacak bir şey çıkmadı, sorun değil.',
    'Olsun, özet boş kaldı. Anlatmak istediğinde beni açman yeter.',
    'Sorun değil, bir şey eklemedik. Sonra yine gel.',
    'Özete bir şey yazmadım; hazır olunca anlatırsın.',
    'Hiç dert değil, yazacak bir şey yoksa kapatabilirsin.',
    'Bugün özet boş; ne zaman istersen anlatırsın.',
    'Şimdilik yazılacak bir şey yok, kapatabilirsin.',
    'Henüz bir şey eklemedik; istersen pencereyi doğrudan kapatabilirsin.',
    'Bir dahakine anlatırsın, şimdilik özet boş.',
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
    'Tebrikler, hedef doldu!',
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
    'Burada seçili olan {sablon}. Başka bir denemeyse yukarıdan değiştir, değilse dersleri anlat.',
    'Ben {sablon} seçili diye biliyorum; farklıysa türü yukarıdan değiştirebilirsin.',
    'Dikkat, burada {sablon} seçili. Farklı bir denemeyse önce türü değiştir.',
    '{sablon} seçiliyken başka tür ekleyemem; yukarıdan değiştirebilirsin.',
    'Hangisi doğru? Üstte {sablon} seçili; gerekirse türü değiştir.',
    'Şimdi seçili tür {sablon}. Aynıysa derslere geç, farklıysa yukarıdan değiştir.',
    'Karışmasın: seçili tür {sablon}. Başka bir denemeye girdiysen türü yukarıdan değiştir.',
    'Bu sohbette {sablon} seçili; tür yanlışsa yukarıdan düzeltebilirsin.',
    'Tür olarak {sablon} seçili; değiştirmek istersen yukarıya bak.',
    'Şu an seçili olan {sablon}; farklı bir denemeyse yukarıdan değiştir.',
  ],
  /** Öğrenci yukarıdan türü değiştirdi, özette sonuç yoktu. {sablon} = "AYT Sayısal". */
  denemeTuruDegisti: [
    'Deneme türünü {sablon} olarak değiştirdin. Ders ders doğru ve yanlışlarını anlat.',
    'Artık {sablon}. Hangi derste kaç doğru, kaç yanlış yaptın?',
    '{sablon} seçildi; sonuçları ders ders söyleyebilirsin.',
    'Tür {sablon} oldu. İlk dersin sonucu ne?',
    'Değiştirdin, şimdi {sablon}. Derslerin doğru ve yanlışlarını bekliyorum.',
    '{sablon} için hazırım; istediğin dersten başla.',
    'Yeni tür {sablon}. Ders ders anlatabilirsin.',
    'Şimdi {sablon} üstündeyiz; sonuçları sayılarla söyle.',
    '{sablon} oldu, güzel. Hangi dersten başlıyoruz?',
    'Tamam, {sablon}. Doğru ve yanlışlarını ders ders anlat.',
    'Türü {sablon} yaptın; aklına gelen dersten başlayabilirsin.',
    '{sablon} seçili artık; ders sonuçlarını dinliyorum.',
  ],
  /** Tür değişti ve önceki türün sonuçları silindi: öğrenci bunu duymalı. {sablon} = "AYT Sayısal". */
  denemeTuruDegistiSifirlandi: [
    'Deneme türünü {sablon} olarak değiştirdin, önceki sonuçları sıfırladım. Ders ders doğru ve yanlışlarını anlat.',
    'Artık {sablon}; önceki türün sonuçlarını sildim. Hangi derste kaç doğru, kaç yanlış?',
    '{sablon} seçildi, eski sonuçlar temizlendi. Baştan ders ders söyleyebilirsin.',
    'Tür {sablon} oldu ve önceki sonuçlar silindi. İlk dersin sonucu ne?',
    'Değiştirdin, şimdi {sablon}; az önceki sonuçlar gitti. Derslerini yeniden anlat.',
    'Önceki türün sonuçlarını sildim; {sablon} için baştan başlayalım.',
    'Yeni tür {sablon}. Eski sonuçlar sıfırlandı, ders ders anlatabilirsin.',
    'Şimdi {sablon} üstündeyiz; önceki sonuçları sildim, sayıları yeniden söyle.',
    '{sablon} oldu; eski türün sonuçları temizlendi. Hangi dersten başlıyoruz?',
    'Tamam, {sablon}. Önceki sonuçlar sıfırlandı; doğru ve yanlışlarını baştan anlat.',
    'Türü {sablon} yaptın, eski sonuçları sildim; aklına gelen dersten başla.',
    '{sablon} seçili artık; öncekiler silindi, ders sonuçlarını dinliyorum.',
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
    'Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Bu {sayi} hangi dersin? Ders adıyla söyle, mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Neyi düzelteceğimi çıkaramadım, hangi ders? Mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Hangi dersin doğrusunu ya da yanlışını değiştireyim? Mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Bu düzeltme hangi ders için? Şöyle söyle: “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Değişiklik hangi derste? Mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış” diyebilirsin.',
    'Önce hangi ders olduğunu söyler misin? Mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Bunu hangi derse yazayım? Dersiyle anlat, mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Düzeltmeyi hangi derse yapayım? Şöyle söyleyebilirsin: “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Sayı tamam, ders eksik. Hangisiydi? Mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Karışmasın, dersiyle birlikte söyler misin? Mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış”.',
    'Ders adını bilmeden dokunmayayım; mesela “{ornekDers} {sayi} doğru {ornekYanlis} yanlış” der misin?',
  ],
  /** Soru kipinde bağlanamayan sayı düzeltmesi. */
  duzeltmeHangiDersSoru: [
    'Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “{ornekDers} {sayi}”.',
    'Hangi dersin sayısını {sayi} yapayım? Mesela “{ornekDers} {sayi}” diyebilirsin.',
    'Bu {sayi} hangi ders içindi? Mesela “{ornekDers} {sayi}” gibi söyle.',
    'Değiştireceğim dersi çıkaramadım, adını söyler misin? Mesela “{ornekDers} {sayi}”.',
    'Sayıyı hangi derste yenileyelim? Mesela “{ornekDers} {sayi}” de.',
    'Önce dersin adını söyler misin? Mesela “{ornekDers} {sayi}” gibi.',
    'Düzeltme hangi ders için? Kısaca “{ornekDers} {sayi}” yeter.',
    'Yeni sayıyı hangi derse koyayım? Kısaca “{ornekDers} {sayi}” diyebilirsin.',
    'Sayı elime geçti ama ders adı yok; hangisiydi? Mesela “{ornekDers} {sayi}”.',
    'Karışmasın, dersiyle söyler misin? “{ornekDers} {sayi}” gibi.',
    'Yanlış derse dokunmayayım; mesela “{ornekDers} {sayi}” diye söyler misin?',
    'Doğru dersi düzelteyim: hangisiydi? Mesela “{ornekDers} {sayi}”.',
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
    'Emin olayım: {dersDe} {sayi} toplam soru mu, doğru mu, yanlış mı?',
    'Bu {sayi}, {dersDe} toplam soru mu, doğru sayısı mı, yanlış sayısı mı?',
    'Hangisi {sayi} olacak, {dersDe} toplam mı, doğru mu, yanlış mı?',
    'Toplamı mı, doğruyu mu, yanlışı mı {sayi} yapalım {dersDe}?',
    'Tam anlayayım: {dersDe} {sayi} toplam soru mu, doğru mu, yanlış mı?',
    'Yanlış yere yazmayayım; {dersDe} {sayi} toplam mı, doğru mu, yanlış mı?',
    '{sayi} sayısını {dersDe} nereye yazayım: toplama mı, doğruya mı, yanlışa mı?',
    'Bir sorayım, {dersDe} {sayi} toplam soru mu, doğru mu, yanlış mı?',
    'Söylediğin {sayi} için {dersDe} toplamı mı, doğruyu mu, yanlışı mı değiştireyim?',
  ],
  duzeltmeHangiAlanDeneme: [
    '{dersDe} {sayi} doğru mu, yanlış mı?',
    '{dersDe} doğruyu mu {sayi} yapayım, yanlışı mı?',
    'Karışmasın: {dersDe} {sayi} doğru mu, yoksa yanlış mı?',
    'Hangi taraf {sayi} olacak, {dersDe} doğru mu yanlış mı?',
    'Bu {sayi}, {dersDe} doğru sayısı mı, yanlış sayısı mı?',
    'Netleştireyim: {dersDe} {sayi} dedin, doğru mu yanlış mı?',
    'Tam anlayayım: {dersDe} {sayi} doğruların mı, yanlışların mı?',
    'Yanlış yere yazmayayım; {dersDe} {sayi} doğru mu, yanlış mı?',
    '{sayi} sayısını {dersDe} nereye yazayım, doğruya mı yanlışa mı?',
    'Bir sorayım: {dersDe} doğrular mı {sayi} olacak, yanlışlar mı?',
    'Doğruları mı {sayi} yapalım {dersDe}, yoksa yanlışları mı?',
    'Kaçırmayayım: {dersDe} {sayi} ile doğruyu mu düzelteyim, yanlışı mı?',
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
 * Başlangıç adayını (aile + tohum) karması bulur, sıra her mesajda bir kaydırır;
 * tohum mesaj metnidir, böylece her sohbetin ilk cevabı da hep aynı olmaz. Bütün
 * havuz adaydır: eskiden çift sıralı mesajlar yalnız çift, tek sıralılar yalnız
 * tek konumlardan seçiyordu ve 2-1-2-1 akışında kapanış balonu hep aynı paritede
 * kalıp havuzun yarısını hiç kullanmıyordu (2. senaryo raporu, 2026-12-12).
 * Tekrardan kaçınmayı oturum hafızası yapar (`oturumdaKacinarak`).
 */
export function cevapSec(aile: CevapAilesi, sira: number, tohum = ''): string {
  return CEVAP_HAVUZU[aile][secimKonumu(aile, sira, tohum).j]!
}

/** Havuzun boyu ve ilk aday. */
function secimKonumu(aile: CevapAilesi, sira: number, tohum: string): { adet: number; j: number } {
  const adet = CEVAP_HAVUZU[aile].length
  const s = Math.floor(Math.abs(sira)) || 0
  return { adet, j: (karma(`${aile}|${tohum}`) + s) % adet }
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

/**
 * Rabi'nin oturum boyu hatırladığı cevap sayısı. Uzun sohbette (8 ders art arda)
 * "Başka var mı?" iki üç cevap sonra yeniden geliyordu; hafıza bu kadar cevabın
 * cümlesini tekrarlatmaz. Sohbet durumu bunu taşır (`SohbetDurumu.gecmis`).
 */
export const OTURUM_HAFIZASI = 8
/** Açılış sözcüğü bu kadar yakın cevapta geçtiyse yeni cümle onunla başlamamayı yeğler. */
const YAKIN_ACILIS = 3

/** Aynı cevapta iki kez duyulunca yığılan övgü ve düğme sözleri ("eline sağlık … emeğine sağlık"). */
const VURGU_SOZLERI = [/sağlık/i, /‘Kaydet’/, /‘Denemeye geç’/, /harika|süper|aferin|tebrik|kutlarım/i, /\?/]

type OturumHafizasi = {
  /** Son cevabın açılışları: yeni cevap bunlarla başlamaz. */
  sonAcilislar: ReadonlySet<string>
  /** Son birkaç cevabın açılışları: mümkünse bunlardan da kaçınılır. */
  yakinAcilislar: ReadonlySet<string>
  /** Hafızadaki bütün balonlar: aynı cümle yeniden seçilmez. */
  balonlar: readonly string[]
  /** Bu cevapta şimdiye kadar seçilen cümleler. */
  buCevap: string[]
}

/** Yalnız `oturumdaKacinarak` çalışırken doludur. */
let hafiza: OturumHafizasi | null = null

/**
 * `uret` içindeki her seçim, Rabi'nin bu oturumdaki son cevaplarını (`gecmis`,
 * eskiden yeniye; en çok `OTURUM_HAFIZASI` tanesi) hatırlar: aynı cümleyi yeniden
 * seçmez, son cevabın açılışıyla ("Tamam…" → "Tamam…", "Başka…" → "Başka…")
 * başlamaz, yakın cevapların açılışından ve aynı cevapta yığılan övgüden kaçınır
 * (kullanıcı istedi, 2026-12-12). Eşzamanlı ve deterministik: aynı girdi aynı
 * cevabı verir; bittiğinde eski durum geri gelir.
 */
export function oturumdaKacinarak<T>(gecmis: readonly (readonly string[])[] | undefined, uret: () => T): T {
  const son = (gecmis ?? []).filter((c) => c.length > 0).slice(-OTURUM_HAFIZASI)
  const acilislar = (cevaplar: readonly (readonly string[])[]) => new Set(cevaplar.flat().map(acilisSozcugu).filter(Boolean))
  const eski = hafiza
  hafiza = {
    sonAcilislar: acilislar(son.slice(-1)),
    yakinAcilislar: acilislar(son.slice(-YAKIN_ACILIS)),
    balonlar: son.flat(),
    buCevap: [],
  }
  try {
    return uret()
  } finally {
    hafiza = eski
  }
}

/** Yalnız bir önceki cevabı bilen eski çağrı biçimi. */
export function oncekiCevaptanKacinarak<T>(onceki: readonly string[] | undefined, uret: () => T): T {
  return oturumdaKacinarak(onceki?.length ? [onceki] : [], uret)
}

/**
 * Kalıbın veri dışındaki sabit sonu: "{ders} {toplam} soru. Not aldım." → "Not aldım.".
 * Yer tutucuyla başlayan özet kalıplarının doldurulmuş metni her derste başkadır;
 * tekrar ancak bu sabit sonla görülür.
 */
function sabitSon(kalip: string): string | null {
  const i = kalip.lastIndexOf('}')
  if (i < 0) return null
  const son = kalip.slice(i + 1).replace(/^[^.!?…]*[.!?…]\s+/, '').trim()
  return son.length >= 8 ? son : null
}

/** Adayın hafızaya göre cezası: 0 temiz; büyüdükçe tekrar daha belirgin. */
function tekrarCezasi(kalip: string, metin: string): number {
  if (!hafiza) return 0
  const onceki = [...hafiza.balonlar, ...hafiza.buCevap]
  // Ortası yer tutuculu kalıpta sabit son genel kalır ("… soru kaldı."); yalnız veriyle başlayanlara bakılır.
  const imza = kalip.startsWith('{') ? sabitSon(kalip) : null
  let ceza = 0
  if (onceki.some((balon) => balon.includes(metin) || (imza !== null && balon.includes(imza)))) ceza += 8
  // Yer tutucuyla başlayan kalıbın açılışı veridir (ders adı, sayı): açılış denetimine girmez.
  if (!kalip.startsWith('{')) {
    const acilis = acilisSozcugu(metin)
    if (hafiza.sonAcilislar.has(acilis)) ceza += 4
    else if (hafiza.yakinAcilislar.has(acilis)) ceza += 1
    if (hafiza.buCevap.some((c) => acilisSozcugu(c) === acilis)) ceza += 2
  }
  for (const vurgu of VURGU_SOZLERI) {
    if (vurgu.test(metin) && hafiza.buCevap.some((c) => vurgu.test(c))) ceza += 2
  }
  return ceza
}

/**
 * Seç ve doldur. Adaylar başlangıç adayından sırayla denenir; hafızaya en az
 * takılan (eşitlikte ilk) seçilir. `uygun` verilirse yalnız ona uyan söyleyiş
 * seçilir (ör. veri yanındaki karşılamada "dinliyorum" yok); hiçbiri uymazsa ilk
 * aday kalır.
 */
export function cevapUret(
  aile: CevapAilesi,
  sira: number,
  tohum = '',
  degerler: YerTutucular = {},
  uygun?: (soyleyis: string) => boolean,
): string {
  const havuz: readonly string[] = CEVAP_HAVUZU[aile]
  const { adet, j } = secimKonumu(aile, sira, tohum)
  let secilen: string | undefined
  let enAz = Infinity
  for (let k = 0; k < adet; k++) {
    const kalip = havuz[(j + k) % adet]!
    const metin = doldur(kalip, degerler)
    if (uygun && !uygun(metin)) continue
    const ceza = tekrarCezasi(kalip, metin)
    if (ceza < enAz) {
      enAz = ceza
      secilen = metin
      if (ceza === 0) break
    }
  }
  const sonuc = secilen ?? doldur(havuz[j]!, degerler)
  hafiza?.buCevap.push(sonuc)
  return sonuc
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
