# Kurulum ve Ayarlar

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

## Kurulum

- Sıra: **karşılama** → **isim** → **tanışma** → soru adımları. Karşılama ile tanışma
  `adimlar`da ama `Kurulum` ikisi için erken döner (kart, geri, ilerleme yok).
  İlerleme onları **saymaz** (`noktaAdimlari`, ayrı liste — diziden çıkarılsalar
  `ilerle` atlardı); payda bu listenin **boyu** (notlar adımı herkeste yok).
- Soru adımları: üstte ince ilerleme çubuğu; maskot 76 px solda, soru onun konuşma
  balonunda, sola hizalı. Alttaki `flex-1` yalnız isim ve bölüm adımlarında;
  ötekilerde içerik `my-auto` ile ortalanır (`flex-1` artan yeri yer).
- **Devam eksik cevapta pasif:** ad geçerli, sınıf kartına dokunulmuş, alan kartına
  dokunulmuş, bölüm adımında üniversite+bölüm, notlar adımında en az bir sayı. Hedef
  ve hatırlatma varsayılanla gelir (çubuk ve saat her değerde anlamlı). Bölüm ve
  notların atlama yolu "daha sonra seçeceğim" onay kutusu (`SonraSec`); işaretlenince
  o adımda yazılanlar temizlenir. Notlar adımında kutunun altında açıklama satırı
  yok, yalnız "Notlarımı daha sonra gireceğim" (kullanıcı istedi, 2026-12-18). Alan adımında hiçbir kart (Karar vermedim dahil)
  seçili gelmez. Ad ipucu: boşken soluk yönerge, kısayken kırmızı uyarı.
- **Sınıf adımında hiçbir kart seçili gelmez** (varsayılan 12, hızlı geçen 10.
  sınıfı yanlış yıla kaydediyordu). `null` yalnız kurulumun yerel state'inde;
  `Ayarlar.buYilSinif` `number` kalır, `bitir` `null` görürse kayıt yazmadan döner.
  Sınıf seçilmeden notlar adımı listede yok (sorulacak yıllar sınıftan belli olur).
- **`KurulumMaskotu` adımdan adıma uçar:** kutusunu `Kurulum`daki ref'e yazar (bileşen
  sökülüyor); ters dönüşüm `useLayoutEffect`te; iki rAF + emniyet zamanlayıcısı;
  ölçmeden önce eski dönüşüm silinir. Reduced-motion'da uçmaz.
- Tanışma: başlık `tanismaBasligi` kurar (ad boşsa virgül düşer); son düğme
  "Hazırım". Tek süs adın altındaki çizilen hat (`tanisma-hat`, bir kez çizilir);
  emoji serpme, degrade zemin, madalyon, rozet yok. Maskot 150 px (karşılamayla
  aynı), `poz="el-sallayan"`, yanında ayrıca 👋 yok. Alttaki üç noktanın
  **sonuncusu** dolu. Yeni süs eklemeden sor: adı öne mi çıkarıyor, yarışıyor mu?

