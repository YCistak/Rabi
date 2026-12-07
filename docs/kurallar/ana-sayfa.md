# Ana sayfa

Rabi proje kurallarının bir parçası — dizin ve genel kurallar: [AGENTS.md](../../AGENTS.md).

- **YKS geri sayımı** öğrencinin sınavına: `geriSayim(bugun, sinif)`, `sinavYili`
  (`lib/sinav-tarihi.ts`); sınıf eylülde `ilerlemisSinif` ile ilerler, burada ikinci
  kez ilerletilmez. Çubuk geçen son sınavdan başlar.
- **Günün hâli** selamlamanın altında **tek cümle** (`lib/gunun-hali.ts`,
  `gunun-hali.test.ts`); kart yok (kullanıcı kaldırttı), dokunulmaz. Kurallar sıralı,
  ilk tutan kazanır:

  | Sıra | Kural | Koşul |
  | --- | --- | --- |
  | 1 | Sınava yakın | kalan gün ≤ 7 her gün; 8–30 gün aşırı |
  | 2 | Seri kırılıyor | dün hedef tuttu, bugün 0 |
  | 3 | Seri sürüyor | bugün ve dün hedef tuttu |
  | 4 | Banka bekliyor | çözülmemiş yanlış var, bugün çalışılmış |
  | 5 | Tek derse yığılma | ≥ 20 soru ve %80'i tek dersten |
  | 6 | İhmal edilen ders | son 30 günde çalışılmış, 7+ gündür yok |
  | 7 | Deneme zamanı | son deneme 10+ gün önce (ya da hiç yok, 7+ günlük geçmiş var) |
  | 8 | Temel | hiç kayıt yok / başladın / hedef tuttu |

  4–7 aynı anda tutarsa günden güne dönüşümlü. Cümle günün tarihinden türeyen sayıyla
  seçilir (gün içinde sabit). Ders adına ek getirilmez. Günlük hedef sıfırsa cümle
  yok; sınav günü dinlenme cümlesi; kayıt yoksa "henüz soru kaydın yok".
- **Başlıktaki tavşan günü gösterir** (kullanıcı istedi). Karar `lib/ana-maskot.ts`
  (saf, testli; saat ana sayfadan gelir). Sıralı, ilk tutan kazanır:

  | Sıra | Koşul | Poz |
  | --- | --- | --- |
  | 1 | Pomodoro çalışma turu işliyor | `laptoplu` |
  | 2 | Pomodoro molası işliyor | `kahveli` |
  | 3 | Devamsızlık hakkı aşıldı | `uzgun` |
  | 4 | Sınav günü | `bagdas` |
  | 5 | Aylık özet açılmayı bekliyor | `megafonlu` |
  | 6 | Bugünün tarihli deneme var | `damgali` |
  | 7 | Bugün bir konu anlatımı bitti | `tahtali` |
  | 8 | Günlük hedef tuttu | `kahkaha` / `elleri-belde` / `kucak-acan` / `laptoplu` (günden güne) |
  | 9 | Bugünün görevleri var ve hepsi işaretli | `cantali` |
  | 10 | Bugün kayıt var, öncesinde 3+ boş gün | `selamlayan` |
  | 11 | Bugün başlandı, hedefte değil | `yazan` / `okuyan` (günden güne) |
  | 12 | Kayıt yok, gece (22:00–04:59) | `gerinen` |
  | 13 | Kayıt yok, sabah (05:00–10:59) | `gerinen`, hafta sonu `bitkili` |
  | 14 | Kayıt yok, seri kırılmak üzere | `elleri-belde` |
  | 15 | Kayıt yok, bankada 10+ çözülmemiş yanlış | `buyutecli` |
  | 16 | Kayıt yok, sınava ≤ 30 gün | `saatli` |
  | 17 | Kayıt yok, akşam (18:00–21:59) | `dusunen` |
  | 18 | Kayıt yok | `gerinen` |

  5–7, 9–10, 13'ün hafta sonu kolu ve 15–17 kullanıcının seçimi (2026-10); akşam
  `dusunen` (kaynaktaki "esneyen" esnemiyor). Sabah uyumaz, gerinir: sabah uyuyan
  tavşan "bir şey yapmadın" gibi okunur. Seri kuralı ve hesabı `gunun-hali.ts`ten
  (`hedefSerisi`); günlük hedef sıfırken "tuttu" yok. Duraklatılmış Pomodoro işleyen
  sayılmaz. **Yerde uyuyan tavşan (`uyuyan`) başlıkta hiçbir durumda yok**
  (kullanıcı kaldırttı, 2026-10); kayıtsız gün `gerinen`. Hedef kutlamasında dans eden
  ve alkışlayan yok (kullanıcı kaldırttı, 2026-10).
