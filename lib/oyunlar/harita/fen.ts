import type { HaritaOyunu, HaritaParca, HaritaTur } from './tip'

const parcalar = (adlar: readonly string[], onek = 'p'): HaritaParca[] =>
  adlar.map((ad, i) => ({ id: onek + i, ad }))

function sirala(soru: string, adlar: readonly string[], aciklama: string): HaritaTur {
  const p = parcalar(adlar)
  return { tur: 'sirala', soru, parcalar: p, dogru: p.map(({ id }) => id), aciklama }
}

function sec(soru: string, adlar: readonly string[], dogru: readonly number[], aciklama: string): HaritaTur {
  return { tur: 'sec', soru, parcalar: parcalar(adlar), dogru: dogru.map(i => 'p' + i), aciklama }
}

function esle(
  soru: string, gruplar: readonly string[], kartlar: readonly (readonly [string, number])[], aciklama: string,
): HaritaTur {
  return {
    tur: 'esle', soru, aciklama,
    parcalar: parcalar(kartlar.map(([ad]) => ad)),
    hedefler: parcalar(gruplar, 'h'),
    dogru: Object.fromEntries(kartlar.map(([, hedef], i) => ['p' + i, 'h' + hedef])),
  }
}

function sayi(
  soru: string, degerler: readonly (readonly [string, number, number, number, number?])[],
  aciklama: string, baglam?: string,
): HaritaTur {
  return {
    tur: 'sayi', soru, aciklama, baglam,
    alanlar: degerler.map(([ad, dogru, min, max, adim]) => ({ ad, dogru, min, max, adim })),
  }
}
// Bu turlar 10. sınıf konu haritasını temel alır. Örnekler oyun için özgün
// yazıldı; ideal gaz, sadeleştirilmiş zincir ve şemalarda varsayımlar belirtilir.
const besin = [
  sirala('Bir gölde üreticiden son tüketiciye doğru okları tamamla.', ['Fitoplankton', 'Zooplankton', 'Küçük balık', 'Balıkçıl'], 'Ok besinden onu yiyene gider. Fitoplankton üreticidir, balıkçıl ise bu örneğin son tüketicisidir.'),
  sirala('Çayırlık besin zincirini üreticiden başlayarak kur.', ['Çayır otu', 'Çekirge', 'Kurbağa', 'Yılan'], 'Çekirge otla, kurbağa çekirgeyle, yılan kurbağayla beslendiğinde bu zincir oluşur.'),
  sirala('Bir Karadeniz besin zincirinde enerjinin izlediği yolu kur.', ['Fitoplankton', 'Kopepod', 'Hamsi', 'Palamut'], 'Bu örnekte kopepod fitoplanktonla beslenir; hamsi kopepodları, palamut hamsileri tüketebilir.'),
  sirala('Bahçe zincirini üreticiden son tüketiciye doğru bağla.', ['Fasulye bitkisi', 'Yaprak biti', 'Uğur böceği', 'Böcekçil kuş'], 'Yaprak biti bitkiden beslenir, uğur böceği yaprak bitini yiyebilir; kuş da uğur böceğini tüketebilir.'),
  sayi('Üreticilerde 8.000 kJ enerji var. Her aktarımda tam %10 geçtiğini varsay. İkincil tüketiciye kaç kJ ulaşır?', [['Enerji (kJ)', 80, 0, 8000, 10]], 'İki basamak var: 8.000 → 800 → 80 kJ. %10 bir model varsayımıdır; her ekosistemde tam %10 olmaz.'),
  sec('Güneş ışığı hariç, bu ağda doğrudan üretici olan bütün kartları işaretle.', ['Deniz marulu', 'Midye', 'Fitoplankton', 'Martı', 'Kıyı otu'], [0, 2, 4], 'Deniz marulu, fitoplankton ve kıyı otu bu örnekte fotosentezle organik madde üretir.'),
  esle('Bu ekosistemde her canlıyı örnekteki rolüne taşı.', ['Üretici', 'Birincil tüketici', 'Ayrıştırıcı'], [['Meşe', 0], ['Meşe yaprağı yiyen tırtıl', 1], ['Ölü yaprağı parçalayan küf', 2]], 'Ayrıştırıcı, üretici ya da otçul değildir; ölü organik maddeleri parçalar.'),
] as const

