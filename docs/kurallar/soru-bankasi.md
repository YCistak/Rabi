# Soru Bankası

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

## Veri ve kayıt

- Her konu ayrı, girintisiz JSON dosyasıdır; soru sırası kalıcı kayıt dizinine dayandığı için yalnızca sona eklenir.
- Kayıt `rabi-soru-bankasi`: konu kimliği → `-`/`d`/`y` dizisi; ilk cevap kalıcı (yanlışları tekrar
  çözerken doğru, yanlışı düzeltir). Bozuk değer okunurken atılır; yedeğe isteğe bağlı girer.
- Kayıt `rabi-soru-bankasi-testler`: konu → test no (**1'den**, ekrandaki "Test 3") → son bitirilişin
  `{ sure (sn), dogru, yanlis, bos, tarih }`'i (`lib/soru-bankasi/testler.ts`, `testleriCoz` süzer).
  Yalnız "Bitir"de yazılır; yanlış tekrarı yazmaz. Yedeğe isteğe bağlı (`soruBankasiTestleri`);
  eski yedek mevcut sonuçlara dokunmaz.
- `rabi-soru-bankasi-tercih` (sayaç gizli mi, eleme ipucu görüldü mü, girişte seçili ders ve sınıf)
  cihaz tercihidir, yedeğe girmez. Eski `mod` ve `sikDuzeni` alanları kayıtta durur, okunmaz.
  İçindeki `yarimSureler` eski sürümün; yalnız okunur.
- Kayıt `rabi-soru-bankasi-yildizlar`: konu → yıldızlı kaynak sıraları (`lib/soru-bankasi/yildiz.ts`,
  `yildizlariCoz` süzer). Testten bağımsızdır (yıldız soruya aittir); yedeğe henüz girmez, "Tüm verileri
  sil" siler. Eski yarım testteki "sonra bak" işaretleri açılışta yıldıza katılır.
- Kayıt `rabi-soru-bankasi-oturumlar` (yarım test): `konu#test` → mod (hep `alistirma` yazılır; ayrıştırıcı
  ister), son bakılan soru ve görünüm, seçilen/elenen şıklar, yıldızlı sıralar (`supheliler`), pas, soru başına süre (`lib/soru-bankasi/oturum-kaydi.ts`,
  `oturumlariCoz` süzer, en çok 40, en eskisi düşer). Bitince ve "baştan başlat"ta silinir; yanlış tekrarı
  kaydedilmez; yedeğe girmez. Bir şey yapılmadan (< 15 sn, işaret yok) çıkılan test yarım sayılmaz.
- Karalamalar IndexedDB'de, **ayrı** veritabanında (`rabi-soru-bankasi-cizim`, `cizim-depo.ts`): fotoğraf
  deposu açılışta kaydı olmayanı öksüz sayıp siliyor. Yalnız son çizgiler (geçmiş değil), bir ondalık;
  test sıfırdan açılınca ve bitince silinir; "Tüm verileri sil" temizler. localStorage'a çizgi yazılmaz. Çizgi `yuzey` taşır
  (yoksa `soru`): `soru` sayfanın başına, `karalama` sorunun altındaki boş kâğıdın başına göre (`lib/soru-bankasi/kagit.ts`);
  bölge çizginin ilk noktasıyla seçilir. Çözüm kartı ya da cevap bandı açılınca kâğıt iner, kâğıttaki yazı onunla iner.
  Eski karalama paneli çizgileri (`karalama`) böylece kâğıdın başına oturur; ad kayıtta durduğu için değişmez.
- Sorular 12'şerli testlere bölünür. Aktarma betiği yalnız yeni soruları kararlı biçimde
  kolaydan zora sıralar ve konu dosyasının sonuna ekler; eski soruların yerini değiştirmez.
- Veri olmayan program konuları listede "yakında" görünür ve açılamaz; ad/tema sınıf
  programından türetilir, dizin yalnız veri eşlemesini taşır.
- Yeni soru partisi `scripts/soru-bankasi-aktar.mjs` ile doğrulanarak aktarılır. Her soru kod denetimi ve bağımsız kör çözümden geçmeden yayımlanmaz.

- Aktarma betiğinin dizini bütün `veri/` klasöründen kurulur; tek dersi aktarmak ötekileri düşürmez.
- Edebiyat (`trk`) Konu Anlatımı'nda `turkce` programıdır; eşleme `programDersi` (`lib/soru-bankasi/ders.ts`). Ders
  sekmesi `grid-flow-col`: 6 ders 375 px'e ancak sığıyor (sekme başına ~2 px pay), 7. ders ya da uzun ad eklenirse yeniden ölç.
- Zaten var olan aynı soru tekrar eklenmez. Bir soruyu düzeltmek gerekiyorsa onu mevcut
  indeksinde düzenle, yeniden sıralama. Bir giriş dosyasında doğrulama hatası varsa parti
  yazılmaz ve `--denetle` dahil komut hata koduyla çıkar.

### Kimya ve hazır SVG şekiller

- Biyoloji de hazır SVG şekil kullanır; dosyalar `public/soru-bankasi/biyoloji/<sınıf>/`.
- Kimya önce `scripts/kimya-donustur.mjs <ham> <ara>`, sonra `soru-bankasi-aktar.mjs <ara>`. Konu kimliği ham dosyada
  yazan kimliktir ve programda birebir bulunmalıdır, tahmin edilmez. Kaynak/kazanım alanları uygulamaya girmez.
- `scripts/kimya-onay.json`: kör çözüm ve denetimden geçen **hâlin** özeti (kök, şıklar, cevap, çözüm, şekil). Soru ya da
  şekli değişirse özet tutmaz, dışarıda kalır; yeniden kör çözülmeden özet güncellenmez.
- Öncüller (I, II, III) kökte kalır, `onculler`e ayrılmaz: soru cümlesi öncüllerden sonra geliyor.
- Şekil türü `svg` (`{ yol, aciklama, en, boy }`): dosya `public/soru-bankasi/<ders>/<sınıf>/`, ekranda `<img>` (satır içi
  SVG/`dangerouslySetInnerHTML` yok). Yol deseni `gorsel-denetim.ts`te, dosya içeriği izin listesiyle `svg-denetim.ts`te
  denetlenir (betik, olay, bağlantı, dış url, varlık kodu yok); sahipsiz dosya testten geçmez.
- Soru metni en çok 800 karakter. Aynı cümle farklı şekillerle sorulabilir: tekrar denetimi cümle + şekil dosyasına bakar. `clipPath` izinli etikettir (`url(#kimlik)` ile sınırlı).
- Renkleri anlamlı olduğundan koyu temada çevrilmez: `.sekil-kagidi` açık zemin, koyuda kısılmış parlaklık. Yazı okunsun
  diye sayfada 18rem sınırı uygulanmaz, soru görünümünde kenar boşluğuna taşar.

## Ekranlar (taslak `taslak-v5`, kullanıcı onayı 2026-12)

- **Alıştırma/Deneme modu kaldırıldı — kullanıcı kararı, 2026-12.** Her test anında doğru/yanlış
  gösterir; hedef süre seçimi yok. Geri getirme.
- Yığın: giriş → konu → liste (`components/ekranlar/soru-bankasi.tsx`); başlatma sayfası, test ve liste
  incelemesi üstte açılır. Konu soruları dinamik içe aktarmayla yüklenip modül önbelleğinde kalır.
- **Giriş** (`giris.tsx`): ders/sınıf kartı seçim sayfası açar; "Kaldığın yer" yalnız yarım test varsa;
  Karışık test · Yanlışlarım · Yıldızlılar kare kutuları **sayı yazmaz**; konular tema başlıklı.
- **Konu** (`konu.tsx`): üç başlıklı kutu (Çözülen sorular · Doğruluk oranı · Soru başına dakika),
  d/y yığını, konunun Yanlışlarım/Yıldızlılar kutuları, testlerin yolu (bitmiş "11/12 doğru" + süre,
  yarım Devam, sıradaki, yeni; her birinde zorluk çipi).
- **Başlatma sayfası** (`baslat.tsx`): kapak, Soru/Zorluk kutuları, "Süreyi göster", Başla. Bitmiş testte
  "Bu testi daha önce çözdün"; yarım testte yalnız "Kaldığın yerden devam et" ve "Baştan başla"
  (baştan başla yarım kaydı ve çizimleri siler). Karışıkta 5·10·15·20 çipi; listede elle yazılmış
  kaydırıcı (`kaydirici.tsx`, `input type=range` değil: 44 px tutamak, klavye, `data-surukleme-yok`).
- Karışık test sınıfın bütün konularından önce hiç çözülmemiş soruları alır (`karisikSec`). Karışık,
  liste ve tekrar testleri **serbest**: yarım kaydedilmez, sonuç `testler`e yazılmaz; cevapları kayda
  `tekrar` olarak gider (listeden doğru çözülen yanlış listeden çıkar). Yalnız konu testi kalıcıdır.
- **Liste** (`liste.tsx`): konu satırları "N soru"; satır o konunun sorularını incelemede ‹ › açar
  (kayıt seçilen şıkkı tutmadığı için "senin cevabın" yok); "Test yap · N soru" kaydırıcılı sayfayı açar.

## Soru çözme ekranı (`soru-sayfasi.tsx` → `TestOturumu`)

- Kareli kâğıt zemin (`.kareli-kagit`, `--kagit-zemin` / `--kare-cizgi` iki temada). Üst çubuk: geri ·
  "5 / 12" (cevap kâğıdını açar) · süre hapı (dokununca mola) · yıldız · ⋮ (Sayfa görünümü, Süreyi
  göster, Bu soruda hata bildir, Testi baştan başlat). Altında ince ilerleme şeridi.
- **Defter sayfası:** soru, sıkışık şık listesi, (açıksa) çözüm kartı ve altında boş kareli kâğıt **tek
  yüzeyde** (`KaralamaKatmani`). Kâğıt en az iki ekran boyu, en alttaki yazının altında bir ekran daha
  sürer (yazdıkça uzar). **İki bölmeli karalama/çözüm paneli kaldırıldı — kullanıcı kararı 2026-12: ilk
  kez görene karışık.** Bölünmüş ekran, sığdırma ve panel geri getirilmez.
- **Tek araç çubuğu** (`AracCubugu`, üst çubuğun altında): Kalem · Vurgu · Silgi · El (seçili olan adıyla,
  ötekiler yalnız ikon; 360 px'e sığsın diye) · Geri al · ayarlar (renk, kalınlık/silgi boyu, İleri al,
  Temizle onaylı; çubuğun altında açılır). Kalem seçiliyken her yere yazılır: kâğıda da sorunun üstüne de.
  El'deyken kâğıdın başında "Kalemi seç, buraya yaz" düğmesi durur (o soruda çizim yokken).
- **Şık çubuğu** (`sik-cubugu.tsx`): ekranın altında A–E, 48 px; cevap buradan verilir, sayfa ne kadar
  kayarsa kaysın görünür. Uzun basış / sağ tık eler; elenmiş şıkka dokunmak geri getirir, seçmez. Uzun
  basışı izleyen tıklama yutulur (ilk cevap kalıcı). Sayfa görünümünde gizli.
- **Şık listesi** (`SoruKagidi`): kökün altında sıkışık ve salt okunur gibi — kısa şıklar 3, orta 2 sütun
  (`sikDuzeni`), uzunlar satır satır küçük yazı. Yalnız **El** aracında dokunulur: dokunmak işaretler, sola
  kaydırmak (`data-sik-kaydir`, 52 px) ya da uzun basmak eler; kalemle yazarken liste kâğıttır (yanlışlıkla
  kalıcı cevap verilmesin). Cevaptan önce ve sonra şıkların boyu değişmez (sorunun üstündeki yazı kaymasın).
  İlk seferde bir kez ipucu ("Şıkka basılı tut, şık elensin."), kapatılınca tercihe yazılır.
- Silgi **sürükleyerek kısmi** siler (3 boy): silgi saklanan bir çizgidir, `destination-out` ile sırayla
  çizilir; hiçbir çizgiye değmeyen sürüş kaydedilmez (`silgiDegiyorMu` yalnız değdi mi diye bakar).
- Yakınlık göstergesi sayfanın sağ üstünde hep görünür (− %N +, %50–%400, %25 adım, `yakinlikAdimi`);
  soru başlığı sağda göstergeye 138 px yer bırakır ki kökü örtmesin.
- Cevapta: çubukta ve listede doğru yeşil, yanlış seçim kırmızı, ötekiler soluk; doğruda kısa büyüme ve
  "Doğru · 48 sn.[· N üst üste]" bandı; yanlışta sarsıntı, "Yanlış · Doğrusu B" bandı ve **çözüm kartı**
  şıkların altında kendiliğinden açılır, sayfa ona kayar (`gorunurYap`: kartın başı görünür, elden geldiğince
  kökün ilk satırı da). Bandın "Çözüm" düğmesi kartı açar/kapatır, kartta ✕ var; hâli soru başına
  oturumda kalır (kayda girmez). Cevapsız soruda çözüm yok.
- Alt çubuk (şık çubuğunun altında): ‹ · Boş geç / Sonraki → / ✓ Bitir · ›. Boş varken bitirmek onay
  sorar ("Boşlara dön").
- **Mola**: soru bulanıklaşır, bağdaş kurmuş Rabi, "Süre durdu", süre "4.46" biçiminde, Devam et.
  Süre soru soru tutulur (`sure.ts`); uygulama arka plana geçince durur.
- Sayfa görünümü bütün testi kitap gibi alt alta gösterir; şıkka basmak cevaplar, "Çöz" soruyu açar.
- Yarım test: seçimler, elemeler, yıldızlar, paslar, süreler, son soru ve görünüm `onOturumYaz` ile;
  çizimler IndexedDB'ye (500 ms gecikmeli, çıkışta ve arka plana geçişte hemen). Çizimler okunmadan
  çizim araçları kilitli, sayfa El'de kalır (eksik kayıtla üzerine yazılmasın).
- Masaüstü klavye: ← → soru, 1–5 / A–E şık, ↑ ↓ PageUp/PageDown, Ctrl+Z / Ctrl+Y.
- Hesap makinesi yok (sınavda yok).

## Sonuç ve inceleme

- **Sonuç** (`test-sonu.tsx`): Rabi + tek cümle; Doğru/Yanlış/Boş/Net/Toplam süre/Soru başı başlıklı
  kutular; soru soru süre grafiği (sütun üstünde değer, derse göre sabit kesikli hedef çizgisi
  `HEDEF_SURELER`: Mat 90, Fizik 75, Kimya 70, Biyoloji 55, Edebiyat 60, Tarih 45, Coğrafya 45 sn;
  aşan sütun uyarı renginde). Grafiğin altında ayrı "Yanlışlarını tekrar çöz" (yanlış + boş; yoksa
  gizli). Altta "Ana sayfaya dön" (Soru Bankası girişi) ve "Sıradaki test" (konunun sonraki testi, yoksa
  aynı sınıfta bitmemiş testi olan sonraki konu; karışıkta yeni karışık; yoksa gizli). Izgara,
  açıklama satırları ve "Gözden geçir" yok. Sütuna basmak o soruda incelemeyi açar.
- **İnceleme** (`incele.tsx`): soru çözme ekranıyla aynı tek sayfa — soru, şık listesi, hep açık çözüm
  kartı (durum satırıyla), altında yalnız yazılı yer kadar kâğıt. Çizim varsa başlıkta "Karalaman" çipi
  kayıtlı çizimi sayfanın üstünde gösterir/gizler. Süzgeç Tümü · Yanlış · Boş · Yıldızlı; ‹ › ya da yana
  çekerek gezilir.
- Süre her yerde "1.05 dk." / "48 sn." (`lib/soru-bankasi/bicim.ts`); mola sayacı "4.46".

## Defter yüzeyi (`karalama-katmani.tsx`)

- Yüzey yerli kaydırmayla değil tek CSS dönüşümüyle kayar/büyür (`lib/soru-bankasi/gorunum.ts`):
  kalem seçiliyken tek parmak çizip iki parmak kaydırmanın başka yolu yok.
- Çizgiler içerik pikselinde (`SayfaCizgisi`, `lib/cizim.ts`), üç tuvalde (vurgu altta, kalıcı, canlı)
  `devicePixelRatio` ile çizilir. Mürekkep değer değil ad: `--murekkep-<ad>` (iki temada).
- **Girdi kuralları:** dokunmatikte kalem/vurgu/silgi seçiliyken tek parmak çizer, iki parmak her zaman
  kaydırır + kıstırır, El'de tek parmak kaydırır. Kalem (stylus) görülünce yalnız kalem çizer. Fare:
  tekerlek kaydırır, Ctrl+tekerlek yakınlaştırır. Kısa ve hareketsiz dokunuş (≤ 8 px, ≤ 300 ms) alttaki
  düğmeye gider. Varsayılan araç dokunmatikte El, ince işaretçide Kalem.
- Ölçü gözlemcisi ölçümü bir sonraki kareye erteler: sığdırma içeriğin boyunu değiştiriyor, gözlemcinin
  içinde yapılınca "ResizeObserver loop" hatası çıkıyordu.
- Yüzey `overflow: hidden`; tarayıcının odak için yaptığı yerli kayma anında sıfırlanır.
- Yanlış soru fotoğraf çizimi (`components/soru-cizimi.tsx`) ayrı yüzeydir, bu kurallar ona uygulanmaz.