- **Tavşan ile cümle tek karardan çıkar** (`lib/ana-baslik.ts`, kullanıcı: "hiçbir
  uyumsuzluk olmamalı"): önce tavşan (`anaMaskot`, `kural` alanı), cümle o kuraldan;
  `gununHali` önerileri yalnız tavşan çalışırken (`calisma`). Yeni kural
  `MaskotKurali` ve `kuralCumlesi`ne **birlikte** eklenir; `ana-baslik.test.ts` bütün
  kombinasyonları dolaşır ve her kuralın en az bir kez tutmasını ister.
- Başlık tavşanı **tam boy, kırpılmaz** (kullanıcı istedi; kırpım geri getirilmez):
  84 px (tam boy 70 altında leke), yazı sütunu yanında `items-center`. Poz değişince
  `key` ile yeniden kurulur, `ana-maskot-gecis` ile solarak gelir (reduced-motion'da
  yok). **Sabit 64 px yuva** (kullanıcı seçti, 2026-10): tavşan yuvanın ortasında
  (`-mx-2.5`), yazı her pozda aynı yerden başlar. Yuvayı pozun genişliğine
  uydurma: boşluk eşitlenir ama poz değişince yazı kayar (denendi, geri alındı).
  Etiket duruma özel (`Rabi.etiket`: "geriniyor, bugün henüz kayıt yok",
  "Pomodoro turunda çalışıyor"); `durum` ayrı, ruh hâlini taşır.
- **Çalışma Panosu** yalnızca önceki Araçlar/Oyunlar bölümünün yerini alır. Araçlar
  ve Oyunlar alt menüde kalır. Başlık, tavşan, geri sayım, hedef, uyarı ve aylık
  özet değişmez. Yeni renk, gölge veya yazı ailesi açılmaz.
- **Bugünün Planı** en fazla üç bugünkü görevi Yapılacaklar sırasıyla gösterir;
  işaret aynı kaydı günceller, ayrı görev listesi tutmaz. Öneri bitmemiş görev
  yokken çıkar. **Son Deneme** aynı şablonun son dört kaydını karşılaştırır;
  ilk kayıtta fark göstermez. **Öne Çıkanlar** yalnızca gerçek veriyle görünür;
  planın gösterdiği yanlış soru önerisini tekrar etmez. Yarım kaynak seçimi
  gün içinde sabittir, sonraki yerel günde döner.
- **Tablet düzeni** (yalnız `tablet:` / `yatay:`; telefonda DOM aynı, piksel farkı
  yok — iki sarmalayıcı da `space-y-3.5` taşıyor): üstte enine "Bugün" kahraman kartı
  (`ana-kahraman`: selam; altında yan yana `GeriSayim kahraman` + hedef ve günlük hedef
  halkası + hafta), altında plan ve deneme — yatayda yan yana, dikeyde alt alta;
  öne çıkanlar iki sütunu kapsar. İçerik
  `SayfaGecisi`nin 60rem sınırında ortalı; ekran boyunu doldurmaz.
  **Boylar telefona yakın kalır** (başlık 25 px, geri sayım 46 px, halka `zoom` 1,2):
  bir süre ızgara ekran boyunu dolduruyor, kartlar uzuyor, yazılar 30–72 px'e, halka
  1,9 kata büyüyordu ve `body` zoom'u (1,2) üstüne biniyordu; kullanıcı "her şey
  kafam kadar" dedi (2026-10-29). Geniş ekran büyük yazıyla değil sütunla doldurulur.
  Kahramanın içindeki kartların gölgesi `globals.css`te katmansız kuralla kalkar.
