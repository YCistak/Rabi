# Hedef kataloğu

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

- Hedef aranıp seçilir; veri `lib/veri/hedef-katalog-2025.json` (ÖSYM kılavuzundan ETL:
  ayrı depo `Asaf Belge/files`, `src/etl_kilavuz.py` → `src/uygulama_profili.py`;
  elle güncellenmez). Erişim `lib/veri/katalog.ts`, mantık `lib/hedef-katalog.ts`.
- Sıra ÖSYM'nin değeri, yuvarlanmaz; belirsizlik `bantYaz`ta. **Puan katalogda
  tutulmaz**, `siralamadanPuan` ile hesaplanır; `siralamadanPuan` ve `yilSiralamasi`
  birbirinin **tersi** (`hedef-katalog.test.ts`).
- `bolumBul` üniversite parametresi alır. Önlisans, KKTC uyruklu kontenjanlar ve
  puansız programlar dışarıda. Aynı adlı programa fakülte eklenir; kılavuz aynı adı
  iki kez veriyorsa sırası iyi olan tutulur.
- Liste alana göre **süzülmez**, "Alanım dışındakileri de göster" anahtarı yok: bütün
  bölümler herkese açık, kurulumda da (kullanıcı kaldırttı, 2026-12-16). Alan dışı
  hedefte Hedef Kartı sıra karşılaştırmaz; seçim ekranı sırayı yalnız listede
  öğrencinin türünden bölüm varsa yazar.
- `Ayarlar.puanTuru` `PuanTuru | null`; `null` varsayılanla doldurulmaz,
  `guncelTahmin` `null` döner. Kurulum ve Ayarlar'da dört tür (Dil dahil,
  `SECILEBILIR_TURLER`).
- Elle giriş kipi kalır (katalog dışı kayıtta `universiteBul` null → ekran o kiple açılır); `Hedef` kimlik değil **ad** tutar; seçim
  iki addan türetilir.
- Kurulumdaki bölüm adımı atlanabilir (`KurulumSonucu.hedef` `null`); liste
  `components/hedef-secici.tsx` ile paylaşılır; puan/sıra `tahminEt` ile; kaydedilen
  puan türü seçilen bölümünkü.
- **Hedefim ekranı** (kullanıcı seçti, 2026-12-16; `components/ekranlar/hedef.tsx` +
  `components/hedef/`): kayıtlı hedef varken **Hedef Kartı**, yokken ya da "Hedefi
  değiştir"de **Hedef seç**. İkisi aynı anda durmaz; geri hareketi değiştirmeden karta döner.
  - Kartın sağ üstünde yalnız yıl ("2027"), Kalan süre kutusunda gün ve altında
    hafta (kullanıcı istedi). "2025 yerleşenleri" yalnız sıra kataloğunkiyle
    aynıysa yazılır, elle değişmişse "senin girdiğin".
  - Kart **beş bilgi** verir (kullanıcı istedi): TYT'de kaç net, AYT'de kaç net (Dil'de
    YDT) artmalı, hedef sıra, şu anki sıra, kalan süre. Eksik net derslere, her derste
    kalan yola göre dağıtılır (`lib/hedef-net.ts`).
  - **Tek oturumun denemesi varsa** yalnız onun neti yazılır, sıranın altında "TYT'ye
    göre" denir (`kapsamYaz`; ana sayfadaki hedef özetinde de). Öteki oturum sıfır
    sayılmaz, aynı seviyede varsayılır (`eksikOturumuTamamla`, `lib/puan.ts`).
  - **Seviye tespit (`tur: 'okul'`) sıralama tahminine asla katılmaz** (kullanıcı istedi);
    yalnız net istatistiğinde ve ders karşılaştırmasında sayılır (`lib/tahmin.ts`).
  - Seçim listesi tek: en iyi sıradan en kötüye, sağda üniversitenin **başarı sırası**.
    Sıra farkı ("+68.802 sıra") ve "Çok çalışman gerek" grupları geri gelmez (kullanıcı
    kaldırttı).
  - Bölüm **kök adıyla** aranır (`bolumKoku`); yoksa yalnız "(İngilizce)" açan ODTÜ,
    İTÜ, Boğaziçi listede görünmüyordu.
  - Satırda **yalnız üniversitenin adı** ve sıra var (kullanıcı istedi); her üniversite
    bir satır (`programlariTopla`), şehir ve tür (Burslu, İngilizce) dokununca açılır.
  - Açılan satır tek başına kalır, diğerleri yumuşakça katlanır; "Hedefim yap"ın
    yanındaki yukarı ok ya da geri hareketi listeyi eski yerine getirir (kullanıcı istedi;
    `components/hedef/katla.tsx`).
  - Arama, mesajlar ve alt düğmeler kart içinde; zeminde çıplak yazı yok (kullanıcı istedi).
  - Tahmin notu (i) penceresinde; düğme kartta ve listede hep durur, sayılar "~"li.
- **Seçim kuralları** (kurulum `components/hedef-secici.tsx`; elle kontrol ikisinde ortak):
  - Üniversite listesi boş aramada görünmez (kullanıcı istedi): `universiteAra('')`
    boş dizi, altında "Üniversite adını yazmaya başla." (`uniListesiBos`). **Bölüm
    listesi** boş aramada üniversitenin bütün bölümlerini gösterir (kullanıcı öyle
    kalsın dedi).
  - Kaydetmeden önce elle kontrol (kullanıcı istedi): katalogdan bölüm seçilince
    `HedefKontrolu` 2025 başarı sırasını ve taban puanını düzenlenebilir kutularda
    gösterir; kayda kutudaki değer girer (yeni alan yok, `Hedef.tabanPuan` /
    `basariSirasi`), ana sayfa, geri sayım ve Hedefim onu okur, katalogdan yeniden
    hesaplanmaz. Geçersiz değer (boş, sıfır, puan 100–560 dışı, sıra 1–3.000.000 dışı;
    `hedefSayilariGecerli`) Kaydet'i / kurulumda Devam'ı pasif yapar, sebep kutunun
    altında. Elle giriş kipinde sayılar isteğe bağlı ama yazılmışsa aynı denetim.
  - Hedefim'de Kaydet ekranı kapatmaz (kullanıcı istedi): "Hedefin kaydedildi." toast'ı.
  - Kayıtlı hedef varken Hedefim seçim kapalı açılır (kullanıcı istedi): kart, sil ve
    "Hedefi değiştir"; "Hedefim yap" kaydeder ve karta döner.
  - Üniversite değişip aynı adlı bölüm yenide de varsa kutular yeni programın
    değeriyle dolar.
- Çıkan sayılar tahmindir (**Doğruluk** kuralı): kutular düzenlenebilir, uyarı
  kaldırılamaz.
