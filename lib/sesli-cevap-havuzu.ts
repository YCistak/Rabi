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
 * - Bilgi taşıyan cümlede bilgi aynen kalır: sayılar, ders adları, yönlendirme
 *   hedefi (Denemeler / Soru Takibi), düğme adları (‘Kaydet’, Denemeye geç).
 * - Veri kullanıcı "Kaydet" demeden yazılmaz; bu yüzden özetlerde "kaydettim"
 *   değil "not aldım / yazdım / özete ekledim" denir.
 * - Yer tutucuya ek gelmez (ünlü uyumu bozulur); ekli biçim gerekiyorsa çağıran
 *   hazırlar (`{dersDen}` = "Matematik'ten", `{dersDe}` = "Kimya'da").
 * - "Anlaşılmayan" ailelerinin her cümlesinde "anlayamadım" geçer: öğrenci
 *   neyin yazılmadığını hemen görür, testler de bu işarete bakar.
 * - "Buradayım" yalnız `orada` ailesinde geçer (varlık yoklamasına ayrılmış).
 */

/** Özet cümlelerinin sonu: veri başta kalır, yalnız kapanış sözü değişir. */
const OZET_SONLARI = [
  'Not aldım.',
  'Yazdım.',
  'Özete ekledim.',
  'Listeye ekledim.',
  'Tamam, yazdım.',
  'Not ettim.',
  'Eline sağlık, yazdım.',
  'Güzel, not aldım.',
  'Tamamdır, özete ekledim.',
  'Aldım.',
  'Eline sağlık, not aldım.',
  'Oldu, yazdım.',
  'Tamam, not ettim.',
] as const

/** "Matematik 40 soru, not aldım." biçimi için küçük harfle başlayan son. */
const kucukSon = (son: string) => son.charAt(0).toLocaleLowerCase('tr-TR') + son.slice(1)

