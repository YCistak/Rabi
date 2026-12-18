# Pomodoro

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

## Deneme provası

- Kip anahtarı başlığın altında (Pomodoro · Deneme provası,
  `tasarim/pomodoro-2a.html`). Süreler `lib/sinav-provasi.ts`: TYT 165, AYT 180,
  YDT 120 dk, ayrıca **"Süre gir"** (1–300 dk, `ozelProva`; son yazılan
  `PomodoroAyar.provaSuresi`de hatırlanır). STS (40 dk) kullanıcı isteğiyle kalktı;
  prova kimliği kaydedilmez, eski 'sts' seçiminin taşınacak kaydı yok. Soru sayıları `OSYM_TEST_SORU`dan
  toplanır, elle yazılmaz; süreler elle (ÖSYM kararı). Provaya geçmek TYT'yi seçer.
- Prova **`Asama` değil ayrı kip** (yoksa `sonrakiAsama` arkasına mola koyar):
  çalışma/mola satırları çizilmez (ayarlar kaybolmaz), ders çipi yok, seans
  `PROVA_DERSI` ("Deneme Çözümü", seçilebilir ders değil) ile yazılır, tur sayacı
  ilerlemez, mola gelmez, dolunca sıradan çalışma turuna döner. Yarıda atlamak seansı
  **yazmaz**.

## Sahne ve kalıcı tur

- Başlat sayacı tam ekran `CalismaSahnesi`ne çıkarır (`tam-katman-girisi`). Geri tuşu
  turu bitirmez, duraklatmaz da: sayaç işliyorsa ekrandan çıkılır, tur sürer;
  duraklatılmış turda yalnız sahne kapanır.
- **Bileşen kalıcı:** `AppShell` onu kökte kurar, tur canlıyken
  (`PomodoroDurumu.canli`) sökmez. Sabit, ayrık bir `div`e (portal kabı) çizilir, kap
  ekran açıkken sayfadaki yuvaya taşınır. Kap **hiç değişmemeli** (React portalı
  yeniden kurar).
- **Yuva yalnız ekran açıkken kurulu**, gizlenmez, sökülür (kap DOM'dan düşer, bileşen
  yaşar): geri kaydırma denetçisi ekran değişimini kayan kutunun sökülmesinden anlar,
  gizlenen yuvada önceki ekranın kopyası yeni ekranın üstünde kalıyordu.
- **Geri düğmesi yuvada**, Pomodoro'nun üstünde (`AppShell` → `geriDugmesi`); öteki
  araçlarınki `SayfaGecisi`nde ve orada Pomodoro yuvasının altında kalıyordu.
- Gizliyken sahne yok (`gorunur`): açık sahne başka ekranda geri tuşunu yutardı.
- Saat `components/pomodoro-saati.tsx`: alt menünün üstünde sağda; kalan süreyi
  bitiş zamanından **kendisi** sayar (her tikte durum göndermek `AppShell`i
  çizdirirdi). Dokununca Pomodoro.
- **Sahne `body`ye portalla çizilir.** Saatten ya da Yapılacaklar'dan gelince sahne,
  yuvanın giriş animasyonu (`sayfa-girisi`, transformlu) sürerken açılıyor; yuvanın
  içinde kalan `fixed` sahne kutuyla birlikte kayıyor ve alt menünün altına
  düşüyordu. Saatten dönüşte sahne `useLayoutEffect` ile açılır (bir kare hazırlık
  ekranı görünmesin).
- Sahnenin geri oku `onArkaPlan` → `setEkran(null)`, `geriGit` değil (o sahneyi kapatıp
  kendini çağırırdı). `sahne` state'i `calisiyor`dan ayrı; kapatan: geri oku, "Turu
  bitir", provadan çıkış. Sahnede açıklama satırı yok (kullanıcı kaldırttı).
- Hazırlık ekranında süre, prova ve kip `turIcinde` kilitli. Süreler `Cekmece`de.
  Dersler tek satırlık yatay şerit; başta en çok çalışılan üç ders (`calismaSirasi`),
  sıra ekran açılınca bir kez kurulur. "Diğer" düğmesi ve ders çekmecesi yok
  (kullanıcı kaldırttı). "Ekran açık kalsın" ayar kartında, iki kipte de. Başlat
  `sticky`, alt menünün üstünde.

## Tablet düzeni