const sindirimSorulari = [
  ['Nişastanın kimyasal sindirimi ilk hangi bölgede başlar?', 'agiz', 'Tükürük amilazı nişastayı ağızda parçalamaya başlar.'],
  ['Sağlıklı bir insanda proteinlerin kimyasal sindirimi ilk hangi bölgede başlar?', 'mide', 'Pepsin, midenin asitli ortamında proteinleri parçalamaya başlar.'],
  ['Besin, doğrudan sindirime katılmayan ama kas hareketleriyle onu mideye taşıyan hangi bölgeden geçer?', 'yemek', 'Yemek borusundaki peristaltik kasılmalar lokmayı mideye iter.'],
  ['Besinlerin emiliminin büyük bölümü nerede gerçekleşir?', 'ince', 'İnce bağırsağın villus ve mikrovillusları emilim yüzeyini büyütür.'],
  ['Emilmemiş içerikten kalan suyun bir kısmını geri kazanan ve dışkının oluştuğu bölge hangisi?', 'kalin', 'Kalan suyun bir bölümü kalın bağırsakta geri emilir. Bu, suyun yalnızca burada emildiği anlamına gelmez.'],
  ['Safrayı depolayan değil, üreten organı bul.', 'karaciger', 'Safra karaciğerde üretilir. Safra kesesi onu depolar ve yoğunlaştırır.'],
  ['Amilaz, lipaz ve protein sindiren enzimlerin bir bölümünü ince bağırsağa salgılayan yardımcı organı bul.', 'pankreas', 'Pankreas bu enzimleri ince bağırsağın ilk kısmına gönderir.'],
] as const

const enerji = [
  esle('Organik madde sentezleyen iki süreci, enerji kaynağına göre ayır.', ['Fotosentez', 'Kemosentez'], [['Işık enerjisi kullanılır', 0], ['Amonyak gibi inorganik maddelerin yükseltgenmesinden enerji sağlanabilir', 1], ['Bitki kloroplastlarında görülür', 0], ['Bazı bakteri ve arkelerde görülür', 1]], 'İkisinde de organik madde sentezlenebilir; enerjinin kaynağı farklıdır.'),
  esle('Süreç kartlarını uygun hücresel konuma yerleştir (ökaryot hücre).', ['Sitoplazma', 'Mitokondri matriksi', 'Mitokondri iç zarı'], [['Glikoliz', 0], ['Krebs döngüsü', 1], ['Oksijenli solunumdaki elektron taşıma zinciri', 2]], 'Glikoliz sitoplazmada başlar; Krebs matrikste; elektron taşıma zinciri iç zardadır.'),
  sec('Oksijenli solunum ve fermantasyon için ortak olan ifadelerin hepsini işaretle.', ['Glikoliz gerçekleşir.', 'Oksijen son elektron alıcısıdır.', 'Glikolizde ATP elde edilir.', 'Krebs döngüsü zorunludur.'], [0, 2], 'İkisinde de glikoliz gerçekleşir ve bu basamak ATP sağlar. Fermantasyonda Krebs döngüsü ve oksijenli elektron aktarımı yoktur.'),
  esle('Ürünleri, verildiği fermantasyon türüne taşı.', ['Etil alkol fermantasyonu', 'Laktik asit fermantasyonu'], [['Etanol', 0], ['Karbondioksit (bu iki türden birinde açığa çıkması bakımından)', 0], ['Laktat', 1]], 'Bu modelde etil alkol fermantasyonunda etanol ve CO₂, laktik asit fermantasyonunda laktat oluşur.'),
  sirala('Fotosentezde enerji taşıyan moleküllerin akışını sıraya koy.', ['Pigmentler ışığı soğurur', 'Işığa bağlı tepkimeler ATP ve NADPH üretir', 'Karbon tutma ve indirgenme basamakları ATP ve NADPH kullanır'], 'Işık enerjisi önce ATP ve NADPH üretimini destekler; bunlar karbonun organik bileşiklere katılmasında kullanılır.'),
  sirala('Ökaryot bir hücrede oksijenli solunumun dört ana basamağını sıraya koy.', ['Glikoliz', 'Pirüvatın asetil-KoA’ya dönüşümü', 'Krebs döngüsü', 'Elektron taşıma ve oksidatif fosforilasyon'], 'İlk olarak glikozdan pirüvat elde edilir. Ardından asetil-KoA oluşur; Krebs ve elektron taşıma gelir.'),
] as const

