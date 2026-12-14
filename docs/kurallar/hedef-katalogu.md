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
- Liste `Ayarlar.puanTuru`ya göre süzülür (`bolumleriGetir`, `bolumAra`); `bolumBul` ve
  "bu bölüm burada var mı" denetimi süzgeçsiz. "Alanım dışındakileri de göster"
  anahtarı yalnız alan seçiliyken. Süzgeç öğrencinin alanından (`varsayilanTur`),
  seçilen bölümün türünden değil.
- `Ayarlar.puanTuru` `PuanTuru | null`; `null` varsayılanla doldurulmaz,
  `guncelTahmin` `null` döner. Kurulum ve Ayarlar'da dört tür (Dil dahil,
  `SECILEBILIR_TURLER`).
- Elle giriş kipi kalır (katalog dışı kayıtta `universiteBul` null → ekran o kiple açılır); `Hedef` kimlik değil **ad** tutar; seçim
  iki addan türetilir.
- Kurulumdaki bölüm adımı atlanabilir (`KurulumSonucu.hedef` `null`); liste
  `components/hedef-secici.tsx` ile paylaşılır; puan/sıra `tahminEt` ile; kaydedilen
  puan türü seçilen bölümünkü.
- **Seçim kuralları** (Hedefim ve kurulum ortak, `components/hedef-secici.tsx`):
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
  - Üniversite değişip aynı adlı bölüm yenide de varsa kutular yeni programın
    değeriyle dolar.
- **Hedefim ekranı (Yol tasarımı, kullanıcı seçti):** üstte hedef kartı ve yol
  çizgisi, altında "Hedef üniversiten". Önce bölüm seçilir (`bolumAdiAra`, boş
  aramada boş), sonra o bölümü açan programlar başarı sırasına göre listelenir
  (`bolumuAcanlar`, `programAra`; liste sayfanın içinde akar, 20'şer açılır).
  Satıra dokunmak kaydetmez: altında `HedefKontrolu` ve "Hedefim yap" açılır.
  - Devlet/vakıf/şehir süzgeç çipleri **yok** (kullanıcı kaldırttı); arama kutusu
    şehri de bulur.
  - Yol çizgisi `siralamaGecmisi` (`lib/tahmin.ts`, son nokta `guncelTahmin` ile
    aynı) ve `hedefYolu` (`lib/hedef-yolu.ts`): sol uç ilk deneme, sağ uç hedef,
    ölçek doğrusal. Öğrencinin sırası "~" ile ve tahmin notuyla yazılır.
  - Çizgideki Rabi `kafa` pozu, kırpılmadan (kullanıcı kare kırpılmış daire
    avatarı hatalı buldu: kulaklar kesiliyordu).
  - Bir üniversiteye dokununca liste yalnız o satırı ve kontrol kutusunu
    gösterir; "Başka üniversite seç" listeyi geri getirir (kullanıcı istedi).
  - Kaydedince seçim bölümü kapanır, yerinde "Hedefi değiştir" düğmesi kalır;
    ekran kapanmaz, "Hedefin kaydedildi." şeridi çıkar (kullanıcı istedi).
  - Tahmin ve ÖSYM notu sayfanın altında durmaz (kullanıcı kaldırttı); "sıra
    kaldı" satırındaki ve "Hedef üniversiten" başlığındaki (i) düğmesi bu iki
    cümleyi alttan açılan pencerede gösterir. Kutulardaki "(tahmini)" kalır.
- Çıkan sayılar tahmindir (**Doğruluk** kuralı): kutular düzenlenebilir, uyarı
  kaldırılamaz.