- **Sayfam** (kullanıcı istedi, 2026-12-10) alt menünün son sekmesi; **Ayarlar** onun
  altından açılan alt ekran, sekme değil. Yasal ve Öneri ekranlarından geri Ayarlar'a döner
  (`ustEkran`, `lib/gezinme.ts`; geri tuşu, düğme ve kaydırma aynı işlevi kullanır). Sıra:
  hesap kartı (seri, rozet), "Son 5 hafta" takvimi, "Denemelerim", Arkadaşlar / Haftalık
  sıralama, Ayarlar. Sayı kutuları ızgarası geri gelmez (kullanıcı reddetti). Bayrak
  kapalıyken hesap girişi ve arkadaş satırları yok, gerisi çalışır.
  - Takvim (`lib/calisma-takvimi.ts`): pazartesi başlayan 35 gün, ton öğrencinin kendi beş
    haftasına göre. Deneme günü ters renk ve netiyle; aynı gün ikiyse son girilen.
  - **Sayfam düzeni (kullanıcı istedi, 2026-12-18):**
    - Hesap kartının altında **rozet vitrini**: kazanılmış rozetlerden en çok 3'ü
      (`Ayarlar.sergilenenRozetler`, `lib/rozet-vitrini.ts`); arkadaş kartında da görünür
      (`kartlar/{uid}`; kullanıcı istedi, 2026-12-22).
    - Denemelerim: başlıkta "+ Ekle" zeminli küçük kutu; satır etiketi "TYT ilerleyişi"
      ("Son TYT" grafiği anlatmıyordu); çizgide **son 5 deneme** (`GIDISAT_DENEMESI`).
      "Netlerim arkadaşlarıma görünsün" anahtarı (`denemePaylas`) Denemelerim kartının
      altında, hesap açıkken; Arkadaşlar ekranında değil.
    - "Deneme ekle" Sayfam'da ve Araçlar → Denemeler'de aynı üç yollu pencere
      (`components/deneme-yolu-secici.tsx`); Denemeler'deki ayrı "Rabi'ye anlat" düğmesi yok.
      Ana turda form doğrudan açılır.
    - Sosyal bölümünde ve Arkadaşlar ekranında **arkadaşlık kodu kutusu yok**; kod yalnız
      "Arkadaş ekle"nin içinde (2026-12-16'daki "kod hep görünsün" kararı geri alındı).
    - Arkadaşlar: "Arkadaş ekle" ve kırmızı zeminli "Engellediklerim" yan yana, hep en
      üstte; liste ya da "Henüz arkadaşın yok" altlarında.
    - Haftalık sıralamada "Seri" ölçüsü yok (Soru, Süre, Oyun, Rozet).
    - Hesap ekranında Çıkış yap ve Hesabı sil yan yana iki dikdörtgen kutu; ad düğmesi
      kutulu "Adını değiştir".
  - "Denemelerim" takvimden **bağımsız**: her hafta denemeye girmeyenin son neti de görünür,
    kaç ay önce olursa olsun. "Uzun süredir deneme yok" uyarısı yazılmaz.
  - Sayılar sıralamanın özetinden (`haftalikOzetHesapla`), ayrı toplam yazılmaz. Önceki dört
    hafta yalnız bu cihazın kaydı.
  - **Arkadaş kartı** (5. tur tasarımı, 2026-12-10): üstte profil resmi ya da harf, @ad, seri/rozet ve "Birlikte
    çalış" (odayı kurar, o arkadaşı davet eder); Çıkar / Şikâyet et / Engelle "⋯" menüsünde.
    "Bu hafta" ikinizin günlerini yan yana çizer (`KarsilastirmaKarti`; arkadaş koyu, sen
    turuncu). Paylaştıysa "Denemeleri": Denemelerim'in satırları salt okunur
    (`GidisatKarti`, `paylasilandanGidisat`). Oyun rekorları arkadaşınki ve seninki yan yana.
  - **Deneme netleri paylaşımı:** yalnız son en çok 6 TYT ve 6 AYT denemesinin toplam neti ve
    tarihi; ders netleri, deneme adı, yayınevi gitmez. Arkadaşlar ekranındaki "Deneme
    netlerim" anahtarı (`Ayarlar.denemePaylas`) **varsayılan açık**: haftalık özet de
    seçeneksiz paylaşılıyor. Kapalıysa alan özete hiç yazılmaz, kartta bölüm görünmez.
    Yazım reddedilirse aynı içerik bir kez daha denenir; alan **düşürülmez** (iOS'taki geçici
    ret arkadaşın gördüğü resmi oturum boyunca yok ediyordu, 2026-12-22).
  - **Arkadaş bazında gizleme** (kullanıcı istedi, 2026-12-22): arkadaş kartının altındaki
    "Çalışmamı görsün" anahtarı (varsayılan açık). Kapalıysa o arkadaş haftalık özeti (soru,
    süre, seri, rekor, netler) okuyamaz ve sıralamasında göremez; ad, resim ve vitrin görünür.
    `arkadaslar/{ben}/liste/{o}.gizli`, okumayı Rules keser. Karşı tarafa bildirilmez.
    Soru Bankası günlük sayacı (`lib/soru-sayaci-kolu.ts`, 42 gün tutulur) bu yüzden
    bayraktan bağımsız.
  - **Profil resmi** (kullanıcı istedi, 2026-12-10): fotoğraf yükleme **yok**; Rabi'nin 12 baş
    kırpımından biri (`lib/profil-resmi.ts`, `public/profil/rabi-NN.webp`, 192 px, üretici
    `scripts/profil-resmi-uret.mjs`; zemin resme basılı, her pozda ayrı renkli degrade, kulaklar
    dairenin içinde kalacak kırpım — düz turuncu daireyi kullanıcı beğenmedi, 2026-12-18). Hesap kartındaki daireye dokununca ızgara açılır,
    dokunulan seçilir (Kaydet yok); ilk kutu varsayılana (Rabi'nin kafası / harf) döner.
    Kurulumda sorulmaz. `Ayarlar.profilResmi`, bayrak kapalıyken de yerelde çalışır.
    Arkadaşlara yalnız **kimlik** gider (haftalık özette isteğe bağlı `resim`; kural biçimi
    `^rabi-[0-9]{2}$` denetler, liste değil). Kimlik bir kez yayımlandı mı değişmez; yeni
    resim sona yeni numarayla eklenir. Bilinmeyen kimlik ya da özeti olmayan kişi harfle
    görünür. Görülen arkadaş resimleri `rabi-profil-resimleri`nde (yedeğe girmez, çıkışta
    silinir). Canlı etkinlik, dinamik ada ve Android bildirimi harf dairesinde kalır (yerel
    görsel paketleme ayrı iş).
  - Arkadaş kartında adı bilinmeyen oyun kimliği rekor satırı olarak gösterilmez (eskiden
    ham kimlik yazıyordu, "tarih").

- **Çevrimiçi hesap bayrağı açıksa** tanışma ekranında hesap seçimi görünür. Sağlayıcı
  uygunluğu Sayfam → Hesap'taki mevcut kimlik akışını takip eder. Oturum açan öğrenci
  doğrudan kullanıcı adı adımına geçer (yaş/rıza ekranı yok). Üyelik istemeyen öğrenci, kayıtların cihazda
  kalacağını söyleyen pencerede üye olmadan devam etmeyi seçince sınıf seçimine geçer. Bayrak kapalıyken mevcut tanışma ve hesapsız akış değişmez.

- **Giriş sonrası sıra** (kurulum ve Sayfam → Hesap aynı): doğrulama (yalnız e-posta
  hesabı) → **kullanıcı adı** (yoksa ilk sorulan; `kullanici-adi-adimi.tsx`) → bitti.
  **Yaş seçimi, veli bilgilendirme ve KVKK rıza ekranı yok (kullanıcı kararı, 2026-12-09).**
  Yerine giriş seçeneklerinin hemen altında tek satır soluk metin: "Devam ederek
  Kullanıcı Sözleşmesi'ni ve Gizlilik Politikası'nı kabul etmiş olursun." (`YasalKabulSatiri`,
  `cevrimici.tsx`; bağlantılar `yasalBelgeBul`). Onay kutusu ve ayrı ekran eklenmez; satır
  kurulumda ve Hesap'ta aynı bileşen, ekranda bir kez (kurulumdaki ayrı yasal bağlantı
  satırı kalktı). Başarılı her girişte kabul (sürüm + tarih) `useKimlik` içinde yerel depoya
  yazılır; yaş grubu hiçbir yerde toplanmaz/yazılmaz. Sözleşmede: 13 yaşından küçükler
  çevrimiçi özellikleri kullanamaz, 13–17 velisinin bilgisi ve onayıyla kullanır. Rabi balonunda "Ben sana <ad> diyorum. Arkadaşların seni hangi adla görsün?"
  ("bulsun" değil: ad ile arama yok, yalnız kod). Alan kayıtlı addan `adOnerisi` ile dolu
  gelir. Kurulumda "Sonra seçerim" var (ağsız kapan olmasın); Hesap'ta yeniden sorulur.
  Görsel dil (kullanıcı istedi, 2026-12-09): uzun Not paragrafı yok, bilgi bir kez, tek
  birincil eylem, çıkış/hesabı sil en altta yan yana iki kutu (2026-12-18). Spam satırı yalnız doğrulama kartında.
