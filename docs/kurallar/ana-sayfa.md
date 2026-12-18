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
- **Bugün hiç soru yoksa** "Bugünkü soru hedefin" kartında kesrin altına kısa bir
  cümle (`lib/bos-gun.ts`, kullanıcı istedi 2026-12-18): sekiz cümle günden güne döner,
  gün içinde sabit. Soru girilince kaybolur, yerini ders satırları alır.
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
- **Rabi'ye anlat çubuğu** (`components/anlat-cubugu.tsx`) "Bugünkü soru hedefin" kartının
  **içinde**, halkanın altında; ayrı kart ve "Bugün ne çözdün?" başlığı yok (kullanıcı
  istedi, 2026-12-17). Çubuk Soru Takibi'ndeki sohbeti `soru`
  kipinde açar, mikrofon `hemenDinle` ile dinleyerek; kayıt `guneSoruEkle` (`lib/soru-girisi.ts`)
  ile bugüne eklenir. Tavşanın yalnız **başı ve omzu** görünür, çubuğun arkasından bakar.
  Altı poz ve örnek cümlesi (`lib/anlat-pozu.ts`) ana sayfa her açıldığında ve uygulamaya
  dönünce **sırayla** değişir (kullanıcı istedi; `gununPozu` kuralının istisnası).
  Tanıtım turunda açılmaz. Sohbet katmanı `space-y` kabının dışında durur (üst boşluk alıyordu).
- **Haftanın günleri ve soru hedefi kartındaki teşvik cümlesi yok** (kullanıcı kaldırttı, 2026-12-17); geri getirmeden sor.
- **Bugünkü görevlerin kartı** (`components/ana-gorevler.tsx`), soru hedefi ile Araçlar/Oyunlar
  arasında: en çok dört görev (`oneCikanGorevler`: bitmemişler önce). Sıradaki görev solda büyük,
  ötekiler sağda küçük kutucuk; hepsi **dolu renkte** ve beyaz yazılı (`--gorev-<renk>-dolgu`),
  biten soluyor (kullanıcı seçti, 2026-12-17). Kutucuğa basınca görev biter, simgenin yerine tik
  gelir ve görev kısa süre yerinde kalır. "+" Yapılacaklar'ın formunu (`EklemeSayfasi`) açar.
- **Soru hedefi kartında** en çok çözülen iki ders (`dersToplamlari`) ve fazlası
  için "+N ders daha" yazar; o gün kayıt yoksa ikisi de yok. "45 kaldı"
  yazısı ve çubuktaki ses dalgası yok (kullanıcı kaldırttı).
- **Telefonda ana sayfa kaydırmadan sığar** (kullanıcı istedi, 2026-12-17). Bu yüzden
  **Araçlar ve Oyunlar telefonda yok**, yalnız tablette; ikisi de alt menüde. Geri getirme,
  yeni kart eklerken önce ölç: iPhone 14–16 (üst 47–59, alt 34 piksel güvenli alanla), 360×780,
  iPhone SE. Kısa telefonda `kisa:` varyantı (üç görev).
- **Görevlerin altı boş kalır** (kullanıcı istedi, 2026-12-18): orada önce dört araç kısayolu,
  sonra son deneme neti, sonra çevrilen bilgi kartı vardı; üçünü de kullanıcı beğenmedi.
  Sorulmadan yeni bir şey konmaz.
- **Üç kart çerçeveyle ayrılır** (telefon; kullanıcı "Kenar çizgisi"ni seçti, 2026-12-18): geri
  sayım, soru hedefi ve görevler `ana-kart` (`globals.css`): ince `--kenar-ana-kart` çerçeve,
  `--shadow-ana-kart` gölge, aralar 14 px (kısa telefonda 8). Yalnız gölgeyle üçü tek kutu
  gibi okunuyordu. Koyu zemin, bölüm başlıkları ve renkli şerit denendi, seçilmedi.
- **Görev kartı boşken de aynı boyda** (kullanıcı istedi); boşluk doldurmak için de uzatma.
- **Araçlar ve Oyunlar** (tablet): dörder kutucuk, en son kullanılan başta
  (`lib/son-kullanilan.ts`). Sabitleme/"Düzenle" ve "Tümü" yazısı yok. Oyun kutucukları
  **dersi** gösterir (ders rengi), dokunuş `onOyunlaraGit(ders)` → `acilacakDers`,
  `oyunlar.tsx`te bir kez tüketilir. Ders geçmişi oyunlardan türetilir (`oyunlarinDersleri`).
- **Araçlar/Oyunlar oku** (tablet) kutucuklardan kısa bir dikey çizgiyle ayrılır, çizgi kutunun
  üstüne ve altına değmez. Okun arkasında daire ya da griye solan zemin yok (kullanıcı kaldırttı).
- **"Kaldığın konu" satırı yok** (denendi, kullanıcı kaldırttı, 2026-12-17).
- **Tablet düzeni** (yalnız `tablet:` / `yatay:`; telefonda Araçlar/Oyunlar gizli): üstte enine "Bugün" kahraman kartı
  (`ana-kahraman`: selam; altında yan yana `GeriSayim kahraman` + hedef ve günlük hedef
  halkası + soru girme çubuğu), altında Araçlar ve Oyunlar — yatayda yan yana, dikeyde alt alta;
  her birinde dört kutucuk tek satır, telefondaki kutucuğun aynısı. İçerik
  `SayfaGecisi`nin 60rem sınırında ortalı; ekran boyunu doldurmaz.
  **Boylar telefona yakın kalır** (başlık 25 px, geri sayım 46 px, halka yatayda `zoom` 1,2):
  bir süre ızgara ekran boyunu dolduruyor, kartlar uzuyor, yazılar 30–72 px'e, halka
  1,9 kata büyüyordu ve `body` zoom'u (1,2) üstüne biniyordu; kullanıcı "her şey
  kafam kadar" dedi (2026-10-29). Geniş ekran büyük yazıyla değil sütunla doldurulur.
  Kahramanın içindeki kartların gölgesi `globals.css`te katmansız kuralla kalkar.
  Bugünkü görev listesi ana sayfada yok, tablette de
  eklenmedi (yeni özellik sayılır, sorulmadan eklenmez).
