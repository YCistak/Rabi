# Ağ istisnaları ve yasal metinler

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

## Ağa çıkan istisnalar (beş + bayrakla kapalı altıncı ve yedinci)

**1. Hatalı soru bildirimi ve öneri/hata bildirimi.** Soru havuzları elle yazıldı;
hataları öğrenmenin başka yolu yok.
- Ağa çıkan tek dosya `lib/hata-gonder.ts`. İkisi de **Firestore**'a, SDK değil REST
  ile (`lib/veri/firestore-adresi.ts`, koleksiyonlar `hatali-sorular`,
  `geri-bildirimler`). Güvenlik anahtarda değil kuralda: yalnız `create`, alan adları
  ve boyları sayılı (`firestore.rules`; konsolda elle yayınlanır, talimat `docs/firestore-kurallari.md`).
- Hatalı soru: `formVerisi()` içindeki yedi alan (soru kimliği, oyun, soru metni,
  doğru sanılan cevap, sebep, sürüm, cihaz alanı). "Başka" sebebinin notu (en çok 32
  harf) yeni alan değil, `sebep` içinde ("Başka: …") — kural `sebep`e 40 harf veriyor,
  yeni alan her bildirimi 403 ile düşürür. İlk bildirimde izin kartı; "Gönder"
  denmeden ağa çıkılmaz. Ayarlarda ayrı açma/kapama anahtarı yok (kaldırıldı).
- Öneri/hata bildirimi: `lib/geri-bildirim.ts` (saf), `lib/geri-bildirim-kolu.ts`
  (kuyruk), `components/ekranlar/geri-bildirim.tsx`. Beş alan
  `geriBildirimFormVerisi()` içinde; biri serbest metin, ekran kişisel bilgi
  yazılmamasını söylüyor. İzin kartı yok; gönderilenleri sayan kısa bir `Not` düğmenin
  üstünde. Türler Öneri ve Hata; `baska` ekrandan kalktı ama tipte ve `TUR_ADI`'nda durur
  (kuyruktaki eski kayıtlar ve Firestore kuralı hâlâ `Başka`yı kabul eder).
- **Alan eklersen birlikte değişir:** Firestore kuralı, ekrandaki liste,
  `public/gizlilik/index.html`, `public/gizlilik/veri-ozeti.html`, Play Data Safety,
  `ios/App/App/PrivacyInfo.xcprivacy`, App Store Connect App Privacy.

**2. Çökme raporları (Firebase Crashlytics).** Çökme çoğu zaman cihazdaki WebView
sürümünden; kullanıcıdan öğrenilemiyor.
- Ağa çıkan tek yer `lib/cokme.ts` ve yerli `CokmeRaporu.kt`; başka dosya
  `FirebaseCrashlytics` import etmez.
- Otomatik gönderim **hiçbir zaman açılmaz** (`AndroidManifest.xml` →
  `firebase_crashlytics_collection_enabled=false`). Çökme cihazda saklanır, uygulama
  yeniden açılınca **her seferinde sorulur**; "Gönderme" raporu siler. Ayarlarda
  soruyu kapatan anahtar yok (kaldırıldı). `firebase-analytics` bilerek yok.
- Pencere **yalnız gerçek çökmede** açılır (`didCrashOnPreviousExecution`; kullanıcı
  istedi, 2026-10). WebView kanallarının non-fatal kayıtları (`console.error`,
  `window.onerror`, `unhandledrejection`, kaynak yükleme) için soru sorulmaz; kalıcı
  "gönder" izni olmadığından **gönderilmeden silinir** (`deleteUnsentReports`), yoksa
  birikir. Karar saf ve testli: `lib/cokme-karari.ts`. Cevaplanmadan kapatılan çökme
  `rabi-cokme-cevapsiz-v1` bayrağıyla bir sonraki açılışta yeniden sorulur.

