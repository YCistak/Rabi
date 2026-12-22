# Firestore kurallarını kontrol etme ve yayınlama

Depodaki `firestore.rules` dosyası, uygulamanın Firestore'a yazdığı iki koleksiyon
(`hatali-sorular`, `geri-bildirimler`) için olması gereken kuraldır. **Kendiliğinden
yayınlanmaz**; konsolda elle kontrol edip gerekirse yapıştırman gerekir.

Dosyanın özeti: herkes yalnızca **yeni kayıt ekleyebilir** (`create`); okuma,
değiştirme ve silme kapalı; alan adları, türleri ve uzunlukları denetlenir; başka
her koleksiyon kapalı.

## 1. Şu anki kuralı gör

1. <https://console.firebase.google.com> adresine geliştirici Google hesabınla gir.
2. **rabi-fbd8e** projesini aç.
3. Sol menüden **Build → Firestore Database**'e tıkla.
4. Üstteki sekmelerden **Rules** (Türkçe arayüzde **Kurallar**) sekmesini aç.
5. Ekrandaki metin şu an yayında olan kuraldır.

## 2. Depodakiyle karşılaştır

- Konsoldaki metinde `allow read, write: if true;` ya da
  `allow read, write: if request.time < timestamp.date(...)` gibi bir satır varsa
  **veritabanın herkese açık** (ya da test modunda) demektir: herkes kayıtları okuyabilir,
  silebilir. Bu durumda 3. adımı hemen yap.
- Konsoldaki metin `firestore.rules`la aynıysa bir şey yapmana gerek yok.
- Farklıysa ve neden farklı olduğunu bilmiyorsan 3. adımla depodakini yayınla.

## 3. Depodaki kuralı yayınla

1. Depodaki `firestore.rules` dosyasını aç, **tamamını** kopyala.
2. Konsolun Rules sekmesindeki metnin tamamını sil, kopyaladığını yapıştır.
3. Önce sağ üstteki **Rules Playground** (Kural deneme alanı) ile dene (aşağıya bak).
4. **Publish** (Yayınla) düğmesine bas. Kural bir dakika içinde etkinleşir.
5. Eski kurala dönmen gerekirse aynı sekmedeki geçmiş listesinden önceki sürümü
   seçip yeniden yayınlayabilirsin.

## 4. Rules Playground ile hızlı deneme

- **Simulation type: get**, konum `/hatali-sorular/deneme` → sonuç **Denied** (reddedildi)
  olmalı. Okuma kapalı.
- **Simulation type: create**, konum `/geri-bildirimler/deneme`, belge gövdesi:
  `{"tur":"Öneri","metin":"Deneme mesajı yazıyorum","surum":"1.0 (1)","cihaz":"Samsung SM-A536B (mavi-tavsan-42)","tarih":"2026-10-09T12:00:00.000Z"}`
  → **Allowed** (izin verildi) olmalı.
- Aynı gövdeye fazladan bir alan ekle (`"x":"y"`) → **Denied** olmalı.

## 5. Yayınladıktan sonra

Uygulamada Ayarlar → "Öneri ve hata bildir"den kısa bir deneme mesajı gönder ve
konsolda **Data** (Veri) sekmesinde `geri-bildirimler` altında göründüğünü kontrol et.
Görünmüyorsa kural kodla uyuşmuyor demektir; kuralı eski hâline döndür ve bana yaz.

Koddaki gönderilen alanlar değişirse (`lib/hata-bildirimi.ts` → `formVerisi()`,
`lib/geri-bildirim.ts` → `geriBildirimFormVerisi()`), `firestore.rules` da aynı
değişiklikle güncellenip yeniden yayınlanmalı.

## 6. Çevrimiçi yedek kuralları (Faz 1) ve emülatör testleri

`firestore.rules` artık `kullanicilar/{uid}/belgeler/{belge}` bloğunu da içerir
(yalnız sahibi; Google/Apple/e-posta girişi; zarfta `riza_surumu >= 1`; yeni belge
`surum == 1`, güncelleme `surum + 1`; içerik en çok 900000 karakter; alanlar sayılı;
`guncelleme` sunucu saati). Adlar ve sınırlar `lib/bulut/sozlesme/yollar.ts` ile birebir;
`yollar.test.ts` denetler.

