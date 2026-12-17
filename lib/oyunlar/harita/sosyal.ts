import type { HaritaOyunu, HaritaTur } from './tip'

// Şemalar özgün, ölçekli harita veya gerçek coğrafi veri değildir.
const akarsuNoktalari = [
  { id: 'A', ad: 'Sol üstteki dağlık alan', x: 14, y: 12 },
  { id: 'B', ad: 'Dağların doğu eteği', x: 32, y: 24 },
  { id: 'C', ad: 'Belirgin kıvrımın kuzeyi', x: 53, y: 13 },
  { id: 'D', ad: 'Belirgin kıvrımın güneyi', x: 58, y: 27 },
  { id: 'E', ad: 'Sağ alttaki yeşil düzlük', x: 72, y: 39 },
  { id: 'F', ad: 'Akarsuyun sağ ucu', x: 86, y: 45 },
] as const

const akarsuCizgileri = [
  { d: 'M0 0 H100 V60 H0 Z', dolgu: '#e9f1db' },
  { d: 'M2 13 L11 4 L20 9 L29 4 L36 11 L29 24 L12 23 Z', dolgu: '#c9bdb0', cizgi: '#786452', genislik: .5 },
  { d: 'M10 9 L15 15 L22 8 M21 12 L26 17 L31 10', dolgu: 'none', cizgi: '#8a7867', genislik: .7 },
  { d: 'M24 18 Q27 23 25 29 Q34 31 42 24 Q36 23 29 20 Z', dolgu: '#d9be8f', cizgi: '#876341', genislik: .5 },
  { d: 'M62 33 Q70 30 79 36 Q83 41 76 43 Q64 46 62 39 Z', dolgu: '#a8ca90', cizgi: '#597c38', genislik: .5 },
  { d: 'M89 0 H100 V60 H83 Q82 54 91 51 Q87 47 83 45 Q89 40 87 36 Q89 24 89 0 Z', dolgu: '#aedbf2', cizgi: '#4585a8', genislik: .5 },
  { d: 'M81 43 L91 44 L94 49 L84 49 L82 46 Z', dolgu: '#d9be8f', cizgi: '#876341', genislik: .5 },
  { d: 'M13 7 Q12 16 27 20 Q39 28 48 19 Q56 13 64 19 Q71 25 61 31 Q63 35 73 37 Q81 38 86 44', dolgu: 'none', cizgi: '#277cac', genislik: 1.8 },
  { d: 'M86 44 Q88 43 91 44 M86 44 Q88 46 91 48', dolgu: 'none', cizgi: '#277cac', genislik: 1.05 },
] as const

const akarsuSorulari = [
  ['Akarsu yüksek eğimde yatağını çoğunlukla derine aşındırıyor. Çentik vadinin oluşmasını beklediğin yeri işaretle.', 'A', 'Yukarı kesimde eğim fazladır. Derine aşındırmanın baskın olduğu yerde dar, V biçimli çentik vadi gelişebilir.'],
  ['Akarsu dağdan ovaya çıkar çıkmaz eğim düşüyor. Kaba çakılların birikmesiyle oluşan koninin yerini işaretle.', 'B', 'Akarsu dağ eteğine vardığında taşıma gücü azalır. Taşıdığı iri malzemeyi bırakarak birikinti konisi oluşturabilir.'],
  ['Kıvrımda akışın daha hızlı olup kıyıyı aşındırdığı tarafı işaretle.', 'C', 'Menderesin dış kıyısındaki akış daha hızlıdır; dış tarafta yanal aşındırma baskındır.'],
  ['Kıvrımın daha yavaş akışlı, kum birikimine elverişli iç kıyısını işaretle.', 'D', 'Menderesin iç kıyısında akış yavaşlar ve kum gibi malzemeler birikebilir. Aynı kıvrımda hem aşındırma hem birikim görülür.'],
  ['Akarsu taştığında, taşınan ince alüvyonun geniş bir düzlükte yayıldığı alanı işaretle.', 'E', 'Taşkın ovasında su yatağından çıkar; yavaşlayan su ince alüvyonu geniş bir alana bırakabilir.'],
  ['Dalgalar, gelgit ve kıyı akıntıları zayıfsa akarsuyun taşıdığı malzemeler nerede delta oluşturabilir? İşaretle.', 'F', 'Delta akarsuyun denize veya göle açıldığı yerde birikir. Akarsu yeterince malzeme taşımalı, dalgalar ve akıntılar birikimi tümüyle uzaklaştırmamalıdır.'],
  ['Bir gözlemde kaba çakılın yelpaze biçiminde biriktiği, hemen yukarısında da belirgin bir eğim kırığı olduğu görülüyor. Gözlem yerini işaretle.', 'B', 'Eğim kırığında akarsuyun taşıma gücünün düşmesi, yelpaze biçimli birikinti konisini açıklar.'],
  ['Eğimli bir yamaç değil, akarsu boyunca uzanan alçak ova gösteriliyor. Su çekilince silt tabakasının kaldığı noktayı işaretle.', 'E', 'Alçak taşkın ovası akarsu taştığında su altında kalır. Akış durulunca askıdaki silt gibi ince tanecikler çökelir.'],
] as const