const etkilesim = [
  esle('Aynı yaşama alanındaki bu ilişkileri işaretlerine göre ayır.', ['+ / +', '+ / 0', '+ / −'], [['Arı nektar alır, çiçek tozlaşır', 0], ['Köpek balığına tutunan vantuz balığı taşınır, köpek balığı etkilenmez varsayılır', 1], ['Kene beslenir, konak zarar görür', 2]], 'İşaretler ilk ve ikinci türü gösterir: yarar (+), belirgin etki yok (0), zarar (−).'),
  esle('Etkileşim adlarını, gözlenen sonuçla eşleştir.', ['Rekabet', 'Avcılık', 'Parazitlik'], [['İki fide sınırlı su için yarışır', 0], ['Baykuş fareyi yakalayıp yer', 1], ['Ökse otu ağaçtan su ve mineral alır', 2]], 'Rekabette kaynak paylaşımı iki tarafı da sınırlar. Avcı avını yer; parazit konaktan yararlanır ve zarar verir.'),
  esle('Örnekleri aynı tür / farklı tür ayrımına göre taşı.', ['Tür içi', 'Türler arası'], [['İki erkek kızıl geyik eş için yarışır', 0], ['Aynı tür iki balık yuva yeri için yarışır', 0], ['Yonca ve bazı kök nodülü bakterileri karşılıklı yarar sağlar', 1], ['Tilki tavşanı avlar', 1]], 'Tür içi etkileşimde bireyler aynı türe aittir. Bir tilki ve bir tavşan farklı türdür.'),
  sec('Rekabet senaryosu olan kartların hepsini seç.', ['İki bitki aynı topraktaki sınırlı suyu kullanıyor.', 'Bir arı çiçekten nektar alırken tozlaşmaya yardım ediyor.', 'İki hayvan aynı kovuk için yarışıyor.', 'Bir şahin fare avlıyor.'], [0, 2], 'Ortak ve sınırlı bir kaynağa erişimin azalması rekabettir; avcılık ve karşılıklı yarar ayrı ilişkilerdir.'),
  esle('Çiftlerin kaynağını ya da kazancını doğru ilişkiyle bağla.', ['Mutualizm', 'Kommensalizm', 'Avcılık'], [['Mikoriza mantarı ve bitki arasında mineral ile organik madde alışverişi', 0], ['Gövdede tutunan, ağaçtan beslenmeyen ve ağacı etkilemediği varsayılan epifit', 1], ['Örümceğin ağına takılan sineği tüketmesi', 2]], 'Her iki ortak yararlanıyorsa mutualizm; biri yararlanıp diğeri belirgin etkilenmiyorsa kommensalizm.'),
  esle('Basitleştirilmiş modellerde girdi kartlarını doğru popülasyon etkisine yerleştir.', ['Büyümeye katkı', 'Azalmaya katkı'], [['Doğum', 0], ['İçe göç', 0], ['Dışa göç', 1], ['Ölüm', 1]], 'Popülasyon büyüklüğündeki değişim = doğum + içe göç − ölüm − dışa göç.'),
] as const

