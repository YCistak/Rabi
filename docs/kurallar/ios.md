# iOS

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

Aynı statik derleme Capacitor iOS kabuğunda (`ios/`). Yeniden yazım (RN, Swift)
reddedildi.

- **Platform `isNativePlatform()` ile sorulmaz** (iOS'ta da `true`); `androidMu()` /
  `iosMu()` (`lib/platform.ts`). Yeni yerli eklentinin hangi platformda olduğunu oradan
  söyle.
- iOS'ta yok: Rahatsız Etme, ses odağı, çökme raporu (Crashlytics
  köprüsü yazılmadı, soru hiç çıkmıyor). Güncelleme şeridi App Store aramasıyla çalışır
  ([ag-ve-gizlilik.md](ag-ve-gizlilik.md) §3).
- **Uygulamada başka platform/mağaza adı geçmez** (App Store 2.3.10): "Android",
  "Play" diyen metin ya yalnız Android'de çizilir ya platform adı olmadan yazılır.
- **Live Activity sayaç:** köprü `lib/canli-sayac.ts`, Pomodoro onu `lib/odak-kilidi.ts`
  üzerinden çağırır; yerli `ios/App/App/CanliSayacEklentisi.swift`, çizim
  `ios/App/KilitSayaci` (iOS 16.2+), önizleme `tasarim/ios-kilit-sayaci.html`.
  `PomodoroEtkinligi.swift` iki hedefte derlenir. Ortak tur aynı etkinlikte `ContentState.oda`
  (isteğe bağlı kalmalı: eski etkinlik çözülsün); düğmeleri niyet değil `Link`. Görünüm tek başına turunkiyle aynı, yalnız `Odadakiler` eklenir. Dairelerde profil resmi: eklenti web dosyasına erişemez, PNG'ler `KilitSayaci/ProfilResimleri.xcassets`te ve **yalnız** `scripts/profil-resmi-uret.mjs` üretir (elle ekleme); kimlik `ContentState.oda.resimler`le (isteğe bağlı) gelir, yoksa ya da katalogda değilse harf. Sayı `Text(timerInterval:)` ile akar;
  bayatlama tarihi bitiş. Düğmeler iOS 17 (`LiveActivityIntent`): sayacı dondurur,
  kalkanı ve zili yönetir, sonra `pomodoroKomutu`. Zil metni `lib/bildirim.ts` ve
  `CanliSayacEklentisi.swift`te iki kez yazılı. Eklenti Screen Time'a dokunmaz.
- **Ortak tur anlık bildirimi** (bayrak `NEXT_PUBLIC_ODA_BILDIRIM_ADRESI`): oda kartı
  `anlik` ile push jetonlu başlar (`CanliSayac.baslat`, jetonsuz kart değiştirilir;
  yetki yoksa jetonsuz düşer), jeton `etkinlikJetonu` olayıyla web'e gider.
  `ios/App/BildirimEklentisi` (Notification Service Extension) Worker'ın
  "@ad sayacı duraklattı" bildiriminde yerel zili ("1") iptal eder, işleyen turda
  yenisini kurar; zil metni burada üçüncü kez yazılı. Push yetkisi `App.entitlements`
  (`aps-environment`), APNs kaydı `AppDelegate` → Firebase Messaging eklentisi.
- **Odak kilidi Screen Time ile** ("Family Controls (Distribution)" yetkisi; uygulama,
  `OdakIzleyici`, `KalkanGorunumu` için ayrı onaylı). Yeni eklenti kimliği için ayrı
  başvuru **ve** portalda Identifiers › Additional Capabilities › Family Controls
  (Distribution) kutusu elle işaretlenmeli (API'de ve `scripts/app-store-hazirla.py`'de
  yok, yalnız hesap sahibi/Admin); yoksa dışa aktarma "profile doesn't include the
  Family Controls capability" ile düşer.
  - `ios/App/App/EkranSuresiEklentisi.swift` (köprü `lib/ekran-suresi.ts`),
    `ios/App/OdakIzleyici` (DeviceActivity; tur sonunda kalkanı kaldırır, en az 15 dk
    aralık — kısa turda başı geçmişe çekilir), `ios/App/KalkanGorunumu` (renkler ve
    `tavsan_yuz.png` kopyalı; kalan süre `rabiTur` zamanlayıcısından),
    `components/odak/ios-odak-ayarlari.tsx`.
  - Tek anahtar (kalkan bildirimi de keser). Seçim Apple'ın seçicisinden, opak
    belirteçler; liste satırlarını yerli `EngelListesi` çizer, web yer ayırır,
    pencere açılınca gizler (`katmanlariIzle`). **Sayfaya yüzen yeni çubuk eklersen
    `data-yuzen` ver.**
  - Duraklatmak kalkanı kaldırır, devam yeniden kurar.
