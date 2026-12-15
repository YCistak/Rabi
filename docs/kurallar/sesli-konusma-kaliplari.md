# Sesli konuşma kalıpları kataloğu

Bu katalog, Soru Takibi'nde öğrencinin günlük çözümünü ve deneme sonucunu
anlatırken kullandığı dili tanımlar. Çözücü bu yuvaları birleştirir; tek bir
cümleyi ezberlemez. Yeni bir gerçek konuşma örneği geldiğinde önce buradaki
yuvası ve sırası belirlenir, sonra `lib/sesli-kalip.test.ts` üretecine, en son
çözücüye eklenir.

## Kip sınırı

Günlük soru yuvaları yalnız Soru Takibi'ndeki `soru` kipinde kaydedilir. Bu
kipte deneme/TYT/AYT/YDT çerçevesi ve çerçevenin devamındaki ders sonuçları
tamamen yok sayılır; öğrenci Denemeler'deki sohbete yönlendirilir. Denemeler'in
`deneme` kipinde öğrenci türü baştan seçer; ders doğru/yanlış yuvaları seçilen
sabit şablona yazılır ve metindeki başka tür adı şablonu değiştirmez. Günlük
`N soru çözdüm` ve `N tane ders çözdüm` yuvaları bu kipte yok sayılır; öğrenci
Soru Takibi'ne yönlendirilir.

Soru kipinde sınav adının ardından gelen toplam net deneme sonucudur; ek ayrı yazılıp
araya `toplam/genel` girse de, küsurat yazıyla söylense de (`tete de toplam yetmiş sekiz
buçuk net`, `tyt de genel 80 virgül 25 net`) Denemeler'e yönlendirilir (14. tur).

Sınav adından sonraki `prova` (`tyt provasına girdik`, `ayt provasında`) ve iyelikli
`denemesinin` / `denememin` / `denememizin` (`ayt sayısal denemesinin sonuçları`) de deneme
sözüdür; soru kipinde Denemeler'e yönlendirilir (15. tur).

Sınav adı ile toplam net arasındaki alan adı iki sözcük olabilir: `özdebir ayt eşit ağırlıkta toplam
elli sekiz buçuk net yaptım` da Denemeler'e yönlendirilir (20. tur; önce yalnız tek sözcüklü
`sayısalda`/`sözelde` tanınıyor, yayın adı yüzünden mesaj soruluyordu).

Deneme kipindeki günlük `N DERS yaptım` kalıbı olumlu yüklem ister: `yapmadım`, `çözmedim`,
`yapamadım` günlük çalışma değildir (20. tur). Kesmeli ek de ektir: `grammar'dan 30 soru çözdüm`,
`matematik'ten 50 soru çözdüm` günlüktür, Soru Takibi'ne yönlendirilir; önce parça sorulup
yönlendirmenin yanında "anlayamadım" da deniyordu.

Sınav adı ile ilk ders sonucu arasına `sonucum`, `netlerim`, `karnem` girebilir (`3D tyt
sonucum türkçe 33d 5y …`); bu da deneme sonucudur, soru kipinde Denemeler'e yönlendirilir (17. tur).

## Yuvalar

### DERS

Kanonik hedef her zaman `CALISMA_DERSLERI`dir: Türkçe, Matematik, Fizik,
Kimya, Biyoloji, Tarih, Coğrafya, Yabancı Dil, Felsefe ve Din Kültürü.
Kullanılan adlar sırasıyla şunları da kapsar:

| Hedef | Konuşulan kökler |
| --- | --- |
| Türkçe | türkçe, türk, tr, edebiyat, edb, edeb, türk dili ve edebiyatı, tde, paragraf, dil bilgisi |
| Matematik | matematik, mat, geometri, geo, problem |
| Fizik | fizik, fiz, fzk |
| Kimya | kimya, kim, kmy |
| Biyoloji | biyoloji, biyo, bio, biy, byl |
| Tarih | tarih, tar, trh, inkılap |
| Coğrafya | coğrafya, coğ, cog |
| Yabancı Dil | yabancı dil, ingilizce, ing, ydt, yds |
| Felsefe | felsefe, fel, fels, sosyoloji, psikoloji, mantık |
| Din Kültürü | din, din kültürü, dkab |

Kökler yalın veya şu çekimlerle gelebilir: belirtme (`matematiği`,
`türkçeyi`), yönelme (`matematiğe`, `kimyaya`), bulunma (`matematikte`,
`türkçede`), ayrılma (`matematikten`, `fizikten`), birliktelik
(`fizikle`, `kimyayla`) ve iyelik (`matematiğim`, `türkçem`). Ünsüz
yumuşaması kökle birlikte tanınır. `matematik dersi`, `matematik dersinden`,
`matematik sorusu`, `matematik sorularının` ve bunların çoğulları da aynı köke bağlanır. Kısa adların
ekli biçimleri ancak yerleşik ve ayırt ediciyse kullanılır (`geodan`,
`coğdan`); belirsiz grup adları `fen` ve `sosyal` ders diye uydurulmaz.
Çok sözcüklü adlarda ek son sözcüktedir (`fen bilimlerinden`, `temel
matematikten`) ve çözücü aynı yerden başlayan en uzun adı önce seçer.

İki harfli `tr` yalnız ardından sayı ya da `dersi/testi/soru` gelirken
Türkçedir (`tr 35d 5y`, `tr dersi`); başka yerde hece olabilir. `sos` yalnız
grup adıdır (Sosyal). Kısaltma + ek gerçek bir sözcük oluşturuyorsa (`kimden`,
`kime`, `tarla`) ders sayılmaz; kesmeli biçim (`kim'den`) sayılır.

Uzun köklerde ek yığınları da tanınır: iyelik + hâl (`türkçemde`,
`matematiğimde`, `tarihinden`, `kimyasında`) ve `-ki` (`matematikteki`).
Çoğul (`problemler`, `problemlerden`, `paragraflar`) yalnız günlük soru
anlatımında ders adıdır; deneme anlatımında çoğul ad yorumdur (`paragraflarda
zorlandım`, `problemler kötüydü`) ve sonucu bölmez. Ünlü + k ile biten kökün
yumuşaması (`genetiği`, `olasılığı`) kendiliğinden üretilir.

**Yanlış duyma / yazım bozulmaları** (`biyolojik`, `geometrik`, `matamatik`,
`cografiya`, `edebiat`, `inglizce`, son ünlüsü düşmüş `felsef`) ad tablosunda
ilgili derse bağlıdır ama tanıyıcıya ipucu olarak verilmez. Gerçek ve başka
anlamlı sözcükler (`fiziksel`, `kimyasal` tek başına) bu listeye girmez. Bozuk
yazım doğru adın ekli biçimiyle aynı yere oturursa (`felsefe` = `felsef` + `e`)
iki ad aynı dersi gösterdiği için belirsizlik sayılmaz: çakışma adın yazımına
değil gösterdiği derse bakar.

**İngilizce ders adları** (yazarak anlatan öğrenci: `today 50 math 10 physics`):
`math`/`maths`/`mathematics`/`geometry`, `physics`, `chemistry`, `biology`,
`history`, `geography`, `turkish`, `philosophy`, `english` ilgili derse bağlıdır;
Türkçe tanıyıcıyı bu yazımlara çekmesin diye ipucu olarak verilmez.

**Sesli harfi düşmüş adlar (yazışma):** `trkce`, `mtmtk`, `tarh`, `felsfe`,
`cgrf`, `cgrf1` önişlemede ders adına açılır. Söz, en az beş harfli tek sözcüklü
bir adın yalnız sesli harfleri atılmış hâli olmalı (harfleri sırasıyla adın
içinde; ünsüz iskeleti aynı ya da en az dört ünsüzle adın iskeletinin başı).
İki derse/gruba açılan iskelet eşlenmez; ünsüzü farklı gerçek sözcük (`terk`,
`çağır`, `tarak`) ve iki ünsüzlü iskelet (`sor`) ad olmaz. `sru` → `soru`.

**İngilizce adlar (yazışma):** `math`, `maths`, `mathematics`, `geometry`,
`physics`, `chemistry`, `biology`, `history`, `geography`, `philosophy`,
`turkish`, `english` ilgili derse bağlıdır; tanıyıcıya ipucu verilmez.

**Konu adları (yalnız Soru Takibi):** herkesin aynı derse bağladığı konu adı
ders yerine söylenebilir: `limitten 20 soru`, `hücreden 20 soru`, `mol
konusundan 30 soru`, `kuvvet ve hareket 25 soru`, `osmanlı tarihinden 20 soru`,
`iklim 20 soru`. Liste `lib/sesli-adlar.ts` → `KONU_ADLARI`. İki derse
açılabilen (atom, denklem, basınç, enerji, vektör) ya da gündelik anlamı baskın
(dalga, hareket, gaz, baz, kelime) adlar girmez. İki derse açılanlardan `atom`, `basınç`,
`denklem`, `vektör` (`BELIRSIZ_KONU_ADLARI`) hiçbir derse yazılmaz ama sınırdır: `paragraf 30
soru 2 yanlış bir de basınç 15 soru` → Türkçe 30/28/2, yalnız `basınç 15 soru` sorulur (14. tur;
önce 15 soru paragrafa kayıp ikisi birden soruluyordu). `enerji` sınır da değildir (`enerjim yok`). Aynı derse giden iki konu
toplanır (`limit 20 türev 15 soru` → Matematik 35). Denemede konu adı ders
sonucu değildir; sınır ya da anlaşılmayan parça da üretmez.

AYT konuları da aynı listededir (20. tur): `diziler` (tekili `dizi` gündelik), `katı cisimler`,
`kimyasal denge`, `elektroliz`, `hidrokarbonlar`, `çembersel hareket`, `basit harmonik hareket`,
`atışlar`, `elektromanyetik indüksiyon`, `alternatif akım`, `fotoelektrik olay`, `hücresel solunum`,
`endokrin sistem`, `duyu organları`, `bağışıklık sistemi`, `milli mücadele`, `türkiye ekonomisi`,
`şehirlerin fonksiyonları`, `doğal afetler`; İngilizce yazılan dil bilgisi konuları (`phrasal verbs`,
`relative clauses`, `tenses`, `modals`, `cloze test`) Yabancı Dil'dir. Türkçe `gramer` iki dile de
açıldığı için girmez. `dalga`, `hareket` yalın gündeliktir; nitelenmiş biçimleri tek anlamlıdır.
Belirsizler (`denge`, `hız`, `radyoaktivite`, `enerji`) hiçbir derse yazılmaz, sorulur.

**Nitelikli ders adları** (20. tur) tek addır: `modern fizik`, `bitki biyolojisi`, `divan edebiyatı`,
`cumhuriyet dönemi edebiyatı`, `fiziki/beşeri coğrafya`, `bilgi/ahlak/din felsefesi`. Niteleyici ayrı
okununca ad ile önündeki sonuç arasına girip "sonuç önce, ders sonda" düzenini bozuyordu: `18 doğru 2
yanlış modern fizik, 22 doğru 3 yanlış organik kimya, 19 doğru 1 yanlış sinir sistemi` → Fizik 20/18/2,
Kimya 25/22/3, Biyoloji 20/19/1 (önce Kimya'ya 19/1 yazılıyordu: sessiz yanlış veri). `fiziki coğrafya`
Fizik'in dikte bozulması `fiziki` ile, `din felsefesi` Din Kültürü ile çakışıp soruluyordu; ikisi de konusunun dersidir.
Ders adı ile aynı dersin konusu arada yalnız kaynak sözüyle (`kitabından`, `fasikülünden`, `soru
bankasından`) ardışıksa tek anılıştır: `… 14 soru 1 yanlış bir de kimya kitabından çözeltiler 22 soru 2
yanlış` içinde öndeki sahipsiz `14 soru 1 yanlış` Kimya'ya eklenmez, sorulur (20. tur; önce sayısız
`kimya` öndeki sonucu alıp `çözeltiler 22`yle toplanıyor, Kimya 36 yazılıyordu: sessiz yanlış veri).