const donguler = [
  sirala('Su döngüsünde okları, deniz yüzeyindeki başlangıçtan itibaren diz.', ['Deniz suyunun bir kısmı buharlaşır', 'Su buharı soğur ve yoğunlaşır', 'Yeterince büyüyen damlalar yağışla düşer', 'Yüzey akışı suyu denize taşır'], 'Bu, su döngüsünün bir yoludur. Tüm yağış yüzey akışıyla denize ulaşmaz.'),
  esle('Bu değişimler atmosferdeki CO₂ miktarını hangi yönde etkiler (diğer etkiler sabit)?', ['Atmosfere CO₂ verir', 'Atmosferden CO₂ alır'], [['Bitkilerde fotosentez', 1], ['Tüketicilerin hücresel solunumu', 0], ['Fosil yakıt yanması', 0], ['CO₂ kullanan fitoplankton fotosentezi', 1]], 'Fotosentez CO₂ tüketir. Solunum ve yanma karbonun bir bölümünü atmosfere CO₂ olarak verir.'),
  sirala('Sadeleştirilmiş azot yolunu atmosferdeki N₂’den başlayarak kur.', ['Atmosferde N₂', 'Azot bağlanmasıyla amonyak / amonyuma dönüşüm', 'Nitrifikasyonla nitrat oluşumu', 'Bitki nitratı alır'], 'Bazı mikroorganizmalar azotu bağlar, bazıları amonyumdan nitrat oluşumunda rol oynar. Bitkiler nitratı alabilir.'),
  esle('Azot döngüsündeki olayları uygun süreçle eşleştir.', ['Azot bağlanması', 'Nitrifikasyon', 'Denitrifikasyon'], [['N₂’nin biyolojik yolla amonyak / amonyuma dönüşmesi', 0], ['Amonyumdan nitrit ve nitrat oluşması', 1], ['Nitratın indirgenmesiyle gaz hâlindeki azotun atmosfere dönmesi', 2]], 'Nitrifikasyon, denitrifikasyonun eş anlamlısı değildir; ürünler ve yön farklıdır.'),
  sirala('Fosforun kayadan canlılara doğru izleyebildiği yolu kur.', ['Fosfat içeren kayaç ayrışır', 'Fosfat toprağa veya suya geçer', 'Bitki kökleri fosfatı alır', 'Otçul canlı bitkiyi tüketir'], 'Ayrışmayla serbestleşen fosfat besin zincirine üreticiler üzerinden girebilir.'),
  sec('Suyun atmosfere buhar olarak taşınmasına doğrudan katkı veren adımları seç.', ['Deniz yüzeyinden buharlaşma', 'Bulut damlalarının oluşması', 'Bitkilerin terlemesi', 'Yüzey akışı'], [0, 2], 'Buharlaşma ve terleme su buharını atmosfere taşır; yoğunlaşma buharı damlaya dönüştürür.'),
] as const

const sindirimNoktalari = [
  { id: 'agiz', ad: 'Ağız', x: 50, y: 7 },
  { id: 'yemek', ad: 'Yemek borusu', x: 50, y: 19 },
  { id: 'mide', ad: 'Mide', x: 63, y: 29 },
  { id: 'karaciger', ad: 'Karaciğer', x: 35, y: 27 },
  { id: 'pankreas', ad: 'Pankreas', x: 54, y: 36 },
  { id: 'ince', ad: 'İnce bağırsak', x: 50, y: 48 },
  { id: 'kalin', ad: 'Kalın bağırsak', x: 72, y: 49 },
] as const
const sindirimYollari = [
  { d: 'M13 4 H87 V56 H13 Z', dolgu: '#fff6e8', cizgi: '#bd9474', genislik: 0.3 },
  { d: 'M43 6 Q50 2 57 6 Q50 12 43 6Z', dolgu: '#e58b85' },
  { d: 'M50 8 V25 Q50 27 58 28', cizgi: '#ba6d56', genislik: 2 },
  { d: 'M58 25 Q70 21 71 28 Q72 34 62 37 Q55 35 58 25Z', dolgu: '#e58b85' },
  { d: 'M26 26 Q31 21 44 24 L46 30 Q35 33 26 29Z', dolgu: '#b97b54' },
  { d: 'M44 35 Q54 32 65 35 L63 38 Q55 40 44 38Z', dolgu: '#e6bc5c' },
  { d: 'M50 55 V53 H71 V40 H30 V52 H47', cizgi: '#b87a67', genislik: 3 },
  { d: 'M63 43 H39 Q35 45 39 46 H61 Q65 47 61 49 H41 Q37 50 41 51 H60', cizgi: '#ed967c', genislik: 1.65 },
] as const
const sindirim: HaritaTur[] = sindirimSorulari.map(([soru, id, aciklama]) => ({
  tur: 'harita', soru, aciklama, noktalar: sindirimNoktalari,
  yollar: sindirimYollari, dogru: [id],
  altyazi: 'Sindirim sistemi: organların yaklaşık konumunu gösteren basit şema, ölçekli değildir.',
}))