const olcekSorulari = [
  [25000, 8], [50000, 7], [100000, 4.5], [200000, 3.5],
  [500000, 2.4], [1000000, 6.2], [125000, 4.8], [75000, 3.6],
] as const

const cbsSorulari = [
  ['Belediye olası bir taşkında hangi evlerin su altında kalacağını bulacak.',
    ['Taşkın yayılımı', 'Bina ayak izleri', 'Cadde adları', 'Turistik tesisler'], [0, 1],
    'Bina ayak izleri ile tahmini su yayılımı çakıştırılır; iki katmanın kesişmesi maruz kalan yapıları gösterir.'],
  ['Rüzgâr türbini kurulacak. Kurala göre rüzgâr güçlü olmalı ve yer koruma alanı dışında kalmalı.',
    ['Ortalama rüzgâr hızı', 'Koruma alanı sınırları', 'Yeni bina yaşları', 'Demiryolu istasyonları'], [0, 1],
    'Rüzgâr katmanı elverişli sahayı, koruma sınırı ise dışarıda bırakılacak yerleri belirler.'],
  ['Büyük bir yangın sonrasında mahallelere araçla ulaşılabilen en yakın itfaiye istasyonunu bul.',
    ['Yol ağı ve ulaşım süreleri', 'İtfaiye istasyonları', 'Mahalle konumları', 'Kayaç türleri'], [0, 1, 2],
    'İstasyon ve mahalle konumları, yol ağı üzerinde karşılaştırılır. Kuş uçuşu mesafe gerçek varış süresini vermez.'],
  ['Yıllar içinde hangi orman alanlarının yeni konuta dönüştüğünü bul.',
    ['Eski orman örtüsü', 'Güncel konut alanları', 'Günlük hava durumu', 'Tarım ürünlerinin fiyatları'], [0, 1],
    'Eski orman sınırıyla yeni konut alanının çakıştığı yerler potansiyel değişim alanlarıdır; sonuç sahada doğrulanabilir.'],
  ['Bir bölgede hangi dik yamaçların çıplak kaldığını ve erozyona daha açık olabileceğini belirle.',
    ['Eğim', 'Bitki örtüsü', 'Yıllık okul mezunu sayısı', 'İdari bina konumları'], [0, 1],
    'Bu ön taramada diklik ve örtüsüzlük birlikte aranır. Erozyonun kesin değerlendirmesi ayrıca yağış ve toprak gibi veriler ister.'],
  ['Bir ilçedeki nüfus yoğunluğunu mahalle bazında haritaya aktar. Mahalle nüfusu bilgisi mahalle koduyla veriliyor.',
    ['Mahalle sınırları ve yüzölçümleri', 'Mahallelerin toplam nüfusu', 'Yol isimleri', 'Restoran yorumları'], [0, 1],
    'Yoğunluk, nüfusun alana bölünmesidir. Tablo mahalle koduyla harita sınırlarına bağlanır.'],
  ['Bir bölgede sulanan tarlalarla yaz sonunda yeşil kalan tarlaların ne ölçüde çakıştığını incele.',
    ['Sulanan tarla sınırları', 'Yaz sonu bitki örtüsü göstergesi', 'Hastane konumları', 'Belediye vergi bölgeleri'], [0, 1],
    'Sulama sınırları ve uydu görüntüsünden elde edilen bitki örtüsü göstergesi birlikte okunur. Çakışma tek başına nedensellik kanıtı değildir.'],
  ['Heyelan tehlike bölgesinin içinden geçen yol kesimlerini tespit et.',
    ['Heyelan tehlike bölgeleri', 'Karayolu güzergâhları', 'İlçelerin nüfus piramitleri', 'Turizm geliri'], [0, 1],
    'Tehlike bölgesiyle yol çizgilerinin kesişmesi, risk değerlendirmesi gereken kesimleri işaretler.'],
] as const