Yayınlamadan önce emülatörde dene (gerçek projeye bağlanmaz, proje `demo-rabi`):

```
set -x JAVA_HOME /usr/lib/jvm/java-21-openjdk
npm run test:kurallar
```

Gerekenler: Java 21 ve `firebase` CLI (`npm i -g firebase-tools`). Emülatör portu
`firebase.json`'da 8085 (8080 bu makinede dolu). Yayın yine yukarıdaki gibi elle, konsoldan.

## 7. Arkadaş, kullanıcı adı ve sıralama kuralları (Faz 2)

Hepsi `dogrulanmis()` ister (e-postası doğrulanmış ya da Google/Apple hesabı). Adlar ve
sınırlar `lib/bulut/sozlesme/arkadas-yollar.ts` ile birebir; gün sayılarının düzenli ifadesi
`arkadas-dto.ts` → `gunlerDeseni()` ile üretilir. `arkadas-sozlesme.test.ts` kural dosyasını
metin olarak denetler (emülatör gerekmez); davranışı `kurallar-test/arkadas.kurallar.test.ts`
sınar (`npm run test:kurallar`).

| Yol | Ne |
| --- | --- |
| `kullanicilar/{uid}` | profil: kullanıcı adı, kod, `ad_degisim`; yalnız sahibi okur |
| `kullanici_adlari/{ad}` | benzersizlik = belge kimliği; **okuma kapalı** (ad → uid araması yok) |
| `kodlar/{kod}` | arkadaş kodu → uid, isteğe bağlı `ad` ve `resim` (arkadaş linkinin kartı); tek belge `get`, liste yok; askıdaki hesabınki okunmaz |
| `istekler/{hedef}/gelen/{gonderen}` | arkadaşlık isteği; engel ve zaten-arkadaş denetli |
| `arkadaslar/{uid}/liste/{diger}` | iki yönlü bağ, kabulde tek yazımda; iki taraf da siler |
| `engeller/{uid}/liste/{hedef}` | yalnız sahibi |
| `sikayetler/{id}` | yalnız `create`, sabit sebep, serbest metin yok |
| `ozetler/{uid}/haftalar/{pazartesi}` | haftalık özet; sahibi yazar, sahibi ve **kabul edilmiş arkadaş** okur |
| `kullanicilar/{uid}/moderasyon/durum` | yönetici belgesi (konsoldan yazılır): `uyari`, `uyari_tarihi`, `ad_degistir_tarihi`, `askida`, `askida_nedeni`; sahibi yalnız **okur**, istemci yazamaz/silemez |

Bilmen gerekenler:
- Kural değerlendirmesi istek başına **1000 ifadeyle** sınırlı; yedi günlük özet bu yüzden
  tek dizge + tek düzenli ifade. Özet alanı eklenirse düzenli ifade (`gunlerDeseni`) ve
  `firestore.rules` birlikte güncellenir, yoksa test kırılır.
- Ad değişimi: en az 7 gün arayla (`ad_degisim`); eski ad aynı yazımda bırakılır.
  Moderasyon belgesinde `ad_degistir_tarihi` varsa ve `ad_degisim` ondan eskiyse 7 gün aranmaz.
- **Kod kartı:** `ad` yalnız sahibin o yazımdan sonraki kullanıcı adı (`getAfter`), `resim` `rabi-NN`
  biçiminde; `uid` ve `olusturma` değişmez. Eski istemci alanları yazmaz, adını değiştirince kartta
  eski ad kalabilir: yeni istemci her oturumun ilk özet yayınında düzeltir (`kodKartiniEsitle`).
  Kural istemciden önce yayınlanır; yayınlanmadıysa istemci ad seçimini kartsız yapar, kart kodu gösterir.
- Askıdaki (`askida: true`) ya da yeni ad seçmesi istenen hesap istek, kabul, özet, oda daveti ve `davet_eden` yazamaz. Bu denetim her yazımda 2-3 ek belge okuması (faturalanır) getirir; RTDB (oda) için karşılığı yoktur.
- Arkadaş özeti okuması `exists()` yüzünden **2 okuma** faturalanır (Spark 50 bin/gün).
  İstemci önbelleği 5 dakika (`ArkadasOnbellegi`); arkadaş sayısı en çok 50 (istemci).
- Şikâyet kayıtları hesap silinse de kalır (güvenlik kaydı); konsoldan okunur.