// Katsayılar standart tam sayı gösterimiyle verilir. Katlı çözümlerin neden
// kabul edilmediğini belirlemek için istemde «en küçük pozitif» denir.
function denkle(
  tepkime: string, giris: readonly (readonly [string, number])[],
  cikis: readonly (readonly [string, number])[], aciklama: string,
): HaritaTur {
  return sayi(
    'Her formülün katsayısını ayarla. En küçük pozitif tam sayıları kullan.',
    [...giris.map(([ad, n]) => [ad + ' (giren)', n, 1, 16] as const),
      ...cikis.map(([ad, n]) => [ad + ' (ürün)', n, 1, 16] as const)],
    aciklama, tepkime,
  )
}

const atomlar = [
  denkle('Mg + O₂ → MgO', [['Mg', 2], ['O₂', 1]], [['MgO', 2]], '2Mg + O₂ → 2MgO. İki tarafta 2 Mg ve 2 O atomu bulunur.'),
  denkle('Al + O₂ → Al₂O₃', [['Al', 4], ['O₂', 3]], [['Al₂O₃', 2]], '4Al + 3O₂ → 2Al₂O₃. Oksijen sayısını 6’da eşitle, sonra alüminyum katsayısını 4 yap.'),
  denkle('Fe₂O₃ + CO → Fe + CO₂', [['Fe₂O₃', 1], ['CO', 3]], [['Fe', 2], ['CO₂', 3]], 'Fe₂O₃ + 3CO → 2Fe + 3CO₂. Her iki tarafta 2 Fe, 3 C ve 6 O bulunur.'),
  denkle('CaCO₃ → CaO + CO₂', [['CaCO₃', 1]], [['CaO', 1], ['CO₂', 1]], 'Bu denklem zaten dengededir: her iki tarafta 1 Ca, 1 C ve 3 O vardır.'),
  denkle('K₂CO₃ + HCl → KCl + H₂O + CO₂', [['K₂CO₃', 1], ['HCl', 2]], [['KCl', 2], ['H₂O', 1], ['CO₂', 1]], 'K₂CO₃ + 2HCl → 2KCl + H₂O + CO₂. K için 2KCl, ardından Cl ve H için 2HCl gerekir.'),
  denkle('Na₂SO₄ + BaCl₂ → BaSO₄ + NaCl', [['Na₂SO₄', 1], ['BaCl₂', 1]], [['BaSO₄', 1], ['NaCl', 2]], 'Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl. Başlangıçtaki 2 Na ve 2 Cl iki NaCl’de bulunur.'),
  denkle('C₃H₈ + O₂ → CO₂ + H₂O', [['C₃H₈', 1], ['O₂', 5]], [['CO₂', 3], ['H₂O', 4]], 'C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. Ürünlerde 6 + 4 = 10 O atomu bulunduğu için 5 O₂ gerekir.'),
  denkle('NaHCO₃ → Na₂CO₃ + CO₂ + H₂O', [['NaHCO₃', 2]], [['Na₂CO₃', 1], ['CO₂', 1], ['H₂O', 1]], '2NaHCO₃ → Na₂CO₃ + CO₂ + H₂O. İki tarafta 2 Na, 2 H, 2 C ve 6 O bulunur.'),
] as const