const piramitSorulari = [
  ['Bir kasabada 0–14 yaş %34, 15–64 yaş %58, 65+ yaş %8. Genç ve yaşlıların toplam payını yüzde olarak yaz.', 42, '%34 + %8 = %42.'],
  ['Bir kentte 0–14 yaş %16, 15–64 yaş %61, 65+ yaş %23. En genç ve en yaşlı gruplar arasındaki fark kaç yüzde puan?', 7, '%23 − %16 = 7 yüzde puan.'],
  ['Bir piramitte 20–24 yaş grubunun kadın payı %4, erkek payı %5. Toplam nüfustaki bu yaş grubunun payı yüzde kaç?', 9, 'İki pay da toplam nüfusa göre verildiği için %4 + %5 = %9.'],
  ['2000’de 65+ grubunun payı %6, 2025’te %12. Bu pay kaç yüzde puan arttı?', 6, '%12 − %6 = 6 yüzde puan. Başlangıca göre yüzde artış ise farklı bir ölçüdür.'],
  ['Toplam nüfus 20.000. 65+ grubunun payı %15 olduğuna göre bu grupta kaç kişi var?', 3000, '20.000 × 15 ÷ 100 = 3.000 kişi.'],
  ['40.000 kişilik bir ilçede 6.000 kişi 0–14 yaş grubunda. Piramidin bu yaş grubunun toplam payı yüzde kaç?', 15, '6.000 ÷ 40.000 × 100 = %15.'],
  ['Bir nüfus piramidinde 0–14 yaş %22, 65+ yaş %13. Geriye kalan 15–64 yaş grubunun payı yüzde kaç?', 65, '100 − 22 − 13 = %65.'],
  ['Bir kasabada 0–14 yaş payı 2010’da %28, 2025’te %19. Piramidin taban payı kaç yüzde puan daraldı?', 9, '%28 − %19 = 9 yüzde puan.'],
] as const

const afetSorulari = [
  ['Deprem', ['Riskli binanın taşıyıcı sistemini güçlendir', 'Okulda deprem tatbikatı yap', 'Enkazdaki canlıya güvenli erişim sağla', 'Afetzedelere kalıcı konut sağla'],
    'Güçlendirme hasarı azaltır; tatbikat hazırlıktır. Kurtarma müdahale, kalıcı konut iyileştirmedir.'],
  ['Sel', ['Taşkın yatağını yapılaşmaya kapat', 'Tahliye güzergâhını önceden duyur', 'Mahsur kalanları eğitimli ekiple tahliye et', 'Yıkılan köprüyü daha dayanıklı biçimde yeniden kur'],
    'Yapılaşma kısıtı maruziyeti azaltır. Plan, kurtarma ve yeniden inşa farklı evrelerdir.'],
  ['Heyelan', ['Yetkili uzmanların önerdiği yamaç drenajını kur', 'Erken uyarı ve haberleşme planını prova et', 'Heyelan sonrası tehlikeli yolu geçici olarak kapat', 'Hasarlı konutların uzun vadeli güvenli taşınmasını sağla'],
    'Drenaj tehlikeyi azaltmaya, prova hazırlığa, ilk güvenlik müdahalesi müdahaleye, kalıcı taşınma iyileştirmeye örnektir.'],
  ['Orman yangını', ['Yerleşim yakınında onaylı yanıcı madde yönetimini uygula', 'Tahliye öncesi ulaşım ihtiyacı olanları planla', 'Acil barınma merkezine tahliye edilenleri ulaştır', 'Yanan alanın ekosistemini uzman planıyla uzun vadede onar'],
    'Yangın yükünün yönetimi risk azaltma, hazırlık planı olay öncesi, tahliye operasyonu olay sırası, onarım olay sonrasıdır.'],
  ['Kıyı taşkını', ['Kıyı sulak alanını koruyarak dalga etkisini azalt', 'Erken uyarı mesajlarını göndermeyi dene', 'Su basan sokaklara girişleri acilen durdur', 'Bozulan su altyapısını dayanıklı hâle getirerek yenile'],
    'Doğal tampon risk azaltır; uyarı denemesi hazırlıktır. Olay sırasındaki kapatma müdahale, uzun vadeli yenileme iyileştirmedir.'],
  ['Şiddetli kış', ['Hassas yapıların ısı yalıtımını kalıcı olarak güçlendir', 'Kış öncesi ekip ve malzeme listesini güncelle', 'Kar nedeniyle mahsur kalanlara yardım ulaştır', 'Hasarlı enerji hatlarını uzun vadeli standartlarla yenile'],
    'Her eylemin zamanına ve amacına bak: riski azaltmak, hazır olmak, acil ihtiyaç karşılamak, kalıcı hizmeti geri getirmek.'],
] as const

