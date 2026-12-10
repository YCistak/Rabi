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
- `rabi-soru-bankasi-tercih` (sayaç gizli mi, girişte seçili ders ve sınıf) cihaz tercihidir, yedeğe
  girmez. Eski `mod`, `sikDuzeni` ve `elemeOgrenildi` (uzun basış ipucu) alanları kayıtta durur, okunmaz.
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
- Koyu temada hazır SVG ters çevrilip renk çemberinde yarım tur döner (`.sekil-cevrilir`): beyaz kâğıt koyu, mürekkep açık,
  renk tonu (mavi tanecik, kırmızı uyarı) yerinde. Açıklığı anlam taşıyan şekil (soru/çözüm/açıklama "siyah", "beyaz",
  "koyu", "açık renk", "parlak" diyorsa) çevrilmez, açık kâğıtta kısılır; kural `lib/soru-bankasi/koyu-sekil.ts`. Yazı
  okunsun diye sayfada 18rem sınırı uygulanmaz, soru görünümünde kenar boşluğuna taşar.

### Şekiller telefonda (bütün dersler)

- Hiçbir şekil yana kaydırılmaz; 360 px'te tamamı görünür. Çizim şekilleri `viewBox` + `width: 100%` (tek `Svg` kökü,
  `fill="currentColor"`: rengi yazılmamış yazı koyu temada siyah kalmasın). Bileşende sabit renk yok.
- Akış şeması (`lib/soru-bankasi/akis.ts`) hep `SEKIL_GENISLIGI` genişliğinde: yazı satırlara bölünür, **kesilmez**
  ("…" sorunun verisini düşürüyordu); yatay sıra yalnız ≤ 3 kısa adımda, karar varsa alt alta. Karar: "Karar" adlı ya da
  "… mi?" diye biten adım; tek başına "?" eksik basamaktır.
- Tablo (`lib/soru-bankasi/tablo.ts`) sütuna sığacak en büyük yazıyı seçer (14 → 11 px), hücre kelime aralarından kırılır;
  tahmin yetmezse bileşen ölçüp `zoom` ile orantılı küçültür (`overflow-x-auto` yok).
- `lib/soru-bankasi/sekil-denetimi.test.ts` bütün soruları tarar (akış kesik/taşma, tablo sığma, NaN, viewBox, sabit renk).
  Koordinat etiketi yanlışlıkla `{ konum: [x, y] }` yazılmışsa `koordinatSahnesi` çevirir (fizikte iki soru boş çıkıyordu).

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
  Listeden açılan incelemede (Yanlışlarım ve Yıldızlılar) soru numarası şeridi yok, çözüm ve doğru şık
  kapalı gelir: "Çözümü göster" açar, soru değişince yine kapalı (önce kendin çöz — kullanıcı istedi).

### Tablet (`data-yerlesim="tablet"`, kısa kenar ≥ 480 px, fare+imleçli masaüstünde kapalı)

- Yalnız `tablet:` / `yatay:` sınıfları ve `tablet:@container` kırılımları; telefonda DOM'a eklenen kutular sınıfsız,
  görünüm piksel piksel aynı. `soru-bankasi` `GENIS_SAYFALAR`da (60rem).
- Sayfa kendi kenar boşluğu ve başlık boyu koymaz: `main` sınıfsız, başlık `BaslikSatiri arac="soru-bankasi"`
  (26 px + emoji). Kendi `px-4`'ü kabuğun boşluğuna eklenip ekran diğer araçlardan küçük görünüyordu.
- **Giriş:** kap ≥ 46rem iken iki sütun (solda yapışık ders kartı + Kaldığın yer + üç kutu, sağda konular); sol
  sütun "Konular" ve ilk tema başlığı kadar aşağıdan başlar (ders kartı ilk konu kartıyla aynı hizada, 74.75px —
  başlıklar değişirse birlikte değişir), üç kutu alt alta satır. Dar dikey tablette tek sütun. **Konu:** ≥ 40rem özet kartı ile iki kutu yan yana; testler ≥ 36rem 2, ≥ 54rem 3 sütun ızgara
  (ızgarada kesikli yol yok). Liste 40rem'de ortalı.