- **Xcode hedefleri betikle** (`scripts/ios-eklenti-hedefleri.rb`); `project.pbxproj`i
  elle yazma. Betik değişince `.github/workflows/ios-proje.yml` macOS'ta çalıştırıp
  dala commit'ler.
- **İmza:** arşiv otomatik imzalı, dışa aktarma dağıtım imzasıyla
  (`ios-testflight.yml`); imzasız arşiv yetkiyi düşürür, ad-hoc'u iOS 26 SDK reddeder.
  Hesapta kayıtlı bir iPhone gerekir. Yüklemeden önce üç parçada yetki denetlenir.
  Apple bulut imzalaması (Admin API anahtarı); depoda sertifika/profil yok.
- **Geri hareketi** yerli tarafta (`AnaDenetleyici.swift`,
  `UIScreenEdgePanGestureRecognizer` → `rabiGeri` → `geriGit`); uygulama kendini
  kapatmaz. Parmağı izleyen geri kaydırma `window.rabiGeriKaydirma`
  (`lib/geri-kaydirma.ts`, `[data-geri-sayfa]`), durum makinesi
  `lib/geri-kaydirma-denetci.ts`, hesap `lib/geri-kaydirma-hesap.ts`. Altında önceki
  ekranın DOM kopyası (`ekranGoruntusuKaydet`, `.geri-onizleme`, `PARALAKS`); kopyadan
  `fixed` öğeler ve kimlikler (`id`, `data-geri-sayfa`, `data-yuzen`, `data-tanitim`)
  atılır. Kayan sayfa donuk zemin alır (`zeminKur`); bırakınca gerçek ekran
  hareketsiz kurulur (`.sayfa-yerinde`). Kurallar: sürüklerken `animation-name: none`; ekran `flushSync` ile aynı
  görevde; geri yönü `.sayfa-geri` sınıfı; çıkış hızı parmağın hızı; tanıtım ve alt
  menü sürüklenirken kaymaz.
- **Kayan kutu ekranla birlikte sökülmeli:** denetçi ekran değişimini kutunun
  `isConnected`ından anlar; yalnız gizlenen `[data-geri-sayfa]` "değişmedi" sayılır ve
  önizleme yeni ekranın üstünde kalır (Pomodoro yuvası bu yüzden koşullu kuruluyor).
- **Çizerken kenar kaydırması yok sayılır** (`geriKaydirmayiKilitle`); parmağın sayfayı
  sürüklediği yeni yüzey aynı kilidi kullanır.
- Android 14+'da aynı arayüz: `MainActivity.geriKaydirmayiBagla`
  (`OnBackPressedCallback`), yalnız sol kenar; `enableOnBackInvokedCallback` yalnız
  `MainActivity`de (odak katmanının `KEYCODE_BACK`i bozulmasın).
- **Sekmeler arası yana kaydırma yok** (iki platform; kullanıcı kaldırttı, 2026-10):
  sekme yalnız alt menüden değişir. Kenardan geri kaydırma bundan ayrı, durur.
- Ses oturumu `.playback` + `.mixWithOthers` (`AppDelegate.swift`): sessizde de çalar,
  arkadaki müziği kesmez. Sayfa ve iç kutularda kaydırma çubuğu yok
  (`showsVerticalScrollIndicator`, `globals.css`).
- iPhone + iPad (`TARGETED_DEVICE_FAMILY = "1,2"`); iPad'de `--olcek` zoom (bugün 1, büyütme yok; `app/layout.tsx`),
  `UIRequiresFullScreen` yok, dört yön açık; iPhone yalnız dikey.
- **Windows'ta derlenmez:** CI `.github/workflows/ios.yml`. `npm run sync:ios` (Windows
  yollarını `scripts/ios-yol-duzelt.mjs` düzeltir), çıplak `cap sync ios` değil.
- **Yayın:** `v*` etiketi Play'e (varsayılan kapalı test) otomatik yükler (kurulum ve
  akış `RELEASE.md` › "Otomatik yayın") ve `ios-testflight.yml` ile TestFlight'a; sürüm `android/app/build.gradle`dan
  (`versionName`, `versionCode` + çalıştırma sayısı). Yüklemeden sonra
  `app-store-gonder.yml` derlemeyi App Store incelemesine gönderir. Depo değişkeni
  `RABI_ELLE_YAYIN=1` iken ikisi de yalnız hazırlanır (Play taslak, App Store elle yayın), incelemeye elle gönderilir; "yenilikler"
  metni Play'inkiyle aynı dosyadan (`android/surum-notlari/whatsnew-tr-TR`) gelir,
  o yüzden notta başka platform/mağaza adı geçmez.
- **Linkler (Universal Links):** `App.entitlements` içindeki `applinks:` adresi
  `sunucu/davet-sitesi/yapilandirma.json` ile aynı olmalı (`lib/davet-linki.test.ts`). App ID'de
  Associated Domains yeteneği açık olmalı; site `apple-app-site-association` dosyasını Team ID
  `yapilandirma.json`a yazılınca verir.