const isyanSorulari = [
  ['Celali baskısının arttığı bir yörede Büyük Kaçgun’a giden zinciri kur.', ['Silahlı grupların kırsalda baskısının artması', 'Köylülerin tarım alanlarını terk etmesi', 'Yerel üretimin azalması'],
    'Güvenlik kaybı köylünün toprağı bırakmasına yol açtı. Göç, üretimdeki düşüşü ağırlaştırdı.'],
  ['Kapıkulu ödemelerinden doğan gerilimi bir neden-sonuç zinciri olarak kur.', ['Askerin parasının satın alma gücünün düşmesi', 'Askerlerin ödeme koşullarına itiraz etmesi', 'Merkez yönetiminin siyasi baskıyla karşılaşması'],
    'Ödeme gerilimi askerî tepkiyi büyütebilir; tepki de başkentte siyasi baskı yaratabilir.'],
  ['Bir eyalette merkezî denetimin gevşemesinden doğan zinciri kur.', ['Merkezin taşra üzerindeki denetiminin zayıflaması', 'Yerel yöneticinin daha bağımsız davranması', 'Merkezle açık bir otorite çekişmesinin ortaya çıkması'],
    'Denetimin zayıflaması tek başına her yerde isyan üretmez; burada verilen senaryoda yerel güçlenme aracı adımdır.'],
  ['İsyan bağlamında kamu gelirinin düşüşünü açıklayan zinciri kur.', ['Kırsalda can ve mal güvenliğinin bozulması', 'İşlenen toprağın ve hasadın azalması', 'Yerel tarımsal vergi tabanının daralması'],
    'Verginin toplandığı üretim tabanı daralırsa kamu geliri de baskı altına girer.'],
  ['II. Osman’ın son dönemindeki neden-sonuç bağını verilen adımlarla kur.', ['II. Osman’ın askerî düzende değişim hedeflemesi', 'Merkez askerlerinin ayaklanması', 'II. Osman’ın tahttan indirilip öldürülmesi'],
    'Askerî reform girişimi dönemin geriliminin bir parçasıydı; son adım 1622’deki ayaklanmanın sonucudur.'],
  ['II. Osman’dan sonraki Abaza Mehmet Paşa isyanı örneğini zaman sırasına koy.', ['II. Osman’ın öldürülmesi', 'Abaza Mehmet Paşa’nın taşrada başkaldırması', 'Olayın eyalet isyanlarına tarihsel örnek olması'],
    'Erzurum valisi Abaza Mehmet Paşa, II. Osman’ın öldürülmesini öne sürerek isyan etti; bu başkentte başlayan bir kapıkulu isyanı değildi.'],
] as const

const tarihciSorulari = [
  ['Bir kentin 1890’daki nüfusunu inceliyorsun. Olayla doğrudan ilişkili birinci el belgeleri seç.',
    ['1890 tarihli nüfus cetveli', '1890’dan kalma hane sicili', '2020’de yazılan nüfus tarihi kitabı', 'Günümüz turizm broşürü'], [0, 1],
    'O döneme ait cetvel ve sicil birinci el kanıttır. Sonradan bu belgelere dayanarak yazılan çalışma ikincil kaynaktır.'],
  ['Bir arşiv belgesinin gerçekten iddia edilen dönemde üretilip üretilmediğini sınamak için yapılacak dış eleştiri işlemlerini seç.',
    ['Kâğıdın ve filigranın döneme uyumunu araştır', 'Mührü dönemin doğrulanmış örnekleriyle karşılaştır', 'Yazarın olayın tanığı olup olmadığını tartış', 'Abartılı iddiaları başka tanıklarla karşılaştır'], [0, 1],
    'Kâğıt ve mühür belgenin kökeni ve sahihliğiyle ilgilidir; tanıklık ve iddia iç eleştiri konusudur.'],
  ['Belge gerçek görünüyor ama içindeki iddianın güvenilirliği tartışmalı. İç eleştiri işlemlerini seç.',
    ['Yazarın olaya erişimini sorgula', 'İddiayı bağımsız çağdaş anlatıyla karşılaştır', 'Mürekkebin yaşını incele', 'Kâğıdın malzemesini test et'], [0, 1],
    'İç eleştiri içeriğin güvenilirliğini sorgular. Mürekkep ve kâğıt incelemesi dış eleştiriye örnektir.'],
  ['Bir kazı yerinin eski yaşamını araştırıyorsun. Bu kazıdan çıkan maddi kalıntıları seç.',
    ['Kırık pişirme kabı', 'Yapının temel duvarı', 'Bugünkü ders kitabı', 'Modern filmdeki kostüm'], [0, 1],
    'Kazıdan çıkan kap ve duvar doğrudan maddi kanıttır; çağdaş temsil ile özgün kalıntı aynı şey değildir.'],
  ['Olayın yaşandığı yüzyıldan kalan gerçek bir sikke inceliyorsun. Sikkenin üzerinden doğrudan gözleyebileceğin verileri seç.',
    ['Sikkenin üzerindeki yazı', 'Sikkenin ağırlığı', 'Bölgenin kesin yıllık ticaret hacmi', 'Sikkeyi taşıyan herkesin mesleği'], [0, 1],
    'Yazı ve ağırlık gözlemlenir veya ölçülür. Ticaret hacmi ve kişilerin mesleği ek kaynak olmadan çıkarılamaz.'],
  ['Yaşayan bir tanıkla yapılan sözlü tarih görüşmesini daha güvenilir kullanmak için uygun adımları seç.',
    ['Kaydın tarihini ve tanığın olaya ilişkisini belgelemek', 'Hatırlanan ayrıntıları başka kaynaklarla karşılaştırmak', 'Tek tanığın hafızasını hatasız saymak', 'Kayda geçmeyen cümleleri tanığa atfetmek'], [0, 1],
    'Sözlü tarih değerli bir kaynaktır; ancak görüşmenin bağlamı kaydedilmeli ve hafıza başka kanıtlarla birlikte değerlendirilmelidir.'],
] as const