**3. Güncelleme denetimi (Play In-App Updates, iOS'ta App Store araması).** Ağa çıkan
Play Store / Apple; giden yalnız paket adı (Android'de sürüm de).
- `lib/guncelleme.ts` köprü, `lib/guncelleme-kolu.ts` state,
  `components/guncelleme-seridi.tsx` şerit, yerli `guncelleme/GuncellemeEklentisi.kt`.
  Açılışta bir kez sorulur.
- Kip **esnek**: indirme "Güncelle" + Play'in onayıyla başlar, yeniden başlatmaya
  kullanıcı karar verir. Şerit ekranın üstünde, pencere değil. Kapatma oturumluk,
  kayda girmez (kalıcı "bir daha sorma" yok).
- Elden kurulan APK'da `appUpdateInfo` hata döner; her yöntem yutup "güncelleme yok"
  der. Zorunlu kipe (`IMMEDIATE`) geçmeden önce sor.
- **iOS** aynı şeridi kullanır: `appStoreKontrol` (`lib/guncelleme.ts`)
  `itunes.apple.com/lookup`a `CapacitorHttp` ile yalnız paket kimliğini sorar (fetch
  CORS'ta düşer), sürümü `surumYeniMi` (`lib/surum-karsilastir.ts`) karşılaştırır;
  "Güncelle" App Store sayfasını açar, indirme hâlleri yok. Uygulama mağazada
  değilse (yalnız TestFlight) şerit çıkmaz.

**4. Mağaza içi değerlendirme isteği.** `lib/degerlendirme-istegi.ts` yalnız yerli
mağaza penceresini çağırır; ağa çıkan bizim kodumuz değildir ve bizden veri gitmez.
- Kullanıcının verdiği puan veya yorum mağazaya gider; Rabi bunları görmez, saklamaz
  ve analiz etmez. Mağaza pencereyi kotasına göre hiç göstermeyebilir.
- Sayaç `lib/degerlendirme.ts` (saf, testli), anahtar `rabi-degerlendirme` (yedeğe girmez);
  3. açılışta, kurulum ve açılış bitip ana ekrandayken bir kez istenir, `istendi` çağrıdan
  önce yazılır. Önce kendi "beğendin mi?" ekranımız yok (Emre istedi).
- Yerli: `degerlendirme/DegerlendirmeEklentisi.kt` (Play In-App Review),
  iOS `AnaDenetleyici.swift` içinde `DegerlendirmeEklentisi` (`AppStore.requestReview`, iOS 15te `SKStoreReviewController`).
- Deneme: Play'de pencere yalnız mağazadan (iç test kanalı dahil) kurulmuş uygulamada
  çıkar; iOS'ta TestFlight'ta hiç çıkmaz, geliştirme derlemesinde çıkar ama gönderilmez.
  Bayrağı sıfırlamak için `rabi-degerlendirme` silinir.

**5. Sesli giriş (konuşmayı yazıya çevirme).** Soru Takibi'nde öğrencinin gününü
konuşarak anlatması ("80 matematik, 65 kimya sorusu çözdüm, TYT denemesinde 87 net yaptım").
- Paket `@capgo/capacitor-speech-recognition` (MPL-2.0). Köprü `lib/ses-tanima.ts`, saf
  çözücü `lib/sesli-giris.ts`, onay arayüzü `components/sesli-giris.tsx`.
- Konuşmayı yazıya **telefonun kendi işletim sistemi servisi** çevirir: Android'de
  Google'ın ses tanıma hizmeti, iOS'ta Apple'ın Konuşma Tanıma'sı (Speech framework). Bu
  servisler sesi çözümlemek için Google'a veya Apple'a gönderebilir.
- **Rabi sesi veya metni hiçbir yere kendisi göndermez:** Rabi'nin bir sunucusu yoktur;
  ses verisi ya da üretilen metin Rabi tarafından kaydedilmez, saklanmaz, hiçbir sunucuya
  veya üçüncü tarafa aktarılmaz. Ses yalnız işletim sisteminin servisine gider.
- **Onay ekranı zorunludur:** Yazıya dönüştürülen metin telefonda saf mantıkla
  sayılara ayrılır (`lib/sesli-giris.ts`). Çıkarılan sonuçlar onay ekranında kullanıcıya
  gösterilmeden doğrudan kaydedilemez. Kullanıcı "Kaydet" demeden hiçbir şey saklanmaz.
  Kaydedilen veri de yalnızca ders, soru sayısı ve doğru/yanlış değerleridir (normal elle
  girişle aynı yerel kayıt).
- Mikrofon izni yalnız kullanıcı düğmeye ilk bastığında istenir. Google ses tanıması
  olmayan Android cihazlarda düğme görünmez (`AndroidManifest.xml` içinde `<queries>`
  RecognitionService girdisi bu yüzden silinmez).
- **Birlikte değişenler:** `ios/App/App/Info.plist` izin metinleri
  (`NSMicrophoneUsageDescription`, `NSSpeechRecognitionUsageDescription`), gizlilik
  sayfaları (`public/gizlilik/index.html`, `public/gizlilik/veri-ozeti.html`), Play
  Console Data Safety, App Store Connect App Privacy.

**6. Çevrimiçi hesap (Firebase Auth) — Faz 0, derleme bayrağı varsayılan KAPALI.**
Plan: kullanıcının `Ai_Output/rabi/planlar/2026-12-07/rabi-cevrimici-plan-v3.md` dosyası.
- `NEXT_PUBLIC_BULUT_ACIK=1` verilmedikçe (`lib/bulut/bayrak.ts`, `next.config.mjs` her
  zaman 0/1 gömer) Çevrimiçi ekranı ve Firebase parçası derlemeden ayıklanır; ağ çağrısı yok.
  Bayrağı açmadan önce konsol ayarları bitmiş olmalı (`firebase-panel-adimlari.md`).
- Firebase paketleri (`firebase/*`, `@capacitor-firebase/*`) **yalnız `lib/bulut/firebase/`
  içinde** import edilir; `lib/bulut/mimari.test.ts` bunu zorlar. Uygulama kodu yalnız
  `lib/bulut/arayuzler/` ve `kimlik-kolu.ts`'yi bilir. `firebase` paketi 12.x'te kalır
  (eklentinin peer aralığı 13'ü dışlıyor).
- **Hesap silme:** Apple girişi her zaman `skipNativeAuth: true`; token iptali REST ile
  (`accounts:revokeToken`, `firebase/kimlik.ts`), eklentinin `revokeAccessToken`ı yerli oturum
  yoksa asılı kalır. Silmedeki her Firestore çağrısı `silmeAdimi` ile süreli ve okumalar
  `...FromServer`: `getDocs` çevrimdışıyken boş döner, veri yetim kalırdı. Buluta arka planda
  yazan yeni bir iş `kapidanYaz`dan (`silme-kapisi.ts`) geçmeli; yoksa silinen belgeyi geri yazar.
- **E-posta alan adı denetimi (DNS-over-HTTPS):** "Hesap aç"ta `createUser`dan önce
  `lib/bulut/eposta-alan-adi.ts` Cloudflare'e (`cloudflare-dns.com/dns-query`) alan adının
  MX, yoksa A kaydını sorar. **Yalnız `@` sonrası alan adı** gider, e-posta asla; 4 sn zaman
  aşımı. Kesin "yok" (NXDOMAIN, kayıt yok, null MX) kaydı reddeder; ağ hatası/zaman aşımı
  engellemez (son kapı doğrulama e-postası). Giriş yap ve şifre sıfırlamada çağrılmaz.
- Giriş (Google, Apple yalnız iOS, e-posta/şifre) tek başına veri göndermez. **Faz 1
  bulut yedeği** (`lib/bulut/senkron/`) yalnız giriş + geçerli yasal kabul kaydıyla (girişte yazılır, `lib/bulut/riza.ts`) başlar;
  izin her gönderimde yeniden sorulur. Neyin gittiğini **yalnız**
  `lib/bulut/sozlesme/kayit-defteri.ts` söyler (yeni yerel anahtar oraya yazılmazsa
  derleme kırılır; varsayılan gitmez). Fotoğraf/çizim, kabul kaydı, cihaz anahtarları,
  bildirim kuyrukları buluta çıkmaz. Yerel depo tek doğru kaynak; `lib/depo.ts` `yaz()`
  yalnız `depoDegisti` olayını çağırır (bayrak kapalıyken boş).
- **Yedek tamamen otomatik** (kullanıcı istedi, 2026-12-09): elle "Şimdi yedekle" /
  "Buluttan geri yükle" yok, ekranda yalnız "Son yedek" satırı. Yeni cihazda (bulutta yedek
  var, ilk eşleşme yok) ve oturumun ilk başarılı gönderiminde bulut bazı belgelerde daha
  yeniyse yönetici `geriYukle` ile birleştirir (listeler kayıpsız, tekiller bulut kazanır),
  sonra sayfa yenilenir. Oturum ortasındaki "bulut daha yeni" bir sonraki açılışa kalır.
  Kurulumda giriş yapılırsa senkron yalnız işaretlenir (`senkronuIsaretle`), kurulum bitince
  başlar (yenileme kurulumu kesmesin).
- Yalnız Spark: kota dolunca (`resource-exhausted`) o gün otomatik gönderim durur,
  kullanıcıya sakin not, ertesi gün kaldığı yerden; ücretli plana geçilmez. Günlük
  belge yazma tavanı istemcide (`GUNLUK_TAVAN`).
- `firestore.rules` → `kullanicilar/{uid}/belgeler`: sahiplik, `riza_surumu` alanı, sürüm kilidi,
  boyut. Kural testleri `npm run test:kurallar` (Firebase Emulator, Java 21, global
  `firebase` CLI; proje `demo-rabi`, gerçek projeye bağlanmaz). Konsola dağıtım
  kullanıcı elinden.
- **Faz 2 arkadaşlar** (`lib/bulut/arkadas/`, `components/ekranlar/arkadaslar.tsx`):
  kullanıcı adını kullanıcı kendisi seçer (benzersiz, 3–20 karakter, a-z 0-9 `_` `.`;
  Türkçe harfler ASCII'ye katlanır; küfür ve kişisel bilgi filtresi **yalnız istemcide**,
  Rules yalnız biçim/uzunluk). Ad ile arama **yok**, yalnız arkadaş kodu (18 altı da
  yalnız kodla eklenir). Sıralama yalnız arkadaşlar arasında; sohbet ve serbest metin
  yok; şikâyet sebebi sabit seçenek. E-posta doğrulanmamış hesap arkadaş/sıralamaya
  giremez (yedek serbest). Elle girilen Soru Takibi sıralamaya katılır; Rules ham
  kayıtlara bakamaz, yalnız tavan koyar (hile tamamen engellenmez). Arka plan özet
  yayını (`arkadas-arka-plan.ts`) yalnız profili olan cihazda çalışır. Yeni yerel
  anahtarlar: `rabi-soru-sayaci` (ANAHTARLAR, gitmez), `rabi-cevrimici-profil` (ipucu).
  **Oda daveti dinleyicisi** (`oda-davet-kolu.ts`): tek canlı Firestore aboneliği; yalnız
  profili olan, doğrulanmış hesapta, uygulama öndeyken ve odada değilken açık, en çok 3
  belge. Realtime Database bağlantısı açmaz. Bunlar bitmeden bayrak yayında açılmaz: gizlilik sayfaları
  (kullanıcı adı, arkadaş listesi, haftalık istatistik, şikâyet/engel kayıtları), Data
  Safety, App Privacy ve `PrivacyInfo.xcprivacy` bayrak açılmadan önce birlikte
  (profil resmi kimliği ve paylaşılan deneme netleri de arkadaşlara giden veriye eklenir)
  güncellenir (bu dal onlara dokunmadı).
  **Ortak tur anlık bildirimi** (ikinci bayrak `NEXT_PUBLIC_ODA_BILDIRIM_ADRESI`, boşsa
  kapalı; `lib/bulut/oda/anlik.ts`): üye odaya girince FCM jetonu (iPhone'da ayrıca canlı
  etkinlik jetonu) `odaJetonlari/{kod}/{uid}`e yazılır; istemciler okuyamaz, oda bitince
  silinir. Sahip duraklat/sürdür/yeni turda Cloudflare Worker'a (`sunucu/oda-bildirim`)
  oda kodu + kimlik jetonu gider; Worker odayı kendisi okur, Google (FCM) ve Apple (APNs)
  üzerinden "@ad sayacı duraklattı" iletir. FCM jetonu kendiliğinden üretilmez
  (`firebase_messaging_auto_init_enabled`, `FirebaseMessagingAutoInitEnabled` kapalı);
  izin istenmez, Pomodoro'nun bildirim izni varsa alınır. Adres verilmeden önce gizlilik
  metinleri (cihaz jetonu, Cloudflare) ve App Privacy / Data Safety (Device ID) güncellenir.
  Kurulum: `Ai_Output/rabi/planlar/2026-12-11/ortak-tur-bildirim-kurulum.md`.
  **Moderasyon** (sözleşme §6; `lib/bulut/moderasyon*.ts`, `components/moderasyon-katmani.tsx`):
  ayrı yönetim paneli yok; yönetici Firebase konsolunda `kullanicilar/{uid}/moderasyon/durum`
  belgesine alan yazar (`uyari` + `uyari_tarihi`, `ad_degistir_tarihi`, `askida` + `askida_nedeni`).
  Kullanıcı belgeyi yalnız OKUR (açılışta bir kez, 30 dk üstü aradan dönünce yenilenir); Rules
  istemciye yazma/silme vermez. İstemci yönetici alanını silemez: zorunlu ad değişimi
  "profildeki `ad_degisim` < `ad_degistir_tarihi`" ile hesaplanır, yeni ad seçilince kendiliğinden
  biter; bu durumda Rules 7 günlük ad bekleme süresini aramaz. Askıda ya da ad değişimi
  beklerken Rules istek, arkadaşlık kabulü, haftalık özet (yazma ve arkadaşça okuma) ve oda
  daveti yazımını reddeder; istemci arkadaş katmanını kurmaz, özet yayınlamaz, odaya girmez.
  Çevrimdışı özellikler, kendi bulut yedeği, çıkış ve hesap silme açık kalır; hesap silinince
  moderasyon belgesi (istemci silemez) yetim kalır, konsoldan temizlenir. Arkadaşlık isteği
  bildiriminin cihaz jetonu askı okunduktan sonra yazılır, engelli hesapta silinir. **Sınır:** Realtime
  Database kuralı Firestore'a bakamaz; askıdaki hesabın RTDB'de kendi odasını kurması kuralla
  engellenmez (davet yolu kapalı olduğu için odaya kimse çağrılamaz). Yeni moderasyon alanı
  eklenirse `lib/bulut/sozlesme/moderasyon.ts` ve `firestore.rules` birlikte değişir.
  Bayrak kapalıyken hiçbiri çalışmaz. Yönetici kılavuzu: `Ai_Output/rabi/belgeler/2026-12-14/moderasyon-kullanimi.md`.
  **Arkadaşlık isteği anlık bildirimi** (aynı bayrak/adres; `lib/bulut/arkadas/istek-anlik.ts`):
  profili olan, doğrulanmış hesapta bildirim izni varsa FCM jetonu `cihazJetonlari/{uid}`
  (RTDB, REST; istemciler okuyamaz) yoluna yazılır, değişmedikçe yeniden yazılmaz, çıkışta
  ve hesap silmede silinir. İstek gönderilince Worker'a (`POST /istek-gonderildi`) alıcının
  uid'i + kimlik jetonu gider; Worker istek belgesini gönderenin jetonuyla okur, 10 dk'dan
  eskiyse göndermez, "@ad seni arkadaş olarak eklemek istiyor" iletir. Gizlilik metni ve
  beyanlar oda bildirimiyle aynı maddede (cihaz jetonu) güncellenir.
  **Profil kartı** (`kartlar/{uid}`, 2026-12-22): resim kimliği ve en çok üç rozet kimliği. Yalnız
  arkadaş ve o kişiden istek almış hesap okur; özet gizlense de görünür. Hesapla birlikte silinir.
  Gizlilik metnine eklenecek.
  **Arkadaş listesi ve haftalık özet dinleyicileri** (`firebase/arkadas-dinle.ts`): yalnız
  Arkadaşlar/Sayfam açıkken; liste + bu haftanın özet belgeleri (arkadaş sayısı + 1).
  Özet yerel veri değişince ~20 sn içinde, en sık dakikada bir yazılır (`arkadas/yayin-plani.ts`).

**7. Davet linki sayısı (link sitesi, Cloudflare).** Bayrakla kapalı (`NEXT_PUBLIC_BULUT_ACIK`).
- Uygulamanın tek isteği `GET <site>/sayi/<davet kodu>` (`lib/davet-sayisi.ts`): yalnız davet
  kodu gider, hesap bilgisi gitmez. Sayfam ya da Başarımlar açılınca, en çok on dakikada bir;
  link hiç paylaşılmadıysa ve çevrimdışında istek yok, hata sessiz.
- Davet kodu cihazda üretilir (`lib/davet-linki.ts`, 10 karakter), `Ayarlar.davetKodu`nda durur ve
  yedekle taşınır. Arkadaş kodundan türetilmez: link, hesabı ele vermez.
- Site `sunucu/davet-sitesi`: D1'de yalnız kod, sayı (en çok 100) ve son gün. Tarayıcıya yalnız
  "bu link burada sayıldı" çerezi. **IP, cihaz bilgisi, parmak izi, analitik eklenmez.** GET
  saymaz (mesaj uygulamalarının link önizlemesi); CORS yalnız uygulamanın kökenlerine açık.
- İki link: `/d/<davet kodu>` sayılır, `/a/<arkadaş kodu>` istek kartını açar ve sayılmaz. Uygulama
  yüklüyse ikisi de uygulamayı açar (`/d/` ek ekran açmaz). Linke dokunmak kendiliğinden istek
  göndermez; kart `components/arkadas-linki-karti.tsx`.
- Kart arkadaşın **kullanıcı adını ve profil resmini** gösterir: kodu (linki) bilen her doğrulanmış
  hesap bu ikisini okur, başka profil bilgisi okumaz. Ad linkin içine yazılmaz, siteye de gitmez.
- Adresi açan olaylar yalnız `lib/uygulama-linki.ts`ten dinlenir: iOS soğuk açılıştaki adresi ilk
  `appUrlOpen` dinleyicisine verir, ikinci dinleyici onu kaçırır.

## Yasal metinler

- Gizlilik, sözleşme ve veri özeti `public/gizlilik/` (`index.html`, `sozlesme.html`,
  `veri-ozeti.html`), `.github/workflows/gizlilik.yml` ile
  `https://ycistak.github.io/Rabi/`. Uygulama içi ekran (`components/ekranlar/yasal.tsx`)
  yalnız bağlantı verir (adresler `lib/veri/yasal.ts`); metnin uygulamada kopyası
  tutulmaz.
- **Gizlilik adresi değişmez** (`YASAL_SITE` Play Console'da kayıtlı); `index.html`
  yerinden oynamaz.
- **İndirme sayfası** `public/gizlilik/indir/` → `https://ycistak.github.io/Rabi/indir/`: karekodlar buraya
  gider, adresi değişmez. Mağazayı kullanıcı seçer (kendiliğinden yönlendirme yok, Emre istedi); betik,
  çerez, sayım eklenmez.
- Bağlantılar düz `<a target="_blank">` (Capacitor sistem tarayıcısına verir).

## Çevrimdışı davranışı (2026-12-16)

- Ağ durumunun tek kaynağı `lib/cevrimici.ts` › `useCevrimici()` (`navigator.onLine` + `online`/`offline`
  olayları; yeni bağımlılık yok). Sürekli üst şerit **yok** (kullanıcı kaldırttı, ekranı daraltıyordu).
- Bağlantı gidince ya da uygulama çevrimdışı açılınca **bir kez** `components/cevrimdisi-penceresi.tsx`
  açılır ("Tamam"); aynı çevrimdışı dönemde yeniden çıkmaz, bağlantı gelip yeniden giderse bir kez daha
  çıkar (karar `cevrimdisiPenceresiAcilsin`, testli). Açılış bitmeden ve tanıtım turunda açılmaz.
- Sayfam'da profil kartının üstünde küçük "Çevrimdışı" ibaresi. Çevrimiçi gerektiren düğmeler
  (arkadaş ekle, istek gönder/kabul/reddet/engelle, Birlikte çalış, oda kur, davet, yenile, giriş) `disabled`.
  Yeni bir çevrimiçi düğme eklenirse `useCevrimici()` ile pasifleştirilmeli.