- Kurulum ekranı sayfa ≥ 42rem iken (`tablet:@container` + `@min-[42rem]`) iki
  sütun: solda büyük halka (`zoom`) ve Başlat, sağda kip, "Hangi derse?", ayar kartı.
  Satırlar elle yerleşir, aralıklar öğelerin `mb-3`ünden (ızgarada satır aralığı yok;
  boş satırlar sıfır boy). Halka esnek satırı da kaplar ki sağ sütun aralanmasın.
  Yatayda ızgara ekran boyunda. Yuva tablette 60rem (`app-shell.tsx`). Dar dikey
  Android tablette ve telefonda tek sütun.
- Sahne yatay tablette odak düzeni: sayaç ortada, sağda `aside` bilgi şeridi (durum,
  bu tur, sayaç satırı, turlar); telefonda/dikeyde `hidden`. Sahne tam ekran ve menü
  rayının üstünde (z-50 > z-40), şerit yalnız sağ güvenli alanı hesaba katar.
- Süreler çekmecesi tablette ortada pencere (`tablet-orta-*`, bkz. hareket-ve-gecisler).

## Müzik yok

- Oyun müziği ve Pomodoro lo-fi'ı kaldırıldı (kullanıcı). `Ayarlar.oyunMuzigi`,
  `oyunMuzikTuru`, `ses`, `sesSeviyesi` kayıtta duruyor, okunmuyor. `lib/ses.ts` ve
  `lib/lofi.ts` dosyada. Aşama sonu **zili** (`SesCalar.zilCal`, son 3 saniyede
  `geriSayimTiki`) ve oyun efektleri (`oyun-sesi.ts`, "Mini oyun sesleri" anahtarı;
  aylık özet de ona bakar) duruyor. Geri getirilirse tarihçe:
  `git log -- components/ekranlar/pomodoro.tsx`, `lib/oyunlar/mod-muzigi.ts`.

## Kilit ekranı bildirimi (Android)

- Ön plan servisi `OdakServisi` (ad odak kilidinden kalma, değiştirme — manifest,
  eklenti, `PomodoroKapanis` dokunur) **her turda** ve molada da kurulur; kilit ve
  Rahatsız Etme üstüne binen seçenekler. Molada engelleme yok (web servise boş liste
  geçer).
- Düzen `DecoratedCustomViewStyle`. Renkler tema değişkeni değil:
  `?android:attr/textColorPrimary` ve `bildirim_amber` (iki zeminde okunan ton).
- Sayacın iki kopyası var (servis + web); bildirim düğmesi `pomodoroKomutu` ile web'e
  geçer, `devam` yeni **bitiş zamanını** taşır (web sayacı mutlak zaman damgasından
  okur, `lib/pomodoro.ts`).
- Duraklatmak servisi durdurmaz, dondurur (`odakKilidiniDuraklat`); turdan çıkan
  yollar `odakKilidiniBitir`. Uygulamanın Devam'ının yerli karşılığı yok (`baslat`
  baştan kurar).
- **Sahipsiz bildirim tuzağı:** kapanan servise (`stopSelf`/`stopService` ile
  `onDestroy` arası) ya da düğmeden doğan boş örneğe `notify` yaptırma; bildirim ön
  plan bayrağı olmadan, kaydırılamaz ve hiçbir yolun silmediği hâlde kalıyordu
  (Sıfırla aynı anda `duraklat`+`bitir` yolluyor). Kurallar: `bildirimiGuncelle`
  yalnız `turKurulu && !kapaniyor`; tur kurulmamış örneğe gelen düğme komutu
  kalıntıyı siler, web'e `bitir` der, kapanır; `onDestroy`, `durdurKendini` ve
  `OdakServisi.durdur` bildirimi `cancel` ile de siler (ayaktaki ön plan bildirimine
  `cancel` dokunmaz, yalnız kalıntıyı alır).
- Kapanış ve uzlaştırma: `MainActivity.onDestroy` ve `onTaskRemoved` →
  `PomodoroKapanis.temizle`; açılışta `app-shell.tsx` koşulsuz `odakKilidiniBitir`
  (tur kalıcı değil, açılışta çalışan tur yoktur). Hepsi `START_NOT_STICKY`; servis
  ölünce kendiliğinden geri gelmez. Bildirimdeki "Turu bitir" kullanıcının kaçış yolu,
  kaldırma.
- Bildirim izni tur başlarken `izinIste` ile istenir, Ayarlar'daki bildirim
  anahtarından bağımsız (Android 13+ izinsiz ön plan bildirimi görünmez).

## Odak kilidi (Android)

- Yalnız Pomodoro'daki **"Odak koruması"** satırında
  (`components/odak/odak-ayarlari.tsx`); Ayarlar'da kopyası yok. Satır kapalı başlar,
  Süreler'in hemen altında, hazırlık ekranında.