const ticaretSorulari = [
  ['Üç ticaret ağının haritadaki temsili güzergâhlarını tamamla.', ['İpek Yolu', 'Baharat Yolu', 'Kürk Yolu'],
    [['Çin–Orta Asya–Batı Asya', 0], ['Güney Asya–Hint Okyanusu–Kızıldeniz', 1], ['Kuzey Asya–Doğu Avrupa', 2]],
    'Bunlar tek çizgi değil, bağlantılı ağların temsili güzergâhlarıdır. İpek, baharat ve kürk adları malların tekelini göstermez.'],
  ['Bir tüccarın notlarındaki ticari durakları görevleriyle eşleştir.', ['Kervansaray', 'Pazar', 'Liman'],
    [['Kervanın geceleyip yükünü güvene aldığı yer', 0], ['Malların alıcı ve satıcı arasında el değiştirdiği yer', 1], ['Deniz yoluna aktarım için geminin yanaştığı yer', 2]],
    'Bir yer birden çok işlev görebilir; bu turda her kart kendine özgü birincil işlevi tarif eder.'],
  ['Ticaretle taşınan örnekleri uygun bölüme yerleştir.', ['Ticari mal', 'Teknik bilgi', 'Salgın'],
    [['Rulo ipek kumaş', 0], ['Kâğıt üretim yöntemi', 1], ['Veba', 2], ['Kurutulmuş karabiber', 0]],
    'Ticaret ağları mallarla birlikte teknik bilgi ve hastalıkların yayılmasına da aracılık etmiştir.'],
  ['Kervan yolunu işletecek yöneticinin eylemlerini amaçlarıyla eşleştir.', ['Ulaşımı güvenli kılma', 'Gelir toplama', 'Pazarı canlandırma'],
    [['Geçiş noktasında düzenli gümrük tahsil etmek', 1], ['Güvensiz geçitte yol devriyesi bulundurmak', 0], ['Farklı bölgelerin tüccarlarına dönemlik fuar açmak', 2]],
    'Yol koruması güvenliği, gümrük gelir toplamayı, fuar ise satıcı ve alıcıları buluşturmayı hedefler.'],
  ['Üç ticaret nesnesini bu turda verilen temsili üretim bölgeleriyle eşleştir.', ['Çin', 'Güney Asya', 'Kuzey orman kuşağı'],
    [['İpek üretiminin tarihsel merkezlerinden biri', 0], ['Karabiber tedarikiyle öne çıkan Hindistan', 1], ['Soğuğa uygun post ticaretinin başlıca kaynak alanlarından biri', 2]],
    'Bu ilişkiler tarihsel örnektir; malların sadece bu bölgelerde üretildiği iddia edilmez.'],
  ['Anadolu Selçuklu örneklerinde ticaret altyapısını eşleştir.', ['Deniz ticaretine çıkış', 'Kara yolunda konaklama', 'Geniş katılımlı alışveriş'],
    [['Sinop limanı', 0], ['Yol üstü kervansaray', 1], ['Yabanlu Pazarı', 2]],
    'Limanlar deniz ağlarına, kervansaraylar kara yolculuğuna, dönemlik pazarlar geniş ticaret buluşmalarına hizmet eder.'],
] as const

const devletSorulari = [
  ['Miri arazide mülkiyet, işleme ve vergi geliri haklarını sahipleriyle eşleştir.', ['Devlet', 'Köylü', 'Tımarlı sipahi'],
    [['Miri arazinin mülkiyetini elinde tutar', 0], ['Koşullara uyarak araziyi işler', 1], ['Hizmet karşılığında belirli vergi gelirlerinden yararlanır', 2]],
    'Bu haklar aynı şey değildir: sipahi arazinin sahibi olmaz; köylü o toprağı işleme hakkına sahiptir.'],
  ['Divan görevlerini ilgili makama yerleştir.', ['Defterdar', 'Kazasker', 'Nişancı', 'Sadrazam'],
    [['Maliye işleri', 0], ['Hukuk ve ilmiye işleri', 1], ['Tuğra ve resmî belgeler', 2], ['Padişahın vekili olarak divan yönetimi', 3]],
    'Defterdar maliye, kazasker ilmiye ve hukuk, nişancı resmî belge ve tuğra, sadrazam yönetimle ilişkilidir.'],
  ['Askerî düzen özelliklerini doğru kuvvetin dosyasına koy.', ['Kapıkulu', 'Tımarlı sipahi'],
    [['Ulufe adı verilen maaş', 0], ['Merkezde sürekli askerî hizmet', 0], ['Hizmet karşılığı tımar geliri', 1], ['Seferde cebelü getirme yükümlülüğü', 1]],
    'Burada merkezde maaşlı kapıkulu ile taşradaki tımarlı süvari düzeni karşılaştırılıyor.'],
  ['Düzenleme örneklerini temel olarak dayandıkları başlığa ayır.', ['Şer’i hukuk', 'Örfi hukuk'],
    [['İslam hukukundaki miras payları', 0], ['Fıkıh esaslarına göre nikâh koşulları', 0], ['Devlet teşkilatıyla ilgili padişah kanunnamesi', 1], ['Tımar hizmetleri için kanunname hükümleri', 1]],
    'Şer’i hukuk İslam hukukuna dayanır; örfi düzenlemeler padişahın devlet idaresine ilişkin koyduğu kurallardır.'],
  ['Dirlik türlerini göreli gelir büyüklüğüne yerleştir.', ['En yüksek', 'Orta', 'En düşük'],
    [['Zeamet', 1], ['Tımar', 2], ['Has', 0]],
    'Gelir büyüklüğü sırası has, zeamet, tımardır; burada sayısal sınırları ezberlemek gerekmiyor.'],
  ['Üç belgenin konusunu hukuk, ordu veya toprak dosyasına ayır.', ['Ordu', 'Hukuk', 'Toprak'],
    [['Seferde hazır bulundurulacak cebelü listesi', 0], ['Bir uyuşmazlığa ilişkin kadı hükmü', 1], ['Bir miri arazinin işleme hakkı kaydı', 2]],
    'Her kartın tarif ettiği birincil konu farklıdır; tarihsel uygulamada ordu, hukuk ve toprak düzenleri birbirine bağlıdır.'],
] as const