**Numaralı AYT dersleri:** `tarih 1`, `tarih bir`, `tarih1`, `tarih-1`,
`birinci tarih`, `tarih ikide`, `coğrafya ikiden`, `ikinci coğrafya`, `coğ 2`
→ `tarih1`/`tarih2`/`cografya1`/`cografya2`. Ad tablosundaki bozuk biçimler de numara
alır (`cografiya bir 5 doğru` → `cografya1`). Numaranın ardından sonuç etiketi
gelirse (`tarih 1 yanlış`, `tarih 1 de 3 ye`) ya da ardında hiç sayı yoksa
numara sonuç sayısıdır, ad değil. Sözel'de yalın `tarih`/`coğrafya` iki teste
gidebildiği için belirsizdir (anlaşılmayan); EA'da tek teste gider. TYT gibi
numarasız şablonda numaralı ad ders adı olmaz (`tarih 1 3` = 1 doğru 3 yanlış).
Ardından olumsuz yüklem gelen numara da addır (20. tur): `tarih 1 coğrafya 1 yapmadım` iki testi
anlatır, veri ve soru yoktur (önce `1` sonuç sayısı sanılıp `coğrafya 1` soruluyor, `1 coğrafya …
yap-` de günlük `N DERS yaptım` sanılıp Soru Takibi'ne yönlendiriliyordu).

### SAYI

Sayı rakamla veya yazıyla gelir: `50`, `elli`, `yüz yirmi`, `iki yüz`.
Sonuç sayısında `20'si`, `20'sini`, `20'sinde`, `20 tanesi`, `20 tanesini`
gibi iyelik biçimleri tanınır. Tamlayan hâlli yazılı sayı toplamı söyler: `kırkın otuz
beşi doğru` = 40'ın 35'i (`otuzun`, `yirminin`, `kırkının`…; `onun` zamir, `altının` altın
olabildiği için girmez — 16. tur). Yaklaşık belirteçler (`yaklaşık`, `civarı`,
`kadar`, `falan`, `küsur`, `gibi`) sayının dersle eşleşmesini bozmaz; Rabi
yaklaşık söylenen sayıyı öğrencinin verdiği tam sayı olarak yazar. Rakamla ya da
onluk/yüz/bin yazımıyla başlayan bir sayının hemen önündeki `bir` (`akşam bir 20
daha`, `bir yirmi soru`) belirsiz belirteçtir, `1` sayısına çevrilmez (yalnız
ardışık aralık `bir iki tane` korunur).
Sayı ya da ders adından sonra gelmeyen yalın `bir`, ardından sonuç etiketi, adet/süre
birimi (`soru`, `tane`, `test`, `net`, `saat`, `düzine`…) ya da sayı gelmiyorsa
tanımlıktır: `tam bir maratondu`, `bir türkçeden 40 soru` 1 değildir (1 sayılınca
sonraki derse kayıp bütün sayıları kaydırıyordu). `kimya bir`, `tarih bir dokuz doğru`,
`bir yanlış`, `bir düzine` sayıdır.

### SONUÇ

Sonuç etiketi `doğru`, `yanlış` veya `boş`tur. `20 doğru`, `20'si doğru`,
`20 doğrum`, `20 yanlışım var`, `3 boş bıraktım`, `boş kaldı` ve `10 tanesi
ise boş` aynı üç etikete açılır. `hepsi doğru`, `hepsini doğru yaptım`,
`tamamı doğru` ve `full` toplamı doğruya eşitler. `hiç yanlışım yok`,
`yanlışım yok`, `yanlışım da yok`, `yanlış ve boş yok` yanlış sayısını sıfır yapar. Sonuçların sırası önemli değildir.

Geçmiş zamanlı `doğruydu`, `yanlıştı`, `boştu` da aynı sonuç etiketidir. Bir
ders adı ikinci kez yalnız `DERS sorularının` biçiminde geldiyse yeni soru
kaydı değildir; önceki dersin sonuçlarına bağlanır.

`geri kalanı/kalanı doğru-yanlış-boş` yalnız toplam ve öteki sonuçlar
tek anlamlıysa kalan sayıyı ifade eder; aksi durumda parça anlaşılmayana
gider. `boşum yok` boş sayısının sıfır olduğunu söyler ama tek başına doğru
veya yanlış uydurmaz.

Soru Takibi'nde ayrıca:

- Etiket sayıdan önce gelebilir: `yanlışım 3`, `doğrum 12`, `yanlış sayım 5`.
  Yalnız iyelikli ya da `sayım/sayısı`lı etiket önden okunur; çıplak `doğru 5`
  önceki sayının etiketidir. `doğrum 5 yanlışım var`daki 5 yanlıştır,
  `yanlışım 3 doğrum 20`de ikisi de önden etiketlidir.
- `bir tane bile yanlışım yok`, `hiç yanlış yapmadım` yanlış sıfırdır; öndeki
  `bir tane` soru adedi değildir. `hepsi doğru değil` sonuç değildir.
- Oran: `yarısı yanlış`, `üçte biri yanlış`, `dörtte biri yanlış`, `çeyreği`, `%80 doğru`,
  rakamla `5te 1i yanlış` (payda tek basamaklı, pay iyelikli; `40'ta 35'i doğru` oran değil adettir),
  `yüzde 90'ı doğru` toplamdan tam bölünüyorsa hesaplanır (`30` → `10`). Sonuç tam
  sayı değilse (25'in yarısı, 30'un %25'i) toplam kaydedilir, sonuç
  `anlasilmayan`a gider; `%25'i yanlış` asla 25 yanlış okunmaz, `üçte biri`ndeki
  `biri` 1 sayılmaz.
- Belirsiz miktar (`çoğu`, `baya`, `epey`, `birkaç tane`, `birkaçı`, `biraz`, `birazı`, `çok`,
  `neredeyse hepsi`, `yarısından fazlası`): sayı uydurulmaz; toplam kaydedilir,
  parça `anlasilmayan`a gider. `neredeyse hepsi doğru` hepsi doğru değildir.
  Sonuç sözünün ardındaki `çok/baya/epey` yalnız sonucun sayısı söylenmemişse miktardır
  (`yanlışım çok`); önünde sonucun kendi sayısı (`12`, `dördü`, `3 tane`) ya da `hepsi`
  varsa sonraki yorumun zarfıdır (`dördü yanlış çok yoruldum`, `hepsi doğru çok rahatladım`,
  `biri yanlış baya iyi hissediyorum`) — 13. tur; önce son ders sorulup düşüyordu.
  Toplam yerine belirsiz miktar (`bir sürü`, `bir deste`, `bi ton`) söylenip
  yanlış/doğru verildiyse (`bir sürü biyoloji 5 yanlış`) toplam d+y uydurulmaz,
  tamamı `anlasilmayan`a gider.
- Yeni sonuç fiilleri: `hata yaptım` / `hatam var` yanlıştır, `atladım` boştur;
  `yapamadım` / `bilemedim` / `kaçırdım` boş mu yanlış mı belirsiz olduğundan
  toplam kaydedilir ve parça sorulur. `1 tane hariç hepsini doğru yaptım`
  kalanı doğru yapar, hariç olan için yanlış uydurmaz.
- Aralık sonucu (`35 36 doğru`, `8 10 arası yanlış`) kesin sonuç değildir;
  toplam kaydedilir, sonuç sorulur (`30 32 doğru` gibi yuvarlak onluk + aynı
  onluktan yeniden başlama hariç).

### ÇÖZDÜM ve bağlaçlar

Çalışma eylemleri `çözdüm`, `yaptım`, `baktım`, `bitirdim`, `çözdük`,
`hallettim`/`halletim`, `soru çözdüm` ve `test çözdüm`dür. Test adedi soru
adedi değildir: `2 test çözdüm` sayı kaydı oluşturmaz ve ham parça
`anlasilmayan`a gider; çünkü soru sayısı bilinmez. Süre de aynı biçimde
işlenir: `2 saat` veya `30 dakika` soru sayısı değildir ve başka soru adedi
yoksa ham parça kullanıcıya sorulmak üzere `anlasilmayan`a gider. Buna karşılık
`N net` maskelenir ve ders adına sayı kaydı ya da anlaşılmayan parça eklemez.
`ve`, `ile`, `bir de`,
`ayrıca`, `sonra`, `ondan sonra`, `artı`, `ise`, `de/da`, `ama`, `fakat`,
`yani`, `şey`, `işte`, `ee` bağlamı bağlar veya ayırır. `bugün`, `sabah` ve
`akşam` dolgu/zaman bilgisidir; `dün` de kayıt gününü değiştirmez, anlatım
her zaman açık olan bugünün kaydına gider.

## Sıra kalıpları

| Sıra | Örnek | Beklenen |
| --- | --- | --- |
| `SAYI DERS (sorusu) ÇÖZDÜM` | `50 matematik sorusu çözdüm` | Matematik 50 |
| `DERS-den SAYI soru ÇÖZDÜM` | `matematikten elli soru yaptım` | Matematik 50 |
| `DERS SAYI` | `fizik 30` | Fizik 30 |
| toplam + üç sonuç | `50 matematik sorusu çözdüm 20'si doğru 20'si yanlış 10 tanesi ise boş` | Matematik 50, 20 doğru, 20 yanlış |
| toplamsız sonuç | `matematik 30 doğru 5 yanlış 2 boş` | Matematik 37, 30 doğru, 5 yanlış |
| toplam + yanlış | `30 soru çözdüm matematikten 5'ini yanlış yaptım` | Matematik 30, 25 doğru, 5 yanlış |
| toplam + tam doğru | `kimyadan 25 soru çözdüm hepsi doğru` | Kimya 25, 25 doğru |
| iyelikli sonuç | `matematikte 30 doğrum 5 yanlışım var` | Matematik 35, 30 doğru, 5 yanlış |
| ders içinde sonuç | `tarihte 15 doğru 3 yanlış` | Tarih 18, 15 doğru, 3 yanlış |
| karışık sonuç sırası | `biyoloji 5 yanlış 30 doğru 2 boş` | Biyoloji 37, 30 doğru, 5 yanlış |
| çok ders | `mat 20, sonra fizik 15, kimya 10 çözdüm` | Matematik 20; Fizik 15; Kimya 10 |
| tek sonuçlu zincir | `matematikte 30 doğru 5 yanlış fizikte 10 doğru` | Matematik 35/30/5; Fizik 10/10/0 |
| toplamsız tek yanlış | `matematikte 3 yanlışım var` | Matematik 3, 0 doğru, 3 yanlış |
| ders adedi + zincir | `3 ders çalıştım matematik 30 soru 3 yanlış fizik 25 soru 5 yanlış` | Matematik 30/27/3; Fizik 25/20/5 |
| genel toplam + dağıtım | `toplamda 100 soru çözdüm 60'ı matematik 40'ı fizik` | Matematik 60; Fizik 40 |
| ders yeniden anılır | `matematik 40 fizik 20 fiziğin 3'ü yanlış` | Matematik 40; Fizik 20, 17 doğru, 3 yanlış |
| aynı ders iki sonuç | `matematik 30 doğru 10 yanlış geometri 8 doğru 2 yanlış` | Matematik 50/38/12 |
| önden etiket | `kimya 25 soru yanlışım 3` | Kimya 25, 22 doğru, 3 yanlış |
| oran | `kimyadan 30 soru çözdüm yarısı yanlış` | Kimya 30, 15 doğru, 15 yanlış |
| olumsuz ders | `kimya yapmadım biyoloji 10 doğru`, `fizik 30 kimya 0` | Kimya kaydı yok, anlaşılmayan da yok |
| sonuç önce, ders sonda | `18 doğru 3 yanlış 4 boş fizik, 20 doğru 2 yanlış kimya` | Fizik 25/18/3; Kimya 22/20/2 — yalnız son dersin ardında sayı yoksa, her dersin önünde yalnız etiketli sonuç (toplamsız) varsa ve ad sonucun hemen ardındaysa; `40 soru çözdüm matematik 30 fizik` belirsizdir |
| deneme çerçevesi | `AYT sayısal denemesinde matematik 25 doğru 5 yanlış` | AYT sayısal; Matematik 25 doğru, 5 yanlış |
| toplam deneme neti | `TYT denemesinden 87 netim var` | TYT, toplam 87 net; derslere dağıtılmaz |

Deneme bağlamı `TYT/AYT/YDT denemesi`, `denemesine girdim`, `deneme çözdüm
TYT` veya sınav adı ardından ders + sonuçla kurulur. `Bugün 50 TYT matematik
sorusu çözdüm` soru kaydıdır, deneme değildir. Deneme çerçevesindeki `10 tane
Türkçe doğrusu` sonuç anlatımıdır; `tane` sözcüğü onu günlük soru geçişi yapmaz.

`N net` ve çekimli biçimleri (`netti`, `netim`, `net yaptım`, `net çıktı`)
asla soru adedi sayılmaz. Deneme bağlamı yoksa bu ifade deneme sonucu diye de
uydurulmaz; soru kaydı oluşturmaz ve anlaşılmayan ya da boş kalır.

## Kesinlik kuralları

- Doğru + yanlış + boş, söylenen toplamı aşarsa kayıt oluşturulmaz; ham parça
  `anlasilmayan`a gider.
- Toplamla yalnız doğru söylenirse yanlış sıfır yazılır; boşla mı yanlışla mı
  ayrıldığı uydurulmaz. Toplamla yalnız yanlış söylenirse kalan doğru kabul
  edilir. Yalnız boş sayı doğru/yanlış üretmez.
- Ders adı olmayan sonuç hiçbir derse eklenmez. Aynı cümledeki çözülemeyen
  ders, güvenle çözülen diğer dersleri veya deneme sonucunu düşürmez.
- Aynı ders için çelişen iki sonuç, kullanıcı doğrulayana dek kayda yazılmaz.
- Soru Takibi'nde toplam söylenmediyse toplam = doğru + yanlış + boştur; yalnız
  doğru söylenen dersin yanlışı, yalnız yanlış söylenenin doğrusu 0'dır. Yalnız
  boş sayısı kayıt oluşturmaz. Adet testle söylendiyse (`3 test çözdüm 5
  yanlışım var`) toplam d+y sayılmaz, sorulur.
- Aynı ders ikinci kez anıldığında: önceki kaydın yalnız toplamı varsa yeni
  sonuç ona bağlanır (`türkçe 40 soru … türkçeden 6 yanlışım var` → 40/34/6);
  önceki kaydın sonucu varsa yeni sonuç ayrı kayıttır ve toplanır (`sonra yine
  matematik 10 doğru`). Art arda aynı ders (`fizik fizik 20 soru`) dikte
  tekrarıdır, tek derstir. Sonucu söylenmemiş birden çok kaydı varsa yeniden anılan dersin
  sonucu hepsinindir, toplamlar birleşir: `kimyadan 18 soru … kimyadan 12 soru daha …
  kimyanın hepsi doğru` → Kimya 30/30/0 (11. tur; önce yalnız ilk kayda bağlanıp 30/18
  yazılıyordu).
- Baştaki genel toplam (`toplamda 100 soru`), derslere dağıtılan sayıların
  toplamına eşitse ayrı kayıt değildir; eşit değilse parça sorulur.
- `N ders çalıştım` ders adedidir, soru sayısı değildir; sonraki derse kaymaz. İyelikli
  biçimi de öyledir (`bugünkü 5 dersimi sırasıyla ekler misin: coğrafyadan 22 soru…`,
  `3 dersimden biri`); 5 sayılınca bütün sayılar bir sonraki derse kayıyordu (10. tur).
- Sessiz kayıp yoktur: dersi olmayan sayı/sonuç (`30 doğru 5 yanlış`, `40`),
  sayısı olmayan ders (`matematik 40 fizik`, tek başına `matematik`), test ya da
  süre adedi `anlasilmayan`a gider. Olumsuz ya da gelecek zamanlı ders sözü
  (`kimya yapmadım`, `fizik çözmedim`, `kimya 0`, `yarın kimyaya bakacağım`) ve
  ardından deneme adı gelen ders (`matematik denemesinde`) kayıt da anlaşılmayan
  da oluşturmaz. `0 soru çözdüm` ise yanlış duyma olabileceğinden sorulur.
- Sessiz kayıp güvencesi (deneme): bir ders ya da grup sonucu okunduktan sonra
  parçada sonuca bağlanmamış çıplak sayı kaldıysa (`edb 18 doğru 5 yanlış xyz 7 2`
  — tanınmayan adın sonucu) dersin sonucu kaydedilir, kuyruk `anlasilmayan`a gider.
  Adet sözlü sayı (`40 soruda`), sıra sayısı (`1. sıradayım`), `hepsi doğru`
  yanındaki sayı (`sosyal full 20 0`) ve yazıyla tek `bir` (`bir dahakine`) kuyruk sayılmaz.
- `1 tane bile soru çözmedim`, `hiç bile …-medim`: veri değildir (öndeki 1 soru
  adedi sayılmaz); sohbet çalışmadım niyeti olarak karşılar.
- Soru kipinde `mat 40 soru 32`: `soru` sözlü toplam yazılır (40/0/0), ardındaki
  çıplak 32 (doğru mu belirsiz) sorulur.
- Soru kipinde sayı taşımayan, gelecek zamanlı deneme sözü (`yarın denemeye
  gireceğim`) Denemeler'e yönlendirme gerektirmez.
- Toplamdan sonra gelen etiketsiz çıplak sayının ardında `sonra`, `ardından`, `ayrıca`,
  `bir de` varsa sayı önceki dersin parçasında kalır ve orada sorulur: `felsefeden 30 soru 25
  bir de din kültüründen 14 soru hallettim hepsi doğru` → Din 14/14, Felsefe 30 (25 sorulur;
  önce 25 sonraki derse kayıyordu) (15. tur).
- Ders adından önce, aradaki 3+ sözcük `yap/çöz/çıkar` fiiliyle başlayan sayısız yorum
  (`dikkatsizlikten çok yanlış yaptım sinir oldum kendime neyse matematikten 40 soru 5 yanlış`)
  sahipsiz belirsiz parça sayılmaz, sorulmaz (15. tur).
- Rabi'ye istek ve sitem veri değildir (iki kipte, 18. tur): maskelemeden sonra rakamı kalmamış
  mesajda `sil/kaldır/iptal/sıfırla/güncelle/düzelt/değiştir`, `geri al`, `listeden çıkar`,
  `deneme mi soru mu`, ikinci tekil sitem (`anlamıyorsun`, `duymuyor musun`, `anlamadın`) varsa
  ve en çok bir ders adı geçiyorsa çözüm boştur: `matematik satırını kaldırır mısın`,
  `fiziği yanlış söylemiştim düzeltebilir miyiz`, `aynı şeyi üç kere söyledim hâlâ anlamıyorsun`
  içindeki ders adı ya da sıklık sözü sorulmaz, sohbet karşılar. İki adlı söz (`matematik değil
  fizik düzelt`) takip düzeltmesine kalır.
- Ek iş bağlacından (`bir de`, `ayrıca`, `ek olarak`, `bunun yanında`) sonra dersin sayılarının
  ardında gelen test adedi yeni bir iştir, soru sayısı bilinmez, sorulur: `türkçe 40 soru 3 yanlış
  bir de iki test çözdüm` → Türkçe 40/37/3, `iki test` sorulur. Bağlaçsız `40 soru 3 yanlış 2 test`
  40 sorunun kaç testte çözüldüğü olabilir, dokunulmaz (18. tur).
- Çalışma fiilinin geniş zamanı (`çözerim`, `yaparım`, `bakarım`, `bitiririm`, `hallederim`) gelecek
  gibi plandır: `birazdan kimyadan 40 soru çözerim herhalde` kayıt da anlaşılmayan da üretmez (18. tur).
- `bugün` sınırı (soru kipi, 19. tur): sayısız bir addan sonra `bugün` geliyor, ardından gelen sayı
  hemen bir ders adıyla söyleniyor ve o dersin sonucu sürüyorsa sayı o dersindir: `dün tarih yaptım
  … bugün ise 20 felsefe 1 yanlış` → Felsefe 20/19/1, `kimya yazılısı vardı … bugün 32 paragraf 3
  yanlış` → Türkçe 32/29/3 (önce 20 soldaki ada gidip Felsefe 1/0/1 yazılıyordu: sessiz yanlış veri).
  Sağdaki dersin ardında toplam varsa (`matematik bugün 30 fizik 20`) kural girmez.
- Dünkü ad (19. tur): `dün … bugün` parçasında bugünün ilk sayısı kendi dersiyle söylenmişse
  (`bugün ise 20 felsefe`, `bugün 25 kimya`) dünkü ad da düşer, sayılı ya da sayısız; `bugün de 28
  çözdüm … kimyadan 26` gibi ilk sayının dersi yoksa dünkü ad o sayının dersidir, kalır.
- Olay adı ve sıfat sayısızken kayıt değildir (19. tur): `okulda kimya yazılısı vardı` (`DERS
  yazılı/sınav/quiz` + `var/vardı/oldu/olacak`) ve dersten türeyen sıfat (`fiziki olarak çok
  yoruldum`, `edebi`, `kimyevi`, `coğrafi`, `biyolojik`) sorulmaz. Sayılı dikte biçimi (`fiziki 24
  soru`) önişlemede ders olur.
- Ters söyleyiş (iki kipte, 19. tur): `ikisinin sayılarını ters söyledim`, `yerlerini karıştırdım`,
  `sayıları karıştırdım`, `tam tersini söyledim` öncesindeki veri olduğu gibi yazılmaz. Ardında yeni
  sayı yoksa bütün mesaj sorulur; varsa (`… karıştırdım fizik 15 kimya 20`) öncesi geri alınmıştır,
  yalnız yenisi okunur.
- Dünkü çalışmanın geçmiş kipli sonucu (19. tur): `dün 40 soru çözmüştüm 6 yanlıştı bugün
  coğrafyadan …`, `geçen hafta 200 soru çözmüştüm dün de 50 soru çözmüştüm` kayıt da anlaşılmayan
  da değildir (dersi söylenmemiş dünkü adet maskesi `dün de` ve ardındaki `N yanlıştı/doğruydu`yu da
  kapsar). Ders adı arada ya da hemen ardındaysa yine kayıttır.
- `yanlışlar sırayla 6 4 2 bir de biyoloji 20 soru`: sırayla dağıtılan liste sayıları önceki
  derslere yazıldıktan sonra listeden sonraki dersin parçasından çıkarılır; Biyoloji yalnız kendi
  sonucunu alır (15. tur).

## TUZAK SAYILAR (iki kipte) ve HESAPLI SAYILAR (soru kipi)

Sayı gibi görünen ama soru adedi ya da sonuç olmayan ifadeler maskelenir; ders
adı yerinde kalır. Liste ve desenler `lib/sesli-onisleme.ts` → `tuzakSayiAraliklari`
(önişleme bu aralıklara kısaltma açmaz, çözücü aynı aralıkları boşlukla siler).
Yanlış veri yazmak anlaşılmayandan kötüdür: emin olunamayan tuzak sorulur.

| Aile | Örnek | Beklenen |
| --- | --- | --- |
| yayın adı | `345 matematikten 40 soru`, `3 4 5 ten`, `akşam 9da 3 4 5 türkçeden 40 soru`, `10 aralık 2026 tarihinde 3 4 5 türkçeden`, `3D matematik`, `ydt 3D: 63 d 11 y`, `ydt 3D 6. deneme: 71 d`, `3Dden 30 soru integral` (ayrılma/tamlayan ekli 3D ardından soru adedi; 18. tur), `3D TG-5 tyt puanım…`, `7 iklim coğrafya`, `kimya 1001 soru kitabından`, `limit yayınlarından kimya`, `karekök fizik` | ad sayılmaz; `3D` "3 doğru" olmaz. `TG` (Türkiye geneli) `deneme` gibi güçlü yayın ardıdır (13. tur) |
| sıra numarası | `12. föy`, `2. deneme`, `3. fasikül`, `11. sınıf`, `on birinci sınıf`, `10 numaralı test`, `test 7`, `sayfa 45 46 47`, `12. sayfadan 30. sayfaya`, `45-60 arası`, `föy 5 ten`, `sayfa 45 ile 52 arası` | kayda girmez (`fasikülünden 40 soru` adettir). Ayrılma ekli test sözünden sonraki sayı numara değil adettir: `12. föy 4. testten 20 felsefe sorusu 2 yanlış` → Felsefe 20/18/2 (19. tur; önce 20 test numarası sanılıp Felsefe 2/0/2 yazılıyordu) |
| yayın + sınıf | `eis 12 mat`, `palme 11 kimya` | yayın adının ardındaki 9–12 sınıftır |
| öğrencinin sınıfı (20. tur) | `selam rabi nasılsın bugün 12. sınıf çok yorucu geçti`, `ben 11. sınıfım`, `on ikinci sınıf çok zor` | durum sözüdür: kayıt dışı ve sorulmaz (`345'i bitirdim` gibi adlandırıcı tuzak değildir). Önce verisiz sohbet mesajı bütünüyle soruluyordu. `12. föy`, `3. ünite` sıra numarası olarak kalır |
| saat / tarih / yıl | `saat 9dan 11e kadar`, `dokuzdan on bire kadar`, `akşam 8'de`, `akşam 8 gibi`, `8den beri`, `3te başladım 6ya kadar`, `2de biyolojiye geçtim`, `7 buçukta`, `8.30 da oturdum`, `10.30 a kadar`, `10:15`, `09:00-10:30`, `akşam 6 ile 9 arası`, satır/ayraç başında `10-12 mat 50 soru / 13-15 fizik`, `10 aralık`, `12/05/2026`, `2026 baskısı` | kayda girmez; ders adı yerinde kalır. Hâl eki ya da saat sözü olmayan `31.25` ondalıktır (sorulur); `fizik 20-4` sonuçtur; ardından soru/sonuç gelen `30 ile 40 arası soru` miktardır |
| sıralama / hedef / geçmiş | `sıralamam 50 bin`, `puanım 380`, `hedefim 100 soruydu`, `geçen sefer 62ydi`, `geçen hafta 300 soru`, `geçen haftaki 120 soruluk`, `geçen tyt/ydt 62,5 netti`, `dün 34 tü`, `dün 8 yanlıştı`, `dün 7 yanlış yapmıştım`, `rekorum 120 soruydu` | kayda girmez, sorulmaz (`rekoru kırdım bugün 130` → 130 bugünündür). Ondalık geçmiş sayı bütün alınır: yalnız `62` maskelenince `,5 netti` toplam net 5 oluyordu (19. tur, sessiz yanlış veri) |
| yaş / sınav / kıyas / varsayım | `5 yaşında`, `3 sınav var`, `arkadaşım 80 soru çözmüş`, `hocam 50 soru verdi`, `2. oldum denemede`, `deneme sınavına 3 gün kaldı`, `yarın 50 fizik çözsem yeter mi`, `20 mi yapsaydım` | kayda girmez, deneme yönlendirmesi yapmaz |
| saat / tarih / yıl | `saat 9dan 11e kadar`, `akşam 8'de`, `8den beri`, `3te başladım 6ya kadar`, `10:15`, `10 aralık`, `12/05/2026`, `2026 baskısı` | kayda girmez (`tarih 2: 10/1` gibi iki noktalı başlık saat değildir) |
| sıralama / hedef / geçmiş | `sıralamam 50 bin`, `4512 / 38920`, `hedefim 100 soruydu`, `geçen sefer 62ydi`, `geçen hafta 300 soru` | kayda girmez, sorulmaz |
| gelecek / varsayım neti (18. tur) | `yarın 65 net yapacağım`, `70 net yapsam yeter mi`, `haftaya 75 net yapacağım inşallah`, `gelecek hafta 70 net hedefliyorum` | hedef tuzağıdır: toplam net sayılmaz, sorulmaz. Net ile fiil arasına en çok bir söz girer ve o söz geçmiş zamanlı fiil olamaz (`30 net yaptım sonra bakacağım` bugünündür) |
| `doğru` zarfı (18. tur) | `neti doğru hesapladın mı`, `doğru almış mısın`, `doğru yazdın mı` | Rabi'ye yönelik fiilden (`hesapla/al/yaz/kaydet/anla/duy/ekle/oku` + `-dın/-mış/-ıyor/-abil`) önceki `doğru` zarftır, sonuç etiketi değildir; önünde sayı ya da `hepsi/tamamı/full` varsa (`coğrafya 1 5 doğru yazdın mı`, `hepsi doğru yazdın mı`) etikettir |
| puan / yüzdelik | `tyt puanım 412,5 geldi`, `%0.5'e girdim`, `yüzde 1,2 dilimdeyim`, `binde 8'e girdim` | denemede tuzak sayıdır; ondalık diye sorulmaz. `özdebir TG-11 puanım 425,5`: ardından sayı gelen `N puanım`daki N puan değildir, eşleşme asıl puanı yutmaz (16. tur) |
| ondalık | `türkçe 31,25` | sorulur (net mi, ne?) |
| yalnız tuzak | `345'i bitirdim`, `80. sayfaya geldim` | veri yok; mesaj sorulur |
| sıklık | `matematiğe iki kez oturdum`, `fizik ve kimyaya ikişer kez döndüm`, `3 defa` | kayda girmez; ardından sayı gelen `2 kere 15 soru` (çarpım olabilir) sorulur |
| duygu sözü | `moralim sıfır`, `motivasyonum 0` | kayda girmez |
| tarih sözü | `14 kasım 2026 tarihinde`, `12.05.2026 tarihli` | `tarihinde/tarihli` Tarih dersi değildir |
| deneme adı numarası | `limit 2. ayt denemesi`, `töder 6. tyt denemesinde`, `bilgi sarmal 5. ayt sayısal denemesinde`, `özdebir tg-9` | sınav adından önceki sıra sayısı ve önündeki yayın adı (konu adı `limit` dahil) kayda girmez; soru kipinde yalnız Denemeler'e yönlendirilir |
| yalnız kayıt dışı sayı | `geçen denemeye göre 7 net arttım`, `ortalamam 75 net`, `tyt puanım 412,5 geldi`, `yüzde 1,2 dilimdeyim`, `dün 50 soru çözmüştüm hedefim 80 soruydu`, `hedefim 80 soruydu ama olmadı`, `son 10 soruya yetişemedim` | anlaşılmayan değil; Rabi "anlayamadım" demez, sayıyı kayda geçirmediğini söyleyip asıl sonucu sorar. Geride başka söz kalsa da böyledir: yalnız yayın/sıra/saat gibi adlandırıcı tuzak (`345'i bitirdim`) mesajı sorulur kılar; kıyas, hedef, geçmiş, puan, yüzdelik ve durum sözü kılmaz (10. tur) |
| durum sözü | `son 10 soruya yetişemedim`, `son 6 soruya hiç bakamadım`, `son beş soruya vaktim kalmadı`, `matematikte son dört soruya hiç bakamadım bile` | testin son N sorusu çözülen adet değildir: ardından (en çok iki söz içinde) `yetiş-`, `bakama-`, `vakit`, `zaman`, `süre … kalmadı/yetmedi/bitti` gelirse iki kipte kayıt dışıdır, sorulmaz; yanındaki ders sonucu kalır. `son 10 dakika biraz acele ettim` (`acele`, `telaş`) de böyledir (20. tur). Aradaki `hiç` yoruma aittir: önündeki dersi `hiç bakmadım` (0/0) yapmaz (13. tur; önce matematik 0/0 ile sonraki gerçek sonucu çakışıp ikisi de soruluyordu) |
| dersi söylenmemiş dünkü adet | `dün 50 soru çözmüştüm`, `dün 30 tane çözmüştüm bugün fizikten 20` | `-mıştı` kipindeki dünkü adet arka plandır, kayıt dışı. Ders adı arada ya da hemen ardındaysa (`dün 50 fizik çözmüştüm`, `dün 50 soru çözmüştüm matematikten`) kayıttır: `dün` kayıt gününü değiştirmez |
| adet sözü | `3 sayfa paragraf`, `bir deste matematik`, `iki fasikül fizik`, `yarım düzine test`, `limit testi 2 tane`, `paragraf testinden 3 tane` | test adedi gibi: başka soru sayısı yoksa sorulur (`bir düzine` = `12`); ardda söylenen test adedi (`testi N tane`) `N test`tir, soru sayısı değil |
| çalışma adedi | `şu iki çalışmamı ekler misin: paragraftan 32 soru…` | ders adedi gibi kayda da anlaşılmayana da girmez |

Soru kipinde hesaplanan sayılar (söylenen sayılardan kesin çıkan):

| Söyleyiş | Örnek | Beklenen |
| --- | --- | --- |
| test × soru | `2 test 24'er soruluk`, `3 test 12şer soru 5 yanlış`, `24'er soruluk 2 test` | 48 / 36 (31/5) |
| her test / her biri | `kimyadan 3 test her test 12 soru`, `test 5 ve test 6 her biri 13 soru`, `test 4 test 5 test 6 hepsi 12 soru`, `limit testi 2 tane her biri 14 soru` | 36 / 26 / 36 / 28 |
| biri … biri | `2 test biri 12 biri 16 soru` | 28 |
| çarpı / artı | `2x15 soru`, `mat 20+20`, `mat 20+5 doğru` (iki kipte) | 30 / 40 / 25 doğru |
| üleştirilen sonuç | `fizik ve kimyadan onar soru 2şer yanlış` | her biri 10/8/2 |
| sıralı soru | `17. ve 23. sorular yanlış`, `10. soruyu boş bıraktım`, `5. soru hariç hepsi doğru`, `8. soruyu çözemedim` | 2 yanlış / boş / toplam−1 doğru, yanlış 0 / sonuç yok |
| genel toplam | `100 soru 3 ders mat 50 fiz 30 kim 20` (paylar toplamı tutar) | genel toplam kayıt değil |
| dağıtım | `toplam 80 soru mat 50 gerisi fizik`, `70 soru 40'ı türkçe kalanı tarih`, `60 soru yarısı kimya yarısı biyoloji` | kalan/yarı hesaplanır |
| tutmayan toplam | `toplam 80 soru mat 50 fizik 20` | 50 ve 20 yazılır, genel toplam sorulur |
| o kadar / aynı | `matematik 40 fizik de o kadar`, `fizik 20 soru 4 yanlış kimya da aynı` | toplam / toplam+sonuç kopyalanır |
| N daha | `sabah 20 matematik çözdüm akşam 20 daha`, `mat 30 soru çözdüm akşam bir 20 daha çözdüm` | aynı derse eklenir (40 / 50); `daha`lı sayı `mat 40 soru 32`deki belirsiz çıplak sayı sayılmaz |
| N daha + hepsi doğru | `sabah 15 kimya akşam 15 kimya daha hepsi doğru` | `daha` ile eklenen çalışmadan sonra gelen sayısız `hepsi doğru` o dersin sonucu söylenmemiş bütün kayıtlarınındır: Kimya 30/30 (önce yalnız ikinci 15'e gidip 30/15 yazılıyordu; 17. tur) |
| yarın + var | `yarın tarih yazılısı var o yüzden tarihten 38 soru çözdüm 4 yanlış`, `yarın kimya sınavı olduğu için kimyadan 30 soru`, `yarın fizik yazılısı var diye …` | fiilsiz `yarın …` planı `var`, `olduğu için`, `o/bu yüzden`, `diye` ile kapanır; sonrası bugünün kaydıdır (14. tur; önce plan cümle sonuna kadar uzayıp bugünkü sonuç da soruluyordu) |
| 3D + N. sınav denemesi | `3D 4. tyt denemesine girdim`, `3D 9. ayt sayısal denemesinde`, `3D 5. ydt denemesinde` | `3D` yayın adıdır (3 doğru değil) ardından `N.` / `N'inci` + sınav adı (+ en çok iki alan sözü) + `deneme-` gelirse (15. tur) |
| N dakika boyunca | `165 dakika boyunca kafam şişti`, `180 dk boyunca hiç kalkmadım` | sınav süresidir, sonuç değil (15. tur) |
| bir gün(dü) | `çok garip bir gündü`, `harika bir gün oldu` | yazıyla `bir gün` belirtme sözüdür; `1 gün` süresi sayılıp maskelenmez, ardındaki sonuç kaydedilir (15. tur) |
| beni yedi | `problemler beni yedi`, `paragraflar kafamı yedi`, `süre beni yedi` | `yedi`, önünde `beni/bizi/seni/onu/kafamı/canımı/sinirimi/vaktimi/zamanımı/süremi` varsa fiildir, 7 değil (15. tur) |
| ayraçlı sonuç + sınav | `fen 12-4 sınav 165 dakika sürdü` | `12-4`ün ardındaki `sınav` sınav adedi değildir (15. tur) |
| dersi bilinmeyen adet | `bir de 25 soru çözdüm ama hangi dersti hatırlamıyorum`, `20 soru daha çözdüm dersini unuttum` | ders adı geçmeyen adet + `hangi ders / dersi / ne dersi` + `hatırla-/unut-/bilmiyor/emin değil` yalnız kendisi sorulur; önceki ders kaydedilir (15. tur) |
| ayraçlı düzeltme + puan | `ydt 64/10 değil 68/7 çıktı puanım 475 falan olur` | düzeltilen ayraç, ardındaki puan tuzağıyla çakışmış sanılmaz (her açma geçişi kendi metninin tuzaklarını tarar) → YDT 68/7 (15. tur) |
| dün / gelecek | `dün 50 fizik çözmüştüm bugün de 30`, `dün 40 bugün 60 matematik`, `dünkü 30'a ek bugün 20 daha matematik`, `yarın 50 fizik çözeceğim bugün kimya 30`, `yarın 50 fizik çözsem yeter mi`, `dün 40 kimya yaptım bugün 30 kimya 2 yanlış` | yalnız bugünkü sayı; gelecek/varsayım cümlesi kayıt dışı. Dünkü parçadaki ders bugün yeniden anılıyorsa o ad da düşer (Kimya 30/28/2; önce sayısız kalan dünkü ad bugünkü sayıları çekip 54 yazılıyordu); bugün ad yoksa (`dün 50 fizik çözmüştüm bugün de 30`) dünkü ad bugünkü sayının dersidir (12. tur) |
| bugünden önceki sayı | `son 3 günde 300 soru çözdüm bugün de mat 50` | bugünkü ders yazılır; önceki belirsiz sayı sorulur |
| aralık | `iki üç tane yanlışım var`, `iki üç test` | belirsiz miktar: toplam yazılır, sonuç sorulur |
| paylaştırılan sonuç | `fzk 20 kmy 20 ikisinde de 3er yanlış`, `mat 30 fiz 20 kim 10 hepsinde 2şer yanlış`, `sabah 16 felsefe akşam 14 felsefe daha ikisinde de hiç yanlış yok`, `mat 30 fizik 20 ikisinin de hepsi doğru` | her derse aynı sonuç (`ikisi` 2, `üçü` 3, `hepsi/her biri` önceki bütün dersler; her biri yalnız kendi toplamını taşımalı). Sayısız sonuç (`hiç yanlış yok`, `hepsi doğru`) da paylaştırılır (11. tur; Felsefe 30/30/0 — önce yalnız ikinci kayda gidip 30/14 yazılıyordu). Sayılı ama `-er`siz `ikisinde de 3 yanlış` toplam mı her biri mi belli olmadığından bu kurala girmez |
| sayılı plan + bugün | `yarın 60 mat çözecem bugün 35 çözdüm` | planın tek dersi bugünkü sayının dersidir (35); planda sayı yoksa (`yarın kimyaya bakacağım bugün 20 soru`) ders sorulur |
| bölüm yanlışları | `ingilizce 40 soru kelime 3 yanlış gramer 2 yanlış`, `matematik 30 soru geometri 3 yanlış problem 2 yanlış` | hemen öndeki `DERS N soru`nun bölümleriyse yanlışlar toplanır (40/35/5); başka dersin bölümü ayrı kalır |
| iki noktalı etiket | `mat:40 d:33 y:7` | `d:`/`y:` ardındaki sayınındır (40/33/7) |
| ders-ekli sonuç listesi | `coğrafya 30 soru tarih 30 soru … coğrafyada 4 tarihte 3 felsefede 2 yanlış` | sondaki etiket her sayınındır (30/26/4, 30/27/3, 20/18/2); listedeki bütün dersler önce anılmış olmalı |
| toplam sonucu | `paragraf 40 dil bilgisi 20 toplam 6 yanlış`, `matematikten 20 … kimyadan 25 soru 3 yanlış … matematikten 15 daha … bütün matematikten toplam 5 yanlış` | aynı dersin bölümleriyse tek kayıt (Türkçe 60/54/6); sonuçtan önce ders adı söylenmişse (`bütün matematikten toplam`) o dersin yalnız toplamlı bütün kayıtlarınındır (Matematik 35/30/5); farklı derslerse (`mat 40 fizik 20 toplam 6 yanlış`) sonuç sorulur, hiçbir derse yazılmaz. Ad sonuçtan **sonra** da gelebilir: `sabah 18 soru biyoloji … akşam bir 12 daha biyoloji … toplamda 3 yanlışım çıktı biyolojiden` → Biyoloji 30/27/3 (sonuçla ad arasında yalnız `çıktı/var/oldu/geldi`; o dersin kayıtlarından biri kendi sonucunu taşıyorsa uygulanmaz; 10. tur) |
| sırayla | `mat 60 soru, fizik 30 soru, kimya 20 soru. yanlışlar sırayla 10 5 3` | sayı adedi ders adedine eşit, her dersin yalnız toplamı varsa sırayla dağılır |
| kalan tekrarı | `türkçe 40 soru 2'si boş kalan 38'in 5'i yanlış` | `kalan 38` 40 − 2 ile tutarlıysa yeniden söyleyiştir (40/33/5); tutmazsa sorulur |
| dünle kıyas | `dün 40 matematik çözmüştüm bugün dünden 10 fazla` → 50; `bugün mat 60 dünden 15 fazla` → 60; `dünkünden 2 az yanlışım var`; `dün 20 bugün iki katı 40` | dünkü tek sayı ve bugün başka sayı yoksa bugünkü kesin hesaplanır; aksi hâlde kıyas sözü kayda girmez, sorulmaz. Sonuç kıyası hiç hesaplanmaz |
| görüş sorusu | `sence 30 paragraf az mı ben bugün 30 paragraf çözdüm` | `az/çok/yeter… mı` sorusundaki sayı kayıt değildir; yalnız `sence/acaba` varsa ya da sayı sonra yeniden söyleniyorsa ve sonrasında başka sayı kalıyorsa. Tek başına `matematik 40 soru az mı` 40'tır |
| ek eylemli ders | `80 soru çözdüm hepsi matematikti` | ders adıdır (hepsi doğru değil) |

Sınırlar: `3 test hepsi 36 soru`da "hepsi" toplamdır (yalnız numaralı test
listesinden sonra "her biri"dir). Soru kipinde toplamsız `DERS N/M`, ikinci sayı
birinciden küçük ama yarısından büyükse (`mat 40/32`, `fiz 20/15`) belirsizdir:
toplam/doğru da olabilir, doğru/yanlış da (o zaman yanlış çözülenin üçte birini
aşar). Önişleme dokunmaz; çözücü ders adıyla birlikte tek parça olarak sorar
(`mat 40/32` anlaşılmayan), parça bölünmediği için sonraki ders (`fizik 20`)
kaybolmaz. Küçük ikinci sayı (`matematik 32/8`, `fiz 18/4`) doğru/yanlıştır;
eşit `20/20` "20'de 20" sayılır. `N soru 32/6` ve deneme kipi bu sınırın dışındadır.

## DENEME SONUCU YUVALARI (deneme kipi)

| Söyleyiş | Örnek | Beklenen |
| --- | --- | --- |
| tek etiketli sonuç | `türkçe 20 doğru matematik 20 yanlış` | Türkçe 20/0, Matematik 0/20 |
| etiket önce | `türkçede doğrum 30 yanlışım 6`, `doğru sayısı 31 yanlış sayısı 7` | 30/6, 31/7 |
| sonuç önce, ders sonda | `yanlış 5 doğru 30 türkçe`, `16 doğru 3 yanlış sosyal, 13 doğru 3 yanlış fen`, `5 doğru 1 yanlış din, 7 doğru 2 yanlış tarih 2` | Türkçe 30/5; grup adları (sosyal/fen) da bu düzende sonda gelebilir; sonucun ardında virgül/nokta/metin sonu ile kapanan numaralı ad (`tarih 2`) addır, `2` sayı değildir |
| yanlış yok | `hiç yanlış yapmadım 37 doğru` | 37/0 |
| ortak etiket | `tarih 3 coğrafya 4 din 4 doğru` | her biri N/0 |
| tamamen boş | `fenin hepsini boş bıraktım`, `matematiği hiç yapmadım` | 0/0 (toplu ya da ders) |
| yapılmayan / başlık | `kimya yapmadım`, `fene girmedim`, `fenden fizik 4 doğru…` | ad kayıt dışı, anlaşılmayan değil; `biyoloji 4 doğru 1 yanlış kimya yapmadım`da olumsuz yüklemli ad öndeki sonucu almaz (yalnız `yaptım/çözdüm` gibi olumlu yüklem "sonuç önce" düzenidir) |
| alt bölüm | `geometri 8 doğru 2 yanlış matematik 20 doğru 6 yanlış`, `matemitik yirmi doğru dört yanlış jeometri sekiz doğru bir yanlış` | Matematik 28/8 (soru sayısını aşmıyorsa). Alt bölüm adının yanlış duyulan biçimi (`jeometri`, `geometrik`, `geomatri`, `geometi`, `proplem`, `problen`) bölüm anahtarında doğru adıyla aynıdır (14. tur; önce `jeometri` ana bölüm sayılıp matematikle çakışıyor, ikisi de soruluyordu) |
| toplam net | `toplam netim 85`, `toplam 80 net`, `ydt'den 60 net` | toplamNet |
| tek dersli şablonda arası sözlü net | `ydt bugün 71,75 net geldi`, `ydt geçen denemede 64 netti bugün yetmiş bir virgül yetmiş beş net geldi` | YDT'de adla net arasındaki sayısız söz (zaman, maskelenmiş kıyas) neti denemeden koparmaz: toplamNet 71,75 (16. tur; önce cümlenin tamamı soruluyordu) |
| belirsiz miktar | `kimyanın çoğu doğru`, `fenden birkaçı yanlış`, `fende neredeyse hepsi doğru`, `edebiyatın yarısından fazlası doğru`, `felsefe grubunun bayağısı doğru`, `matematiğin çoğu boş kaldı`, `yarısına yakını doğru` | ders/grup kaydedilmez, adıyla birlikte sorulur; öteki dersler kalır. `neredeyse hepsi doğru` full değildir. `çoğu` coğ (Coğrafya) + ek değildir. Grup adı geçse de "hangi ders" diye sorulmaz. Denemede `çok/az yanlış yaptım` yorumdur, bu yuvaya girmez (16. tur) |
| ders + tek sayı + `yaptım` | `bugün denemede matematiği 30 yaptım`, `türkçeyi 35 yaptım sosyalden 16 doğru 2 yanlış`, `edebiyatı 20 yaptım` | `soru/tane` sözü olmayan `DERS N yaptım` günlük soru değil, etiketi eksik deneme sonucudur: o parça sorulur, Soru Takibi'ne yönlendirilmez (16. tur). `biyolojiden 40 tane çözdüm` günlük kalır |
| boşlu sonuç | `matematik 20 doğru 5 yanlış 2 boş`, `20D5Y2B`, `2 boşum var 30 doğru 5 yanlış`, `boş 4`, `fen 10 doğru 4 yanlış 2 boş` | 20/5 (boş kaydedilmez) |
| boş yok | `boşum yok`, `hiç boş bırakmadım`, `boşları saymadım` | sonucu değiştirmez |
| boş + gerisi doğru | `türkçede 2 boş bıraktım gerisi doğru`, `fen 4 boş 2 yanlış gerisi doğru` | kalanı doğru (`soruSayisi − b − y`) |
| N'de N / N'ta N | `matematik 40ta 40`, `türkçe 40ta 37 3 yanlış`, `tarih 12de 11`, `sosyal 20 de 20` | M sorudan K doğru (+ varsa Y yanlış) |
| doğru ile yanlış arasında etiketsiz sayı | `türkçe 30 doğru 34 5 yanlış`, `türkçe 30 doğru dedim ama 34müş aslında 5 yanlışım var`, `türkçe 30 dedim ama 34müş … 5 yanlışım var` | ikinci doğru mu düzeltme mi bilinmez: sorulur (30/5 sessizce yazılmaz). Sayı soru sayısı ya da `d + y + b` ise, ardında `soru/tane/test` varsa ya da dizinin dışındaysa (`deneme 2:`, `1. sıradayım`) bu kural uygulanmaz |
| ders sonucu + ders neti | `türkçe 36 doğru 4 yanlış 35 net`, `edebiyat 21 doğru 3 yanlış 20,25 net` | `d − y/katsayı` ile tutarlıysa net sessizce yutulur, tutarsızsa anlaşılmayan |
| ders neti + yanlış (doğru söylenmemiş) | `türkçe 30 net 4 yanlış`, `sosyal 15,5 net 2 yanlış`, `mat yirmi altı virgül yetmiş beş net beş yanlış`, `tarih 1 7,5 net 2 yanlış`, `türkçe 4 yanlış 30 net`, `ydt 65,5 net 6 yanlış` | doğru kesin hesaplanır: `doğru = net + yanlış / katsayı` (31/4, toplu 16/2, 28/5, 8/2). Sonuç tam sayı değilse (`türkçe 30 net 3 yanlış` → 30,75) söyleyiş tutarsızdır, ders sorulur; soru sayısını aşarsa `fazlaSoru`. Doğru etiketi, `hepsi doğru` ya da `gerisi/kalanı` geçen parçaya uygulanmaz. Ders neti `toplamNet` olmaz; tek dersli YDT'de net yine `toplamNet`tir (12 #127 gibi). Ondalık ikinci sayı (`tarih 1 7,5`) iki çıplak sayı sayılmaz (11. tur) |
| kıyas / ortalama / hedef / başkası | `geçen denemeden 5 net fazla`, `ortalamam 75 net`, `hedefim 95 net ama 84 net geldi`, `önceki 64.5 şimdi 70.75 net`, `geçen deneme türkçe 28 doğruydu bu sefer 33 doğru 5 yanlış`, `hedefim matematikte 30 doğru ama 24 doğru 9 yanlışta kaldım`, `kankam türkçe 36 yaptı ben 31 doğru 7 yanlış`, `sınıf ortalaması 62 net benimki 71` | kıyas/ortalama/hedef/başkası sözü yalnız ardındaki ilk sonucu/neti atlar (güncel sonuç öncesi ders adı korunur), varsa güncel sonuç alınır |
| kişi kıyasında ders adı (tek kural) | `kankam türkçe 37 yaptı ben 33 doğru 5 yanlış`, `… ben 33 doğru 5 yanlış, şimdi 81,75 net geldi`, `… geçen denemede 74 netti şimdi 81,75 net geldi` | kıyastaki ders adının ardından `ben` + güncel D/Y geliyorsa ad güncel sonucundur (Türkçe 33/5): Türkçede `X türkçe 37 yaptı ben 33` öznesi düşmüş karşılaştırmadır, ders ortaktır. Kural yalnız kıyastan sonraki **ilk** güncel söze bakar; mesajın ilerisine eklenen toplam net ya da geçen-deneme kıyası dersi düşürmez (aynı söyleyiş net eklenince başka çözülemez) |
| dersi aşan net | `türkçe 33 doğru 5 yanlış, şimdi 81 net geldi`, `matematik 30 doğru 6 yanlış 77 net` | kendi D/Y'si söylenmiş dersin soru sayısını aşan net o dersin neti olamaz → toplam net. Sonucu olmayan adın ardındaki net (`matematik 81 net`) yine sorulur; okul şablonunda uygulanmaz |
| doğrular / yanlışlar listesi | `doğrularım türkçe 30 mat 25 yanlışlarım türkçe 5 mat 8` | her dersin doğru ve yanlışı birleşir |
| sütunlu / etiketli tablo | `türkçe mat \n doğru 32 24 \n yanlış 5 9`, `türkçe mat fen sosyal doğru 30 25 10 15 yanlış 6 8 4 3` | satır sırasıyla derslere dağıtılır |
| karne / optik tablo satırı | `Türkçe 40 32 5 3 30,75`, `Türkçe \| 40 \| 30 \| 7 \| 3 \| 28,25`, `Toplam 120 77 20 23 72`, `Matematik (40): 25-9`, `Temel Matematik (40): 27/9/4`, `Tarih-1 10 8 1 1 7,75` | `S = D + Y + B` ise (ve `S` şablon ders soru sayısına eşitse veya okul şablonundaysa) D/Y/B okunur; net tutarsızsa anlaşılmayan; `Toplam` satırı `toplamNet` olur; parantezli `(S)` soru sayısıdır; numaralı ad (`Tarih-1`, `Coğrafya 2`) satırın sayılarıyla birlikte tanınır; tek satıra `\|` ile dizilmiş satırlar (`Matematik 40 32 4 4 31 \| Fizik 14 11 2 1 10,5`) ardından ad gelen ayraçta bölünür, yalnız her parça karne satırıysa açılır |
| numaralı soru listesi | `türkçede 5. 14. 22. ve 37. sorular yanlış gerisi doğru`, `dinde 6. soruyu yanlış yaptım gerisi doğru`, `türkçede 12. 18. ve 33. soruları yanlış yaptım`, `matematikte 31 32 ve 40ıncı soruları boş bıraktım 30 doğru 7 yanlış` | sayılan sorular kadar yanlış/boş; `gerisi doğru` varsa kalanı doğru, yoksa yalnız sayılan yanlış (doğru 0) |
| önden net yazımı | `neti 78 çıktı denemenin`, `net 81,25 toplamda`, `türkçenin neti 30,75`, `ydt neti 72,5` | `net` önde de gelebilir; ders neti `anlasilmayan`dır (ondalık doğru/yanlış diye bölünmez), tek dersli YDT'de `toplamNet`tir |
| YDT alt bölümleri | `kelime kısmında 3 yanlış paragrafta 4 yanlış toplam 70 doğru` | tek dersli YDT şablonunda bölüm yanlışları toplanır (`70/7`) |
| TYT ilk test | `birinci testte 34 doğru 3 yanlış yaptım`, `ilk test 32 4 ikinci test 25 8` | yalnız TYT şablonunda `ilk/birinci/1. test` (ders adı yoksa) Türkçe'dir; 2./3. test belirsizdir (`anlasilmayan`). Sıra sözünün önündeki sayı yalnız onluksa sıranın parçasıdır (`on birinci` = 11.); `32 4 ikinci test`teki 4 önceki dersin yanlışıdır |
| YDT alt bölümleri | `kelime kısmında 3 yanlış paragrafta 4 yanlış toplam 70 doğru`, `kelime 3 yanlış gramer 2 yanlış paragraf 4 yanlış toplam 69 doğru` | tek dersli YDT şablonunda bölüm (kelime, gramer, okuma, çeviri, diyalog, cloze, paragraf) yanlışları toplanır (`70/7`, `69/9`) |
| numaralı liste ders adından önce | `13. ve 27. sorular yanlış türkçede gerisi doğru`, `2 yanlış türkçede gerisi doğru` | öndeki sonuç + addan sonraki sayısız `gerisi doğru` aynı dersindir (38/2); satır başındaki `13.` liste imi sayılmaz |
| dün kıyası / saat / kalan süre | `türkçe 32 doğru 4 yanlış dün de 30 doğru yapmıştım`, `12:45te bitti`, `sınavda 15 dk kala bitti`, `son 15 dakika zor yetiştirdim`, `son on dakika vaktim yetmedi` | kayda da anlaşılmayana da girmez (`son N dakika/soru` + yetişme/vakit sözü yorumdur, süre sorulmaz — 12. tur); `dün` yalnız geçmiş kipte ya da bugün/bu sefer/ama karşıtlığında kıyastır (`dün girdiğim deneme: …` bugünkü denemedir) |
| dünkü sonuç + bugünkü sonuç | `dün türkçe 28 doğruydu bugün 34 doğru 4 yanlış`, `dün fenden 11 doğru yapmıştım bugün 15 doğru 3 yanlış` | kıyastaki ad bugünkü sonucundur (Türkçe 34/4, Fen 15/3), dünkü sayı düşer. Geçmiş tuzağı adı da örtüyordu; tuzağın bütün sayıları kıyas aralığındaysa maskeyi kıyas kuralı yapar (11. tur) |
| TYT ilk test | `birinci testte 34 doğru 3 yanlış yaptım`, `ilk test 32 4 ikinci test 25 8` | yalnız TYT şablonunda `ilk/birinci/1. test` (ders adı yoksa) Türkçe'dir; 2./3. test belirsizdir (`anlasilmayan`) |
| harf önde D/Y/B | `türkçe d 33 y 5 b 2` | 33/5 (boş kaydedilmez) |
| noktalı sıra ve ekli numaralı | `1. tarih 9 doğru 1 yanlış 2. tarih 10 doğru`, `tarih 2nin hepsi doğru` | `tarih1` / `tarih2` (`cografya1` / `cografya2`) |
| hepsi doğru sayısı | `türkçe:30 mat:25 sos:15 fen:10 hepsi doğru sayısı` | hepsi `N` doğru / `0` yanlış |
| sırayla liste | `türkçe 32 doğru matematik 24 doğru … yanlışlar sırayla 5 8 2 4`, `doğrular 34 26 15 11 yanlışlar 4 7 3 5 türkçe mat sosyal fen sırasıyla`, `yanlışlarım türkçe 4 mat 9 … doğrularım da 33 24 11 16`, `biyo 13te 12 kimya 13te 9 fizik 14te 10 yanlışlarım biyo 1 kimya 3 fizik 2` | adsız listenin sayıları mesajdaki adlara söylenme sırasıyla dağıtılır; adlı liste önceki sonuçlarla birleşir. Sayı adedi ad adedini tutmazsa ya da bir ad aynı etiketi iki kez alırsa **hiçbiri yazılmaz**, mesaj sorulur. Çoğul başlığın (`yanlışlar`) önündeki `10 11` dikte yeniden başlaması (`30 32 doğru`) sayılmaz: `doğrular 31 12 10 11 yanlışlar 5 1 2 2 matematik fizik kimya biyoloji sırasıyla` (20. tur; önce 10 silinip liste tutmuyor, mesaj soruluyordu) |
| iki deneme | `sabahki 74 net öğleden sonraki 79 net`, `ilkinde türkçe 30 doğru ikincisinde 33 doğru`, `ilk denemede 70 net ikinci denemede 75 net`, `sabahki denemede 72 net akşamkinde 78 net`, `1. denemede 61 net 2. denemede 66,5 net`, `öğleden önceki denemede … öğleden sonraki denemede …`, `sabah ayt sözel girdim 54 net akşam tyt girdim 81 net`, `sabah tyt öğlen ayt girdim tytde türkçe 32 doğru … aytde matematik 28 doğru` | ardında sayı olan en az iki ayırıcı söz (ilkinde/ikincisinde, sabahki/akşamki ve ekli `akşamkinde`, `öğleden önceki`, `N. denemede/denemesinde`, ardından sınav adı ya da `deneme` gelen yalın `sabah/öğlen/akşam`) ya da ardında sayı olan iki ayrı sınav türü adı (`tytde … aytde …`) → hiçbiri yazılmaz, sorulur (14. tur genişletmesi). Yalın `3. deneme` adıdır, ayırıcı değildir |
| liste başlığı anlatışı | `doğruları ayrı yanlışları ayrı saydım …`, `doğruları ve yanlışları sırayla söyleyeyim …` | ardında sayı ya da etiket olmayan sözcük gelen `doğruları/yanlışları` başlığı liste başlığı değil, anlatımdır; yok sayılır, sonraki sonuçlar okunur (15. tur) |
| hedef + ama | `hedefim matematikte 32 doğruydu 26 doğru 6 yanlışta kaldım ama diğer dersler kurtardı` | `ama` gibi sıfırlayıcıdan önce de geçmiş zamanlı hedef/kıyas (`doğruydu`) ayıklanır: Matematik 26/6 (15. tur) |
| numaralı liste sonraki adın | `matematikte çok zorlandım 6. 19. ve 33. sorular yanlış türkçede gerisi doğru, matematikte 24 doğru 7 yanlış` | sonraki adın ardında yalnız sayısız `gerisi doğru` varsa önündeki numaralı soru listesi o adındır; sayısız yorumla anılan önceki ad listeyi almaz → Türkçe 37/3 (15. tur) |
| sonuç-önce düzeninden önce yorum adı | `biyolojiyle başladım 12 doğru 1 yanlış biyoloji, 10 doğru 2 yanlış fizik, 33 doğru 4 yanlış matematik` | ilk ad sayısız anılıp sonra sonucuyla yeniden söylenirse (ve son addan sonra sayı yoksa) yorumdur; düzen sonuç-önce okunur (15. tur) |
| iyelikli deneme adı | `11. sınıf dil denememiz açıklandı … ydt netim 71,25 net` | `dil denemem/denememiz/denememizde` sınav adıdır, sorulmaz (15. tur) |
| başkasının sonucu + ben | `arkadaşım 90 net yapmış ben 77`, `sınıf birincisi 98 net yaptı ben 81,5`, `hedefim 90 netti 82,75 yaptım`, `geçen ayt 41 netti bu sefer 47,5` | kıyas netinin ardında ders adı geçmeden gelen çıplak sayı öğrencinin toplam netidir (`sınıf/okul birincisi` kişi kıyasıdır; `okul birincisi oldum` değildir) |
| net sözsüz ondalık | `Özdebir TG-12 72,25`, `71,25 geldi tyt`, `yds denemesi 63.75`, `sözel toplam 61,25`, `sözel toplam altmış üç virgül yirmi beş` | yazıyla `N virgül M` (M yalnız 25/5/50/75: net çeyreklidir) hemen önünde `toplam`/`genel`/sınav adı varsa ondalık sayılır (14. tur); ardında sonuç etiketi olan `30 virgül 5 yanlış` söylenmiş virgüldür. Doğru/yanlış ondalık olamaz: ders adına bağlı olmayan ondalık (mesajda ders adı yok ya da hemen önünde `toplam`/`genel`/sınav adı/`deneme`/`ben`/`bu sefer` var) toplam nettir. Ders adının ardındaki ondalık (`türkçe 31,25`) ders netidir, sorulur; kıyas/puan/yüzdelik ondalığı kayda girmez |
| netler başlığı | `netlerim türkçe 32 mat 25 sosyal 15 fen 11 toplam 83`, `karnede sadece netler var türkçe 30.75 … toplam 78.5` | başlıktan sonra ders ya da `toplam` ardındaki sayılar nettir: ders netleri sorulur, toplam `toplamNet` olur |
| toplam satırı | `… fen 13 5 2 toplam 93 18 9 net 88,5`, `… toplam 80 soruda 59 doğru` | çok dersli şablonda kayıt değil denetimdir: ders + grup doğru/yanlış toplamına uyuyorsa sessizce yutulur, uymuyorsa sorulur; satırdaki net `toplamNet`tir. Hemen önünde tek ad varsa (`matematik toplam 30 doğru`) o dersindir; `ve` ile bağlı iki ad (`tarih1 ve tarih2 toplam 17 doğru 4 yanlış`) bölünemez, sorulur (aşım uyarısı verilmez) |
| alt kırılım | `matematik 22 doğru 6 yanlış bunun 5 doğrusu geometriden`, `fen 21 doğru 7 yanlış bunun 6 doğrusu fizik`, `Türkçe 33 doğru 4 yanlış (paragraf 20/2)` | alt bölüm aynı dersin, alt ders aynı grubun parçasıysa ve sayılar üst sonucu aşmıyorsa sonucun içindedir, eklenmez. Toplam nete bağlı (`toplam netim 64 bunun 30u türkçeden`), başka derse ait ya da aşan kırılım sorulur; ayrı ders kaydı olmaz |
| YDT bölüm adları | `cümle tamamlama 6 doğru 2 yanlış`, `vocabulary 17 3 grammar 9 1 reading 18 5`, `çeviri … 6sı doğru 4ü yanlış diğer bölümler 50 doğru 8 yanlış`, `kelime bilgisinde 2 yanlış dil bilgisinde 3 yanlış okumada 5 yanlış gerisi doğru` | tek dersli YDT'de bölümler toplanır; `dil bilgisi` YDT'de gramerdir. Bölüm yanlışlarının ardındaki `gerisi doğru` testin tamamının kalanıdır (80 − yanlış − boş) |
| sınav numarası | `limit ydt 3 deneme 58 12` | sınav adı ile `deneme` arasındaki sayı deneme numarasıdır |
| Roma rakamlı / test bağlamlı numaralı ad | `Tarih-II 10D 1Y`, `sosyal bilimler 2 testinde tarih 9 doğru 2 yanlış`, `sosyal bilimler 1 de tarih 8 doğru coğrafya 4 doğru`, `sosyal 2 kısmında tarih 2'den 10 doğru`, `sosyal-1 bölümünde tarih 8/1 coğrafya 5/1 sosyal-2 bölümünde …` | `-I/-II` rakama çevrilir; tireli başlık (`sosyal-1`, `sosyal bilimler-2`) boşlukluyla aynıdır (20. tur; önce başlık soruluyordu); ayraçlı sonucun `/1`i (`tarih 8/1 coğrafya`) sonraki adın numarası sayılmaz, coğrafya başlığın testine bağlanır; `sosyal bilimler N` başlığı sonraki başlığa kadar numarasız tarih/coğrafyayı N. teste bağlar; ardından `kısım/test/bölüm/oturum/taraf` gelen `sosyal N` aynı başlıktır, sonuçsuz grup ya da sayı değil (`sosyal iki tarafına geçtim`, 13. tur) |
| sınav süresi / saat | `165 dakikalık sınavda`, `180 dakikalık ayt de`, `matematiğe 95 dakika kaldı`, `12.55te bitti`, `sınav 3 saat sürdü`, `2 saat 45 dakika başında oturdum`, `2 saat 45 dakika sürdü` | sınavın süresi (`-lık` + sınav/deneme/TYT…), sürdüğü süre (`sürdü`, `başında`), kalan süre (`kala`, `kaldı`) ve hâl ekli noktalı saat + başlama/bitme yüklemi kayıt dışıdır, sorulmaz. Bileşik süre (`2 saat 45 dakika`) tek süredir: yüklem son parçadan sonra gelse de ilk parça da sınav süresidir (10. tur; 10-sinav-gercekci #128 beklentisi buna göre düzeltildi). `2 saat çalıştım` çalışma süresidir, sorulur |

- Geçmiş kipli kıyas sayısı (`doğruydu`, `netti`, `62ydi`) sıfırlayıcı söz olmasa da kıyası
  bitirir: `hedefim matematikte 35 doğruydu 29 doğru 6 yanlışta kaldım` → Matematik 29/6
  (kıyasın tamamı maskelenip güncel sonuç sessizce düşmez).
- Sonda sayısız yeniden anılan ad yorumdur (19. tur): `türkçe 30 doğru 5 yanlış matematik 20 doğru
  3 yanlış türkçede biraz dikkat hatam olmuş` → Türkçe 30/5, Matematik 20/3. İlk ad sonucuyla hemen
  söylenmişse ders-sonuç düzenidir; 15. turun "baştaki sayısız yorum adı" kuralı (`biyolojiyle
  başladım … 12 doğru 1 yanlış biyoloji`) yalnız ilk adın ardında sayı yokken girer (önce sonuçlar
  bir ad kayıp iki ders yer değiştiriyordu: sessiz yanlış veri).
- Tireli ya da bitişik numaralı ad (`coğrafya-2`, `cog2`) ardında sonuç olmasa da numaralı derstir
  (`coğrafya-2 8 doğru 2 yanlış … coğrafya-2 zordu`); `sosyal bilimler 2` başlığının numaralandırdığı
  sondaki sayısız `coğrafyada dikkat hatam olmuş` da böyle yorum kalır, sorulmaz (19. tur). Boşluklu
  `tarih 2` ardında sayı yoksa eskisi gibi numara sayılmaz.
- Ardından ortaç (`-dık/-diği`) gelen `önceki/geçen/eski/evvelki` kıyas başlatmaz: `önceki
  yazdıklarımı silme üstüne ekle fizik 6 doğru 1 yanlış` Rabi'ye söylenen sözdür, Fizik 6/1
  yazılır (18. tur; önce kıyas sanılıp Fizik düşüyordu).
- Tek etiketin yanına etiketsiz bir sayı eklenmişse (`türkçe 30 doğru 5`) hangisi
  olduğu belirsizdir: parça `anlasilmayan`a gider. Tek çıplak sayı (`türkçe 25`) da öyle.
- `N net` ders ya da grup adının hemen ardındaysa (veya `otuz üç buçuk net çıktı türkçeden`
  gibi sonrasındaki ders adının başka sonucu yoksa) o dersin netidir: kaydedilmez,
  `anlasilmayan`a gider ve toplam net sayılmaz. Ders sonucunun (`d`, `y`) hemen ardındaki
  net de o dersin netidir; `d − y/katsayı` ile tutarlıysa sessizce yutulur, tutarsızsa
  `anlasilmayan`a gider. Sınav adı, `toplam` ya da adsız güncel net toplam nettir.
  Tek dersli şablonda (YDT) ders neti denemenin netidir (`ydt toplam 71,25 net` de).
- Kıyas (`geçen denemeden 5 net fazla`, `geçen hafta 72 netti`), ortalama (`ortalamam 75 net`),
  hedef (`hedefim 95 net`) ve sıralama (`sıralamam 50 bin geliyo`) ifadeleri güncel
  denemenin sonucu sayılmaz ve `anlasilmayan`a atılmaz.
- Sayısız söylenen ad (`kimya yapmadım`, `matematik yok yok önce…`, başlık ya da son kesilme)
  başka veri varken sessizce kayıt dışı kalır; aynı dersin veya grup üye derslerinin hemen
  ardından sonucu veriliyorsa önündeki geçiş/yorum sözü (`sosyale baktım tarih 4 doğru…`,
  `sosyal bilimler 1 testinde edebiyat…`, `abi ydt çok iyi geçti ingilizce 74 doğru…`)
  kayıt dışı kalır. `hiç` + olumsuz fiil, `Fen'i boş bıraktım` ya da
  `hepsini boş` 0/0'dır. Sayı taşımayan belirsiz yorum (`coğrafya şöyle böyle geçti`) ise
  `anlasilmayan`a gider. Mesajda hiç veri yoksa yalın ad kullanıcıya sorulur.
  Sonucu mesajın başka yerinde başka biçimde söylenmiş dersin sayısız anılışı da yorumdur,
  sorulmaz (13. tur): dersin grubu toplu sonuç almışsa (`fen 14 doğru 3 yanlış … normalde
  fizikte hep zorlanırdım`) ya da numarasız `tarih/coğrafya`nın şablondaki iki numaralı
  dersinin de sonucu varsa (AYT Sözel'de `… coğrafyada biraz dikkat hatam olmuş`). Sonucu hiç
  söylenmemiş dersin anılışı (`türkçe 33 doğru … coğrafyada biraz hatam olmuş` TYT'de) sorulmaya devam eder.
- Dikte kaynaklı noktalama (`29. Doğru.`) ve sayı ardındaki homofon (`5 yalnız`) deneme
  kipinde sayı + sonuç etiketine düzeltilir.
- Ders düzeltmesi (`tarih 2 doğru 1 yanlış değil ya tarih ikiden 9 doğru 2 yanlış`) ardından
  yeni bir ders geliyorsa önceki iptal edilmiş sayılır.
- Felsefe Grubu alt dalları (`mantık`, `psikoloji`, `sosyoloji`) ayrı söylenirse `felsefe`
  altında toplanır.
- Hiçbir ada bağlanmayan sonuç (`deneme çözdüm 30 doğru 5 yanlış`, bir dersten sonra
  gelen ikinci doğru/yanlış takımı) bir derse yazılmaz; `anlasilmayan`a gider, öndeki
  dersi düşürmez. Parçada düzeltme sözü (`yok`, `pardon`, `değil`) varsa takımlar ayrılmaz.
- Dersin soru sayısını aşan sonuç (`türkçe 38 doğru 5 yanlış`) kaydedilmez; Rabi
  `fazlaSoru` ile "Türkçe en fazla 40 soru" der (anlaşılmayan değildir; seviye tespit
  şablonunda soru sayısı denemeden denemeye değiştiği için aşım uyarısı verilmez).
- **Boş** yalnız denetime girer, kayda girmez: d + y + b dersin soru sayısına eşit
  olmak zorunda değildir (`matematik 20 doğru 5 yanlış 2 boş` → 20/5), aşarsa
  `fazlaSoru`dur (`fizik 3 doğru 1 yanlış 4 boş`). Boş eksik doğru/yanlışı
  tamamlamaz: `20 doğru 2 boş` → 20/0, `5 yanlış 2 boş` → 0/5. Yalnız boş sonuç
  değildir (`türkçe 2 boş` sorulur); testin tamamı boşsa (`matematik 40 boş`) 0/0.
  Olumsuzu (`hepsini boş bırakmadım`, `tamamı boş değil`) 0/0 değildir.
- Dersi söylenmemiş yalnız boş (`toplam 85 net 10 boş`) başka veri varken sorulmaz;
  mesajda başka veri yoksa sorulur. Ad ile netin arasına giren boş (`türkçe 5 boş 30 net`)
  neti toplam net yapmaz; o dersin netidir.
- `tarih 2 doğru` gibi ad numarası sanılan sayıdan sonra sonuç etiketi geliyorsa sayı sonuçtur.
- Süre (`2 saat çalıştım`) deneme sonucu değildir; sayılara karışmaz, `anlasilmayan`a gider.
  Ancak `70 dakikada bitirdim` gibi bulunma ekli (`-da/-de`) test bitirme süresi
  sınav anlatımıdır, `anlasilmayan` sayılmaz.
- Günlük `N soru çözdüm` kalıbı fiilden sonra gelen ders adını (`…çözdüm bugün
  paragraftan`) ve o çalışmanın sonucunu (`…çözdüm 25 doğru`) da kapsar.
- Günlük `N soru çözdüm` kalıbı sayı ile fiil arasına ders adı aldığında
  (`bugün de 40 soru matematik çözdüm`), fiilden sonra ders adı geldiğinde
  (`…çözdüm bugün paragraftan`) ve o çalışmanın sonucunu (`…çözdüm 25 doğru`)
  da kapsar. Deneme kipinde `N soru DERS çözdüm` Soru Takibi'ne yönlendirilir; fiili paylaşan
  önceki `DERS N soru` parçaları da (`tarihten 20 soru coğrafyadan 20 soru çözdüm`) günlüktür.
  `matematikten 15 soru daha çözdüm` (`daha`) ve `40 soru matematik ve 30 soru paragraf
  çalışmamı kaydeder misin` (`N soru DERS` zinciri, `çalış-` fiili) da günlüktür.
  Ayraçsız zincir (`30 soru tarih 25 soru coğrafya 20 soru felsefe çözdüm`), `N soru daha DERS`
  (`15 soru daha kimya çözdüm`) ve günlük parça ayrıldıktan sonra geride ders adı ya da deneme
  sözü olmadan kalan sonuç (`45 soru geometri çalışmamı kaydeder misin? 6 yanlışım çıktı`) da
  günlüktür (8. tur). Ders ile sayı arasındaki kaynak sözü (`biyoloji ödevinden 30 soru`,
  `kimya fasikülünden 20 soru`, `matematik soru bankasından 40 soru`: ödev, kitap, fasikül,
  föy, kaynak, yazılı, soru bankası, çalışma kâğıdı), zincirde iki parçayı ayıran zaman sözü
  (`sabah 20 soru geometri akşam 30 soru problem çözdüm`) ve ekranın adı (`bugün çözdüğüm
  soruları da soru takibine ekle`) de Soru Takibi'ne yönlendirir (14. tur).
  Günlük anlatım başladıktan sonra konusu ders adı olmayan aynı kalıp (`ingilizceden 60 soru
  çözdüm 6 yanlış sonra 30 soru kelime çözdüm 2 yanlış bir de 25 soru gramer çözdüm`) da
  günlüktür; mastar `okumaktan` YDT `okuma` bölümü sayılmaz (15. tur).
- Deneme kipinde kayıt dışı: 3 ve üstü ders adedi (`yani dokuz dersi de eksiksiz saydım`;
  `coğrafya-1 dersi` ad numarasıdır), ardından sonuç gelmeyen sınav soru adedi (`yani 80
  soruda iyi iş çıkardım`) ve söylenen sonuca yorum `neredeyse full geliyordu` (sonuç yoksa
  ders yine sorulur).
- İlk adın önündeki sahipsiz sonuç, adın ardında yalnız sayısız `gerisi doğru` varsa o adındır;
  sonraki dersler kendi sırasıyla söylense de: `6. 19. ve 33. sorular yanlış türkçede gerisi
  doğru, dinde 2. soru yanlış gerisi doğru` → Türkçe 37/3, Din 4/1.
- Tek dersli YDT'de `ydt netim 68,75 net`, `YDT netimi 73,75 net olarak yazar mısın`
  toplam nettir (adla net arasında `toplam`, `genel` ya da `net-` sözü).

## DİKTE BOZULMALARI (iki kipte)

Telefon konuşma tanımasının gerçek hataları. Önişleme (`lib/sesli-onisleme.ts`)
yalnız tek anlamlı biçimi düzeltir; iki okuması olan dizi çözücüde
`belirsiz-sayi` olur ve o dersin sonucu bütünüyle sorulur (yanlış veri yazmak
anlaşılmayandan kötüdür). Testler: `lib/sesli-dikte-bozulmalari.test.ts`.

| Aile | Örnek | Beklenen |
| --- | --- | --- |
| yazı + rakam karışık sayı | `otuz 2 doğru`, `yirmi 5 soru`, `on 2 soru` | 32 / 25 / 12 (onluk sözcük + tek basamaklı rakam tek sayı) |
| rakam onluk + yazı birlik | `fizik 20 iki soru`, `kimya 20 beş soru` | 22 / 25; yalnız ardından `soru/tane` gelirse (`20 iki yanlış` 20 soru 2 yanlış olabilir, dokunulmaz; `bir` belirteçtir) |
| bölünmüş sayı (iki rakam) | `matematik 20 5 doğru 3 yanlış`, `türkçe 30 ve 2 doğru`, `türkçe 30. 2 doğru` | kaydedilmez, sorulur: 25 mi, 20 soru 5 doğru mu? |
| düşmüş sayı | `Türkçe doğru 4 yanlış` | kaydedilmez, sorulur (4/0 ya da 0/4 uydurulmaz) |
| okunamayan sonuç sayısı | `matematik 20 soru xyz yanlış` | kaydedilmez, sorulur |
| bozuk sayı (etiketten önce) | `dürt yanlış`, `meş yanlış`, `onu doğru onu yanlış`, `onu da doğru`, `bi yanlış bi boş` | 4 / 5 / 10'u / 1 |
| bozuk sayı + bozuk etiket | `dürt yalnız`, `meş yalnız`, `dördü yalnız`, `altısı yalnız`, `4 yanlız` | 4 yanlış / 5 yanlış / 4 yanlış / 6 yanlış; iyelikli sayı (`onu/biri yalnız` zamir olabilir) yalnız metinde önce bir sayı geçtiyse |
| bozuk etiket (sayıdan sonra) | `16 doğum 4 yanlış`, `15 dolu 5 yanlış`, `75 neet`, `seksen iki buçuk neet`, `Üç. Yanlış.` | doğru / net (buçuklu sayıdan sonra yalnız net) / `3 yanlış` |
| bozuk ders adı | `vizik`, `fizi`, `bi oloji`, `ede biyat` (ad tablosu → `DIKTE_BOZULMALARI`); `coğrafi 15` | Fizik / Biyoloji / Türkçe-Edebiyat / Coğrafya |
| gerçek sözcüğe bölünen ders adı | `kimi ya 24 soru`, `fiziki 22 soru`, `edebi 28/4`, `kimi ya meş doğru`, `fiziki değil kimi ya 22 soru`, `tariften 24 soru`, `tarif 4 doğru 1 yanlış`, `tarif bir sekiz doğru`, `tarif iki 8 doğru` | Kimya / Fizik / Edebiyat / Tarih (`tarif`, `tariften`, `tarifte`: h → f kayması) **yalnız** ardından sayı ya da `değil` + ders adı gelirse; `tarif`te ardında başka sayı olan `bir` AYT test numarasıdır (14. tur). `kimi ya geldi kimi gelmedi`, `fiziki olarak yoruldum`, `edebi bir dili var` veri değildir (yalın `bir` sayı sayılmaz) |
| noktalı bozuk sayı | `Dürt. Yanlış.`, `Meş. Doğru.` | 4 yanlış / 5 doğru |
| harf okunuşu + bir de | `türkçe 20 soru 18 de 2 ye bir de coğrafya 16 soru 15 de 1 ye` | `N de M ye` çiftleri tek tek açılır; üçüncü `de` (`bir de`) bağlaçtır, öndeki iki açılım korunur (15. tur) |
| `ikisini de` | `ikisini de bitirince …` | yazıyla `ikisini` yalnız ardında sonuç etiketi varsa sayıdır (15. tur) |
| yanlış duyma / yazım tablosu | hitap `Ruby`, `Robbie`, `Robi`, `Rabiya`; sınav `tiyete`, `teye te`, `eyete`, `ayede`, `yedet`, `yede te`; ders `matametik`, `matemitik`, `jeometri`, `geometi`, `proplem`, `problen`, `prob lem`, `bioloji`, `coğrafia`, `corafiya`, `edebiyet`, `türçe`, `parakraf`, `para graf`, `ingilice`, `ingilisce`, `felsafe`, `dinkültürü`, `fi zik`, `sosyel`, `social`; konu `trigo`, `entegral`, `logoritma`; etiket `yalış`, `yanılş`, `toğru` | hepsi Türkçe sözcük olmayan biçimlerdir; gerçek sözcük olan adaylar (`Arap`, `abi`, `teyit`, `ayet`, `hayat`, `program`, `müzik`, `ben/sen`…) eklenmez |
| YDT bölümü | `gramer 15 doğru 2 yanlış kelime 18 doğru…` | tek dersli YDT'de bölümler toplanır |
| yarım kalan söyleyiş | `fizik 20 fizik 20 soru 4 yanlış`, `Türkçe Türkçe 32 Türkçe 32 doğru Türkçe 32 doğru 4 yanlış`, `Matematik 20. Tamam. Matematik 24 doğru 8 yanlış` | yalnız son, tam söyleyiş |
| noktalı yeniden başlama | `30 soru çözdüm 20. 24 doğru` | 24 doğru |
| önce sayı sonra ders | `kırk soru çözdüm Türkçe'den kırk soru 2 yanlış` | Türkçe 40/38/2 (tek kayıt) |

Sınırlar:
- Bölünmüş sayı yalnız yuvarlak onluk (10–90) + tek basamak + `doğru`dur. `fizik 20 2 yanlış`
  yerleşik toplam + yanlış okumasıdır, dokunulmaz.
- `onu` zamir, `bi` belirteç olabilir: yalnız ardından sonuç etiketi geliyorsa ve metinde
  daha önce bir sayı geçmişse sayıdır (`onu doğru yaptım` tek başına sonuç değildir;
  `bi doğru dürüst`, `bi 20 daha` dokunulmaz).
- `doğum`, `dolu`, `coğrafi` gerçek sözcüktür: `doğum`/`dolu` yalnız sayıdan sonra ve
  ardından başka bir sayılı sonuç gelirken, `coğrafi` yalnız ardından sayı gelirken düzeltilir.
- Yarım kalan söyleyiş: önceki parça aynı dersle başlayan sonraki parçanın öneki olmalıdır
  (sonunda yalnız `tamam`, `yani` gibi dolgu kalabilir; son sayı yuvarlaksa aynı onluktan
  sayıya tamamlanabilir). Araya `sonra`, `bir de` girerse ya da sonraki parça `daha` ile
  sürerse ayrı çalışmadır.
- `yalış` yalnız eksiz düzeltilir: ekli gölgesi `yalısı` (yalı) ile çakışır.
- `Türkçe doğru 4 yanlış`ta etiket önde okunmaz: 4'ün ardında kendi etiketi cümleyi kapatıyor.
  `doğru 30 yanlış 5` ve `doğru 30 yanlış yok` önden etiketlidir.

## BAĞLAM (kip verilmediğinde eski karma çözüm)

Deneme çerçevesi açıldıktan sonra gelen ders sonuçları denemeye aittir. Çerçeve
yalnız açık günlük geçişle (`ayrıca/bir de/onun dışında N soru çözdüm`,
`günlük`, `test çözdüm`, `deneme dışında`) veya yeni bir deneme çerçevesiyle
kapanır. Denemeden önceki sonuçlar günlük soru kaydıdır. `20 doğru 20 yanlış
Türkçe yaptım` biçiminde fiilden önce gelen sonuçlar da Türkçe deneme sonucudur.

Kipli sohbette bu eski geçiş kuralı uygulanmaz: sohbetin ekranı bağlamı baştan
belirler. Böylece deneme ile günlük çalışma aynı birikimde karışmaz.

## SOSYAL ve FEN (toplu)

Yalnız deneme bağlamında `sosyal`/`fen` ve `sosyalden`/`fenden` toplu sonuçtur: Sosyal; tarih,
coğrafya, felsefe, din ve AYT tarih/coğrafya varyantlarını; Fen ise fizik,
kimya ve biyolojiyi kapsar. Şablonda en az iki üye ders bulunmalı; doğru +
yanlış grup soru toplamını aşmamalıdır. `Sosyalden 15 doğru 2 yanlış` toplu olarak
kaydedilir; `Sosyalden 12 net` ise doğru/yanlış bilinmediği için açıklama ister.
Toplu sonuç ile aynı grupta ayrı ders sonucu birlikte söylenirse ikisi de
korunur ve Rabi bu çakışmayı belirtir. Günlük soru takibinde Sosyal/Fen ders
değildir; Rabi öğrenciden hangi dersi kastettiğini sorar.

## TÜRKÇE VE EDEBİYAT EŞİTLİĞİ (Emre'nin kuralı)

Emre'nin kuralı: "Edebiyat da Türkçe de Türk Dili ve Edebiyatı da aynı şey."
Ad tablosunda (`lib/sesli-adlar.ts`, `SESLI_AD_TABLOSU`) Türkçe ailesi (`türkçe`,
`edebiyat`, `türk dili ve edebiyatı`, `tde`, `paragraf`, `dil bilgisi` ve ekli biçimleri)
TEK ailedir ve ders kimliği adaylarına hem `'turkce'` hem `'edebiyat'` girer:

- **Deneme kipinde:** Seçili şablonda hangisi varsa ona yazılır:
  - TYT'de `turkce`
  - AYT EA / Sözel ve seviye tespitte `edebiyat`
  - İkisi birden olan şablon varsa söylenen ada en yakın olan (`edebiyat` / `tde` → `edebiyat`; `türkçe` / `paragraf` → `turkce`)
  - Hiçbiri yoksa (AYT Sayısal, YDT) denemede yok (`denemedeYok`) listesine görünen ad olarak `'Türkçe'` yazılır.
- **Soru kipinde:** Hepsi kanonik `'Türkçe'` dersine yazılır.

## SOHBET

`merhaba/selam`, hâl sorma, teşekkür, veda, çalışmadım, moral, onay, bitti
ve yardım niyetleri veri çözümünden bağımsız tanınır. Niyetin yanında veri
varsa kısa karşılama özetin başına gelir; veri yoksa yalnız samimi kısa cevap
verilir, "anlayamadım" denmez. `merhaba abi`, `bu arada`, `neyse` ve `işte`
dolgu veya sohbet sözüdür; çözülemeyen parça sayılmaz. Kısa kapanış kalıpları
(`tamam bu kadar`, `hayır başka yok`, `yok o kadar`, `şimdilik bu kadar`, `başka
bir şey yok`) `bitti` niyetidir. Deneme kipinde veri ve ders adı olmadan
söylenen sınav/tür sözü (`tyt'ye girdim`, `denemeye girdim`) seçili şablonla
tür onayı verir.

Klavye kısaltmaları sohbet kurallarında da açılır (`bgn hic soru cozmedm` çalışmadım,
`baska bise yok bgnluk bu kdr tmm` bitti, `rabi orda misin duyuyo musun` orada — önişlemedeki
WhatsApp kısaltması ve fiil eki kuralı, 17. tur). Kapanışın sonunda bir onay (`… bu kadar tamam`),
onay dizisinde dört söz (`evt evt tmm anlaştık`), ad listesi + `yok`un ardında zaman sözü
(`tarih coğrafya yok bugün`) ve sonda ünlem parçacığı (`boşver onu geçelim ya`, `be`, `valla`)
niyeti değiştirmez (17. tur).

Veri taşımayan kısa cevaplar da niyettir, "anlayamadım" almaz, kaydı değiştirmez ve
bağlamı korur (araya girdiklerinde önceki soru/kayıt bağlamı kopmaz). Rabi'ye istek ve
sorular (12. tur, `istekNiyeti`) yalnız rakamsız mesajda tanınır; rakam varsa takip ve
düzeltme kurallarına bırakılır. `bugünlük bitti`, `tamam hepsi bu kadar bugünlük bitti`
de `bitti` niyetidir:

| Niyet | Örnek | Cevap |
| --- | --- | --- |
| bilmiyorum | `bilmiyorum tam saymadım`, `kaç yanlış hatırlamıyorum`, `yanlışları sonra söylerim` | hatırlayınca söylersin |
| geç | `geç`, `onu geç`, `pas`, `boşver` | geçilir; sorulan dersin bağlamı **kapanır** |
| bekle | `hmm`, `ıı`, `bi dakika`, `dur bakayım`, `tamam buldum karneyi`, `dur bir dakika kitapçığı açayım` | bekliyorum / dinliyorum. Mesaj başında ya da `dur/bekle/ya/abi/tamam`dan sonra yalın `bir dakika/saniye` beklemedir, süre değildir; ardından `kala/kaldı/sürdü/önce/daha` ya da sayı gelirse süredir (11. tur) |
| klavye kısaltması | `slm`, `mrb` (selam); `tşk`, `eyv`, `saol` (teşekkür); `tmm`, `ok`, `evt` (onay); `kaçtım`, `gidiyorum` (veda) | ilgili niyet |
| ad + yok | `tarih coğrafya yok`, `fen yok`, `kimya yapmadım`, `kimyaya bakmadım bile`, `fiziğe daha girmedim`, `tarih 2 coğrafya 2 yok` | çalışmadım ailesi; denemede "Tamam, Tarih ve Coğrafya yok." Deneme kipinde de anlaşılmayan üretmez (çözücü: yalnız ad + bağlaç + olumsuz söz, rakam yok; `bile/daha` pekiştirmedir, olumsuzun nesnesi olan zamir (`onlara bakmadım`, 16. tur) artıktır; numaralı testleri olan şablonda ad numarası rakam sayılmaz — 11. tur). Sonuç sözüyle gelen olumsuz yüklem (`türkçenin çoğu doğru geldi ama kaç yanlışım var bakmadım`) çalışmadım değildir (16. tur) |
| plan (deneme) | `Ruby yarın ydt denemesine giricem`, `yarın ayt sayısal denemesine gireceğim` | rakamsız gelecek zaman plandır; YDT şablonunda `ydt` ders adı da olduğu hâlde anlaşılmayan değildir |
| çoklu kapanış / onay / geç | `tamam bu kadar şimdilik bu kadar`, `evet evet tamam`, `pas geçelim onu` | aynı niyet; 1–3 onay sözü, art arda iki kapanış, `geçelim` + `onu/bunu` |
| kalanı boş (deneme) | `diğerlerini boş bıraktım`, `gerisi boş` | bitti; boş ders kaydı yazılmaz |
| kayıt sorusu | `kaydettin mi rabi`, `yazdın mı hepsini`, `sonuçları yazdın mı hepsini`, `ekledin mi` | söylenenlerin özet kartında durduğu, `Kaydet`e (denemede `Denemeye geç`e) basınca kaydolduğu söylenir; Rabi birikimi görmediği için kartta ne olduğunu iddia etmez. Veri yanında söylenirse cevap yalnız veri özetidir |
| net sorusu | `kaç net yaptım sence`, `netim kaç` | denemede net ders ders doğru/yanlıştan hesaplanır, örnekle istenir; soru kipinde ne çözüldüğü sorulur. Veri yanında söylenirse yalnız veri özeti |
| silme isteği (12. tur) | `dünkünü sil`, `son eklediğimi silebilir misin`, `hepsini temizle baştan başlayalım`, `yanlışlıkla gönderdim iptal eder misin`, `son eklediğim dersi kaldırır mısın` | Rabi sohbetten silemez: özet kartında satırın ✕'iyle silineceği söylenir, soru sorularak sohbet sürer (birikim değişmez) |
| kapatma sorusu (12. tur) | `kaydetmeden kapatırsam hepsi gider mi`, `kaydetmeden çıkarsam silinir mi` | `Kaydet`e (denemede `Denemeye geç`e) basmadan kapatınca anlatılanların silindiği, kapatırken ayrıca sorulduğu söylenir |
| özet sorusu (12. tur) | `kaç soru yazdın`, `az önce ne kaydettin`, `hangi dersleri ekledin listeler misin`, `toplam kaç soru oldu şimdi`, `hangi dersler eksik kaldı` | Rabi birikimi göremez; anlatılanların özet kartında olduğu söylenir |
| sitem (12. tur) | `neden anlamadın`, `beni hep yanlış anlıyorsun`, `sesimi neden kesiyorsun` | özür + örnek cümle; ses/kesme sözünde dinlemeyi telefonun kestiği, kısa parça ya da yazı önerilir |
| düzeltme sorusu (12. tur) | `yanlış yazdın nasıl düzeltebilirim`, `yanlış girdim nasıl düzeltebilirim` | kartta satıra dokunarak ya da `fiziği 25 yap` (denemede `yanlış 6 olacak`) diyerek |
| geçmiş / hedef / tür / boş / okut (12. tur) | `dünkü kayıtlarımı görebilir miyim`, `önceki denememle kıyaslar mısın`; `bugünkü hedefime ne kadar kaldı`; `deneme türünü değiştirebilir miyim`; `boşları da söylemem gerekiyor mu`; `karneyi okutup girebilir miyim`; `toplam neti sen mi hesaplıyorsun` (net) | geçmiş Soru Takibi'nde / Denemeler'de; hedef kalanı Soru Takibi veriyorsa söylenir (`Bugünkü hedefine 20 soru kaldı.`), yoksa uydurulmaz; tür sohbet boyunca sabit; denemede boş gerekmez; kâğıt deneme eklerken `Okut` ile |
| hitaplı / birleşik söyleyiş (10. tur) | `rabi beni duyuyor musun`, `dinliyor musun`, `orda mısın` (orada); `moralim yerlerde`, `çalışasım gelmiyor` (moral); `aynen öyle tamam`, `anlaştık tamam` (onay); `başka bir şey yok bugünlük bu kadar`, `başka ders yok bu kadar yeter` (bitti); `boşver onu geçelim`, `onu boşver geçelim` (geç) | baştaki/sondaki hitap (`rabi`, `ruby`…) ve ilk iki sözcükten sonra gelen hitap (`tamam rabi bugünlük bu kadar başka bir şey yok`, 16. tur) niyet desenine bakılmadan atılır; atlama sözleri art arda gelebilir |
| istek genişlemesi (18. tur) | silme: `geri al`, `baştan alalım`, `sıfırlar mısın`, `listeden çıkarır mısın`; düzeltme: `güncelleyebilir misin`, `nereden değiştireceğim`, `düzeltebilir miyiz`, `güncellemek istiyorum`; özet: `özetle`, `özet çıkarır mısın`, `sayar mısın`, `söyler misin`, `ne kadar soru girmiş oldum`, `hangi dersler görünüyor`, `hangi dersleri söylemedim`; kayıt: `nereye kaydoluyor`; boş: `boş bıraktıklarımı tek tek söylemek zorunda mıyım`; kapatma: `çıkarsam yazdıklarım uçar mı`; geçmiş: `dünküne ekler misin`, `dün olarak kaydedebilir miyiz`, `geçen haftaki denemeye yazabilir miyiz`; net: `neti söylemesem kendin hesaplıyor musun`; yardım: `sadece ders adını söylesem olur mu`, `konu adını desem anlar mısın` | ilgili istek cevabı. `özet çıkar` silmeden önce okunur (`listeden çıkar` silmedir). Başka güne yazma isteği geçmiş cevabını alır: Rabi açık günü yazar, öbür günler kendi ekranındadır |
| sitem genişlemesi (18. tur) | `yine anlamadın`, `hep eksik yazıyorsun`, `beni hiç dinlemiyorsun`, `beni duymuyor musun`, `hiçbir şeyi doğru almıyorsun`; ses: `ses gitti mikrofona basıyorum algılamıyor`, `mikrofon bozuldu`, `sesim yarıda kesiliyor`, `yarıda kesiyorsun` | yüklem ikinci tekil kişide olmalı (`anlamıyorum bu konuyu` sitem değil); ses/mikrofon sözü yakınma fiiliyle gelir ve "telefon dinlemeyi kesebiliyor, kısa parça ya da yazı" cevabını alır |
| kip sorusu (18. tur, yeni niyet `kip`) | `deneme mi soru mu seçeyim`, `soru mu deneme mi`, `burası doğru yer mi` | soru kipinde "Burası Soru Takibi…", deneme kipinde "Burası Denemeler…": hangi sohbette olduğu ve öbür işin yeri söylenir; çözücü `deneme` sözünü deneme çerçevesi saymaz (Denemeler'e yönlendirmez) |
| sevinç (18. tur, yeni niyet `sevinc`) | `harika gitti`, `kendimle gurur duyuyorum`, `keyfim yerinde/tavan`, `enerjim tavan`, `kafama yattı`, `çok mutluyum`, `süper hissediyorum`, `kendime güvenim geldi`, `beklediğimden iyi`, `istediğim gibi geçti`, `uçtum` | sevinç paylaşılır, ne çözüldüğü (denemede ders ders sonuç) sorulur. Veri yanında söylenirse yalnız veri özeti. Desenler olumlu yüklemle biter; `iyi geçmedi` buraya düşmez |
| moral / plan / çalışmadım / bitti genişlemesi (18. tur) | moral: `moralim acayip bozuk`, `çalışasım hiç yok`, `panikliyorum`, `başım çatlıyor`, `kafam basmadı`; plan: herhangi bir fiilin gelecek eki (`kasacağım`, `başlayacağım`, `tekrar edeceğim`) ve çalışma fiilinin geniş zamanı (`çözerim`, `yaparım`, `bakarım`); çalışmadım: `hiç soru açmadım`, `kimyaya hiç dokunmadım`; bitti: `bu kadar yeter başka eklemeyeceğim`, `tamamdır bu kadar`, `diğer derslerin hepsini boş bıraktım` | ilgili niyet. Gelecek eki taşıyan ad (`bacağım`, `kucağım`) plan değildir; `sonra bakarım` bilmiyorum niyetidir (önce o denenir) |

Denemeler sohbetinde günlük soru girme isteği (`bugün çözdüğüm soruları da
gireyim`, `soru takibine de ekle`) Soru Takibi'ne yönlendirilir.

Çalışmadım ailesi olumsuz fiil kökünden tanınır (`çöz/çalış/bak/gir/yap/oku` +
`-medim`/`-emedim`: `çözemedim`, `çalışamadım`, `kimyaya bakmadım`); `bugün/hiç
soru yok` da bu ailedendir (`bugün soru yok konu çalıştım` → takdir). Tek başına
`soru yok` / `başka soru yok` ise kapanıştır (`bitti`). Cevap bağlama
göre değişir: `konu çalıştım` takdir, `denemeye girmedim` deneme yok, tek ders
anılmışsa o ders. Gelecek zaman (`gireceğim`, `çözeceğim`, `giricem`) ve varsayım
(`yarın 50 fizik çözsem yeter mi`, `yapsam`) sonuç değil plandır.

## TAKİP (çok mesajlı sohbet)

Çözücü her mesajı tek başına okur; önceki mesaja bağlama `lib/sesli-sohbet.ts`
(`takipMesajiniBagla` + `sonrakiBaglam`) içindedir ve yalnız tek anlamlı durumlarda yapılır:

| Önceki | Takip | Sonuç |
| --- | --- | --- |
| `matematik` / `bugün geometri çalıştım` / `bir de kimya` (sayısız ders) | `40` / `25 soru` / `eee 30 tane çözdüm` / `toplam 26 soru` | Ders 40 / 25 / 30 / 26 (kurallarla doğru/yanlış) |
| `matematik 40 fizik` (veri + sayısız ders) | `25` | ilk veri kaydedilir, Rabi eksik dersi sorar; `25` Fizik'e yazılır |
| `40` (soru kipi) | `matematik` | Matematik 40 |
| `30 doğru 5 yanlış` (deneme) | `türkçe` | Türkçe 30/5 |
| `kimya` (deneme) | `8 doğru 2 yanlış`, `8 2` | Kimya 8/2 (soru sayısını aşarsa bağlanmaz) |
| `eee türkçe otuz` (deneme, ders + tek sayı) | `otuz doğru beş yanlış` | "Türkçe 30 doğru mu?" sorusundan sonra Türkçe 30/5 |
| `matematik 40` (tek ders, sonuçsuz; soru kipi) | `5 yanlış`, `5 i yanlış`, `hepsi doğru` | sonuç o derse yazılır |
| tek derslik kayıt | `yok 30 değil 35` / `yok 25 değil 27` / `yok 5 değil 4` | son kayıtta eski sayı tek yerde (toplam/doğru/yanlış) geçiyorsa düzeltilir; boş yoksa (doğru+yanlış=toplam) yanlış değişince toplam sabit kalıp doğru yeniden hesaplanır |
| kayıtta Matematik var | `yok matematik değil fizikti` | kayıt Fizik'e taşınır (Fizik yoksa) |
| kayıtta Fizik var | `fiziği 25 yap` / `olsun` | eklenmez, değiştirilir |
| kayıtta Fizik var | `o fizik değil kimyaydı` / `kimyaydı fizik değil` / `fiziği kimya yap` / `fizik yazmışsın kimya olacak` / `fizik yerine kimya` | kayıt Kimya'ya taşınır (`değil` önceki adı eski yapar, yoksa ilk ad eskidir) |
| tek derslik kayıt | `45 olacak`, `pardon 45`, `yok otuz beş`, `yanlış söyledim 45'ti` | işaretli tek sayı: alan sözü yoksa son kayıtta **en son söylenen alan** (toplam/doğru/yanlış) düzeltilir |
| tek derslik kayıt | `yanlış 6 olacak`, `28 doğruydu aslında`, `pardon 5 yanlış`, `doğru 33 olacak`, `yanlışlar 6'ydı` | söylenen alan düzeltilir (soru kipinde yanlış değişince doğru yeniden hesaplanır) |
| `türkçe 32` (deneme; Rabi "32 doğru mu?" sordu) | `evet` / `doğru 4 yanlış` / `dört yanlış` / `28 doğru 4 yanlış` | 32/0 · 32/4 · 32/4 · 28/4 |
| `fizik` (deneme) | `hepsi doğru` | şablondaki soru sayısı kadar doğru (TYT Fizik 7/0) |
| `Fen.` (deneme, yalın grup) | `11 doğru 6 yanlış` | Fen toplu 11/6 |
| `matematik kırk soru beşi` / `matematik 25 doğru altı` (etiketsiz son sayı) | `yanlış` | iki mesaj tek cümle çözülür: 40/35/5 · 25/6 |

Takip mesajında sayı/sonuç etrafındaki dolgu, `toplam`/`tane`, ayrılmış iyelik
ekleri (`5 i yanlış`) ve olumlu çalışma fiilleri (`çözdüm`, `yaptım`) atlanır;
olumsuz sözler (`yok`, `değil`), süre/test/net birimleri atlanmaz.

Düzeltme işareti: `yok`, `hayır`, `pardon`, `aslında`, `olacak`, `olsun`, `yap`,
`düzelt`, `doğrusu`, `yanlış söyledim/dedim/yazdım`, `özür dilerim` ya da sayı/alan
sözündeki geçmiş eki (`45'ti`, `6'ydı`, `doğruydu`). Soru kipinde sonuçsuz kayda gelen
`3 yanlıştı` düzeltme değil, eksik sonucun eklenmesidir. Son söylenen alan: son sonuç
etiketi; etiketsizse soru kipinde tek sayı toplam, denemede iki çıplak sayının ikincisi
yanlış; son etiket `boş` ise bilinmez.

Yarım cümle birleştirmesi yalnız önceki mesaj hiç veri vermediyse, bir ders/grup adı
içerip etiketsiz sayıyla bittiyse (ya da yalın grup adıysa) ve yeni mesaj sayı ya da
sonuç sözüyle başlıyorsa denenir; birleşik metin tamamen (anlaşılmayansız) çözülmezse
bağlanmaz.

Bağlanmayanlar (belirsiz): iki ders söylenmiş mesajdan sonra dersi söylenmemiş
sonuç; sonucu zaten olan derse işaretsiz ikinci sonuç (`3 yanlış`); denemede dersi
söylenmemiş sonuç (sıradaki dersin olabilir); `N doğru mu?` sorusuna tek `yanlış`
("hayır" da olabilir); kayda sığmayan ya da alanı bilinmeyen düzeltme (Rabi sorar).

## ÖNİŞLEME (yüzey biçimleri)

`lib/sesli-onisleme.ts` → `sesliOnisle`, `duyulaniDuzelt`ten sonra ve çözücüden
önce çalışır. Anlam çıkarmaz; aynı bilginin kısa/bozuk yazımını çözücünün
bildiği kanonik Türkçeye indirir. Emin olunamayan biçime dokunmaz. Çözücünün
anlaşılmayan parçası bu metinden kesildiği için kullanıcı kendi söylediğinin
düzgün yazılmış hâlini görür (`20d5y` → `20 doğru 5 yanlış`).

| Aile | Örnek | Kanonik |
| --- | --- | --- |
| D/Y/B kısaltması (yalnız rakamdan sonra) | `20D`, `20 d`, `20d5y2b`, `türkçe32d4y`, `dğ`/`doğ`, `yn`/`yan`, `bş` | `20 doğru 5 yanlış 2 boş` |
| Etiket önde | `d: 30 y: 5`, `doğrum 30 yanlışım 6`, `doğru sayısı 31`, `yanlışım 3` | `30 doğru 6 yanlış` |
| Harf okunuşu (en az iki farklı harf yan yana) | `30 de 6 ye`, `yirmi de beş ye` | `30 doğru 6 yanlış` |
| Ayraç (ders adından ya da `N soru`dan sonra, iki kipte) | `türkçe 32/4`, `fizik 20-4`, `edebiyat: 18/6`, `40 soru 32/6`, `Temel Matematik (40): 27/9/4` | `32 doğru 4 yanlış` (`27 doğru 9 yanlış 4 boş`) |
| Madde imleri | `1) mat 25 6`, `a) türkçe 33-4`, `1. türkçe 34 5` | imler temizlenir (numaralı `1./2. tarih/coğrafya` hariç) |
| İki çıplak sayı (yalnız deneme kipi, ders adından hemen sonra) | `türkçe 32 4`, `coğrafya 1 5 1` | `32 doğru 4 yanlış` |
| Ayraç (ders adından ya da `N soru`dan sonra, iki kipte) | `türkçe 32/4`, `fizik 20-4`, `edebiyat: 18/6`, `40 soru 32/6` | `32 doğru 4 yanlış` |
| İki çıplak sayı (yalnız deneme kipi, ders adından hemen sonra) | `türkçe 32 4`, `coğrafya 1 5 1`, `sos 15 2 boş 3` | `32 doğru 4 yanlış` (`boş 3` → `3 boş`); ikinci sayı ondalığın başıysa (`tarih 1 7,5 net`, `7 buçuk`) açılmaz |
| Ders kısaltması (ardından rakam gelirse) | `tr`, `edb`, `edeb`, `sos`, `tar`, `trh`, `fel`, `ing`, `biy`, `kmy`, `fzk`; dikte `biyolojik` | tam ders adı |
| Yutulmuş / uzatılmış harf | `doru`, `yanış`, `yalnış`, `yanlş`, `dgr`; `matematiiik`, `soruuu`, `yanlışşş` | `doğru`, `yanlış`, `matematik`, `soru` (3+ ardışık aynı harf teke iner, ikiler korunur) |
| Uzatılmış ikiz son harf | `türkçee`, `beşş`, `matematikk`, `nett` | tekli hâli ders adı, sayı sözü ya da `doğru/yanlış/boş/soru/net` ise teke iner; başka sözcüğün ikizine dokunulmaz |
| Düzeltme | `30 doğru yok yok 32 doğru`, `7 yanlış pardon 6 yanlış`, `40 değil 45 soru`, `fizik 30 yok 35`, `30 değil 35 yanlış söyledim`, `yok yanlış söyledim 25`, `40 dedim ama 45miş aslında`, `matematik yok yok önce fen` | yalnız düzeltilmiş değer |
| Tekrar ve kekeleme | `fizik fizik 20`, `otuz otuz iki`, `30 32 doğru` | tek ders / son sayı |
| Dolgu | `ıı`, `eee`, `hıı`, `hmm` | silinir |
| Sayıdan sonra yanlış duyma | `5 yalnız`, `12 doğrul`, `yirmi dolu dört yanlış`, `yirmi dolu dürt yalnız` | `5 yanlış`, `12 doğru`; `doğum/dolu` yalnız sayı ile `N yanlış/boş` arasında doğrudur, ardındaki sayı/etiket de bozuk olabilir (`dürt yalnız` — 12. tur), öndeki sayı da (`coğ 1 dürt doğum iki yanlış` → 4 doğru 2 yanlış — 13. tur) |
| Bitişik sayı sözü | `ondokuz`, `yirmibeş`, `yüzelli` | `on dokuz`… |
| Nokta bölünmesi | `Türkçe 29. Doğru. 6 yanlış.`, `Matematik 32. Soru. Altı. Yanlış.` | `29 doğru`, `32 soru` (`N. soru` yalnız ardından cümle sonu gelirse adettir; `5. soru yanlış` sıralı sorudur) |
| Önden kısa etiket | `dğ 20 yn 5` | `20 doğru 5 yanlış` |
| Önde bitişik harf | `türkçe 40 d36 y3 b1`, `biyo 15 d15` | `36 doğru 3 yanlış 1 boş`; farklı harfler yan yana ya da önde toplam varsa (tek `d36` dokunulmaz) |
| İç konuşma | `kaç yanlış vardı 8`, `kaçı yanlış 6'sı`, `yanlış kaç 4 boş kaç 1`, `kaç tane 40`, `kimya kaç soru 25`, `50 mi 55 mi 55 tamam 55 soru`, `boş var mı yok`, `hepsi doğru muydu? yok …` / `… evet`, `fizik mi kimya mı` | cevap sayısı sorulan etikete bağlanır (`8 yanlış`, `40 soru`, `55`, `boş yok`, `hepsi doğru`); seçenek sorusu düşer |
| Önde işaret (sayıya bitişik, önü boşluk) | `türkçe ✅34 ❌4` | `34 doğru 4 yanlış` |
| Sesli harfsiz / İngilizce ders adı | `trkce`, `mtmtk`, `tarh`, `cgrf1`, `sru`; `math`, `physics` | tablodaki sade ad (`turkce`, `matematik`, `tarih`, `cografya1`), `soru` (DERS → sesli harfi düşmüş adlar) |
| Tek harf hatası (yalnız ardından sayı gelirse) | `matematk 30`, `cografyda 25 soru` (coğrafyada), `biyoloj28d2y`, `felsfee 20`, `ingilzice 40` | en az yedi harfli tek sözcüklü ad ile arasında tek düzeltme (düşen, eklenen, değişen ya da yer değiştiren bir harf) olan kök + isteğe bağlı `-de/-den` eki → o ad. İlk harf korunur, aday tek derse açılmalı; beş harfli ve daha kısa adlar (`fizik`, `kimya`) girmez, bilinen adın çekimi (`edebiyatı`, `matematiği`) ve tek harf farkıyla gerçek sözcük (`felsefi`) dokunulmaz. İki harf uzaklıktaki sık biçimler (`biyolij`) YANLIS_DUYULAN_ADLAR'a tek tek girer (12. tur) |
| Numaralı ad + bitişik sayı (soru kipi) | `tar22d3y`, `cog16d1y` | soru kipinde numaralı test yoktur: `tarih 22 doğru 3 yanlış`, `cog 16 …` (önce `tar2`/`cog1` ilk rakamı alıp Tarih 5, Coğrafya 7 yazılıyordu). Deneme kipinde `tar1 8/1` numaralı ad kalır (12. tur) |
| İşaret ve liste imleri | `32✔️ 8❌`; satır başı `✅ mat 40`, `❌ fizik`, `1)`, `1.`, `1-`, `a)`, `b)`; parantez içi `(20d 5y)`; satır içi `kim 5/2 ❌ biyoloji` | `32 doğru 8 yanlış`; satır başı ✅/im silinir (önceki satıra yapışmaz, açık `(` içindeki `5y)` korunur), sayısız `❌ ders` yapılmadı sayılır. Sonucu tamamlanmış sayının (`5/2`, `… yanlış`) ardından gelip satırın geri kalanında yalnız ad bırakan ❌ de sonraki dersin imidir, önceki sayının etiketi değil (14. tur) |
| N'de / N'den / üstünden M | `40'ta 35`, `13te 13`, `sosyal 20 de 20`, `20den 18`, `30 üstünden 27` | soru: `N soru M doğru`; deneme: `M doğru` |
| Eşit ayraç (soru kipi) | `20/20`, `full 20/20` | `20 soru hepsi doğru` |
| Baştan tekrar | `matematikten 30 soru çözdüm matematikten 30 soru çözdüm 25 doğru` | tek başlangıç |
| Cümle başı düzeltme | `Fizik 20 soru. Yok, 25 soru.`, `fel 15/12 değil fel 12/3` | yalnız düzeltilmiş değer |
| Dizi düzeltmesi | `kimyadan 30 34 doğru 6 yanlış değil 30 24 doğru 6 yanlış`, `türkçe 35 doğru 3 yanlış değil 34 doğru 4 yanlış 2 boş` | `değil`in iki yanında aynı etiket dizilişinde (çıplak, doğru, yanlış…) en az iki sayı varsa bütün dizi düzelir: `30 24 doğru 6 yanlış`; yeni dizi eskinin devamına yeni etiketli sayı (boş) ekliyorsa da öyle |
| Etiket devri (19. tur) | `kimya 24 soru 7 yanlış yok yanlış 7 değil 4`, `coğrafyadan 20 soru 4 yanlış yaptım yok yanlış 4 değil 2`, `tarih 30 soru 6 yanlış pardon 4`, `türkçe 40 soru 8 yanlış yok yok 6` | etiketsiz yeni sayı düzeltilen sayının sonuç etiketini (`doğru/yanlış/boş`) devralır: Kimya 24/20/4. Etiket silinince `4` çıplak kalıp toplam sanılıyor ya da sonraki derse kayıyordu (sessiz yanlış veri) |
| Art arda işaret (19. tur) | `matematik 26 doğru 6 yanlış değil pardon 28 doğru 5 yanlış` | `değil pardon`, `değil yok` tek `değil` işaretidir; dizi düzeltmesi uygulanır (önce iki işaret sayıya bitişmediği için sorulurdu) |
| Dizi düzeltmesi (öteki işaretler) | `sosyal 14 doğru 4 yanlış dedim ama aslında 16 doğru 2 yanlış`, `türkçe 30 doğru 5 yanlış pardon 28 doğru 6 yanlış` | `değil` dışındaki işarette yalnız iki yanda da bütün sayılar sonuç etiketliyse ve diziliş aynıysa (en az iki sayı) bütün dizi düzelir. `N yanlış dedim ama` → `yanlış` sayının etiketidir |
| Ondalık düzeltme | `toplam netim 79,5 yok yok 82,25 net`, `ydt netim 64,5 yok pardon 68,75 net`, `ydt 60 buçuk değil 63 buçuk net` | ondalık ve `N buçuk` tek sayıdır: 82,25 / 68,75 / 63,5 (parçalanınca 79,82 yazılıyordu, `YDT 60` soruluyordu) |
| Ders düzeltmesinin işareti | `coğrafya 4 doğru 1 yanlış, pardon fizik değil biyoloji 5 doğru 1 yanlış` | `A değil B`nin önündeki işaret o düzeltmenindir, önceki dersi (coğrafya) geri aldırmaz. İşaretten önceki ders A ile aynı dersse (`fizik 24 soru yok yok fizik değil kimya`, `felsefe 15 soru özür dilerim sosyoloji değil tarih`) önceki söyleyiş geri alınır |
| Ders söyleyişini geri alma | `geometri 20. yok ya, geometri 26 soru 5 yanlış`, `felsefe 15 soru özür dilerim din kültürü 15 soru 1 yanlış`, `fizik 24 soru 6 yanlış yok yok fizik değil kimya 24 soru 6 yanlış` | sayıdan hemen sonraki işaretin ardından sayılı yeni ders gelirse önceki dersin bütün söyleyişi düşer. Aynı ders yeniden söylenince her işaret (`yok`, `pardon`…) yeter; başka derse geçişte yalnız güçlü işaret (`pardon`, `özür dilerim`, `yok yok`, `hayır`, `yanlış söyledim`) — tek `yok` (`5 yanlış yok kimya 20`) ve `değil` dokunulmaz. Konu adı da söyleyiştir (`optik 20 soru yok hayır elektrik 20 soru` → 20). Yeni ders `de/da` ile gelirse ekleme sayılır, geri alma yapılmaz (`din kültüründen 15 değil 18 yanlış söyledim, felsefeden de 20 soru` → Din 18, Felsefe 20; `yanlış söyledim` "18 yanlış" okunmaz) |
| Hâlli adla ders düzeltmesi | `pardon fizik değil kimyayı 25 soru çözdüm`, `fiziği değil kimyayı 25 soru`, `kimya değil din kültürünü 20 soru` | belirtme/yönelme hâlli ad (`kimyayı`, `fiziğe`; sonu `k` olan ad `ğ`ye yumuşar) da düzeltmede söyleyiştir; eski ad sorulmaz (16. tur). Dört harften kısa adlar (`kim` → `kimi`) girmez |
| `doğrusu` | `ingilizce 50 soru 10 yanlış doğrusu 7 yanlış 3 boş`, `edebiyat 18 doğru 5 yanlış doğrusu 20 doğru 3 yanlış` | sayıya etiket olarak bağlanmamış `doğrusu`, iki yanı da sonuç etiketli sayıysa düzeltmedir; `20 soru doğrusu 15` (15 doğru da olabilir) dokunulmaz, sorulur |
| Dizi düzeltmesi, önde toplam | `mat 40 soru 34 doğru 6 yanlış değil 32 doğru 5 yanlış 3 boş` | yeni dizinin "eskinin devamı" sayılması yalnız eski dizinin sonuç etiketli kuyruğuyla karşılaştırılır; öndeki toplam (`40 soru`) diziye katılmaz → 40/32/5 |
| Düzeltmeden sonra ayraç | `ydt 62/10 değil 65/8`, `türkçe 30/5 pardon 31/6` | işaretten sonraki ayraç da açılır: 65/8, 31/6 |
| `hepsi doğru muydu` + `yok` | `din 5 doğru hepsi doğru muydu yok 4 doğru 1 yanlış` | iç soru `doğru` sayısından sonra `yok/hayır` ile cevaplanırsa düzeltme işaretidir: Din 4/1 (5/0 yazılmaz) |
| Aynı sonucun yeniden söylenmesi | `paragraf 35 soru 3 yanlış 32 doğru 3 yanlış`, `paragraf 35 soru 3 yanlış hepsi doğru muydu yok 32 doğru 3 yanlış` | aynı etiket aynı sayıyla, arada yalnız başka etiketli sonuçlar (ve `yok/hayır`) varken yeniden söylenirse öndeki düşer: Türkçe 35/32/3. Arada soru adedi varsa (`20 soru 3 yanlış akşam 20 soru 3 yanlış`) iki çalışmadır, dokunulmaz; sayı farklıysa çakışmadır (14. tur) |
| Etiket düzeltmesi | `mat 40 soru 5 yanlış pardon 5 boş 3 yanlış` | işaretten sonra aynı sayı başka sonuç etiketiyle geliyorsa eski etiket düşer: 40/32/3 |
| Yeniden söyleme | `fizik 20 küsur soru çözdüm 20 soru diyeyim 15 doğru`, `40 soru diyelim` | `N diyeyim/diyelim` önceki aynı türden (aynı ders, aynı cümle) yaklaşık sayıyı yuvarlar; tek kayıt: `20 soru 15 doğru` |
| Klavye etiket hatası (17. tur) | `dpgru`, `dofru`, `dorgu`, `dogry`; `yanlsi`, `yamlış`, `yankış`, `tanlış`; ekli `dpgrum` | `doğru` / `yanlış`: Q klavyede komşu tuşa kayan, komşusuyla yer değiştiren ya da (ilk harften sonra) düşen tek harf. Gerçek sözcükler (`doğur-`, `doğdu`, `yanlı`) ve başka kuralın işlediği biçimler (`doğu`, `yanlız`, eksiz `yalış`) üretilmez; ek yalnız tanıdık iyelik/çoğul/ek-fiil ekiyse alınır |
| WhatsApp kısaltması (17. tur) | `bgn`, `bgnluk`, `kdr`, `tmm`, `slm`, `mrb`, `knk`, `nbr`, `evt`, `bise/bisey`, `ckti`, `dgl` | `bugün`, `bugünlük`, `kadar`, `tamam`, `selam`, `merhaba`, `kanka`, `naber`, `evet`, `bir şey`, `çıktı`, `değil`. Yalnız Türkçede sözcük olmayan biçimler; çözücü (`dün … bugün`) ve sohbet (`bu kadar`) kuralları tek yazıma bakar |
| Ünlüsü düşmüş fiil eki (17. tur) | `yaptm`, `çözmedm`, `bakmadm`, `çalıştm`, `girdm`; `gelmiyo`, `duyuyo musun`, `bilmiyom` | dar ünlü büyük ünlü uyumuyla eklenir (`yaptım`, `çözmedim`); `-iyo/-uyo` → `-iyor` (önde en az üç harf: `biyo` dokunulmaz; `-yon` eklenmez: `fonksiyon`, `milyon`) |
| Ekli ünsüz iskeleti (17. tur) | `fzikten`, `trhten`, `cgrfdan`, `mtmtkten` | kök (en çok beş harf) ünsüz iskeleti kuralıyla bir ada açılıyorsa ayrılma/bulunma eki korunur: `fizikten`. Uzun kökün tek harf hatası (`cografyda`) harf hatası kuralına kalır |
| Sayfa kısaltması (17. tur) | `sf 44-59`, `syf. 120` | ardından sayı gelirse `sayfa`; sayfa tuzağına girer, sonuç sayılmaz |
| Başlık satırlı tablo (17. tur) | `DERS SORU DOGRU YANLIS` + `turkce 40 35 3`; `ders \| s \| d \| y` + `fizik \| 20 \| 17 \| 2` | başlık satırı (yalnız `ders/soru/doğru/yanlış/boş/net` ya da `s/d/y/b`, rakamsız) düşer; altındaki satırlar, sayı adedi sütun adedine eşitse etiketlenir (`turkce 40 soru 35 doğru 3 yanlış`). Sayı adedi tutmayan satıra dokunulmaz, tablo orada biter |
| Bilinmeyen ünsüz kısaltma satırı (17. tur, soru kipi) | `mat 30 soru 4 yanlış` + alt satırda `flz 15 soru 2 yanlış`; `türkçe 36/4; kmz 20/2; biyoloji 18/1` | satır başında (ya da `;`/`,` sonrası) ünlüsüz, hiçbir derse/kısaltmaya/birime açılmayan söz + sayı: yazım hatası yüzünden ders belirsizdir. Yalnız o satır sorulur, öteki satırlar kaydedilir (önce bütün mesaj soruluyordu). Satır sonu çözücüde boşluğa indiği için önişleme önceki satırın sonuna `;` koyar |

Sınırlar:
- Soru kipinde `matematik 40 32` belirsizdir (toplam mı doğru mu); dokunulmaz.
- Tek `N de` bağlaçtır (`matematik de 22`, `türkçe 30 da`); harf okunuşu sayılmaz.
- Aralık, kesir ve tarih ayraç değildir: `10-15 soru`, `3/4'ünü`, `12/05/2026`.
- Düzeltme işareti (`yok`, `yok yok`, `pardon`, `hayır`, `değil`, `özür dilerim`,
  `yanlış söyledim/dedim`) ancak bir sayının ya da dersin hemen ardından gelirse
  düzeltmedir; `yanlışım yok`, `hiç yanlış yok` düzeltme değildir. Düzelen öğe,
  işaretten sonra gelenle aynı türden son değerdir; arada ders adı ya da cümle
  sonu varsa düzeltme yapılmaz.
- Ad numarası sanılan sayı (`tarih 2 doğru 2 yanlış değil 3 doğru 1 yanlış`) düzeltmede de
  sonuçtur; ardından sonuç etiketi gelen numara adın parçası sayılmaz.
- `DERS N. tamam. DERS M …` (M, N'nin aynı onluktan devamı değilse) belirsizdir: yeniden başlama
  da olabilir iki ayrı çalışma da; yarım kalan söyleyiş kuralı genişletilmez. Toplanmaz, sorulur
  (8. tur): aynı ders adı, sonuçsuz sayı (`N` ya da `N soru`), `tamam/neyse/peki/ok`, aynı ad +
  yeni sayı ise o dersin kaydı yazılmaz, parça (ikinci söyleyişin sonuçlarıyla, sonraki derse
  kadar) `anlasilmayan`a gider; yanındaki dersler kalır. İkinci söyleyiş `daha` ile sürerse
  (`kimya 15. neyse kimya 19 soru daha`) bilinçli eklemedir, toplanır.
- Rakamla yeniden başlama yalnız yuvarlak sayı + aynı onluktan etiketli sayıdır
  (`30 32 doğru`); `40 30 doğru` toplam + doğru olabilir, dokunulmaz.
  Etiket çoğulsa (`10 11 yanlışlar 5 1 …`) sonraki listenin başlığıdır, yeniden başlama değildir (20. tur).
  Soru adedine genişletilmez: `türkçe 30 34 soru` yeniden başlama da olabilir `20 25 soru (civarı)`
  gibi aralık da; öğrenciler ikiye bölündüğü için sorulur (13. tur).
- Büyük `II` Romen rakamıdır (`Tarih II`), dolgu sayılmaz.
- Çalışma fiilinden önceki `full` zarftır, `hepsi doğru` değil (`bugün full çalıştım`, `full kasıldım`, `full odaklandım`);
  önce sonraki satırın sonucunu bozup mesajı anlaşılmayana atıyordu (12. tur).
- `N de M` yalnız bitişik/kesmeli (`40'ta 35`) ya da N = M iken (`20 de 20`) okunur; M'nin
  ardından yanlış/boş geliyorsa (`32 de 5 yanlış`) ya da M > N ise dokunulmaz.
- Baştan tekrar en az üç sözlük ve sayı içeren aynı dizinin hemen yinelenmesidir.