- **Soru çözme ve inceleme:** ekranın tamamı tek defter yüzeyi; soru `TABLET_SORU_SUTUNU`nda (dikey 36rem, yatay 40rem)
  ortada, iki yanı ve altı kareli kâğıt (yanlara da yazılır). Çizgi noktaları sorunun sütununun (`data-defter-sutunu`)
  sol kenarına göre yazılır (`KaralamaKatmani` → `solBasi`; eski kayıtlarda sütun soldaydı, yani 0 — uyumlu): en
  değişince not soruyla gider. Sütunun **eni** iki ekranda aynı kalmalı (metin aynı kırılsın). Başlık satırı yakınlık
  göstergesine yalnız yan kâğıt yetmezse yer bırakır (`cqw` hesabı, `soru-kagidi.tsx`). Şekil tablette ortalı (30rem, yatayda 26rem). İncelemede yatayda çözüm kartı sağ yanda (yakınlık
  göstergesinin altından başlar, soru + çözüm birlikte ortalı), dikeyde altında. Araç çubuğu ve gezinme altta 30rem'de ortalı; sayfa görünümü 44rem.
- **Sonuç:** 52rem'de ortalı, altı kutu tek satır, grafik 220 px.
- Alt sayfalar (`AltSayfa`: başlat, ders seçimi, cevap kâğıdı, onaylar) `tablet-orta-*` ile ortada pencere; tam ekran
  katman (`tam-ekran-katman`) içinden açılanlarda ray payı yok.
- Masaüstünde denemek için `<html>`e `data-yerlesim="tablet"` ve `data-yon` elle yazılır (pencere boyu değişince betik
  siler) ya da DevTools cihaz modu (dokunmatik) kullanılır.

## Soru çözme ekranı (`soru-sayfasi.tsx` → `TestOturumu`)

- Kareli kâğıt zemin (`.kareli-kagit`, `--kagit-zemin` / `--kare-cizgi` iki temada). Üst çubuk: geri ·
  "5 / 12" (cevap kâğıdını açar) · süre hapı (dokununca mola) · yıldız · ⋮ (Sayfa görünümü, Süreyi
  göster, Bu soruda hata bildir, Testi baştan başlat). Altında ince ilerleme şeridi.
- **Defter sayfası:** soru, sıkışık şık listesi, (açıksa) çözüm kartı ve altında boş kareli kâğıt **tek
  yüzeyde** (`KaralamaKatmani`). Kâğıt en az iki ekran boyu, en alttaki yazının altında bir ekran daha
  sürer (yazdıkça uzar). **İki bölmeli karalama/çözüm paneli kaldırıldı — kullanıcı kararı 2026-12: ilk
  kez görene karışık.** Bölünmüş ekran, sığdırma ve panel geri getirilmez.
- **Tek araç çubuğu** (`AracCubugu`, **ekranın altında**, gezinmenin üstünde): Kalem · Vurgu · Silgi · El
  (seçili olan adıyla, ötekiler yalnız ikon; 360 px'e sığsın diye) · Geri al · ayarlar (renk, kalınlık/silgi
  boyu, İleri al, Temizle onaylı; çubuğun üstünde, yukarı açılır). Üstte yalnız ince başlık çubuğu kalır:
  araçlar başparmağın yanında, soru ekranın üstünden başlar. Sayfa görünümünde gizli. Kalem seçiliyken her
  yere yazılır: kâğıda da sorunun üstüne de. El'deyken kâğıdın başında "Kalemi seç, buraya yaz" düğmesi
  durur (o soruda çizim yokken). El seçiliyken ayar düğmesi pasiftir (`disabled`, soluk) ve açık ayar kartı kapanır.
- **Alttaki A–E şık çubuğu ve uzun basış / kaydırma / sağ tıkla eleme kaldırıldı — kullanıcı kararı
  2026-12** (cevap sorudaki listeden veriliyor; uzun basış görünmez ve kaydırmayla karışıyordu). Geri getirme.
- **Şık listesi** (`SoruKagidi`): kökün altında sıkışık — çözerken kısa ve orta şıklar 2 sütun (eleme
  düğmesine yer kalsın diye; incelemede kısa şıklar 3), uzunlar satır satır küçük yazı (`sikDuzeni`).
  Cevap buradan verilir: şıkka **kısa dokunuş her araçta işaretler**; üstünde sürüklemek (kalem/vurgu/silgi)
  çizer, El'de sayfayı kaydırır. Yanlışlıkla kalıcı cevap olmasın diye çizim aracıyla uzun ve hareketsiz
  basış (> 300 ms, kalem ucu şıkta dinleniyor) ve kalem yazarken değen avuç tıklamaz; düğmede başlayan
  çizgi sürüklenene dek görünmez (kısa dokunuş iz bırakmaz).