const devrimSorulari = [
  ['Mevsim sonunda tohum ayıran bir topluluğun bir sonraki üretim döngüsünü sırala.', ['Sağlam tohumlar seçilip saklanır', 'Uygun mevsimde tohum ekilir', 'Olgunlaşan ürün hasat edilir'],
    'Tohum ayırma gelecek ekime hazırlık, hasat ise ekimin sonucudur.'],
  ['Sulama, fazla ürün ve değişimin birbiriyle bağlandığı örneği sırala.', ['Tarlaya düzenli su ulaşır', 'Topluluğun ihtiyacını aşan hasat yapılır', 'Depolanabilir fazla ürün başka mallarla değişilir'],
    'Düzenli sulama bu örnekte hasadı artırır. İhtiyaç fazlası ürün ticarete konu olabilir.'],
  ['Hasat fazlasının zanaat uzmanlaşmasına nasıl imkân verdiğini sırala.', ['Bir kısım çiftçi ihtiyacından fazla ürün elde eder', 'Tarımla uğraşmayan kişiler de yiyecek temin edebilir', 'Bazı kişiler zamanlarının çoğunu zanaata ayırır'],
    'Artı ürün, herkesin tam zamanlı gıda üretmesi gereğini azaltabilir; böylece iş bölümü gelişebilir.'],
  ['Varsayımsal bir yerleşmede ürünün korunması için atılan adımları sırala.', ['Ürün tarladan toplanır', 'Nemden ve zararlıdan korunan ambarlara alınır', 'Kıt dönemde depodan dağıtılır'],
    'Depolama hasat ile tüketim zamanını birbirinden ayırır; topluluk ürünü kıt zamana saklayabilir.'],
  ['Tarlaların yakınındaki kalıcı köyün oluşumuna giden örnek süreci sırala.', ['Aynı verimli alanda yıl boyunca bakım gerektiren üretim yapılır', 'Üreticiler tarlaların yakınında uzun süre kalır', 'Kalıcı yapılar ve ortak depolar yaygınlaşır'],
    'Bu senaryoda düzenli üretim, aynı bölgede daha uzun kalmayı faydalı kılar. Bütün toplumlar aynı sırayı izlemek zorunda değildi.'],
  ['Büyüyen bir köyde ortak ürün stoğunun kayda geçirilmesini sırala.', ['Birden çok hane ürünü ortak ambara bırakır', 'Kimin ne kadar teslim ettiği karıştırılmaya başlanır', 'Miktarları ve haneleri kaydetme yöntemi geliştirilir'],
    'Ortak stok yönetimi kayıt tutmayı teşvik eder. Bu örnek yazının her yerde tek nedenle doğduğunu söylemez.'],
] as const

const fmt = (sayi: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 3 }).format(sayi)
const parca = (ad: string, i: number) => ({ id: `p${i}`, ad })
const hedef = (ad: string, i: number) => ({ id: `h${i}`, ad })

function secim(soru: string, adlar: readonly string[], cevap: readonly number[], aciklama: string, kayma: number): HaritaTur {
  const parcalar = adlar.map(parca)
  const k = kayma % parcalar.length
  return { tur: 'sec', soru, aciklama, parcalar: [...parcalar.slice(k), ...parcalar.slice(0, k)], dogru: cevap.map((i) => `p${i}`) }
}

function sayi(soru: string, ad: string, dogru: number, aciklama: string, max: number, adim = 1): HaritaTur {
  return { tur: 'sayi', soru, aciklama, alanlar: [{ ad, min: 0, max, adim, dogru }] }
}