- **Kurulum sonu "uygulaman hazır" ekranı** (`kurulum-hazir.tsx`, kutucuklar
  `lib/kurulum-hazir.ts`). Dolan çubuk/sayaç yok (kullanıcı kaldırttı); ekran
  kendiliğinden kalkmaz, `onBitir` "Başlayalım"da. Altı kutucuk, her birinin alt
  satırı bir kurulum cevabından: Konu Anlatımı, Denemeler, Hedefim, Hatırlatma,
  YKS'ye kalan gün, günlük soru. Oyunlar ve Pomodoro kutucuğu yok (kullanıcı
  kaldırttı; kurulum cevabına bağlı değiller). Atlanan cevapta kutu boş kalmaz
  ("Sonra seçebilirsin"); izin yoksa hatırlatma saati yazılmaz; 12/mezuna sınıf
  konusu vaat edilmez. Konfeti tavşanın ortasından bir kez (Kutlama taslağının
  konfetisi, kullanıcı istedi), reduced-motion'da yok.

## Ayarlar

- Satırlar kapalı açılır, tek satır açık (`acikAyar`). Anahtarlı satırlar açılmaz;
  hatırlatma saati ayrı satır.
- **Simge kutusu bölümün renginde** (kullanıcı istedi): `Bolum` `ton`unu bağlamla
  verir, `Satir` ayrı `renk` almaz. Çalışma kırmızı, Hatırlatma sarı, Ses mor, Yasal
  mavi, Destek yeşil, Veri turkuaz; renkler `--ayar-*` (`globals.css`), her zemin ve
  `-koyu` simge çifti ≥ 4.5:1. Yeni bölüm: kendi `--ayar-<bölüm>` çifti + `SatirRengi`
  üyesi. Ders aileleri (`yzm`, `isl`…) kullanılmaz (koyuları kırmızı/sarıda 4.5 altı).
  Yalnız simge dairesi boyanır, bölüm kartı beyaz (`bg-card`) — kartı boyayan sürüm
  kullanıcı isteğiyle geri alındı.
