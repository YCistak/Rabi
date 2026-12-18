# Ortak tur bildirim Worker'ı

Oda sahibi ortak sayacı **duraklatınca, sürdürünce ya da yeni tur başlatınca**
öteki üyelerin telefonuna anlık haber gönderir: kilitli iPhone'da canlı etkinlik
kartı güncellenir ve "@ad sayacı duraklattı" bildirimi iner (bildirim eklentisi
eski zili iptal eder); görevi silinmiş Android'de yüksek öncelikli veri iletisi
eski zili iptal edip yenisini kurar.

Neden ayrı sunucu: askıdaki uygulamaya yalnız Apple/Google'ın bildirim servisi
ulaşır ve Firebase Spark planında Cloud Functions yok. Cloudflare Workers'ın
ücretsiz planı (günde 100.000 istek) yeter. FCM ücretsiz.

## Akış

1. Üye odaya girince cihazının FCM jetonunu (iPhone'da ayrıca canlı etkinlik
   jetonunu) `odaJetonlari/{kod}/{uid}` yoluna yazar. Bu yolu istemciler
   **okuyamaz** (`database.rules.json`); yalnız bu Worker (hizmet hesabıyla) okur.
   Oda kapanınca, üye çıkınca ya da çıkarılınca silinir.
2. Sahip sayacı değiştirince uygulaması `POST /oda-degisti` der; gövde
   `{"kod": "..."}`, başlıkta Firebase kimlik jetonu.
3. Worker jetonu Google'ın açık anahtarlarıyla doğrular (e-posta doğrulanmamış
   şifreli hesap reddedilir), odayı **kendisi okur**, istekçi `sahip` değilse 403.
4. Sayacın son hâlinden iletileri kurar (`src/mesaj.ts`) ve FCM HTTP v1 ile
   gönderir. Geçersizleşmiş jetonu siler. Aynı değişiklik 60 sn içinde tekrar
   gelirse göndermez.

### Arkadaşlık isteği

1. Giriş yapmış, kullanıcı adı olan ve bildirim izni vermiş cihaz FCM jetonunu
   `cihazJetonlari/{uid}` yoluna (RTDB, REST) yazar; istemciler okuyamaz.
   Çıkışta silinir.
2. İstek gönderen uygulama, istek belgesini yazdıktan sonra
   `POST /istek-gonderildi` der; gövde `{"hedef": "<alıcı uid>"}`, başlıkta
   kimlik jetonu.
3. Worker `istekler/{hedef}/gelen/{gönderen}` belgesini Firestore REST ile
   **gönderenin kendi jetonuyla** okur (Rules gönderene okuma izni veriyor;
   hizmet hesabına ek rol gerekmez). Belge yoksa 404, 10 dakikadan eskiyse 409.
4. Alıcının jetonunu okuyup "@ad seni arkadaş olarak eklemek istiyor"
   bildirimini gönderir; aynı istek 60 sn içinde ikinci kez bildirilmez.

Worker hiçbir şey saklamaz, kayıt tutmaz.

## Dosyalar

| Dosya | Ne |
| --- | --- |
| `src/index.ts` | İstek işleyici (CORS, kimlik, oda okuma, FCM gönderme) |
| `src/jeton.ts` | Kimlik jetonu doğrulama, hizmet hesabıyla OAuth erişim jetonu (Web Crypto, kütüphanesiz) |
| `src/mesaj.ts` | Oda → FCM iletileri (saf) |
| `src/oda-bildirim.test.ts` | Birim testleri (`npm run test` kökten koşar) |
| `wrangler.toml.ornek` | Yapılandırma örneği |

## Yapılandırma

| Ad | Tür | Değer |
| --- | --- | --- |
| `FIREBASE_PROJE` | değişken | `rabi-fbd8e` |
| `VERITABANI_ADRESI` | değişken | `https://rabi-fbd8e-default-rtdb.europe-west1.firebasedatabase.app` |
| `IZINLI_KOKENLER` | değişken | `capacitor://localhost,https://localhost` |
| `FIREBASE_HIZMET_HESABI` | **sır** | Hizmet hesabı JSON'u; roller: *Firebase Cloud Messaging API Admin*, *Firebase Realtime Database Admin* |

## Kurulum

Adım adım ve hesap tarafıyla birlikte:
`Ai_Output/rabi/planlar/2026-12-11/ortak-tur-bildirim-kurulum.md`. Kısaca:

```sh
cd sunucu/oda-bildirim
npx wrangler@4 login
cp -n wrangler.toml.ornek wrangler.toml
npx wrangler@4 secret put FIREBASE_HIZMET_HESABI < hizmet-hesabi.json
npx wrangler@4 deploy
curl https://rabi-oda-bildirim.<hesap>.workers.dev/saglik   # tamam
```

Uygulama adresi derlemede alır: `NEXT_PUBLIC_ODA_BILDIRIM_ADRESI`. Boşsa
istemci hiçbir jeton üretmez, yazmaz, bu Worker'a gitmez; her şey bugünkü gibi.

## Kesin olmayanlar (gerçek cihazda denenmeli)

- Canlı etkinlik `content-state`indeki `bitis` alanı Swift'in varsayılan
  `Date` çözümüne göre **2001-01-01'den saniye** gönderiliyor. Kart yanlış saat
  gösterirse `src/mesaj.ts` › `APPLE_DONEMI_SN` ilk bakılacak yer.
- iOS'ta eski yerel zilin bildirim eklentisinden iptal edilmesi.
- Worker ücretsiz planında istek başına 10 ms işlemci: imza doğrulama ve JWT
  imzalama bu sınırın içinde kalmalı; erişim jetonu ve açık anahtarlar
  önbellekte tutulur.