function eslestir(soru: string, adlar: readonly string[], kartlar: readonly (readonly [string, number])[], aciklama: string, kayma: number): HaritaTur {
  const parcalar = kartlar.map(([ad], i) => parca(ad, i))
  const k = kayma % parcalar.length
  return {
    tur: 'esle', soru, aciklama,
    parcalar: [...parcalar.slice(k), ...parcalar.slice(0, k)],
    hedefler: adlar.map(hedef),
    dogru: Object.fromEntries(kartlar.map(([, i], p) => [`p${p}`, `h${i}`])),
  }
}

function sirala(soru: string, adimlar: readonly string[], aciklama: string): HaritaTur {
  const parcalar = adimlar.map(parca)
  return {
    tur: 'sirala', soru, aciklama,
    parcalar: [...parcalar].reverse(),
    dogru: parcalar.map(({ id }) => id),
  }
}

function piramitOku(soru: string, genislikler: readonly (readonly [number, number])[], dogru: readonly string[], aciklama: string): HaritaTur {
  const adlar = ['65+ yaş', '45–64 yaş', '25–44 yaş', '0–24 yaş']
  const harfler = ['A', 'B', 'C', 'D']
  const cubuk = (x1: number, x2: number, y: number, dolgu: string) => ({
    d: `M${x1} ${y - 4.5} H${x2} V${y + 4.5} H${x1} Z`,
    dolgu,
  })
  return {
    tur: 'harita', soru, aciklama,
    baglam: 'Temsili nüfus piramidi. İki tarafın da ölçeği aynı: sol erkek, sağ kadın. Dikey çizgiden uzağa uzanan çubuk daha büyük payı gösterir.',
    altyazi: 'A: 65+ · B: 45–64 · C: 25–44 · D: 0–24',
    noktalar: adlar.map((ad, i) => ({ id: harfler[i], ad, x: 91, y: 11 + 13 * i })),
    yollar: [
      { d: 'M7 4 H85 V56 H7 Z', dolgu: '#eef2f6' },
      { d: 'M46 4 V56 M26 4 V56 M66 4 V56', dolgu: 'none', cizgi: '#94a3b8', genislik: .45 },
      ...genislikler.flatMap(([erkek, kadin], i) => [
        cubuk(46 - erkek, 46, 11 + 13 * i, '#297ca5'),
        cubuk(46, 46 + kadin, 11 + 13 * i, '#8c4c93'),
      ]),
    ],
    dogru,
  }
}

const piramitGrafikTurlari = [
  piramitOku('İki tarafı birlikte düşün. Toplam payı en büyük yaş grubunun harfini işaretle.',
    [[8, 11], [16, 18], [23, 24], [33, 32]], ['D'], 'Tabandaki 0–24 grubunda iki çubuğun toplam genişliği diğer yaş gruplarından büyük.'),
  piramitOku('İki tarafı birlikte düşün. Toplam payı en küçük yaş grubunun harfini işaretle.',
    [[18, 22], [27, 29], [26, 25], [12, 13]], ['D'], 'Bu örnekte piramidin tabanı dar: 0–24 yaş grubunun iki çubuğunun toplamı en küçük.'),
  piramitOku('Kadın payının erkek payını en büyük farkla geçtiği iki yaş grubunu işaretle.',
    [[13, 25], [24, 25], [20, 29], [30, 29]], ['A', 'C'], 'Kadın payı ile erkek payı arasındaki pozitif fark en büyük 65+ ve 25–44 yaş gruplarında.'),
  piramitOku('Erkek ve kadın paylarının bu şemada tam eşit verildiği yaş gruplarının ikisini de işaretle.',
    [[9, 17], [21, 21], [28, 20], [25, 25]], ['B', 'D'], '45–64 ve 0–24 yaş gruplarında sağ ve sol çubuk eşit uzunlukta.'),
]