export const CEVAP_HAVUZU = {
  // ── Sohbet niyetleri (soru kipi ve ortak) ──────────────────────────────
  /** Mesaj "merhaba" ile başlıyorsa karşılık da "Merhaba" ile başlar (sesli-giris.md). */
  selamMerhaba: [
    'Merhaba!',
    'Merhaba, hoş geldin!',
    'Merhaba, anlat bakalım.',
    'Merhaba, dinliyorum.',
    'Merhaba, seni görmek güzel.',
    'Merhaba! Hazırım.',
    'Merhaba, söz sende.',
    'Merhaba, yine geldin!',
    'Merhaba! Dinliyorum seni.',
    'Merhaba, hoş geldin. Anlat bakalım.',
    'Merhaba, sevindim geldiğine.',
    'Merhaba! Başlayalım.',
  ],
  /** Mesaj "selam" ile başlıyorsa karşılık da "Selam" ile başlar. */
  selamSelam: [
    'Selam!',
    'Selam, hoş geldin!',
    'Selam, anlat bakalım.',
    'Selam, dinliyorum.',
    'Selam! Hazırım.',
    'Selam, söz sende.',
    'Selam, yine geldin!',
    'Selam! Dinliyorum seni.',
    'Selam, seni görmek güzel.',
    'Selam, hoş geldin. Anlat bakalım.',
    'Selam, sevindim geldiğine.',
    'Selam! Başlayalım.',
  ],
  selam: [
    'Merhaba!',
    'Selam!',
    'Merhaba, anlat bakalım.',
    'Selam, hoş geldin.',
    'Merhaba, dinliyorum.',
    'Hoş geldin!',
    'Selam, dinliyorum.',
    'Merhaba, hoş geldin!',
    'Hoş geldin, anlat bakalım.',
    'Selam! Hazırım.',
    'Merhaba, söz sende.',
    'Selam, seni görmek güzel.',
    'Hoş geldin, dinliyorum.',
  ],
  orada: [
    'Buradayım!',
    'Buradayım, dinliyorum.',
    'Evet, buradayım.',
    'Buradayım, seni dinliyorum.',
    'Buradayım, anlatabilirsin.',
    'Tabii, buradayım.',
    'Buradayım, bir yere gitmedim.',
    'Buradayım, söyle bakalım.',
    'Evet, buradayım. Dinliyorum.',
    'Buradayım, devam edebilirsin.',
    'Buradayım, yazabilirsin.',
    'Buradayım, seni bekliyordum.',
    'Elbette buradayım, anlat.',
  ],
  hal: [
    'İyiyim, teşekkür ederim. Sen nasılsın?',
    'İyiyim, sağ ol. Senin günün nasıl geçiyor?',
    'İyiyim. Bugün ne yaptın?',
    'Hazırım, sen nasılsın?',
    'Gayet iyiyim. Sende durumlar nasıl?',
    'İyiyim sağ ol, sen nasılsın?',
    'Çok iyiyim, teşekkürler. Senin günün nasıl?',
    'İyiyim, çalışmaya hazırım. Sen nasılsın?',
    'Fena değilim, sen nasılsın?',
    'İyiyim, seni bekliyordum. Günün nasıl geçti?',
    'Sağ ol, iyiyim. Çalışmalar nasıl gidiyor?',
    'İyiyim, sen nasılsın bugün?',
    'İyiyim, sorduğun için sağ ol. Sende ne var ne yok?',
  ],
  tesekkur: [
    'Rica ederim!',
    'Ne demek, her zaman.',
    'Rica ederim, kolay gelsin.',
    'İşe yaradıysa ne mutlu.',
    'Bir şey değil, her zaman.',
    'Sen sağ ol!',
    'Rica ederim, ne zaman istersen.',
    'Ne demek, yeter ki işine yarasın.',
    'Rica ederim, başarılar!',
    'Sen sağ ol, iyi çalışmalar.',
    'Ne demek, seve seve.',
    'Rica ederim, yine yaz.',
    'Asıl ben teşekkür ederim.',
  ],
  veda: [
    'Görüşürüz, kolay gelsin.',
    'İyi dinlenmeler.',
    'Görüşürüz, yarın devam ederiz.',
    'Hoşça kal, iyi çalışmalar.',
    'Kendine iyi bak, görüşürüz.',
    'Tekrar görüşürüz!',
    'Görüşmek üzere!',
    'Görüşürüz, güzel dinlen.',
    'Hoşça kal, yarın görüşürüz.',
    'İyi çalışmalar, görüşürüz.',
    'Görüşürüz, yarın yine anlatırsın.',
    'Kendine iyi bak, yine beklerim.',
    'Hoşça kal, başarılar!',
  ],
  cozmedim: [
    'Olsun, her gün aynı geçmez. Yarın küçük bir hedefle başlayalım mı?',
    'Bugün dinlenmek de gerekliydi. Yarın 10 soruyla başlayabilirsin.',
    'Bir gün boş geçmesi her şeyi bozmaz. Yarın yeniden başlarız.',
    'Kendine yüklenme. Küçük bir başlangıç yeter.',
    'Canın sağ olsun. Yarın kaldığımız yerden devam ederiz.',
    'Olsun, arada dinlenmek de lazım.',
    'Sorun değil, her gün tempo aynı olmaz.',
    'Kendine kızma, yarın kısa bir testle dönersin.',
    'Olur öyle günler. Yarın ilk çözdüğünü bana anlatırsın.',
    'Hiç sorun değil, yarın küçük bir adımla başlarız.',
    'Bir günden bir şey olmaz. Yarın devam ederiz.',
    'Olsun, bugün mola günü olmuş. Yarın yeniden başlarız.',
    'Dert etme, yarın birkaç soruyla açılış yaparsın.',
  ],
  moral: [
    'Mola vermek de çalışmanın parçası. Kısa bir Pomodoro denemek ister misin?',
    'Zorlanman normal. Beş dakika ara verip küçük bir soruyla dönebilirsin.',
    'Bugünü kusursuz yapmak zorunda değilsin. Biraz nefes al.',
    'Yalnız değilsin. En kolay dersten kısa bir turla başlayalım mı?',
    'Bazen yorulmak çok doğal. Biraz dinlenip öyle devam edebilirsin.',
    'Yorulman çok normal, istersen biraz ara ver.',
    'Sıkma canını, kısa bir mola iyi gelebilir.',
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
    'Mesela “fizik 20 soru 15 doğru 5 yanlış” de, ben not alırım.',
    'Ders adı ve soru sayısı yeter; mesela “Türkçe 30, kimya 20”.',
    'Ders adıyla soru sayısını söylemen yeter; mesela “biyoloji 30 soru”.',
    'Doğru ve yanlışı da ekleyebilirsin; mesela “kimya 25 soru 20 doğru 5 yanlış”.',
    'Birkaç dersi art arda sayabilirsin; mesela “tarih 20, coğrafya 15”.',
    'Kısaca yazman yeter; mesela “40 matematik, 5 yanlış”.',
    'Konuşur gibi anlatabilirsin; mesela “bugün 50 Türkçe çözdüm”.',
    'Yanlışını da söylemek istersen “geometri 30 soru 4 yanlış” diyebilirsin.',
    'Bütün günü tek cümlede anlatabilirsin; mesela “Türkçe 40, matematik 50 soru”.',
    'Mesela “edebiyat 30 soru 2 yanlış” de, gerisini ben hallederim.',
    'Kısaltma da olur; mesela “30 mat 25 Türkçe”.',
    'Hepsi doğruysa öyle söyle; mesela “kimya 20 soru hepsi doğru”.',
  ],
  onay: [
    'Tamam! Hangi dersten kaç soru çözdün?',
    'Tamam. Ders ders kaç soru çözdüğünü söyler misin?',
    'Peki! Hangi dersten kaç soru?',
    'Tamamdır, hangi dersten kaç soru çözdün?',
    'Güzel, dinliyorum. Bugün hangi dersten kaç soru çözdün?',
    'Anlaştık! Ders adıyla soru sayısını söyler misin?',
    'Tamam, hazırım. Hangi derste kaç soru?',
    'Peki, kaç soru çözdüğünü ders ders anlat.',
    'Olur, dersleri sırayla sayabilirsin. Hangisinden kaç soru?',
    'Tamam! Bugün neler çözdün, ders ders anlat.',
    'Peki, hangi dersten başlıyoruz? Kaç soru çözdün?',
    'Tamamdır, ders adıyla soru sayısını yazabilirsin.',
    'Hadi bakalım, hangi dersten kaç soru çözdün?',
  ],
  bitti: [
    'Tamam. Bitince özetteki ‘Kaydet’e basabilirsin.',
    'Peki. Özeti kontrol edip ‘Kaydet’e basabilirsin.',
    'Tamamdır, özete göz atıp ‘Kaydet’e basabilirsin.',
    'Peki! Her şey doğruysa ‘Kaydet’e dokunabilirsin.',
    'Tamam, eline sağlık. Bitirmek için ‘Kaydet’e bas.',
    'Anlaşıldı. Şimdi özetteki ‘Kaydet’e basabilirsin.',
    'Güzel, listeyi kontrol edip ‘Kaydet’e basabilirsin.',
    'Tamam, hepsini topladım. ‘Kaydet’e basman yeter.',
    'Peki, eksik yoksa ‘Kaydet’e basabilirsin.',
    'Eline sağlık! Özeti onaylayıp ‘Kaydet’e bas.',
    'Tamam, bu kadarsa ‘Kaydet’e basabilirsin.',
    'Oldu. Son bir kez bakıp ‘Kaydet’e basman yeterli.',
    'Peki! Sayılar doğruysa ‘Kaydet’e basabilirsin.',
  ],
  plan: [
    'Kolay gelsin! Çözünce buraya anlatırsın.',
    'Kolay gelsin, bitince bana anlat.',
    'Şimdiden kolay gelsin, bitirince yazarsın.',
    'İyi çalışmalar! Çözdükten sonra gel anlat.',
    'Güzel plan, bitirince bana yazarsın.',
    'Başarılar şimdiden! Bitince not alırız.',
    'Kolay gelsin, çözdüğün zaman dinliyorum.',
    'Hadi bakalım, çözüp gelince sayıları yazarız.',
    'Güzel hedef, bitince haber verirsin.',
    'İyi çalışmalar sana, çözünce bekliyorum.',
    'Şimdiden kolay gelsin, bitince anlatmayı unutma.',
    'Güzel plan, soruları çözünce bana yazarsın.',
    'Kolay gelsin! Bitirince kaç soru çözdüğünü anlatırsın.',
  ],
  /** Sayıyı hatırlamıyor ya da sonraya bırakıyor: kayıt değişmez, uydurulmaz. */
  bilmiyorum: [
    'Sorun değil, hatırlayınca söylersin.',
    'Olsun, aklına gelince eklersin.',
    'Sıkıntı değil, bakınca eklersin.',
    'Tamam, eline geçince yazarsın.',
    'Sorun yok, emin olunca söylersin.',
    'Olsun, sonra özetten de düzeltebilirsin.',
    'Acele yok, aklına gelince tamamlarsın.',
    'Hiç sorun değil, kontrol edince yazarsın.',
    'Tamam, tahminle yazmayalım; sonra eklersin.',
    'Önemli değil, kitaba bakınca söylersin.',
    'Tamamdır, emin olunca yazarsın.',
    'Hiç dert etme, bulunca eklersin.',
  ],
  gec: [
    'Tamam, geçiyorum. Başka ne çözdün?',
    'Peki, onu geçelim. Başka?',
    'Tamam, geçtim. Başka ne var?',
    'Peki, onu atladım. Sırada ne var?',
    'Olur, onu bırakalım. Başka ders var mı?',
    'Geçiyorum. Başka hangi derse baktın?',
    'Tamamdır, onu geçtik. Başka ne ekliyoruz?',
    'Peki, onu yazmıyorum. Başka çözdüğün var mı?',
    'Anlaşıldı, atlıyorum. Sıradakini söyleyebilirsin.',
    'Olur, onu geçelim. Bugün başka neler çözdün?',
    'Tamam, onu saymıyoruz. Başka?',
    'Geçtim. Ekleyeceğin başka bir ders var mı?',
    'Peki, geçiyorum. Başka çözdüğün ders kaldı mı?',
  ],
  bekle: [
    'Tabii, bekliyorum.',
    'Acele etme, bekliyorum.',
    'Rahat ol, bekliyorum.',
    'Acelesi yok, hazır olunca yazarsın.',
    'Tabii, acele etmeden bakabilirsin.',
    'Tamamdır, seni bekliyorum.',
    'Olur, kontrol edip öyle söyle.',
    'Rahat rahat bak, bekliyorum.',
    'Tabii, hazır olduğunda yaz.',
    'Bekliyorum, acelemiz yok.',
    'Tamam, bulunca söylersin.',
    'Sen bak, ben bekliyorum.',
    'Peki, hazır olmanı bekliyorum.',
  ],
  /** Bekleme sözünde "buldum" geçiyorsa: öğrenci hazır. */
  bekleBuldum: [
    'Süper, dinliyorum.',
    'Harika, söyle bakalım!',
    'Güzel, dinliyorum.',
    'Tamamdır, anlatabilirsin.',
    'Süper! Söz sende.',
    'Hadi bakalım, dinliyorum.',
    'Çok iyi, yazabilirsin.',
    'Harika, şimdi sayabilirsin.',
    'Tamam, hazırım. Söyle.',
    'Güzel, devam edelim!',
    'Çok güzel, anlat bakalım.',
    'Süper, bekliyorum.',
  ],
  /** "Test çözmedim konu çalıştım" boş gün değildir; teselli değil takdir ister. */
  konuCalistim: [
    'Konu çalışmak da çalışmak! Soru çözünce buraya anlatırsın.',
    'Güzel, konu da önemli. Soru çözdüğünde bana anlat.',
    'Eline sağlık, konu çalışmak da emek. Soru çözünce yazarsın.',
    'Güzel, konuyu oturtman çok iyi. Testlere geçince anlatırsın.',
    'Harika, konu tekrarı çok değerli. Ardından soru çözünce eklersin.',
    'Boş geçmemiş günün, konu da şart. Soru çözünce bana söylersin.',
    'Süper! Konuyu sindirdikten sonra soruları da anlatırsın.',
    'İyi yapmışsın, konu eksiğini kapatmak önemli. Test çözünce görüşürüz.',
    'Konu tekrarı çok işe yarar. Sorulara geçince anlatmayı unutma.',
    'Çok iyi, önce konu sonra soru. Çözünce haber verirsin.',
    'Konu çalıştığın gün boş sayılmaz, emeğine sağlık! Soru çözünce eklersin.',
    'Güzel çalışma; konu oturunca sorular da gelir. Çözdüğünde anlatırsın.',
  ],
  /** Soru kipinde gelecek zamanlı deneme sözü: sonuçlar Denemeler'den girilir. */
  denemePlaniSoruKipinde: [
    "Kolay gelsin! Bitince sonuçlarını Denemeler'deki ‘Rabi'ye anlat’tan girersin.",
    "Şimdiden başarılar! Bitince sonuçları Denemeler'deki ‘Rabi'ye anlat’tan girersin.",
    "Kolay gelsin, çıkınca sonuçlarını Denemeler'deki ‘Rabi'ye anlat’a anlatırsın.",
    "İyi geçsin! Sonuçlar için Denemeler'deki ‘Rabi'ye anlat’ı açarsın.",
    "Başarılar! Sonuçlar çıkınca Denemeler'deki ‘Rabi'ye anlat’tan girersin.",
    "Kolay gelsin, bitince Denemeler'deki ‘Rabi'ye anlat’tan sonuçlarını yazarsın.",
    "Şimdiden kolay gelsin! Deneme bitince Denemeler'deki ‘Rabi'ye anlat’ı kullanırsın.",
    "Güzel plan. Sonuçlarını Denemeler'deki ‘Rabi'ye anlat’tan girersin.",
    "Kolay gelsin! Sonuçlar gelince Denemeler'deki ‘Rabi'ye anlat’a yazarsın.",
    "Başarılar! Bittiğinde Denemeler'deki ‘Rabi'ye anlat’a uğramayı unutma.",
    "İyi geçsin, bitirince Denemeler'deki ‘Rabi'ye anlat’tan anlatırsın.",
    "Şimdiden başarılar, sonuçları Denemeler'deki ‘Rabi'ye anlat’ta bekliyorum.",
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
    'Mesela “tarih 8 doğru 1 yanlış, coğrafya 5 doğru 1 yanlış” diye anlatabilirsin.',
    'Ders adı ve sonuç yeter; mesela “biyoloji 4 doğru 2 yanlış”.',
    'Boşları söylemene gerek yok; mesela “tarih 4 doğru 1 yanlış”.',
    'Önce dersi, sonra doğru ve yanlışı söyle; mesela “matematik 27 doğru 5 yanlış”.',
    'Mesela “felsefe 4 doğru 1 yanlış” de, ben hemen denemeye eklerim.',
  ],
  denemeOnay: [
    'Tamam! Hangi derste kaç doğru, kaç yanlış?',
    'Peki. Ders ders doğru ve yanlışlarını söyler misin?',
    'Tamamdır, ders ders doğru ve yanlışlarını anlat.',
    'Peki! Hangi dersten başlıyoruz? Kaç doğru, kaç yanlış?',
    'Güzel, doğru ve yanlışlarını anlatabilirsin.',
    'Tamam, hangi derste kaç doğru, kaç yanlış yaptın?',
    'Anlaştık. Dersleri doğru ve yanlışlarıyla söyle bakalım.',
    'Peki, ilk dersin doğru ve yanlışını söyle.',
    'Harika, dinliyorum. Hangi derste kaç doğru, kaç yanlış?',
    'Tamam! Doğru ve yanlışları ders ders sayabilirsin.',
    'Olur. Hangi dersin sonucunu yazalım?',
    'Süper, ders adını söyleyip doğru ve yanlışı ver.',
    'Hazırım, sonuçları ders ders söyleyebilirsin.',
  ],
  denemeBitti: [
    "Tamam. Bitince Denemeye geç'e basabilirsin.",
    "Peki. Özeti kontrol edip Denemeye geç'e basabilirsin.",
    "Tamamdır, aşağıdan Denemeye geç'e basabilirsin.",
    "Peki! Hepsi tamamsa Denemeye geç'e dokun.",
    "Süper, derslere son kez bakıp Denemeye geç'e basabilirsin.",
    "Tamam, eline sağlık. Denemeye geç'e basman yeter.",
    "Anlaşıldı. Şimdi Denemeye geç'e basabilirsin.",
    "Harika, sonuçlar hazırsa Denemeye geç ile devam edebilirsin.",
    "Tamam, özeti gözden geçirip Denemeye geç'e bas.",
    "Peki, kalan ders yoksa Denemeye geç'e basabilirsin.",
    "Tamamdır, sayılar doğruysa Denemeye geç'e dokun.",
    "Peki! İşin bittiyse Denemeye geç'e basabilirsin.",
    "Hazır görünüyor; kontrol edip Denemeye geç'e basabilirsin.",
  ],
  denemePlan: [
    'Kolay gelsin! Bitince sonuçlarını burada anlatırsın.',
    'Kolay gelsin, sonuçlar çıkınca bana anlat.',
    'Şimdiden başarılar, denemeden çıkınca anlatırsın.',
    'Kolay gelsin! Girdiğin zaman sonuçları birlikte yazarız.',
    'İyi geçsin, sonuçların belli olunca bekliyorum.',
    'Başarılar, bitirince ders ders anlatırsın.',
    'Kolay gelsin, sonuçları alınca bana söylersin.',
    'Şimdiden kolay gelsin! Çıkınca sonuçlarını eklersin.',
    'Güzel plan, bitince sonuçlarını dinlerim.',
    'Başarılar, deneme bitince ders ders konuşuruz.',
    'İyi geçmesini dilerim, bitince anlatırsın.',
    'Tamam, girdiğin gün sonuçlarını birlikte yazarız.',
    'Şimdiden kolay gelsin, bitince anlatmayı unutma.',
  ],
  denemeGec: [
    'Tamam, geçiyorum. Başka ders var mı?',
    'Peki, onu geçelim. Kalan dersler?',
    'Tamam, geçtim. Sırada hangi ders var?',
    'Peki, onu atladım. Başka ders var mı?',
    'Olur, onu yazmayalım. Kalan dersler nasıl?',
    'Geçiyorum. Başka girdiğin ders var mı?',
    'Tamamdır, onu geçtik. Diğer dersleri söyle bakalım.',
    'Peki, onu bırakalım. Ekleyeceğin başka ders var mı?',
    'Anlaşıldı, geçiyorum. Hangi dersi yazalım?',
    'Tamam, onu atladım. Sırada ne var?',
    'Olur, onu geçelim. Başka ders kaldı mı?',
    'Peki, o dersi saymıyoruz. Başka?',
    "Geçtim. Başka ders yoksa Denemeye geç'e basabilirsin.",
  ],
  /** Kötü geçen deneme moral bozukluğunun en sık sebebi; Pomodoro yerine denemeye değinilir. */
  denemeMoral: [
    'Bir deneme seni tanımlamaz. Yanlışlarına bakınca bir sonraki daha iyi geçer.',
    'Kötü geçen deneme de çok şey öğretir. Biraz dinlen, sonra yanlışlarına bakarız.',
    'Moralini bozma, her deneme bir prova. Asıl gün henüz gelmedi.',
    'Tek bir deneme her şeyi göstermez; eksikleri görmek için var.',
    'Her deneme bir tecrübe. Takıldığın konular çıkınca üstüne gideriz.',
    'Deneme istediğin gibi geçmemiş olabilir; önemli olan yanlışların sebebini görmek.',
    'Denemeler aksayan yerleri görmek için var, moralini bozma.',
    'Deneme netleri iner çıkar, tek sonuca bakıp kendini üzme.',
    'Bu denemedeki yanlışlar sonraki denemede işine yarar.',
    'Biraz soluklan; hazır hissedince denemedeki yanlışlarına tek tek bakarsın.',
    'Her deneme aynı geçmez, bunu bir ısınma say.',
    'Hangi soruda takıldığını görmek bile kazanç. Bir sonraki deneme daha iyi geçer.',
    'Moralini bozma. Bu deneme sana neyi çalışacağını gösterdi.',
  ],
  /** Yalnız deneme yapılmadıysa sorun yok; sonraki deneme için kapı açık kalır. */
  denemeYok: [
    'Tamam, sorun değil. Denemeye girince sonuçlarını burada anlatırsın.',
    'Olsun. Girdiğin gün sonuçlarını bana anlatırsın.',
    'Sorun değil, bir dahaki denemeye girince eklersin.',
    'Olsun, girdiğin zaman sonuçları birlikte yazarız.',
    'Hiç dert değil, denemeye girince anlatırsın.',
    'Anlaşıldı, yeni deneme olunca haber verirsin.',
    'Sıkıntı yok, bir sonraki denemede sonuçları alırız.',
    'Olur öyle. Çözdüğün gün sonuçlarını anlatırsın.',
    'Sorun değil, denemeye girdiğinde anlatman yeter.',
    'Olsun, sonraki denemeni beklerim.',
    'Tamamdır, denemeye girince doğrudan yazabilirsin.',
    'Hiç sorun değil, deneme çözdüğünde yine konuşuruz.',
    'Peki, bir sonraki denemenin sonuçlarını bekliyorum.',
  ],
  /** Denemede "kimya yapmadım", "tarih coğrafya yok": o testler boş geçer. {liste} = "Tarih ve Coğrafya". */
  denemedeDersYapilmadi: [
    'Tamam, {liste} yok. Başka ders var mı?',
    'Anlaştık, {liste} boş kalıyor. Başka ders var mı?',
    'Tamamdır, {liste} yok. Diğer dersler nasıl?',
    'Peki, {liste} boş. Sırada hangi ders var?',
    'Oldu, {liste} yok. Kalan derslerden söyleyeceğin var mı?',
    'Tamam, {liste} boş geçti. Başka ders anlatacak mısın?',
    'Anlaşıldı, {liste} yok. Başka ders var mı?',
    'Peki, {liste} boş kalsın. Ekleyeceğin başka ders var mı?',
    'Tamam, {liste} yokmuş. Kalan dersler nasıl?',
    'Oldu, {liste} boş. Sıradaki dersi söyle bakalım.',
    'Tamamdır, {liste} yok. Başka dersin varsa dinliyorum.',
    'Peki, {liste} boş kaldı. Başka ders?',
  ],
  /** Soru kipinde "fizik çözmedim", "tarih coğrafya yok". */
  soruDersYapilmadi: [
    'Tamam, {liste} başka güne kaldı. Çözdüğün başka ders var mı?',
    'Olur, {liste} yarına kalsın. Bugün başka ne çözdün?',
    'Tamamdır, {liste} bugün yok. Çözdüğün başka ders var mı?',
    'Peki, {liste} sonraki güne kalsın. Başka derse baktın mı?',
    'Anlaştık, {liste} bugün yok. Hangi dersleri çözdün?',
    'Tamam, {liste} başka zamana kaldı. Bugün neler çözdün?',
    'Olsun, {liste} sonra hallolur. Çözdüğün başka bir ders var mı?',
    'Tamamdır, {liste} yok. Başka ders oldu mu?',
    'Anlaşıldı, {liste} bugünlük yok. Başka dersin var mı?',
    'Tamam, {liste} başka güne. Bugün çözdüğün dersleri söyle bakalım.',
    'Olur, {liste} yarına kalsın. Bugün başka neye baktın?',
    'Peki, {liste} bugün yok. Çözdüğün başka test var mı?',
  ],

  // ── Kapanış soruları (veri özetinden sonraki ikinci balon) ─────────────
  kapanis: [
    'Başka?',
    'Başka ne çözdün?',
    'Eklemek istediğin başka bir şey var mı?',
    'Başka ders var mı?',
    'Sırada başka ders var mı?',
    'Başka hangi derse baktın?',
    'Başka soru çözdüğün bir ders oldu mu?',
    'Bu kadar mı, yoksa devamı var mı?',
    'Ekleyeceğin başka bir ders var mı?',
    'Devam et istersen, başka ne çözdün?',
    'Unuttuğun bir ders kaldı mı?',
    'Bugün başka neler çözdün?',
    'Başka bir şey ekleyelim mi?',
  ],
  denemeKapanis: [
    'Başka ders var mı?',
    'Kalan dersleri de söyler misin?',
    "Bitince Denemeye geç'e basabilirsin.",
    'Sırada hangi ders var?',
    'Kalan dersler nasıl geçti?',
    'Başka ders ekleyecek misin?',
    'Diğer derslerin doğru ve yanlışları nasıl?',
    "Devamı varsa dinliyorum, yoksa Denemeye geç'e basabilirsin.",
    "Başka ders yoksa Denemeye geç'e basabilirsin.",
    'Ekleyeceğin başka ders kaldı mı?',
    'Sıradaki ders hangisi?',
    "Hepsi bu kadarsa Denemeye geç'e basabilirsin.",
    'Kalan derslerden ne söyleyeceksin?',
  ],

  // ── Kayıt dışı sayı ve anlaşılmayan ────────────────────────────────────
  kayitDisiSayi: [
    'Bu sayıyı kayda geçirmiyorum; bugün çözdüğün soruları yazıyorum. Hangi dersten kaç soru çözdün?',
    'Bu sayıyı not almıyorum, ben yalnız bugün çözdüğün soruları tutuyorum. Hangi dersten kaç soru çözdün?',
    'Bu sayı kayda girmiyor; bana bugünkü soru sayılarını söyle. Hangi derste kaç soru çözdün?',
    'Bunu yazmıyorum; kayda yalnız bugün çözdüğün sorular giriyor. Hangi dersten kaç soru?',
    'Bu sayıyı kenara koyuyorum, ben günlük soruları yazıyorum. Bugün hangi dersten kaç soru çözdün?',
    'Bu tür sayıları kayda geçirmiyorum. Bugün hangi derslerden kaç soru çözdün?',
    'Bu sayı kayıt dışı kalıyor. Bugün çözdüğün soruları ders ders söyler misin?',
    'Bunu listeye eklemiyorum; bugün çözdüklerini yazalım. Hangi dersten kaç soru?',
    'Kayda yalnız bugün çözdüğün sorular giriyor, bu sayı girmiyor. Hangi dersten kaç soru çözdün?',
    'Bu sayıyı tutmuyorum. Bugünkü soru sayını ders adıyla söyler misin?',
    'Bunu kayda almıyorum, bana bugünün soruları lazım. Hangi derste kaç soru çözdün?',
    'Bu sayı benim tuttuğum kayda girmiyor. Bugün hangi dersten kaç soru çözdün?',
  ],
  denemeKayitDisiSayi: [
    'Bu sayıyı kayda geçirmiyorum; denemeyi ders ders doğru ve yanlışla yazıyorum. Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Bu sayıyı kayda geçirmiyorum; denemeyi ders ders doğru ve yanlışla tutuyorum. Hangi derste kaç doğru, kaç yanlış?',
    'Bu sayı kayda girmiyor, ben derslerin doğru ve yanlışını yazıyorum. Hangi derste kaç doğru, kaç yanlış?',
    'Ortalamayı ya da puanı kayda geçirmiyorum. Ders ders kaç doğru, kaç yanlış yaptın?',
    'Bu sayıyı yazmıyorum; deneme için ders adı, doğru ve yanlış lazım. Hangi derste kaç doğru, kaç yanlış?',
    'Bunu kayda almıyorum, denemeyi doğru ve yanlışla giriyoruz. Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Bu sayı kayıt dışı kalıyor. Ders ders kaç doğru, kaç yanlış yaptığını söyler misin?',
    'Bunu not almıyorum; bana derslerin doğru ve yanlışları lazım. Hangi derste kaç doğru, kaç yanlış?',
    'Denemede yalnız derslerin doğru ve yanlışını yazıyorum. Hangi derste kaç doğru, kaç yanlış yaptın?',
    'Bu sayıyı eklemiyorum. Deneme sonucunu ders ders, kaç doğru kaç yanlış diye anlatır mısın?',
    'Kayda yalnız doğru ve yanlış sayıları giriyor. Hangi derste kaç doğru, kaç yanlış?',
    'Bu sayı deneme kaydına girmiyor. Hangi derste kaç doğru, kaç yanlış yaptın?',
  ],
  /** Hiçbir veri, niyet ya da eksik bilgi bulunamadı: örnekle yol gösterilir. */
  anlasilmayanOrnek: [
    'Bunu anlayamadım. Mesela “80 matematik” ya da “TYT Türkçe 33 doğru 4 yanlış” diyebilirsin.',
    'Bunu tam anlayamadım. Mesela “40 matematik” ya da “Türkçe 30 doğru 4 yanlış” diyebilirsin.',
    'Tam anlayamadım. Örneğin “fizik 25 soru” ya da “TYT Türkçe 32 doğru 5 yanlış” yazabilirsin.',
    'Kusura bakma, anlayamadım. Mesela “kimya 30 soru 4 yanlış” gibi söyleyebilirsin.',
    'Bunu anlayamadım. Kısaca “50 matematik” ya da “biyoloji 10 doğru 2 yanlış” diyebilirsin.',
    'Ne demek istediğini anlayamadım. Mesela “tarih 20” ya da “AYT fizik 11 doğru 3 yanlış” yazmayı dene.',
    'Bunu anlayamadım, bir daha dener misin? Mesela “Türkçe 40 soru” ya da “matematik 28 doğru 4 yanlış”.',
    'Bunu anlayamadım. Ders ve sayıyı söylemen yeter; mesela “coğrafya 25”.',
    'Tam anlayamadım. Mesela “60 geometri” ya da “kimya 9 doğru 2 yanlış” diyebilirsin.',
    'Bunu anlayamadım. Mesela “edebiyat 35 soru” gibi söyleyebilirsin.',
    'Kusura bakma, bunu anlayamadım. Ders ve sayıyla söyler misin? Mesela “biyoloji 30, fizik 20”.',
    'Burayı anlayamadım. Kısaca ders ve sayıyı söyle; mesela “Türkçe 35 soru 5 yanlış”.',
    'Bunu tam anlayamadım. Mesela “40 kimya” ya da “AYT matematik 30 doğru 4 yanlış” diyebilirsin.',
  ],
  /**
   * Kısa anlaşılmayan parça (birkaç sözcük): tırnaksız, cümlenin içinde anılır. Parça
   * küçük harfle başlayabileceği için hiçbir söyleyiş yer tutucuyla başlamaz.
   */
  anlasilmayanKisa: [
    'Şurayı anlayamadım: {parca}.',
    'Bir yeri anlayamadım: {parca}.',
    'Şu kısmı anlayamadım: {parca}.',
    'Bir tek şunu anlayamadım: {parca}.',
    'Kusura bakma, şurayı anlayamadım: {parca}.',
    'Şunu tam anlayamadım: {parca}.',
    'Mesajındaki {parca} kısmını anlayamadım.',
    'Söylediğin {parca} kısmını tam anlayamadım.',
    'Yalnız {parca} kısmını anlayamadım, onu yazmadım.',
    'Bir de {parca} dedin, onu anlayamadım.',
    'Sadece {parca} dediğin yeri anlayamadım; ders ve sayıyla söyler misin?',
    'Bir yeri tam anlayamadım: {parca}. Bir daha söyler misin?',
    'Şunu anlayamadım: {parca}. Açar mısın?',
  ],
  /** Uzun anlaşılmayan parça: yalnız ilk birkaç sözcüğü anılır ({bas} "…" ile biter). */
  anlasilmayanUzun: [
    'Şurayı anlayamadım: {bas}',
    'Bir yeri anlayamadım: {bas}',
    'Şu kısmı anlayamadım: {bas}',
    'Kusura bakma, şurayı anlayamadım: {bas}',
    'Şunu tam anlayamadım: {bas}',
    'Bir tek şurayı anlayamadım: {bas}',
    'Mesajında {bas} diye başlayan kısmı anlayamadım.',
    'Yalnız {bas} diye başlayan yeri anlayamadım, onu yazmadım.',
    'Söylediğin {bas} diye giden kısmı tam anlayamadım.',
    'Bir de {bas} diye başlayan bir kısım vardı, onu anlayamadım.',
    'Sadece {bas} diye başlayan yeri anlayamadım; ders ve sayıyla söyler misin?',
    'Mesajının {bas} diye devam eden kısmını anlayamadım.',
  ],

  // ── Veri özetleri (veri başta, kapanış sözü değişir) ───────────────────
  soruTekDersSonuclu: OZET_SONLARI.map((son) => `{ders} {toplam} soru, {dogru} doğru {yanlis} yanlış. ${son}`),
  soruTekDers: OZET_SONLARI.map((son) => `{ders} {toplam} soru, ${kucukSon(son)}`),
  soruCokDers: OZET_SONLARI.map((son) => `{dersler} soru. ${son}`),
  soruCokDersFazla: OZET_SONLARI.map((son) => `{dersler} soru ve {kalan} ders daha. ${son}`),
  denemeToplamNet: OZET_SONLARI.map((son) => `Toplam {net} net. ${son}`),
  denemeToplamNetBaslikli: OZET_SONLARI.map((son) => `{baslik}, toplam {net} net. ${son}`),
  denemeDersOzeti: OZET_SONLARI.map((son) => `{ozet} ${son}`),
  denemeDersOzetiBaslikli: OZET_SONLARI.map((son) => `{baslik}: {ozet} ${son}`),

  // ── Yönlendirme ve uyarılar ────────────────────────────────────────────
  /** Soru Takibi'nde deneme anlatıldı: hedef Denemeler'deki ‘Rabi'ye anlat’. */
  yanlisYerDeneme: [
    "Denemeleri buradan giremezsin, Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin.",
    "Burası günlük sorular için; denemeni Denemeler'deki ‘Rabi'ye anlat’tan ekleyebilirsin.",
    "Deneme sonuçlarını buradan alamıyorum, Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin.",
    "Denemeyi buraya yazamıyorum; Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin.",
    "Burada yalnız günlük sorular tutuluyor; denemen için Denemeler'deki ‘Rabi'ye anlat’a geçebilirsin.",
    "Deneme sonuçları buradan girilmiyor, Denemeler'deki ‘Rabi'ye anlat’tan ekleyebilirsin.",
    "Denemeyi bu sohbete yazmıyorum; Denemeler'deki ‘Rabi'ye anlat’ta anlatabilirsin.",
    "Denemeler için ayrı bir sohbet var: Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin.",
    "Burası yalnız günlük soru için; deneme için Denemeler'deki ‘Rabi'ye anlat’ı aç.",
    "Denemeyi bu pencereye ekleyemem, Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin.",
    "Deneme sonuçların için doğru yer Denemeler'deki ‘Rabi'ye anlat’.",
    "Bu pencere günlük soruların için; denemeni Denemeler'deki ‘Rabi'ye anlat’tan girebilirsin.",
  ],
  /** Denemeler'de günlük soru anlatıldı: hedef Soru Takibi'ndeki ‘Rabi'ye anlat’. */
  yanlisYerSoru: [
    "Günlük çözdüğün soruları Soru Takibi'ndeki ‘Rabi'ye anlat’tan ekleyebilirsin.",
    "Burası yalnız deneme için; günlük sorularını Soru Takibi'ndeki ‘Rabi'ye anlat’tan girebilirsin.",
    "Günlük çözdüğün soruları Soru Takibi'ndeki ‘Rabi'ye anlat’tan eklemen gerekiyor.",
    "Bu pencere deneme sonuçları için; günlük sorular için Soru Takibi'ndeki ‘Rabi'ye anlat’a geçebilirsin.",
    "Günlük soru sayılarını buradan yazamıyorum, Soru Takibi'ndeki ‘Rabi'ye anlat’ı kullanabilirsin.",
    "Günlük soru çözümlerini Soru Takibi'ndeki ‘Rabi'ye anlat’tan ekleyebilirsin.",
    "Burada yalnız deneme sonuçlarını alıyorum; günlük sorular için Soru Takibi'ndeki ‘Rabi'ye anlat’ı aç.",
    "Günlük testlerini bu pencereye ekleyemem, Soru Takibi'ndeki ‘Rabi'ye anlat’tan girebilirsin.",
    "Günlük çözdüklerin için doğru yer Soru Takibi'ndeki ‘Rabi'ye anlat’.",
    "Buradan yalnız deneme alıyorum; günlük soruları Soru Takibi'ndeki ‘Rabi'ye anlat’ta anlatabilirsin.",
    "Günlük soruları ayrı tutuyoruz; Soru Takibi'ndeki ‘Rabi'ye anlat’tan kolayca eklersin.",
    "Bu sohbet denemeye özel; günlük çözdüğün soruları Soru Takibi'ndeki ‘Rabi'ye anlat’a yaz.",
  ],
  /** Seçili denemede olmayan ders: kaydedilmez. {liste} = "Edebiyat, Felsefe". */
  denemedeYok: [
    '{liste} bu denemede yok.',
    'Bu denemede {liste} yok, onu yazmadım.',
    '{liste} bu denemede yok, onu eklemedim.',
    'Seçili denemede {liste} yok.',
    'Bu denemenin dersleri arasında {liste} yok.',
    '{liste} bu denemede yok, o yüzden yazmadım.',
    'Bu deneme türünde {liste} yok, o yüzden eklemedim.',
    '{liste} bu denemenin derslerinde yok.',
    'Seçtiğin denemede {liste} yok, onu geçtim.',
    'Bu denemede {liste} yok, onu atladım.',
    '{liste} bu deneme türünde yok.',
    '{liste} seçili denemede yok, onu eklemedim.',
  ],
  /** Dersin soru sayısını aşan sonuç kaydedilmez. {liste} = "Türkçe en fazla 40 soru". */
  fazlaSoru: [
    '{liste}.',
    'Bir kontrol eder misin: {liste}.',
    'Bu sayı fazla görünüyor: {liste}.',
    'Bunu yazamadım, çünkü {liste}.',
    'Sayı soru sayısını aşıyor: {liste}.',
    'Yanlış duymuş olabilirim: {liste}.',
    'Bunu ekleyemedim: {liste}.',
    'Bir bakar mısın, {liste}.',
    'Bu sonuç sığmıyor: {liste}.',
    'Bunu yazmadım; {liste}.',
    'Sayılarda bir fazlalık var: {liste}.',
    'Tekrar söyler misin? {liste}.',
  ],
  /** Denemede Fen/Sosyal için yalnız net söylendi: doğru ve yanlış istenir. {grup} = "Fen" | "Sosyal". */
  grupNetYerineDogruYanlis: [
    '{grup} için doğru ve yanlış sayısını söyler misin?',
    '{grup} için net yerine doğru ve yanlışı söyler misin?',
    '{grup} için kaç doğru, kaç yanlış yaptığını söyler misin?',
    '{grup} sonucunu doğru ve yanlış olarak alabilir miyim?',
    'Neti doğrudan yazamıyorum; {grup} için kaç doğru, kaç yanlış vardı?',
    '{grup} için doğruyu ve yanlışı ayrı ayrı söyler misin?',
    '{grup} tarafında kaç doğru, kaç yanlış yaptın?',
    '{grup} için yalnız net yetmiyor; doğru ve yanlış kaç?',
    '{grup} için doğru ve yanlışı söylersen hemen eklerim. Kaç doğru, kaç yanlış?',
    '{grup} için kaç doğru, kaç yanlış çıktı?',
    '{grup} sonucunu net yerine doğru ve yanlışla söyler misin?',
    '{grup} için doğru ve yanlış sayısı ne?',
  ],
  /** Fen/Sosyal için doğru + yanlış, grubun soru sayısını aşıyor. */
  grupSoruSayisiniAsiyor: [
    '{grup} için doğru ve yanlış toplamı soru sayısını aşıyor.',
    '{grup} için bu doğru ve yanlış sayısı soru sayısını aşıyor.',
    '{grup} için söylediğin sayılar toplam soru sayısını aşıyor.',
    '{grup} için doğru ve yanlışın toplamı soru sayısından fazla.',
    '{grup} sonuçları bu denemedeki soru sayısını aşıyor.',
    '{grup} için doğru ve yanlış toplamı fazla, bir kontrol eder misin?',
    '{grup} için bu sayılar soru sayısına sığmıyor, tekrar söyler misin?',
    '{grup} tarafında doğru ve yanlış toplamı soru sayısını aşıyor.',
    '{grup} için toplam soru sayısından fazla sonuç söyledin, bir bakar mısın?',
    '{grup} için sayılar soru sayısını aşıyor, onu yazmadım.',
    '{grup} için doğru ve yanlış toplamı soru sayısını geçiyor.',
    '{grup} için bu sonuç soru sayısını aşıyor; yanlış duymuş olabilirim.',
  ],
  /** Soru kipinde ya da belirsiz yerde yalnız "Fen"/"Sosyal": hangi ders olduğu sorulur. */
  grupHangiDers: [
    '{grup} derslerinden hangisi olduğunu söyler misin?',
    '{grup} derslerinden hangisiydi?',
    '{grup} derken hangi dersi kastettin?',
    'Hangi {grup} dersi olduğunu söyler misin?',
    '{grup} derslerinden hangisini çözdün?',
    '{grup} içinde hangi dersten söz ediyorsun?',
    '{grup} derslerinden hangisine yazayım?',
    '{grup} yerine dersin adını söyleyebilir misin?',
    '{grup} derslerinden hangisi olduğunu söylersen eklerim. Hangisiydi?',
    'Tam olarak hangi {grup} dersiydi?',
    '{grup} derslerinden hangisi olduğunu netleştirir misin?',
    '{grup} içinden tek bir ders adı söyler misin?',
  ],
  /** Bu mesajla günlük hedef tamamlandı. */
  hedefTamam: [
    'Bugünkü hedefin tamam!',
    'Günlük hedefine ulaştın, tebrikler!',
    'Bugünkü hedefi tutturdun, eline sağlık!',
    'Hedef tamam, harika iş!',
    'Bugünkü soru hedefin doldu!',
    'Tebrikler, bugünkü hedefin tamam!',
    'Günlük hedef tamam, güzel iş!',
    'Bugünkü hedefe ulaştın!',
    'Hedefini tamamladın, emeğine sağlık!',
    'Bugünkü soru hedefin tamamlandı!',
    'Harika, bugünkü hedefine vardın!',
    'Bugün için koyduğun hedef tamam!',
  ],
  /** Denemede hem toplu grup sonucu hem o gruptan ayrı ders söylendi. */
  topluVeAyriDers: [
    'Toplu grup sonucu ile ayrı ders sonucu birlikte yazıldı.',
    'Hem toplu grup sonucunu hem ayrı dersi birlikte yazdım.',
    'Toplu grup ve tek ders sonucu ikisi de özette.',
    'Grup sonucuyla birlikte ayrı ders sonucunu da yazdım.',
    'İkisini de yazdım: toplu grup ve ayrı ders sonucu.',
    'Toplu sonuç da ayrı ders de özete eklendi.',
    'Hem grup sonucunu hem ayrı söylediğin dersi birlikte not aldım.',
    'Toplu grup sonucu ile ayrı ders sonucunu yan yana yazdım.',
    'Grup toplamını da ayrı dersi de özete ekledim.',
    'İkisi birden özette: toplu grup ve ayrı ders sonucu.',
    'Toplu grup sonucuyla ayrı dersi birlikte not ettim.',
    'Hem grup toplamı hem ayrı ders sonucu özette duruyor.',
  ],

  // ── Deneme türü ────────────────────────────────────────────────────────
  /** Tür seçildi ya da seçili tür söylendi. {sablon} = "TYT". */
  denemeTuruSecildi: [
    '{sablon}, tamam. Ders ders doğru ve yanlışlarını anlat.',
    '{sablon} seçildi. Ders ders doğru ve yanlışlarını söyle.',
    'Tamamdır, {sablon}. Şimdi ders ders anlat bakalım.',
    '{sablon} için hazırım. Hangi derste kaç doğru, kaç yanlış?',
    'Güzel, {sablon}. Derslerin doğru ve yanlışlarını bekliyorum.',
    '{sablon}, not aldım. Ders ders sonuçlarını sayabilirsin.',
    '{sablon} tamam, dinliyorum. Ders ders doğru ve yanlışlarını söyle.',
    'Peki, {sablon}. Hangi dersten başlıyoruz?',
    'Anlaştık, {sablon}. Ders sonuçlarını anlat bakalım.',
    'Tamam, {sablon}. İstediğin dersten başlayıp anlat.',
    '{sablon} hazır. Doğru ve yanlışlarını ders ders söyleyebilirsin.',
    'Oldu, {sablon}. Hangi derste kaç doğru, kaç yanlış yaptın?',
  ],
  /** Tür seçiciden başka tür seçildi, henüz sonuç yoktu: yeni tür onaylanır. */
  denemeTuruDegisti: [
    'Deneme türünü {sablon} olarak değiştirdin. Ders ders doğru ve yanlışlarını anlat.',
    'Tamam, artık {sablon}. Ders ders doğru ve yanlışlarını söyle.',
    'Türü {sablon} yaptım. Hangi derste kaç doğru, kaç yanlış?',
    '{sablon} olarak değişti. Derslerin sonuçlarını anlatabilirsin.',
    'Peki, {sablon} ile devam ediyoruz. Ders ders anlat bakalım.',
    'Anlaştık, tür artık {sablon}. Doğru ve yanlışlarını bekliyorum.',
    'Değiştirdim, şimdi {sablon}. İstediğin dersten başla.',
    'Oldu, {sablon} seçildi. Ders ders sonuçlarını söyle.',
    'Tür {sablon} oldu. Hangi dersten başlıyoruz?',
    '{sablon} ile devam. Derslerin doğru ve yanlışlarını say.',
    'Tamamdır, {sablon}. Ders sonuçlarını anlat bakalım.',
    'Şimdi {sablon} seçili. Ders ders doğru ve yanlışlarını anlatabilirsin.',
  ],
  /** Tür değişti ve önceki türün sonuçları silindi: silindiği her söyleyişte söylenir. */
  denemeTuruDegistiSifirlandi: [
    'Deneme türünü {sablon} olarak değiştirdin, önceki deneme sonuçlarını sıfırladım. Ders ders doğru ve yanlışlarını anlat.',
    'Tür artık {sablon}; önceki sonuçları sıfırladım. Ders ders baştan anlat.',
    '{sablon} olarak değiştirdim ve önceki sonuçları sildim. Derslerini yeniden söyle.',
    'Tamam, {sablon}. Önceki türün sonuçlarını sıfırladım, ders ders anlat.',
    'Türü {sablon} yaptım, eski sonuçları sildim. Hangi derste kaç doğru, kaç yanlış?',
    'Peki, {sablon}. Önceki sonuçlar sıfırlandı; derslerini baştan say.',
    '{sablon} seçildi, önceki deneme sonuçlarını sildim. Ders ders anlat bakalım.',
    'Değiştirdim: artık {sablon}. Eski sonuçları sıfırladım, yeniden anlat.',
    'Oldu, {sablon}. Önceki türdeki sonuçları sildim; doğru ve yanlışlarını baştan söyle.',
    'Tür {sablon} oldu, önceki sonuçlar sıfırlandı. İstediğin dersten başla.',
    'Anlaştık, {sablon}. Eski sonuçları sildim, ders ders yeniden anlat.',
    'Şimdi {sablon} seçili; önceki sonuçları sıfırladım. Derslerini tekrar söyle.',
  ],
  /** Seçili türden farklı bir tür söylendi: tür değişmez, seçili olan söylenir. */
  denemeTuruFarkli: [
    'Şu an {sablon} seçili. Ders ders doğru ve yanlışlarını anlat ya da yukarıdan türü değiştir.',
    'Şu anda {sablon} seçili. Devam edeceksen derslerini anlat ya da yukarıdan türü değiştir.',
    'Yukarıda {sablon} seçili. İstersen türü değiştir ya da ders sonuçlarını söyle.',
    'Seçili olan şu an {sablon}. Başka bir denemeyse yukarıdan değiştir, değilse dersleri anlat.',
    'Şu an {sablon} seçili. Derslerin doğru ve yanlışlarını söyle ya da üstten türü değiştir.',
    'Şu anda {sablon} seçili; farklı bir deneme için yukarıdan türü değiştirebilirsin.',
    'Şu an {sablon} seçili. Bu denemeyse dersleri say, değilse yukarıdan değiştir.',
    'Üstte {sablon} seçili. Devam etmek için dersleri anlat ya da türü değiştir.',
    'Seçili tür şu an {sablon}. Aynıysa derslere geç, farklıysa yukarıdan değiştir.',
    'Şu anda {sablon} seçili. İstersen ders sonuçlarını söyle, istersen üstten türü değiştir.',
    '{sablon} seçili duruyor; başka bir türse yukarıdan değiştirebilirsin, değilse dersleri anlat.',
    'Şu an {sablon} seçili; ders ders anlat ya da üstten türü değiştir.',
  ],

  // ── Eksik bilgi soruları ───────────────────────────────────────────────
  /** Süre söylendi; kayda soru sayısı girer. */
  sureYerineSoru: [
    'Emeğine sağlık! Süreyi değil soru sayısını not alıyorum; hangi dersten kaç soru çözdün?',
    'Güzel çalışmışsın! Süreyi yazmıyorum, soru sayısını alayım: hangi dersten kaç soru?',
    'Eline sağlık! Ben süreyi değil soru sayısını tutuyorum; hangi derste kaç soru çözdün?',
    'Emeğine sağlık! Süreyi değil, çözdüğün soru sayısını söyler misin? Hangi dersten kaç soru?',
    'Çok iyi! Süreyi kaydetmiyorum; hangi dersten kaç soru çözdün?',
    'Eline sağlık! Peki o sürede hangi dersten kaç soru çözdün?',
    'Süreyi tutmuyorum, soru sayısı lazım. Hangi dersten kaç soru çözdün?',
    'Güzel! Süreyi değil soru sayısını not alıyorum; hangi dersten kaç soru çözdün?',
    'Emeğine sağlık! Süre yerine soru sayısını söylersen hemen eklerim. Hangi dersten kaç soru?',
    'İyi çalışmışsın! Bana ders adı ve soru sayısı lazım; hangi dersten kaç soru çözdün?',
    'Eline sağlık! Süreyi geçiyorum; hangi dersten kaç soru çözdün?',
    'Güzel emek! Süreyi değil soru sayısını yazıyorum; hangi derste kaç soru çözdün?',
  ],
  /** Test adedi söylendi; kayda soru sayısı girer. */
  testYerineSoru: [
    'Test sayısını değil soru sayısını not alıyorum. Toplam kaç soruydu, hangi dersten?',
    'Test adedini değil toplam soru sayısını yazıyorum. Hangi dersten kaç soruydu?',
    'Test sayısını not almıyorum; o testler toplam kaç soruydu, hangi dersten?',
    'Kayda test değil soru sayısı giriyor. Hangi dersten toplam kaç soru çözdün?',
    'Güzel! Test sayısını soruya çevirelim: hangi dersten kaç soruydu?',
    'Kaç test değil de toplam kaç soru çözdün, hangi derstendi?',
    'Test adedini tutmuyorum, soru sayısı lazım. Hangi dersten toplam kaç soru?',
    'Eline sağlık! O testlerde toplam kaç soru vardı, hangi dersten?',
    'Ben test değil soru sayıyorum; hangi dersten toplam kaç soru etti?',
    'Peki o testler toplam kaç soruydu, hangi derstendi?',
    'Test sayısını yazamıyorum; hangi dersten kaç soru çözdün?',
    'Testleri değil soruları yazıyorum; hangi dersten toplam kaç soru çıktı?',
  ],
  /** Soru kipinde yalnız ders söylendi. {dersDen} = "Matematik'ten". */
  dersSoruSayisi: [
    '{dersDen} kaç soru çözdün?',
    '{dersDen} toplam kaç soru çözdün?',
    'Peki, {dersDen} kaç soru çözdün?',
    '{dersDen} kaç soru yaptın?',
    '{dersDen} kaç tane soru çözdün?',
    '{dersDen} ne kadar soru çözdün?',
    'Şimdi {dersDen} kaç soru çözdüğünü söyler misin?',
    '{dersDen} kaç soruya baktın?',
    '{dersDen} kaç soru hallettin?',
    '{dersDen} çözdüğün soru sayısı kaç?',
    '{dersDen} kaç soru bitirdin?',
    'Tamam, {dersDen} kaç soru çözdün?',
    '{dersDen} kaç soru yazayım?',
  ],
  /** Deneme kipinde yalnız ders/grup söylendi. {dersDe} = "Kimya'da". */
  dersDogruYanlis: [
    '{dersDe} kaç doğru, kaç yanlış yaptın?',
    '{dersDe} kaç doğru, kaç yanlış çıktı?',
    'Peki, {dersDe} kaç doğru, kaç yanlış yaptın?',
    '{dersDe} doğru ve yanlışların kaç?',
    '{dersDe} durum nasıl, kaç doğru kaç yanlış?',
    '{dersDe} kaç doğruyla kaç yanlış yaptın?',
    'Şimdi {dersDe} kaç doğru, kaç yanlış yaptığını söyler misin?',
    '{dersDe} nasıl geçti? Kaç doğru, kaç yanlış?',
    '{dersDe} kaç tane doğru, kaç tane yanlış yaptın?',
    'Tamam, {dersDe} kaç doğru, kaç yanlış?',
    '{dersDe} sonucun ne? Kaç doğru, kaç yanlış?',
    '{dersDe} doğru ve yanlış sayın kaç?',
  ],
  /** Denemede ders + tek çıplak sayı: doğru mu diye sorulur ("evet" cevabı doğru sayılır). */
  dersTekSayiDogruMu: [
    '{ders} {sayi} doğru mu? Doğruyla yanlışı birlikte söyler misin, mesela “{ders} {sayi} doğru 5 yanlış”.',
    '{ders} için {sayi} doğru mu? Doğru ve yanlışı birlikte söyle, mesela “{ders} {sayi} doğru 5 yanlış”.',
    '{ders} {sayi} derken doğru sayısını mı kastettin? Mesela “{ders} {sayi} doğru 5 yanlış” diyebilirsin.',
    '{ders} için {sayi} doğru mu? Yanlışını da ekler misin, mesela “{ders} {sayi} doğru 5 yanlış”.',
    'Bu {sayi}, {ders} doğrusu mu? Yanlışını da söyler misin, mesela “{ders} {sayi} doğru 5 yanlış”.',
    'Emin olmak için soruyorum: {ders} {sayi} doğru mu? Mesela “{ders} {sayi} doğru 5 yanlış” de.',
    '{ders} için {sayi} doğruysa yanlış kaç? Mesela “{ders} {sayi} doğru 5 yanlış” diyebilirsin.',
    '{ders} {sayi}, doğru sayısı mı? Yanlışla birlikte söyler misin, mesela “{ders} {sayi} doğru 5 yanlış”.',
    '{ders} için yalnız {sayi} duydum; doğru mu? Mesela “{ders} {sayi} doğru 5 yanlış” diye tamamla.',
    '{ders} {sayi} doğru mu? Yanlışın varsa “{ders} {sayi} doğru 5 yanlış” gibi söyle.',
    '{ders} {sayi} doğru mu? İkisini birlikte söylersen karışmaz, mesela “{ders} {sayi} doğru 5 yanlış”.',
    '{ders} için {sayi} doğru mu? Mesela “{ders} {sayi} doğru 5 yanlış” diye söyleyebilirsin.',
  ],
  /** Denemede bağlanamayan sayı düzeltmesi. */
  duzeltmeHangiDersDeneme: [
    'Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik {sayi} doğru 5 yanlış”.',
    'Bu {sayi} hangi dersin? Ders adıyla söyler misin, mesela “matematik {sayi} doğru 5 yanlış”.',
    'Neyi düzelteceğimi bilemedim. Hangi ders? Mesela “matematik {sayi} doğru 5 yanlış”.',
    'Hangi dersin sayısını değiştireyim? Mesela “matematik {sayi} doğru 5 yanlış” diyebilirsin.',
    'Bu düzeltme hangi ders için? Şöyle söyle: “matematik {sayi} doğru 5 yanlış”.',
    'Hangi dersi {sayi} yapayım? Dersiyle söyler misin, mesela “matematik {sayi} doğru 5 yanlış”.',
    'Hangi derste değişiklik yapalım? Mesela “matematik {sayi} doğru 5 yanlış” yazabilirsin.',
    'Hangi dersin doğrusunu ya da yanlışını değiştireyim? Mesela “matematik {sayi} doğru 5 yanlış”.',
    'Önce hangi ders olduğunu söyler misin? Mesela “matematik {sayi} doğru 5 yanlış”.',
    'Bunu hangi derse yazayım? Dersiyle anlat, mesela “matematik {sayi} doğru 5 yanlış”.',
    'Düzeltmeyi hangi derse yapayım? Şöyle söyleyebilirsin: “matematik {sayi} doğru 5 yanlış”.',
    'Hangi dersi güncelleyeyim? Dersiyle birlikte söyler misin, mesela “matematik {sayi} doğru 5 yanlış”.',
  ],
  /** Soru kipinde bağlanamayan sayı düzeltmesi. */
  duzeltmeHangiDersSoru: [
    'Hangi dersi düzelteyim? Dersiyle söyler misin, mesela “matematik {sayi}”.',
    'Hangi dersin sayısını {sayi} yapayım? Mesela “matematik {sayi}” diyebilirsin.',
    'Bu {sayi} hangi ders içindi? Dersiyle söyler misin, mesela “matematik {sayi}”.',
    'Neyi düzelteceğimi bilemedim. Hangi ders? Mesela “matematik {sayi}”.',
    'Hangi derste değişiklik yapalım? Mesela “matematik {sayi}” yazabilirsin.',
    'Hangi dersin soru sayısını değiştireyim? Mesela “matematik {sayi}” de.',
    'Bu düzeltme hangi derse ait? Dersiyle söyler misin, mesela “matematik {sayi}”.',
    'Hangi dersi {sayi} olarak değiştireyim? Mesela “matematik {sayi}” diye söyle.',
    'Önce dersin adını söyler misin? Mesela “matematik {sayi}”.',
    'Nereyi düzelteceğimi bilemedim. Hangi ders? Mesela “matematik {sayi}”.',
    'Bunu hangi derse yazayım? Kısaca “matematik {sayi}” diyebilirsin.',
    'Hangi dersi güncelleyeyim? Ders adıyla söyler misin, mesela “matematik {sayi}”.',
  ],
  /** Soru kipinde yalnız sayı ("40", "40 soru"). */
  derssizSayi: [
    '{sayi} soru hangi dersten?',
    'Bu {sayi} soru hangi dersten?',
    '{sayi} soru güzel, hangi dersten?',
    'Hangi dersten {sayi} soru çözdün?',
    '{sayi} soru tamam, hangi dersti?',
    'Bu {sayi} soru hangi dersindi?',
    '{sayi} soruyu hangi derse yazayım?',
    '{sayi} soru çözdüğün ders hangisi?',
    'Ders adını da söyler misin? {sayi} soru hangi dersten?',
    'Hangi dersti bu {sayi} soru?',
    '{sayi} soru tamam da dersini söylemedin, hangisi?',
    'Hangi derste {sayi} soru çözdün?',
  ],
  /** Denemede ders adı olmadan sonuç. */
  denemeDerssizSonuc: [
    'Hangi dersin sonucu bu? Dersiyle söyler misin, mesela “matematik 30 doğru 5 yanlış”.',
    'Bu sonuç hangi derse ait? Dersiyle söyle, mesela “matematik 30 doğru 5 yanlış”.',
    'Ders adını kaçırdım; hangi dersti? Mesela “matematik 30 doğru 5 yanlış” diyebilirsin.',
    'Hangi dersin doğru ve yanlışı bu? Mesela “matematik 30 doğru 5 yanlış”.',
    'Sayılar tamam ama ders yok. Hangi ders? Mesela “matematik 30 doğru 5 yanlış”.',
    'Bunu hangi derse yazayım? Dersiyle söyler misin, mesela “matematik 30 doğru 5 yanlış”.',
    'Hangi dersten bu sonuç? Şöyle söyleyebilirsin: “matematik 30 doğru 5 yanlış”.',
    'Ders adını da ekler misin? Mesela “matematik 30 doğru 5 yanlış”.',
    'Bu doğru ve yanlışlar hangi dersin? Mesela “matematik 30 doğru 5 yanlış” de.',
    'Ders olmadan yazamıyorum. Hangi ders? Mesela “matematik 30 doğru 5 yanlış”.',
    'Hangi dersin sonucunu söyledin? Dersiyle söyle: “matematik 30 doğru 5 yanlış”.',
    'Bu sonucu hangi derse yazayım? Mesela “matematik 30 doğru 5 yanlış” diyebilirsin.',
  ],
  /** Soru kipinde ders adı olmadan sonuç. */
  soruDerssizSonuc: [
    'Hangi derste? Dersiyle söyler misin, mesela “matematik 40 soru 5 yanlış”.',
    'Hangi dersin soruları bunlar? Dersiyle söyle, mesela “matematik 40 soru 5 yanlış”.',
    'Ders adını da ekler misin? Mesela “matematik 40 soru 5 yanlış” diyebilirsin.',
    'Bu sonucu hangi derse yazayım? Mesela “matematik 40 soru 5 yanlış”.',
    'Sayıları aldım ama ders yok. Hangi ders? Mesela “matematik 40 soru 5 yanlış”.',
    'Hangi dersten çözdün bunları? Mesela “matematik 40 soru 5 yanlış”.',
    'Hangi derste yaptın bu soruları? Mesela “matematik 40 soru 5 yanlış” diyebilirsin.',
    'Ders adı eksik kaldı. Hangi ders? Mesela “matematik 40 soru 5 yanlış”.',
    'Bunu hangi dersin altına ekleyeyim? Mesela “matematik 40 soru 5 yanlış” de.',
    'Hangi dersti bu? Dersiyle söylersen hemen yazarım: “matematik 40 soru 5 yanlış”.',
    'Dersini söylemedin; hangisiydi? Mesela “matematik 40 soru 5 yanlış”.',
    'Bu sonuç hangi derse ait? Şöyle söyleyebilirsin: “matematik 40 soru 5 yanlış”.',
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
  const havuz: readonly string[] = CEVAP_HAVUZU[aile]
  const s = Math.floor(Math.abs(sira)) || 0
  const tek = s % 2
  const adet = tek ? Math.floor(havuz.length / 2) : Math.ceil(havuz.length / 2)
  const j = (karma(`${aile}|${tohum}`) + Math.floor(s / 2)) % adet
  return havuz[2 * j + tek]!
}

export type YerTutucular = Readonly<Record<string, string | number>>

/** `{ad}` yer tutucularını doldurur; verilmeyen yer tutucu olduğu gibi kalır (test yakalar). */
export function doldur(kalip: string, degerler: YerTutucular = {}): string {
  return kalip.replace(/\{(\w+)\}/g, (tum, ad: string) => (ad in degerler ? String(degerler[ad]) : tum))
}

/** Seç ve doldur. */
export function cevapUret(aile: CevapAilesi, sira: number, tohum = '', degerler: YerTutucular = {}): string {
  return doldur(cevapSec(aile, sira, tohum), degerler)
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