const mol = [
  sayi('Tam 36 g suyu mol rafına taşı. Kaç mol H₂O eder? (M = 18 g/mol)', [['Mol H₂O', 2, 0, 12, 0.25]], 'Mol sayısı = kütle ÷ molar kütle = 36 ÷ 18 = 2 mol.'),
  sayi('0,5 mol CO₂ için kütle tartısını ayarla. (M = 44 g/mol)', [['Kütle (g)', 22, 0, 100]], 'Kütle = mol sayısı × molar kütle = 0,5 × 44 = 22 g.'),
  sayi('2 mol H₂O için atom gruplarının mol sayaçlarını ayrı ayrı ayarla.', [['H atomu (mol)', 4, 0, 10], ['O atomu (mol)', 2, 0, 10]], 'Her H₂O’da iki H atomu, bir O atomu vardır. 2 mol molekülde sırasıyla 4 ve 2 mol atom bulunur.'),
  sayi('İki kapta 32 g O₂ ve 32 g CH₄ var. Mol sayaçlarını ayarla. (M: O₂ = 32, CH₄ = 16 g/mol)', [['O₂ (mol)', 1, 0, 8, 0.25], ['CH₄ (mol)', 2, 0, 8, 0.25]], 'Kütleler eşit ama molar kütleler farklı: 32÷32 = 1, 32÷16 = 2 mol.'),
  sayi('Bir modelde Nₐ tanecik 1 mole karşılık gelir. 0,75 mol He kaç Nₐ atomdur?', [['Nₐ katsayısı', 0.75, 0, 4, 0.25]], 'He tek atomludur; 0,75 mol He, 0,75 × Nₐ helyum atomudur.'),
  sayi('Kapta 1 mol CO₂ ve 0,5 mol O₂ var. Toplam kaç mol oksijen atomu bulunur?', [['O atomu (mol)', 3, 0, 12, 0.25]], 'CO₂’den 1×2 = 2, O₂’den 0,5×2 = 1 mol. Toplam 3 mol O atomu vardır.'),
  sayi('12 g C ile aynı sayıda atom içerecek He kütlesini ayarla. (M: C = 12, He = 4 g/mol)', [['He kütlesi (g)', 4, 0, 24]], '12 g C, 1 mol C atomudur. Aynı sayıda atom için 1 mol He gerekir; kütlesi 4 g’dır.'),
  sayi('Bir denklem modelinde 3 mol Mg tamamen tepkimeye giriyor. Tüketilen O₂ ve oluşan MgO miktarlarını ayarla.', [['O₂ (mol)', 1.5, 0, 8, 0.25], ['MgO (mol)', 3, 0, 8, 0.25]], 'Katsayılar 2 mol Mg başına 1 mol O₂ tüketilip 2 mol MgO oluştuğunu gösterir. Üç mol için değerler 1,5 ve 3’tür.', '2Mg + O₂ → 2MgO'),
  sayi('Bir denklem modelinde 2 mol CaCO₃ tamamen ayrışıyor. Açığa çıkan CO₂’nin kütlesini ayarla. (M = 44 g/mol)', [['CO₂ (g)', 88, 0, 120]], 'Mol oranı 1:1; 2 mol CO₂ oluşur. Kütle 2 × 44 = 88 g’dır.', 'CaCO₃ → CaO + CO₂'),
] as const

const gaz = [
  sayi('Sıcaklık ve gaz miktarı sabit. Piston 8 L’deyken basınç 1 atm. Piston 4 L’ye inerse yeni basınç nedir?', [['Basınç (atm)', 2, 0.25, 6, 0.25]], 'P₁V₁ = P₂V₂; 1×8 = P₂×4, dolayısıyla P₂ = 2 atm.'),
  sayi('Gaz miktarı ve hacim sabit. Basınç 300 K’de 2 atm. 450 K’de basıncı ayarla.', [['Basınç (atm)', 3, 0.25, 6, 0.25]], 'Hacim sabitken P/T sabittir. Mutlak sıcaklık 1,5 katı olunca basınç 3 atm olur.'),
  sayi('Basınç ve gaz miktarı sabit. Hacim 300 K’de 3 L. Sıcaklık 500 K’ye çıkınca hacim ne olur?', [['Hacim (L)', 5, 0, 18, 0.25]], 'V/T sabit: 3/300 = V/500, yani V = 5 L. Sıcaklık Kelvin ile alınır.'),
  sayi('Basınç ve sıcaklık sabit. 1 mol ideal gaz 6 L. Mol sayısı 2,5’e yükselirse piston kaç litreyi gösterir?', [['Hacim (L)', 15, 0, 24, 0.25]], 'Aynı sıcaklık ve basınçta V/n sabittir. 6×2,5 = 15 L.'),
  sayi('Miktar sabit. Başlangıçta 2 atm, 6 L ve 300 K. Son durumda 3 L ve 450 K için basıncı ayarla.', [['Basınç (atm)', 6, 0.25, 10, 0.25]], 'P₁V₁/T₁ = P₂V₂/T₂. Hacmin yarıya inmesi basıncı iki katına, mutlak sıcaklığın artması ayrıca 1,5 katına çıkarır.'),
  esle('Her ideal gaz deneyinde grafiğin nasıl değiştiğini seç. n her zaman sabit.', ['Doğru orantılı', 'Ters orantılı'], [['T sabitken basınç P ve hacim V', 1], ['P sabitken hacim V ve mutlak sıcaklık T', 0], ['V sabitken basınç P ve mutlak sıcaklık T', 0]], 'P×V = nRT. Sabit kalan değişkenleri belirleyince ilgili ikili arasındaki orantı ortaya çıkar.'),
] as const