export const sosyalOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'akarsuyun-rotasi', ad: 'Akarsuyun Rotası', ders: 'cografya',
    aciklama: 'Bir akarsu şemasına dokunarak aşınma ve birikim izlerinin nerede oluştuğunu keşfet.',
    konular: ['cog10-asinim-birikim'],
    turlar: akarsuSorulari.map(([soru, dogru, aciklama]): HaritaTur => ({
      tur: 'harita', soru, aciklama, yollar: akarsuCizgileri,
      noktalar: akarsuNoktalari, dogru: [dogru],
      altyazi: 'Temsili akarsu haritası; ölçekli değildir. Akış sol üstteki dağlardan sağ kıyıdaki denize doğrudur.',
    })),
  },
  {
    id: 'harita-cetveli', ad: 'Harita Cetveli', ders: 'cografya',
    aciklama: 'Haritadaki santimetreleri gerçek dünyadaki metre ve kilometrelere dönüştür.',
    konular: ['cog9-harita'],
    turlar: olcekSorulari.map(([payda, uzunluk], i) => {
      const metre = i % 2 === 0
      const sonuc = uzunluk * payda / (metre ? 100 : 100000)
      return sayi(`1:${fmt(payda)} ölçekli bir haritada iki nokta arası ${fmt(uzunluk)} cm. Kuş uçuşu uzaklığı ${metre ? 'metre' : 'kilometre'} olarak bul.`,
        metre ? 'Uzaklık (m)' : 'Uzaklık (km)', sonuc,
        `${fmt(uzunluk)} × ${fmt(payda)} = ${fmt(uzunluk * payda)} cm. ${metre ? '100 cm = 1 m' : '100.000 cm = 1 km'} olduğu için sonuç ${fmt(sonuc)} ${metre ? 'm' : 'km'}.`,
        metre ? 150000 : 150, metre ? 1 : .01)
    }),
  },
  {
    id: 'cbs-katman-masasi', ad: 'CBS Katman Masası', ders: 'cografya',
    aciklama: 'Bir coğrafi problemi çözmek için gerekli veri katmanlarının tamamını bir araya getir.',
    konular: ['cog10-cbs-uygulama', 'cog10-veri-harita', 'cog9-mbt'],
    turlar: cbsSorulari.map(([soru, adlar, dogru, aciklama], i) => secim(`${soru} Yalnızca bunun için gerekli katmanları aç.`, adlar, dogru, aciklama, i + 1)),
  },
  {
    id: 'piramit-okuyucu', ad: 'Piramit Okuyucu', ders: 'cografya',
    aciklama: 'Nüfus piramidindeki yaş gruplarını bul ve verilen varsayımsal verilerle hesap yap.',
    konular: ['cog9-demografik'],
    turlar: [...piramitGrafikTurlari,
      ...piramitSorulari.map(([soru, dogru, aciklama], i) => sayi(soru,
        i === 1 || i === 3 || i === 7 ? 'Yüzde puan farkı' : i === 4 ? 'Kişi sayısı' : 'Pay (%)',
        dogru, aciklama, i === 4 ? 20000 : 100))],
  },
  {
    id: 'afet-onlem-plani', ad: 'Afet Önlem Planı', ders: 'cografya',
    aciklama: 'Bir afet planındaki işleri risk azaltma, hazırlık, müdahale ve iyileştirme dosyalarına yerleştir.',
    konular: ['cog9-afet-yonetim', 'cog10-dirençli-alan', 'cog10-korunma'],
    turlar: afetSorulari.map(([afet, kartlar, aciklama], i) => eslestir(
      `${afet} planı masada. Dört çalışmanın her birini doğru evreye yerleştir.`,
      ['Risk azaltma', 'Hazırlık', 'Müdahale', 'İyileştirme'],
      kartlar.map((ad, j) => [ad, j] as const), aciklama, i + 1)),
  },
  {
    id: 'isyan-dosyasi', ad: 'İsyan Dosyası', ders: 'tarih',
    aciklama: 'Osmanlı isyanlarında önce ne olduğunu, bunun neyi tetiklediğini ve sonucun ne olduğunu sırala.',
    konular: ['trh10-isyan'],
    turlar: isyanSorulari.map(([soru, adimlar, aciklama]) => sirala(soru, adimlar, aciklama)),
  },
  {
    id: 'tarihcinin-masasi', ad: 'Tarihçinin Masası', ders: 'tarih',
    aciklama: 'Belgeleri ve araştırma yöntemlerini incele; bir iddia için gerçekten işe yarayan kanıtları seç.',
    konular: ['trh9-uretim'],
    turlar: tarihciSorulari.map(([soru, adlar, dogru, aciklama], i) => secim(soru, adlar, dogru, aciklama, i + 1)),
  },
  {
    id: 'ticaret-aglari', ad: 'Ticaret Ağları', ders: 'tarih',
    aciklama: 'Orta Çağ ticaretinde ağları, yükleri ve durakların işlevlerini birbirine bağla.',
    konular: ['trh9-ticaret'],
    turlar: ticaretSorulari.map(([soru, adlar, kartlar, aciklama], i) => eslestir(soru, adlar, kartlar, aciklama, i + 1)),
  },
  {
    id: 'devlet-duzeni', ad: 'Devlet Düzeni', ders: 'tarih',
    aciklama: 'Osmanlı’nın toprak, ordu ve hukuk düzenini görev kartlarıyla yeniden kur.',
    konular: ['trh10-devletlesme'],
    turlar: devletSorulari.map(([soru, adlar, kartlar, aciklama], i) => eslestir(soru, adlar, kartlar, aciklama, i + 1)),
  },
  {
    id: 'devrimin-zinciri', ad: 'Devrimin Zinciri', ders: 'tarih',
    aciklama: 'Üretim, depolama ve iş bölümünün birbirine nasıl bağlandığını örneklerle sırala.',
    konular: ['trh9-tarim'],
    turlar: devrimSorulari.map(([soru, adimlar, aciklama]) => sirala(soru, adimlar, aciklama)),
  },
]
