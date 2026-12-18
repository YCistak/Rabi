# Firebase derleme yapılandırması

Temiz kaynak derlemesi bulut hesabı, yedek ve oda için Firebase kullanmaz.
Geri bildirim için proje ve anahtar ayarlanmadığında bildirimler cihazda
kuyrukta bekler; uygulama gönderilmiş gibi işlem yapmaz.

Yerel geliştirme için `.env.example` dosyasını `.env.local` olarak kopyalayın.
Kendi Firebase projenizi kullanın. `NEXT_PUBLIC_BULUT_ACIK=1` için proje kimliği,
web API anahtarı ve web uygulama kimliği zorunludur. Bölgesel RTDB adresi
varsa ayrıca ayarlayın. Geri bildirim ayrı iki değişken ister; aynı veya
farklı bir proje seçilebilir, hesap projesinden otomatik alınmaz.
Yerel iOS/Android dosyalarının (`GoogleService-Info.plist`, `google-services.json`)
da ilgili geliştirme projesine ait olduğunu kontrol edin ve depoya eklemeyin.

## Resmî yayın

- Etiketli Android ve iOS akışları, `.env.example` dosyasındaki
  `NEXT_PUBLIC_*` adlarına karşılık gelen `RABI_YAYIN_*` Actions
  değişkenlerini alır (ör. `RABI_YAYIN_FIREBASE_PROJE_KIMLIGI`).
  Etiketli derleme için her iki geri bildirim değeri de zorunludur.
- Bulutun kapalı kalması gerekiyorsa `RABI_YAYIN_BULUT_ACIK=0` bırakın;
  etkinleştirme ayrı yayın kararıdır. Derleme yeni backend açmaz.
- Etiketsiz Android derlemesi üretim Firebase JSON dosyasını almaz.
  Elle başlatılan iOS TestFlight derlemesi için ayrı **test projesine ait**
  `GOOGLE_SERVICE_INFO_PLIST_TEST` gerekir. iOS simülatör CI yalnız derler.
- Oda anlık bildirimi `NEXT_PUBLIC_ODA_BILDIRIM_ADRESI` ile açılır; iş akışları
  bunu `RABI_YAYIN_ODA_BILDIRIM_ADRESI` değişkeninden alır (yoksa boş = kapalı).
- Elle başlatılan iOS TestFlight derlemesinde `bulut_acik=true` girdisi bulutu ve
  oda bildirimini bu depo değişkenleriyle açar (varsayılan kapalı). Etiketli
  yayın davranışı değişmez (`RABI_YAYIN_BULUT_ACIK`).
- Bu değerler istemci paketinde görülebilir. Canlı Rules ve App Check
  uygulamasını Firebase Console'da yayın öncesi ayrı doğrulayın.
  App Check'i, mevcut REST geri bildirim yolunun etkisini doğrulamadan
  zorunlu kılmayın; token eklenmediyse gönderimler durabilir.

## Proje kararı (2026-12-13)

Çevrimiçi hesap/yedek/oda ve geri bildirim şu an **aynı Firebase projesini**
kullanır: `rabi-fbd8e`. Bu yüzden `RABI_YAYIN_FIREBASE_PROJE_KIMLIGI` ile
`RABI_YAYIN_GERI_BILDIRIM_FIREBASE_PROJE_KIMLIGI` aynı değerdedir. Eski web API
anahtarı çevrilmez, Google Cloud'da yalnız kullanılan API'lere kısıtlanır
(paket/bundle kısıtı konmaz; WebView REST çağrılarını bozar). Etiketsiz iOS
TestFlight için `GOOGLE_SERVICE_INFO_PLIST_TEST` de aynı projenin plist'idir.