const derisim = [
  sayi('Bir kapta 18 g tuz ve 72 g su var. Kütlece tuz yüzdesi göstergesini ayarla.', [['Tuz (% m/m)', 20, 0, 100]], 'Çözelti 90 g, tuz 18 g: 100×18/90 = %20. Paydada yalnız su değil tüm çözelti vardır.'),
  sayi('200 g kütlece %12 tuz çözeltisi için su ve tuz kütlelerini ayrı ayarla.', [['Tuz (g)', 24, 0, 200], ['Su (g)', 176, 0, 200]], '0,12×200 = 24 g tuz; 200−24 = 176 g su gerekir.'),
  sayi('50 g kütlece %20 çözeltiye 50 g su ekleniyor. Tuz kaybı yok. Yeni yüzdeyi bul.', [['Tuz (% m/m)', 10, 0, 100]], 'Başta 10 g tuz var. Su eklenince tuz değişmez, toplam kütle 100 g: %10.'),
  sayi('0,5 mol çözünen içeren çözeltinin son hacmi 250 mL. Molarite göstergesini ayarla.', [['Derişim (mol/L)', 2, 0, 8, 0.25]], '250 mL = 0,25 L. M = 0,5 / 0,25 = 2 mol/L.'),
  sayi('2 mol/L çözeltinin 250 mL’si, saf suyla 1 L’ye tamamlanıyor. Yeni molarite nedir?', [['Derişim (mol/L)', 0.5, 0, 8, 0.25]], 'Başlangıçta 2×0,25 = 0,5 mol çözünen vardır; aynı miktar 1 L’ye yayılır.'),
  sayi('100 g ve %10 tuz içeren çözeltiyi, 100 g ve %30 tuz içeren çözeltiyle karıştır. Yeni yüzdeyi ayarla.', [['Tuz (% m/m)', 20, 0, 100]], 'Kayıp yoksa 10 + 30 = 40 g tuz, toplam 200 g çözelti: %20.'),
] as const

const cozunme = [
  esle('Örnekleri, belirtilen sıcaklıkta 100 g suda en çok 30 g çözünebilen A maddesi için sınıflandır.', ['Doymamış çözelti', 'Doymuş çözelti', 'Doymuş çözelti + katı'], [['20 g A tamamen çözünmüş', 0], ['30 g A tamamen çözünmüş', 1], ['38 g A eklenmiş, sistem dengeye ulaşmış', 2]], 'Sınır 30 g’dır. 38 g eklenmişse 30 g çözünür ve 8 g katı kalır.'),
  sayi('Deney modelinde X’in çözünürlüğü 40 °C’de 60 g/100 g su, 20 °C’de 35 g/100 g su. 40 °C’de doygun ve 100 g su içeren bir çözelti 20 °C’ye soğutuluyor. Dengede kaç gram X katı hâle geçer?', [['Katı X (g)', 25, 0, 60]], 'Çözücü miktarı değişmezse çözünen sınırı 60 g’dan 35 g’a iner; fark 25 g’dır.'),
  sayi('Y’nin çözünürlüğü 100 g suda 24 g. Aynı sıcaklıkta 50 g suya 17 g Y ekleniyor. Dengede ne kadar Y çözünür, ne kadarı katı kalır?', [['Çözünen Y (g)', 12, 0, 24], ['Katı Y (g)', 5, 0, 24]], '50 g su için sınır 12 g’dır. Geriye 17−12 = 5 g katı kalır.'),
  esle('Gündelik karışımları uygun bölmeye taşı (karıştırma sonrası belirtilen gözlem geçerli).', ['Homojen çözelti', 'Heterojen karışım'], [['Şeker tamamen çözünmüş su', 0], ['İki ayrı sıvı tabakası olan yağ-su', 1], ['Kum taneleri görünen su', 1], ['Tortu içermeyen tuzlu su', 0]], 'Homojen çözeltide bileşim her noktada aynıdır; ayrı tabaka veya görünen katı, heterojenliğe işaret eder.'),
  sec('Aynı sıcaklık ve çözücü miktarında katı A’nın çözünme hızını artırabilecek işlemleri seç; denge çözünürlüğünü sormuyoruz.', ['Katıyı daha küçük parçalara ayırmak', 'Karışımı karıştırmak', 'Aynı kabı hareketsiz tutmak', 'Daha iri A parçaları kullanmak'], [0, 1], 'Yüzeyi büyütmek ve karıştırmak çözünmeyi hızlandırabilir; aynı sıcaklıkta doygunluk sınırını değiştirmez.'),
  esle('Gaz çözünürlüğü için değişimi yönüyle eşleştir. Kimyasal reaksiyon yok, diğer değişkenler sabit.', ['Genellikle artırır', 'Genellikle azaltır'], [['Gazın sıvı üzerindeki kısmi basıncını yükseltmek', 0], ['Aynı kısmi basınçta sıcaklığı yükseltmek', 1], ['Sabit sıcaklıkta kısmi basıncı düşürmek', 1]], 'Seyreltik ideal modelde gaz çözünürlüğü kısmi basınçla artar; çoğu gaz suda ısınınca daha az çözünür.'),
] as const