- Anahtar kilidi doğrudan açmaz: önce `odak-daveti.tsx`, "İstiyorum" denince kilit;
  izin ekranı yalnız adı yazılı düğmeyle.
- **Hatırlatma (2026-12-16):** koruma kapalıyken Pomodoro'ya her 3. girişte, günde en
  fazla bir kez, ayar kartının tepesinde nazik bir kart (Aç · Şimdi değil · Bir daha
  gösterme). "Aç" korumayı kendisi açmaz, paneli açar (izin akışı yine adı yazılı
  düğmeyle). Sayaç `lib/odak-hatirlatma.ts`, cihaza özgü yerel kayıt
  (`rabi-odak-hatirlatma-v1`, buluta gitmez, "Tüm verileri sil" siler). Tur işlerken,
  ilk girişteki kilit tanıtımı sürerken ve tanıtım turunda çıkmaz.
- İzin ekranları Rabi'ye en yakın sayfayı açar, olmazsa genele düşer
  (`Izinler.ilkAcilan`): kullanım verisi ve üste çizme `package:` adresiyle,
  Rahatsız Etme önce gizli `NOTIFICATION_POLICY_ACCESS_DETAIL_SETTINGS` (11+), sonra
  listede `:settings:fragment_args_key` ile satır vurgusu. Arayüz metni "listede bul"
  demez. Erişilebilirlik hizmeti yok (Play politikası).