- **Eleme**: her şıkkın sağında göz düğmesi (`EyeOff`, 36 px dokunma alanı); elenen şık soluk ve üstü
  çizili, düğme `Eye` olur ve tekrar basınca geri gelir. Elenmiş şıkkın kendisine dokunmak da geri getirir,
  seçmez. İpucu yok: düğme kendini anlatıyor. Cevaptan sonra düğmenin yeri boş kalır, şıkların boyu
  değişmez (sorunun üstündeki yazı kaymasın).
- Silgi **sürükleyerek kısmi** siler (3 boy): silgi saklanan bir çizgidir, `destination-out` ile sırayla
  çizilir; hiçbir çizgiye değmeyen sürüş kaydedilmez (`silgiDegiyorMu` yalnız değdi mi diye bakar).
- Yakınlık göstergesi sayfanın sağ üstünde hep görünür (− %N +, %50–%400, %25 adım, `yakinlikAdimi`);
  soru başlığı sağda göstergeye 138 px yer bırakır ki kökü örtmesin.
- Cevapta: listede doğru yeşil, yanlış seçim kırmızı, ötekiler soluk; doğruda kısa büyüme ve
  "Doğru · 48 sn.[· N üst üste]" bandı; yanlışta sarsıntı, "Yanlış · Doğrusu B" bandı ve **çözüm kartı**
  şıkların altında kendiliğinden açılır, sayfa ona kayar (`gorunurYap`: kartın başı görünür, elden geldiğince
  kökün ilk satırı da). Bandın "Çözüm" düğmesi kartı açar/kapatır, kartta ✕ var; hâli soru başına
  oturumda kalır (kayda girmez). Cevapsız soruda çözüm yok.
- Gezinme (araç çubuğunun altında, `guvenli-alt` hesaplı): ‹ · Boş geç / Sonraki → / ✓ Bitir · ›. Boş
  varken bitirmek onay sorar ("Boşlara dön").
- **Mola**: soru bulanıklaşır, bağdaş kurmuş Rabi, "Süre durdu", süre "4.46" biçiminde, Devam et.
  Süre soru soru tutulur (`sure.ts`); uygulama arka plana geçince durur.
- Sayfa görünümü bütün testi kitap gibi alt alta gösterir; şıkka basmak cevaplar, "Çöz" soruyu açar.
- **Test her zaman tek soruyla açılır** (yeni test de "Kaldığın yerden devam et" de; kullanıcı istedi, 2026-12):
  sayfa görünümüyle açılınca sorular alt alta dizili geliyordu. Kayıttaki `gorunum` yazılır ama açılışta okunmaz.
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
- **İnceleme** (`incele.tsx`): soru çözme ekranıyla aynı tek sayfa — soru, şık listesi, çözüm
  kartı (durum satırıyla; testten açılınca hep açık, listeden açılınca "Çözümü göster"le), altında yalnız yazılı yer kadar kâğıt. Çizim varsa başlıkta "Karalaman" çipi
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
  düğmeye gider (her araçta); sürükleme başlayınca tıklama yutulur. Varsayılan araç dokunmatikte El, ince
  işaretçide Kalem. Yana çekip soru değiştirmek yalnız %100'de; yakınken ve uzakken yana çekmek sayfayı
  gezdirir.
- **Kayma sınırları** (`kaymaSinirlari`, testli): %100 ve üstünde içeriğin kenarı görüş alanına girmez.
  %100'ün altında dar içerik görüş alanının içinde sağa sola gezer; dikeyde iki uçta `(1 − ölçek) × 0,5 ×
  görüş yüksekliği` boşluk payı (%75'te %12,5) — eskiden üst sınır sıfır ve yatay kilitliydi, küçültünce
  sayfa ekranın üstüne yapışıyordu. − / + sayfanın başı görünürken başı yerinde tutar.
- Ölçü gözlemcisi ölçümü bir sonraki kareye erteler: sığdırma içeriğin boyunu değiştiriyor, gözlemcinin
  içinde yapılınca "ResizeObserver loop" hatası çıkıyordu.
- Yüzey `overflow: hidden`; tarayıcının odak için yaptığı yerli kayma anında sıfırlanır.
- Yanlış soru fotoğraf çizimi (`components/soru-cizimi.tsx`) ayrı yüzeydir, bu kurallar ona uygulanmaz.