export const fenOyunlari: readonly HaritaOyunu[] = [
  { id: 'byl-besin-agi', ad: 'Besin Ağını Kur', aciklama: 'Üreticiden son tüketiciye okları bağla, enerjinin izini sür.', ders: 'biyoloji', konular: ['byl10-madde-enerji', 'byl10-bilesen'], turlar: besin },
  { id: 'byl-sindirim-rotasi', ad: 'Sindirim Rotası', aciklama: 'Yiyeceğin yolunu takip et, görev yapan organı şemada bul.', ders: 'biyoloji', konular: ['byl10-insan-sindirim', 'byl10-emilim'], turlar: sindirim },
  { id: 'byl-enerji-istasyonu', ad: 'Enerji İstasyonu', aciklama: 'Hücrede tepkimeleri yerlerine taşı ve enerji akışını sırala.', ders: 'biyoloji', konular: ['byl10-fotosentez', 'byl10-kemosentez', 'byl10-solunum', 'byl10-fermantasyon', 'byl10-metabolizma'], turlar: enerji },
  { id: 'byl-ekosistem-atolyesi', ad: 'Ekosistem Atölyesi', aciklama: 'Canlılar arasındaki ilişkileri, etkilerine göre eşleştir.', ders: 'biyoloji', konular: ['byl10-etkilesim', 'byl10-populasyon'], turlar: etkilesim },
  { id: 'byl-madde-yolculugu', ad: 'Maddenin Yolculuğu', aciklama: 'Su, karbon, azot ve fosforun doğadaki adımlarını birbirine bağla.', ders: 'biyoloji', konular: ['byl10-dongu'], turlar: donguler },
  { id: 'kim-atom-terazisi', ad: 'Atom Terazisi', aciklama: 'Formülleri değiştirmeden katsayıları ayarla, atomları dengele.', ders: 'kimya', konular: ['kim10-denklestirme'], turlar: atomlar },
  { id: 'kim-mol-sayaci', ad: 'Mol Sayacı', aciklama: 'Kütle, mol ve tanecik sayaçlarını doğru seviyeye getir.', ders: 'kimya', konular: ['kim10-mol', 'kim10-hesap'], turlar: mol },
  { id: 'kim-piston-istasyonu', ad: 'Piston İstasyonu', aciklama: 'Basınç, hacim ve sıcaklık değişince ideal gaz göstergelerini ayarla.', ders: 'kimya', konular: ['kim10-gaz-yasa', 'kim10-ideal'], turlar: gaz },
  { id: 'kim-derisim-olcer', ad: 'Derişim Ölçer', aciklama: 'Çözeltileri paylaştır, seyrelt ve derişim göstergesini ayarla.', ders: 'kimya', konular: ['kim10-derisim'], turlar: derisim },
  { id: 'kim-cozunurluk-masasi', ad: 'Çözünürlük Masası', aciklama: 'Doygunluk bölmelerini doldur ve çökelecek miktarı tahmin et.', ders: 'kimya', konular: ['kim10-cozunme', 'kim10-cozunurluk', 'kim10-etkileyen', 'kim10-cozelti-sinif'], turlar: cozunme },
]