- **Engel katmanı** (`EngelKatmani.kt`, `res/layout/engel_katmani.xml`) yerli düzen.
  Maskot `drawable-nodpi/tavsan_yuz.png` (üç kopya, bkz. Maskot). Renkler
  `values/colors.xml`, `values-night/` birebir aynı. Kalan süre en büyük öge; çubuğun
  toplamı servis kurulurken damgalanır (`OdakServisi.baslangicZamani`), bilinmiyorsa
  çubuk boş. Çip hep durur (ders adı Türkçe yerelle büyütülür, yoksa "DERS MODU
  AÇIK"). Onay ekranı (`odak_onay`) kilidi kapatmanın bedelini söyler.
- Gecikme: `ARALIK_MS` 350 yalnız engellenecek uygulama varken; sayaç için
  `BILDIRIM_ARALIGI_MS`. Katman bir kez şişirilir (`EngelKatmani.hazirla`);
  dinleyiciler `duzenKur`da, `goster` değil (üst üste binerdi).
- Ses odağı: `AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE`, tur bitene kadar bırakılmaz. İki
  koşullu yerde alınır: başlarken son bir dakikada yasaklı uygulama önde olduysa
  **ve** bir şey çalıyorsa (`baslarkenCalaniSustur`); tur içinde yasaklı uygulama öne
  gelince. Mini oynatıcı penceresi kapatılamıyor (erişilebilirlik API'si Play
  politikası yüzünden kullanılmıyor).
- **Rahatsız Etme sahipliği kalıcı** (`OdakSuzgeci.kt`, `TercihKaydi`, `commit`):
  süreç öldürülünce `onDestroy` gelmiyor, susturma süresiz kalıyordu. Açılışta
  `RabiUygulamasi` → `OdakServisi.artakalanSusturmayiKaldir` kaydı bırakır; servis
  örneğinin ilk turu da (`calisiyor` false iken) `etkinlestir`den önce aynı çağrıyla
  bayat kaydı temizler. Kayıt önce yazılır, sonra
  süzgeç uygulanır; sırayı ters çevirme. `GENEL` sahiplikte süzgeç hâlâ PRIORITY ise
  ALL'a dönülür, kullanıcı başka bir süzgeç seçtiyse ona dokunulmaz.
- `com.android.vending` ve Play Games manifest `<queries>`de adıyla; `ONERILENLER`de
  işaretli gelir ama zorunlu değil.

## Birlikte çalış (bulut bayrağı açıkken)

- Giriş yalnız Pomodoro'dan, Başlat'ın solunda (kullanıcı istedi, 2026-12-10); tur
  döngüsü başlamışken ve provada yok. Basınca oda doğrudan kurulur; hesabı olmayan
  giriş akışını görür. Ekran `components/birlikte/ekran.tsx`, durum kabukta
  (`components/birlikte/saglayici.tsx`): oda başka ekrana geçince sürer, sağ altta saat durur.
- **Oda ekranı yörünge düzeninde** (5. tur tasarımı): saat ortada, altı yer çevresinde (Sen
  altta). Başlamadan yerler saatten uzak ve dikeye yakın, saat küçük; "Birlikte başlat"la 1 sn
  içinde yay çizerek halkaya sarılırlar (kullanıcı istedi, 2026-12-10; yalnız `transform`,
  azaltılmış harekette animasyonsuz). Duraklatınca ve tur bitince halkada kalır, yalnız
  "Yeni tur" kurulumu açar. Halkadaki yerin adı ilerleme çizgisine değmez (`HALKA_R`).
  Boş "+" yer sayaç işlerken de davet penceresini açar; bekleyen davet kesik harfle.
- **İki sayaç birden işlemez.** Odadayken Pomodoro'ya giden her yol odaya çıkar, görevden
  başlatma isteği yutulur; yoksa aynı süre iki kez yazılırdı. Bitiş kararı `TurTakibi`.
- Geri oku odadan çıkarmaz; "Ayrıl" çıkarır (süren çalışma turunda sorar). Tek başına,
  davetlisiz ve sayacı işlemeyen oda geri okuyla kapanır (`odaSurmeliMi`).
- Davet her ekranda üstten iner; odak çalmaz. Süren tur, açık deneme kaydı ya da test
  varsa Katıl önce sorar (`katilmaSorusu`). Odadayken gelen davet çıkınca gösterilir.
- Arkadaşlık isteği de aynı kartla iner (`UstKart`), oda davetinden sonra. Acelesi yok: süren
  tur, form, test, oyun ya da pencere varken bekler (`istekInebilirMi`), cihazda bir kez iner,
  15 sn sonra kalkar; istek Arkadaşlar'da durur. Dinleyici Sayfam ve Arkadaşlar'ı da tazeler.
- **Kilitli telefonda tur kaybolmaz.** İşleyen turda arka plan sınırı yok; duraklatılmışta
  10 dk sonra yalnız bağlantı kapanır, tur yokken odadan çıkılır (`arkaPlanKarari`). Öne
  dönünce `OdaServisi.tazele` bağlantıyı doğrular ve üyeliği geri yazar (`onDisconnect`
  siler, SDK geri yazmaz). Süre dolunca önce tazelenir, sonra yazılır: eldeki sayaç eski
  olabilir. Bağlantı yoksa zil çalar ama tur yazılmaz; bağlanınca (en geç bir gün sonra
  bilinen bitişe göre) yazılır.
- **Uygulama öldürülse de ortak tur sürer** (kullanıcı istedi, 2026-12-10; tek başına
  Pomodoro'da tur gider). Tur `rabi-oda-turu` kaydında; açılınca `bekleyenleriCoz` odaya
  döner ya da biteni yazar. Seans kimliği turdan türer (`odaSeansKimligi`), geçmişe eklerken
  bakılır: aynı tur iki kez yazılmaz. Süren kayıt varken açılış temizliği yerli sayaca dokunmaz.
- **Kopuk üyesi olan odayı son çıkan silmez** (`sonCikanSilerMi`): dönen üye turun
  duraklatılıp duraklatılmadığını oradan okur, odayı çıkarken o siler.
- Sahiplik kopana geri dönmez; sahip, üyeye dokunup devreder ("Sayacı @… yönetsin"). Tek
  alan yazılır, `sayac`a dokunulmaz. Kural yayında (2026-12-10).
- Kilit ekranı, ada ve Android bildirimi tek başına turunkiyle **aynı görünüm ve bileşenler**;
  üstüne yalnız odadakiler eklenir (kullanıcı istedi, 2026-12-10): iOS'ta harfler ve kişi
  sayısı, küçük adada maskotun yanında sayı, Android'de dersin yerinde "@mert07 ve 1 kişiyle".
  Telefonu kilitli arkadaş bağlantısı kopsa da sayılır (`turdakiler`); kişi kişi durum
  yazılmaz. **Düğmeler uygulamayı açar** (`rabi://oda/…`, `odaKomutuCoz`): askıdaki uygulama
  odaya ulaşamaz, arkada duraklatmak yalnız bu telefonu durdururdu.
- Android'de ön plan servisi sürerken WebView'ın soketi Doze'da açık kalıyor (emülatörde
  ölçüldü, 2026-12-10; servissiz kopuyor): duraklatma zili iptal eder. Görev silinirse ve
  iOS'ta askıdayken etmez, zil eski saatte çalar.
- Bitiş zili ve bildirimi tek başına Pomodoro'nunkiyle aynı (`pomodoroPlanla`, aynı kimlik).
  Odadayken `PomodoroEkrani` kurulmamalı: sökülürken o bildirimi iptal eder. Öndeyken zil,
  arkadayken bildirim (`TurBildirimi`, `zilCalsinMi`).