- Hatırlatma bölümünde iki bağımsız anahtar: "Günlük hatırlatma" (izin yoksa
  açılmaz) ve "Görev hatırlatmaları (5 dk önce)" (varsayılan açık; izin reddedilse de
  açık kalır, bildirim izin gelene kadar kurulmaz). Kullanıcı başka ayar istemedi.
- Günlük hatırlatma (`lib/hatirlatma.ts`) ve Pomodoro bitişi
  (`lib/pomodoro-bildirim-metni.ts`) cümlelerini kullanıcı tek tek seçti (2026-12-16);
  emojisiz, yeni cümle eklemeden önce sor. Güne, saate ya da kayda dair bir şey
  söyleyen cümle koşul taşır ("Dün çalıştın" yalnız dün soru girildiyse).
- Şablon düzenleme ayarlarda yok. `lib/sablonlar.ts` duruyor (yeni denemede seçiliyor,
  yedeğe giriyor); `ayarlar.varsayilanSablonId` okunuyor ama ayarlardan değişmiyor.
- **Yedek geri yükleme:** dosya `lib/yedek-sema.ts` ile alan alan tipine göre
  doğrulanır; bozuk kayıt atılır, sayısı kullanıcıya söylenir, tipte olan hiçbir alan
  düşürülmez (eski yedekler açılmalı). Boyut sınırı var. Yüklemeden önce mevcut veri
  `lib/geri-yukleme-kopyasi.ts` ile kopyalanır; açılış çökerse hata sınırı
  (`components/hata-siniri.tsx`) "son yedek yüklemesini geri al" sunar. Yedekte eksik ya da
  `null` gelen isteğe bağlı bölüm (konu ilerlemesi, kaynaklar, soru bankası) "yok"
  sayılır; çözücü boş kayıt döndürüp mevcut verinin üstüne yazdırmamalı.
