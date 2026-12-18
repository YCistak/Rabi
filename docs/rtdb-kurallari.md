# Realtime Database kuralları (Çalışma Odası)

`database.rules.json` yalnız depoda durur; **dağıtılmaz** (`firebase deploy` yok).
Konsolda Realtime Database oluşturulup kurallar elle yapıştırılana kadar oda
özelliği çalışmaz (bayrak kapalıyken zaten hiçbir şey yüklenmez).
Emülatör testi: `JAVA_HOME=/usr/lib/jvm/java-21-openjdk npm run test:kurallar`
(Firestore + RTDB emülatörü, portlar 8085 ve 8086).

## Veri şekli

```
odalar/{kod}
  sahip        uid
  olusturma    sunucu zamanı (ömür 12 saat, sonra bayat)
  izinli/u0..u5  slot -> uid        # en çok 6 kişi (sahip dahil), davet bekleyenler dahil
  uyeler/{uid}   ad, durum('calisiyor'|'mola'), katilma   # presence; onDisconnect siler
  sayac          durum, asama, toplam_sn, kalan_sn, baslangic, tur_baslangic, surum
  resim/{uid}    profil resmi kimliği (^rabi-[0-9]{2}$); yalnız kendisi yazar, en iyi çaba
  kopuk/{uid}    bağlantının koptuğu an (onDisconnect yazar, dönen/çıkan siler)
  atilan/{uid}   sahip tarafından çıkarılma anı (sunucu zamanı)
  kapanis        kopuklar beklenirken boş bırakılan odanın silinebilir anı
sahipOda/{uid}   = kod                                       # tek oda; hesap silme/temizlik için
odaSureOnerileri/{kod}/{uid}  toplamSn, surum, zaman, kimlik
odaSureKabulleri/{kod}        uid, kimlik, baslangic          # yalnız kural denetimi
```

## Tasarım kararları

- **Arkadaşlık doğrulaması Firestore'da.** RTDB kuralı Firestore'a bakamaz. Davet
  `oda_davetleri/{alıcı}/liste/{kod}` belgesidir ve yazılırken `firestore.rules`
  gönderenle alıcı arasındaki kabul edilmiş arkadaşlık bağını (`exists()`) ve
  gönderen adının profildeki adla aynı olduğunu arar; bağ kopmuşsa (engel dahil)
  davet yazılamaz. İstemci sırası: önce Firestore davetini yazar (arkadaşlık
  burada sınanır), sonra RTDB `izinli` slotunu açar.
- **Odaya giriş = `izinli` slotu.** Yalnız sahip yazar. Oda kodu tek başına
  girdirmez (kod tahmin edilse bile `izinli` yoksa okuma/katılma reddedilir).
  Sınır: kötü niyetli bir sahip kendi odasına arkadaş olmayan birini RTDB'ye
  doğrudan yazabilir; ama o kişi kodu bilmedikçe giremez ve davet yalnız arkadaşa
  gider. Kabul edilen artık risk bu.
- **Kapasite yapısal.** RTDB kurallarında eleman sayma yok; `izinli` yalnız
  `u0..u5` anahtarlarını kabul eder, yedinci slot yazılamaz.
- **Yalnız sahip sayacı yazar** (ve bağlı olmalı); süre/sürüm/zaman alanları
  doğrulanır, `baslangic` sunucu saatidir (`now`), istemci saatine güvenilmez.
- **Süre önerileri yalnız bağlı sahibe görünür.** Oda kökünün okuma izni alt
  alanlara da geçtiği için öneriler ayrı köktedir. Bağlı katılımcının UID'si
  başına tek öneri tutulur. Yeni öneri eskisini değiştirir. Kabul, önerinin
  kimliğini ve sayaç başlangıcını ayrı bir özel kayıtta doğrular, süreyi
  günceller ve öneriyi aynı yazımda siler. Kural, iki dakikası dolmuş öneriyi
  veya bitmiş ya da değişmiş bir tura ait öneriyi kabul ettirmez. Bağlı sahip
  geçersiz öneri kayıtlarını temizler ve önerileri reddedebilir. Yeni istemci
  odayı, önerileri ve kabul kaydını aynı yazımda siler. Eski istemcinin oda
  silme izni sürer. Dış kayıtlar kaldıysa oda yokken temizlenebilir ve bu
  kayıtlar temizlenene kadar aynı kodla yeni oda açılamaz.
- **Oda sahibi katılımcıyı çıkarabilir.** İzin slotları, üyelik, kopukluk,
  profil resmi, öneri ve bildirim jetonu tek yazımda silinir. Atılma kaydı
  oda silinene kadar saklanır. Çıkarılan kullanıcı kendi kaydını okuyabilir.
  Odayı okuyamaz, oda veya jeton verisine yazamaz ve davetle de yeniden izin alamaz.
  Eski odalarda atılma kaydı bulunmadığında mevcut erişim kuralları geçerlidir.
- **Bağlantısı kopan üye:** girerken `onDisconnect` ile `kopuk/{uid}`e sunucu
  saati yazdırır; öteki üyeler onu kırmızı halkayla "Bağlantısı koptu" görür.
  10 dakika (`KOPUK_BEKLEME_MS`; tur işliyorsa turun bitişinden) içinde
  dönmezse **odada bağlı herhangi bir üye** izin slotunu ve kaydını silebilir;
  süreyi kural sunucu saatiyle yeniden hesaplar (`600000`). Herkes dener, biri
  geçer. Son bağlı kişi kopuk biri beklenirken çıkarsa `kapanis` anını yazar ve
  cihazına görev bırakır (`oda/kapanis-gorevi.ts`); an geçmiş ve hâlâ boş odayı
  kodu bilen (izni kalkmış olsa da) silebilir. Kod tahmin edilemez (32^10).
  Sınır: telefonu kilitli çalışan da sunucuya kopuk görünür (iOS uygulamayı
  askıya alır); tur bitişinden sayılması bu yüzden.
- **Sahip çıkarsa:** sahip bağlı değilse bağlı herhangi bir izinli üye `sahip`i
  devralabilir (kural), istemci en eski üyenin dener (`sahipDevralmaliMi`).
  Sayaç olduğu gibi sürer.
- **Temizlik (Functions yok):** sahip odayı her zaman silebilir; oda boşsa (kimse
  bağlı değil) ya da 12 saati geçmişse herhangi bir izinli siler. Son çıkan iki
  adımda siler: önce kendi presence'ını kaldırır, sonra oda boşsa odayı.
  Çöken istemcilerin bıraktığı boş oda, bir sonraki açılışta (`bayatTemizle`) ya da
  bir davetli açtığında silinir.
- **Serbest metin yok:** her düğümde bilinmeyen çocuk reddedilir; `ad`, profildeki
  kullanıcı adı desenine uyar; sohbet ve tepki alanı bilerek eklenmedi.
