import type { HaritaOyunu } from './tip'

type Tur = HaritaOyunu['turlar'][number]
type Zorluk = 1 | 2 | 3

const parcalariHazirla = (adlar: readonly string[]) =>
  adlar.map((ad, i) => ({ id: `p${i}`, ad }))

/** Dizeler bölünmeden okunur; her görevde tek hedef ve tek seçim var. */
const siir = (
  dizeler: readonly [string, string] | readonly [string, string, string, string], soru: string,
  adlar: readonly [string, string, string], dogru: 0 | 1 | 2, aciklama: string, zorluk: Zorluk = 1,
): Tur => {
  const parcalar = parcalariHazirla(adlar)
  return {
    tur: 'sec', tekSecim: true, soru, zorluk,
    baglam: dizeler.join('\n'),
    parcalar, dogru: [parcalar[dogru].id], aciklama,
  }
}

const sirala = (adlar: [string, string, string, string, string], aciklama: string, zorluk: Zorluk = 1): Tur => {
  const parcalar = parcalariHazirla(adlar)
  // Motor turu yeniden karıştırsa da masallar tek bir sabit sıra şablonu paylaşmasın.
  let tohum = 2166136261
  for (const harf of adlar[1]) tohum = Math.imul(tohum ^ harf.charCodeAt(0), 16777619) >>> 0
  const karisik = [...parcalar]
  for (let i = karisik.length - 1; i > 0; i--) {
    tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0
    const j = tohum % (i + 1)
    ;[karisik[i], karisik[j]] = [karisik[j], karisik[i]]
  }
  if (karisik.every((p, i) => p.id === parcalar[i].id)) karisik.push(karisik.shift()!)
  return {
    tur: 'sirala', zorluk,
    soru: 'Kartları tutup sürükle; masalı başlangıçtan sona diz.',
    baglam: zorluk === 1 ? 'Döşeme → Serim → Düğüm → Çözüm → Dilek'
      : zorluk === 2 ? 'Önce kahramanla tanış; sonra sorunu ve onu çözen olayı bul.'
        : 'Parçaları birbirine bağlayan ayrıntıları izle: Bir şey ortaya çıkmadan kullanılamaz.',
    parcalar: karisik,
    dogru: parcalar.map(({ id }) => id),
    aciklama,
  }
}

export const edebiyatOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'siir-laboratuvari',
    ad: 'Şiir Laboratuvarı',
    aciklama: 'Dizeleri oku; redifi, uyağı ya da ahengi kuran sesi tek dokunuşla bul.',
    ders: 'turkce',
    konular: ['trk10-ahenk'],
    turlar: [
      siir([
        'Köye dönünce aydınlanır yolum',
        'Sepeti taşırken yorulur kolum',
      ], 'Redifi bul: Aynı görevde tekrarlanan ek hangisi?',
      ['ol', '-um', '-olum'], 1,
      '“Yolum” benim yolum, “kolum” benim kolum demek. İkisindeki “-um” aynı iyelik eki olduğu için redif. “ol” ise iki ayrı kökün ortak sesi.'),
      siir([
        'Köye dönünce aydınlanır yolum',
        'Sepeti taşırken yorulur kolum',
      ], '“-um” redifini çıkar. Yol ve kolun sonundaki ortak ses hangisi?',
      ['l', 'olum', 'ol'], 2,
      'Yol ve kolun tamamı aynı değil, ama son iki sesi “ol”. İki ses benzerliğine tam uyak denir.'),
      siir([
        'Akşam ışığı kaldı taşlarda',
        'Eski bir vedanın izi var yaşlarda',
      ], 'Çoğul ve bulunma eklerini birlikte seç. Redif nerede başlıyor?',
      ['-larda', '-da', '-aşlarda'], 0,
      'Taş ve yaş isimlerinden sonra gelen “-lar” çoğul, “-da” bulunma eki. İkisini de almak gerekir; “aş” ise kökün parçası ve uyak.', 2),
      siir([
        'Uzakta yel ile konuşur ince dallar',
        'Kıyıda unutulmuş eski sallar',
      ], '“-lar”ı çıkar. Dal ve salda ortak kalan en uzun son parça hangisi?',
      ['l', 'al', 'allar'], 1,
      '“Dal” ve “sal”ın sonundaki “al” iki sesli tam uyaktır. Tek “l” ortak olsa da uyak olarak ortak sonun tümünü alırız.'),
      siir([
        'Yola bir umutla baktım bugün',
        'Bir kuş sesiyle uyandım bugün',
      ], 'Dize sonunda aynı anlamla tekrarlanan sözcüğü seç.',
      ['baktım', 'uyandım', 'bugün'], 2,
      '“Bugün” iki dizede de aynı anlamda kullanılan bir zaman zarfı. Bu yüzden sözcük hâlinde redif.'),
      siir([
        'Kervanın izi silinir uzak çöllerde',
        'Köprüler titrer taşkın sellerde',
      ], '“-lerde” redifini çıkar. Çöl ve selin sonundaki uyak hangisi?',
      ['l', 'el', 'lerde'], 0,
      '“Çöl” ve “sel” yalnızca son “l” sesinde buluşur. Tek seslik benzerlik yarım uyaktır.'),
      siir([
        'Vapurun izi kaybolur dumanlarda',
        'Bir mektup dost olur zor zamanlarda',
      ], '“-larda”yı çıkar. Duman ve zamanın sonundaki ortak sesleri seç.',
      ['an', 'man', 'manlarda'], 1,
      '“Duman” ve “zaman”da “man”dan önceki sesler farklıdır. Ortak son üç sesi alırız: “man” zengin uyak.', 2),
      siir([
        'Bir sürü yıldız taşmış masallardan',
        'Çocuk kuş katlar renkli kâğıtlardan',
      ], '“Masal” ve “kâğıt”ın son sesleri farklı. Eklerin tamamı hangisi?',
      ['-dan', 'kâğıt', '-lardan'], 2,
      'Çoğul eki “-lar” ile ayrılma eki “-dan” redif. “Masal” ve “kâğıt”ta ortak son ses yok; burada redif var ama uyak yok.', 2),
      siir([
        'Denizin aynasına eğildi yorgun yüz',
        'Çeteleye bir çizgi daha attı: oldu yüz',
      ], '“Yüz” sözcüklerinin anlamı farklı. Bu ses benzerliğinin adı ne?',
      ['Cinaslı uyak', 'Sözcük hâlinde redif', 'Uyak yok'], 0,
      'İlk “yüz” çehre, ikincisi sayı. Sesleri aynı ama anlamları farklı olduğundan redif değil, cinaslı uyak.', 3),
      siir([
        'Bir arının izi var bahçedeki gülde',
        'Son kıvılcım gizlenmiş ocaktaki külde',
      ], '“-de” bulunma ekini ayır. Gül ve külün uyak parçasını seç.',
      ['ülde', 'ül', 'l'], 1,
      'İkisi de “-de” bulunma ekiyle biter. Onu ayırınca “gül” ve “kül”deki “ül” sesleri tam uyak yapar.'),

      siir([
        'Yel, tohum taşıdı uzak ovalara',
        'Çan sesi yayıldı sessiz sabahlara',
      ], 'İki dizede de “nereye?” sorusuna cevap veren eki seç.',
      ['-lar', '-a', '-lara'], 1,
      '“Ovalara” ve “sabahlara” sözlerindeki “-a” yönelme ekidir. Yalnız yönelme ekini sorduk; iki sözcükte de çoğul “-lar” bulunduğundan redifin tamamı “-lara”dır.'),
      siir([
        'Sis çökerken lambayı ben yaktım',
        'İskelede denize uzun uzun baktım',
      ], 'Aynı görevi taşıyan eklerin tamamı hangisi?',
      ['-tım', '-aktım', '-ım'], 0,
      'Yak-tı-m ve bak-tı-m: “-tı” görülen geçmiş zaman, “-m” birinci kişi eki. Birlikte “-tım” rediftir. Köklerin ortak sonu “ak” uyaktır.', 2),
      siir([
        'Dalgaya uzun bir mendil uzattı martı',
        'Eski oyunun kutusunda kalmış bir artı',
      ], 'Martı ve artı sözcüklerinin sonundaki ortak parça hangisi?',
      ['tı', 'rtı', 'artı'], 2,
      '“Martı” sözcüğü “artı” sözcüğünün tamamını sonunda taşıyor. Aynı sesler burada ortak bir ek olmadığı için redif değildir; “artı” tunç uyaktır.', 3),
      siir([
        'Bir dal eğildi, girdi göle',
        'Son yağmur yetişti ıssız çöle',
      ], '“-e”yi çıkar. Göl ve çölün sonundaki uyak hangisi?',
      ['l', 'öl', 'öle'], 1,
      'Yönelme eki “-e” aynı görevde kullanılır. Onu ayırınca ortak “öl” uyaktır.'),
      siir([
        'Bir kuş alabildiğine yükselir',
        'Bir çocuk bahçeye erkenden gelir',
      ], '“-ir” geniş zaman ekini ayırınca geriye kalan ortak sesler hangileri?',
      ['l', 'elir', 'el'], 2,
      'Yüksel-ir ve gel-ir sözcüklerindeki ortak gövde sonu “el”. “-ir” aynı görevde ek olduğu için uyağa katılmaz.', 2),
      siir([
        'Dağların arasından geçen bir dere',
        'Gölün üstüne açılan cam bir pencere',
      ], 'İki sözcüğün sonundaki en uzun ortak ses dizisini bul.',
      ['ere', 're', 'dere'], 0,
      '“Dere” ve “pencere”de ortak son “ere”. Burada son ortak bölüm bir ek değil; üç sesli zengin uyaktır.', 2),
      siir([
        'Bir kuş taşır dalı',
        'Gece örter yolu',
      ], 'İki dize de kaç heceli?',
      ['5', '6', '7'], 1,
      'Bir / kuş / ta-şır / da-lı = 6. Ge-ce / ör-ter / yo-lu = 6. Her hecede bir ünlü bulunur.'),
      siir([
        'Rüzgâr saçımda uyur',
        'Bir dal pencerem olur',
      ], 'İki dizede ortak hece sayısı kaç?',
      ['8', '6', '7'], 2,
      'Rüz-gâr / sa-çım-da / u-yur (2+3+2); bir / dal / pen-ce-rem / o-lur (1+1+3+2). Her iki dize de 7 hecelidir.', 2),
      siir([
        'Uzakta bir yeşil yayla görünür',
        'İnce yağmur cama ağır ağır vurur',
      ], 'Hangisinin hece sayısı bir fazla?',
      ['İlk dizenin', 'İkinci dizenin', 'İkisi eşit'], 1,
      'İlk dize: u-zak-ta / bir / ye-şil / yay-la / gö-rü-nür = 11. İkinci dize: in-ce / yağ-mur / ca-ma / a-ğır / a-ğır / vu-rur = 12.', 3),
      siir([
        'Karanlık sokakta kandil kalmış',
        'Kuru kiremit kıyısına konmuş',
      ], 'Hangi ünsüzün tekrarına dayalı aliterasyon dikkat çekiyor?',
      ['k', 'y', 'd'], 0,
      'Karanlık, sokakta, kandil, kalmış ve ikinci dizedeki kuru, kiremit, kıyı, konmuş sözcüklerinde “k” yineleniyor.'),
      siir([
        'İnce iğne ilmek ilmek ilerler',
        'İplik ince bir iz bırakır',
      ], 'Hangi ünlünün tekrarı asonans kuruyor?',
      ['e', 'a', 'i'], 2,
      '“İnce”, “iğne”, “ilmek”, “ilerler”, “iplik” ve “iz” sözlerinde tekrar tekrar “i” duyulur. Ünlü tekrarı asonanstır.'),
      siir([
        'Saz sustu, su sesi sardı sahili',
        'Sisin sessizliği serildi üstümüze',
      ], '“S” tekrarına verilen ad nedir?',
      ['Asonans', 'Aliterasyon', 'Redif'], 1,
      '“S” ünsüzdür. Dize içinde düzenli ünsüz tekrarına aliterasyon denir; dize sonu tekrarı olmak zorunda değildir.', 2),
      siir([
        'Dağlar akşamı alır ağır ağır',
        'Bahçede arılar anlatır yazı',
      ], 'Burada birçok sözcükte yinelenen “a” sesi hangi ahenk ögesidir?',
      ['Asonans', 'Aliterasyon', 'Nakarat'], 0,
      '“A” bir ünlüdür. Aynı ünlünün art arda duyulması asonans; aynı ünsüzün duyulması aliterasyondur.', 2),
      siir([
        'Sabah camda tek bir mavi iz',
        'Birden uzaklara dönüp gittiniz',
      ], '“İz” birinci dizede kök, ikinci dizede kişi ekinin parçası. Kökene bakınca “iz” neden redif değildir?',
      ['İki dize aynı sesle bitmiyor.', 'Ortak sesler aynı görevde değil.', 'Redif yalnız tam bir sözcük olur.'], 1,
      'İlk “iz” işaret anlamındaki isim; “gittiniz”de son sesler aynı anlamda yinelenen bir ek ya da sözcük değil. Eş ses tek başına redif sayılmaz.', 3),
      siir([
        'Daldan düşmüş tek bir yaz',
        'Gün ağarmadan deftere yaz',
      ], 'Sondaki “yaz”lar aynı anlamda mı, farklı anlamda mı?',
      ['İlki ve ikincisi mevsim.', 'İkisi de yazma eylemi.', 'İlki mevsim, ikincisi yazma buyruğu.'], 2,
      'Birinci “yaz” mevsim, ikinci “yaz” bir emirdir. Söylenişleri aynı, anlamları farklı olduğu için cinaslı uyaktır.', 2),
      siir([
        'Bahçeden geçen yol bu akşam sessiz',
        'Gece pencereye düşmüyor artık o iz',
      ], 'Burada “-siz” yokluk eki, “iz” bağımsız sözcük. Ortak “iz” nasıl değerlendirilir?',
      ['Uyak; ortak seslerin görevi aynı değil.', 'Redif; son iki ses aynı.', 'Nakarat; iki dize de tekrar edilmiş.'], 0,
      '“Sessiz”deki sesler yokluk ekinin, “iz”deki sesler ise sözcüğün parçası. Bir ortak görev olmadığı için “iz” redif değil, iki sesli tam uyaktır.', 3),
      siir([
        'Kenarına yaslanmış tahta bir sal',
        'Bir avuç suya düşmüş ince dal',
        'Gecenin ucunda parlayan bir iz',
        'Avuçlarımızda dinlenir bu deniz',
      ], 'Sal/dal ve iz/deniz eşleşiyor. Uyak düzeni nedir?',
      ['abab', 'aabb', 'abba'], 1,
      '1–2. dizelerde ortak ses “al”, 3–4. dizelerde ortak ses “iz”. İki ayrı çift peş peşe gelir: aabb (düz uyak).', 2),
      siir([
        'Yolcunun üstüne eğildi dal',
        'Pencereden görünen mavi deniz',
        'Sabahın kıyısına değdi bir sal',
        'Çamurda yürüyenden kalır ince iz',
      ], 'Birinci ve üçüncü dizeler ile ikinci ve dördüncü dizeler uyaklı. Düzen hangisi?',
      ['aabb', 'abba', 'abab'], 2,
      'Dal/sal “al” ile, deniz/iz “iz” ile uyaklı. Uyaklar sırayla iç içe geçer: abab (çapraz uyak).', 2),
      siir([
        'İskelenin ucunda gündüzden kalma sal',
        'Uzakta giderken bir gemi bıraktı iz',
        'Karanlığın altında usulca parlar deniz',
        'Rüzgâra karşı direniyordu bir dal',
      ], 'İlk ve son dize bir çift, ortadakiler başka bir çift. Düzen hangisi?',
      ['abba', 'aabb', 'abab'], 0,
      'Sal/dal “al”, iz/deniz “iz” ile uyaklı. Dıştaki dizeler içteki ikiliyi sarar: abba (sarma uyak).', 3),
      siir([
        'Pencereye bir sabah düşer kar',
        'Kıyıda kımıldar yalnız bir dal',
        'Bahçenin toprağında en ince iz',
        'Yola düşmek için bekler son karar',
      ], 'Kar/karar bir çift. Birbirine uymayan “dal” ve “iz”e ayrı harf verirsen düzen ne olur?',
      ['abca', 'abba', 'abcc'], 0,
      'Kar/karar “ar” ile uyaklıdır. Dal ile iz ne birbirlerine ne de kar/karara uyar; bu nedenle düzen abca.', 3),
      siir([
        'Kıyıda beklerim, döner su',
        'Duvara bakarım, döner su',
        'Bir taş taşırım, kalır izi',
        'Eve koşarım, döner su',
      ], 'Aynı dize bütünü tekrarlanmıyor. “Döner su” burada ne olarak yineleniyor?',
      ['Tam dize hâlinde nakarat', 'Aynı söz öbeğiyle redif', 'Ünsüz tekrarıyla aliterasyon'], 1,
      '“Döner su” aynı görev ve anlamla birkaç dizenin sonunda döner: söz öbeği hâlinde redif. Dize bütünü yinelenmediği için burada tam dize nakaratı yoktur.', 3),
      siir([
        'Bir rüzgâr uğradı içimden geçerek',
        'Gitti o rüzgâr, dar sokakları seçerek',
      ], '“Geçerek” ve “seçerek”te uyak ile redif nasıl ayrılır?',
      ['Uyak “eç”; redif “-erek”.', 'Uyak “erek”; redif “-eç”.', 'Redif “-erek”; uyak yok.'], 0,
      'Geç- ve seç- köklerinin sonundaki “eç” sesleri uyak. Aynı “-erek” zarf-fiil eki redif.', 3),
      siir([
        'Balıklar uyanır kuyunun dibinde',
        'Bir taş taşırsın kışın cebinde',
      ], '“Dibi” ve “cebi” sözlerini diyerek okuruz; temel kökler “dip” ve “cep”. Her iki kökte konuşurken gerçekleşen ses değişimi hangisi?',
      ['p → b', 'd → t', 'i → e'], 0,
      'Dip + i → dibi, cep + i → cebi. Son “p” sesi ünlüyle başlayan ekin önünde “b”ye dönüşür. Uyağı incelerken yazıldığı kadar duyulan sese de bakarız.', 3),
      siir([
        'Balkonda sabaha bakan bir kedi',
        'Çocuk dedi ki sıradaki sayı yedi',
      ], '“Kedi” ile “yedi” (sayı) arasında sesçe ortak en uzun son bölüm hangisi?',
      ['di', 'edi', 'yedi'], 1,
      'İki sözcük de birer isim; bu kullanımda “-di” zaman eki değil. Ortak “edi” üç ses bulunduğu için zengin uyak.', 3),
    ],
  },
  {
    id: 'masali-onar',
    ad: 'Masalı Onar',
    aciklama: 'Masal kartlarını tut, sürükle ve olay sırasına diz.',
    ders: 'turkce',
    konular: ['trk10-masal'],
    turlar: [
      sirala([
        'Bir varmış, bir yokmuş; yel elekten geçermiş.',
        'Göl kıyısında fener onaran bir çocuk yaşarmış.',
        'Bir gece göl, köyün bütün ışığını içine çekmiş.',
        'Çocuk feneri ters tutunca ışıklar sudan çıkıp evlere dönmüş.',
        'Gökten üç elma düşmüş; biri karanlıkta ışık arayana.',
      ], 'Tekerleme döşeme; çocukla mekân serim; ışıkların yitmesi düğüm; fenerle geri gelmeleri çözüm; üç elma dilektir.'),
      sirala([
        'Bir varmış, bir yokmuş; günler ipe dizilirmiş.',
        'Uzak bir köyde rüzgâr seslerini toplayan bir terzi varmış.',
        'Kötü bir dev terzinin ses kesesini dağın altına saklamış.',
        'Terzi dağın söküğünü dikmiş; dağ da hediye olarak keseyi geri vermiş.',
        'Onlar sevince ermiş; dinleyenlerin de gönlü şen olsun.',
      ], 'Terziyi tanımamız serimdir; kesenin kaybı düğümü, geri alınması çözümü kurar. Son iyi dilek olayın parçası değildir.'),
      sirala([
        'Evvel zaman içinde, gölgesi kendi yoluna giden bir zamanda…',
        'Ormanda konuşan kuşlara mektup taşıyan bir postacı yaşarmış.',
        'Bir fırtına mektupları bulutların içine savurmuş.',
        'Kuşlar el birliğiyle yükselmiş, mektupları alıp postacıya getirmiş.',
        'Onlar yollarını bulmuş; bizim de mektuplarımız sahibine varsın.',
      ], 'Döşeme ortamı açar, serim postacıyı tanıtır; fırtınanın yarattığı engeli kuşlar ortadan kaldırır.'),
      sirala([
        'Bir varmış, bir yokmuş; gece ile gündüz komşuymuş.',
        'Kuyunun başında yağmur ölçen bir çoban yaşarmış.',
        'Kuyu ağzını kapatmış; köyde içecek su kalmamış.',
        'Çoban kuyuya en sevdiği türküyü söyleyince kuyu yeniden açılmış.',
        'Kuyularınız eksilmesin; ekmeğiniz, suyunuz bol olsun.',
      ], 'Kahraman ve mekân serimde tanıtılır; kuyunun kapanması sorun, açılması çözümdür. Son söz dinleyene yönelir.'),
      sirala([
        'Teker teker dizilmiş kumlar; bir eski zaman varmış kumdan.',
        'Denizin altında harita çizen bir balık yaşarmış.',
        'Bir gün saraya giden yol haritasından silinmiş.',
        'Balık ayın yansımasını takip etmiş ve yolu haritaya yeniden çizmiş.',
        'Dileyen yolunu bulsun, karanlık kimseyi korkutmasın.',
      ], 'Haritanın bozulması düğümdür; yolu yeniden çizmek onu çözer. Kalıp açılış ile dinleyiciye dileği karıştırma.'),
      sirala([
        'Vaktiyle taşlar fısıldar, gölgeler sıra beklerken…',
        'İki kardeş, her sabah altın renkli bir köprüden geçermiş.',
        'Köprü bir gün darılıp iki yakayı birbirinden ayırmış.',
        'Kardeşler iki yakadan aynı türküyü söyleyince köprü geri dönmüş.',
        'Köprüleri sağlam, dostlukları uzun olsun.',
      ], 'Köprüyü önce tanırız; ayrılan yakalar düğümü, yeniden birleşmeleri çözümü verir. Kapanıştaki dilek ayrı bir bölümdür.'),

      sirala([
        'Bir varmış, bir yokmuş; gökyüzünün bir dikişi varmış.',
        'O dikişin altında renkleri tamir eden bir ressam yaşarmış.',
        'Güneş batarken turuncu rengi denize düşürmüş.',
        'Ressam turuncuyu bir mandalinadan ödünç alıp güneşe vermiş.',
        'Onlar gün batımını seyretmiş; dinleyen de güzel bir göğe baksın.',
      ], 'Ressam ve işi tanıtılır; turuncunun kaybı düğüm, mandalinadan alınması çözüm olur. Son kart dinleyiciye dilektir.'),
      sirala([
        'Evvel zaman içinde, bir kapı varmış ki anahtarı yokmuş.',
        'O kapının yanında sesleri biriktiren bir nine yaşarmış.',
        'Bir karga ninenin kutusundaki çocuk gülüşünü alıp kaçmış.',
        'Nine kargaya kendi gülüşünü öğretmiş; karga kutuya eskisini geri koymuş.',
        'Her evin kapısı sevinçle açılsın; masalımız burada bitsin.',
      ], 'Nine ve kutu girişte tanıtılır. Gülüşün alınması sorundur; karganın kendi sesini kullanmayı öğrenmesi sorunu çözer.'),
      sirala([
        'Bir varmış, bir yokmuş; kar taneleri yerin altına yağarmış.',
        'Yer altında kütüphane işleten bir köstebek varmış.',
        'Bir gün kitapların yazıları soğuktan titreyip sayfalardan kaçmış.',
        'Köstebek rafların yanına sıcacık bir çaydanlık koyunca harfler geri dönmüş.',
        'Kitaplardan söz, dinleyenlere sıcaklık kalsın.',
      ], 'Önce kütüphaneyi tanırız; yazının kaçması düğüm, sıcaklıkla dönmesi çözüm, son dilek kapanıştır.'),
      sirala([
        'Evvel vakit içinde, güneş geceye tırmanırmış.',
        'Dağın tepesinde gece vardiyasında çalışan gözü pek bir aşçı varmış.',
        'Tenceresindeki çorba kaçıp bulutlara karışmış; konukların tası boş kalmış.',
        'Aşçı kâsesini çan gibi çaldığında çorba kokusunu takip edip geri gelmiş.',
        'Konuklar çorbaya doymuş; sizin de sofranız bereketli olsun.',
      ], 'Konukların aç kalması kaçan çorbayla başlar. Aşçının çağrısı çorbayı getirdiğinde düğüm çözülür.'),
      sirala([
        'Az zamanmış, çok zamanmış; bir yaprağa sığacak kadarmış.',
        'Bir tırtıl, geç kaldığı günleri kutusunda saklarmış.',
        'Kutu bir gün açılmış; geç kalan bütün günler aynı anda gelmiş.',
        'Tırtıl günleri tek tek takvime yazınca zaman yeniden sıraya girmiş.',
        'Onlar zamanına erişmiş; dinleyenin acele etmesi gerekmesin.',
      ], 'Kutunun ne işe yaradığını öğrendikten sonra açılmasının sonucunu anlarız. Takvim düğümü çözer; dinleyiciye dilek masalı kapatır.'),
      sirala([
        'Bir varmış, bir yokmuş; taşlar geceleri şapka örermiş.',
        'Yaylada şapka giymekten hoşlanan minicik bir ayı yaşarmış.',
        'Dolu yağınca taşların ördüğü bütün şapkalar ıslanmış.',
        'Ayı yünleri güneşte kurutmuş; taşlara yeniden örmeyi göstermiş.',
        'Şapkanız ıslanmasın, yolunuz açık olsun.',
      ], 'Ayı ve şapkaları başta öğreniriz. Dolunun yol açtığı hasar düğüm, şapkaların yeniden örülmesi çözümdür.'),
      sirala([
        'Vaktiyle, yokuşlar geceleri yastık gibi katlanırmış.',
        'Bir ayakkabıcı, dağı her sabah açıp posta yolunu düzeltirmiş.',
        'Dağın tokası kırılınca posta yolu katlı kalmış ve mektuplar ulaşmamış.',
        'Ayakkabıcı sağlam bir toka dikmiş; tokayı açınca yol yeniden uzanmış.',
        'Mektuplar sahibine varmış; sizin haberiniz de sevindirici olsun.',
      ], 'Döşeme masalın olağanüstü kuralını verir. Serimde alışkanlık, düğümde onu bozan kırık toka görülür. Yeni toka çözümü sağlar.', 2),
      sirala([
        'Zamanın gölgeleri gerçeklerden uzunken…',
        'Küçük bir deve, yağmur suyunu bir kavanozda saklayan bir çocukla arkadaşmış.',
        'Kavanozun dibi çatlayınca deve, çölde geri dönüş yolunda içecek su bulamamış.',
        'Çocuk çatlağı kil ile kapatmış; deve onu avuç içi kadar bir kaynağa götürmüş.',
        'Dostlar suya kavuşmuş; yol arkadaşınız da sizi yarı yolda bırakmasın.',
      ], 'Başta dostluğu ve suyu tanırız. Çatlak bir kayba yol açar; çatlağın onarılması ve yeni kaynak sorunu birlikte çözer.', 2),
      sirala([
        'Hiçbir saat aynı zamanı göstermezken bir masal başlarmış.',
        'Saatçi, pazarın ortasındaki çanın vuruşuna göre bütün saatleri kurarmış.',
        'Çan susunca fırıncı gecikmiş, çoban erken çıkmış.',
        'Saatçi kopan tokmağı yerine takmış; çanın tek sesi bütün pazarı uyuma getirmiş.',
        'Onlar saatinde yetişmiş; dinleyenlerin de vakti bol olsun.',
      ], 'Çanın işi serimde açıklanır, yokluğunun sonuçları düğümü oluşturur. Tokmak yerine takılınca eski düzen geri gelir.', 2),
      sirala([
        'Yel henüz yolunu bilmezken orman da sessizliği tanımazmış.',
        'Bir meşe, rüzgârı her sabah yapraklarının arasından geçirirmiş.',
        'Bir gece rüzgâr meşenin kovuğuna sıkışmış; değirmen hiç dönmemiş.',
        'Değirmenci küçük bir kapak açıp rüzgârı dışarı çıkarmış.',
        'Çark dönmüş, un elenmiş; ekmeğinizin buğusu eksilmesin.',
      ], 'Rüzgârın meşeden geçmesi düzeni, kovukta sıkışması bozulmayı anlatır. Kapak açılınca çarkı çeviren rüzgâr serbest kalır.', 2),
      sirala([
        'Vaktiyle kuzeydeki kar her çocuğa ayrı bir isim verirmiş.',
        'Geyik yavrusu bu isimleri köye ulaştırmakla görevliymiş.',
        'İlkbahar erken gelince köyün kapısındaki isimler erimeye başlamış.',
        'Geyik kalan isimleri dere taşlarına kazımış; dere onları köye taşımış.',
        'Köy adlarını bulmuş; kendi adınızı söyleyecek dostlarınız olsun.',
      ], 'Önce isimlerin nasıl verildiğini, sonra geyiğin görevini öğreniriz. Erime tehdidini taşlara aktarma çözer.', 2),
      sirala([
        'Ateşböceklerinin geceden gündüze kibrit taşıdığı çağlarda…',
        'Kasabanın tek penceresini, göğün en parlak yıldızına bakan bir usta yapmış.',
        'Toz fırtınası camı örttüğünde usta, kayıp kardeşine yol gösterememiş.',
        'Ateşböcekleri cama konup kıvrımlı bir işaret çizmiş; kardeş o ışığı görüp gelmiş.',
        'Kardeşler buluşmuş; sizin de pencereleriniz yol göstersin.',
      ], 'Pencerenin neden önemli olduğu serimde kurulur. Camın örtülmesi rehberliği engeller; böcekler yeni bir işaretle engeli aşar.', 2),
      sirala([
        'Evvel zaman içinde, taşların adını bilenler kaybolmazmış.',
        'Çırak, ustasının söylediği üç taş adını bir ipte üç düğümle saklamış.',
        'Yolu kapatan sis, çırağın önüne aynı görünen üç geçit çıkarmış.',
        'Çırak düğümleri sırayla çözünce üç ad doğru taşlara dönmüş ve geçit açılmış.',
        'Çırak evine çıkmış; masalı dinleyen kendi yolunu bulsun.',
      ], 'Düğümler önce adları saklar, ancak sis geçitleri gizledikten sonra onları çözmek bir işe yarar. Olayların neden-sonuç bağı sırayı belirler.', 3),
      sirala([
        'Denizin kıyıda toplanıp da pelerin gibi asıldığı bir zamanda…',
        'Bir usta, pelerini tutan üç kopçadan sonuncusunu her sabah parlatırmış.',
        'Martı o kopçayı yuvasına taşıyınca pelerinin bir ucu açılmış; su pazara yürümüş.',
        'Usta martının yuvasını ışıldayan bir kabukla süslemiş; martı kopçayı geri bırakmış.',
        'Pazar kurumuş, sepetler dolmuş; kıyınız hep sakin olsun.',
      ], 'Kopçanın işlevi önceden bilinir. Martı onu alınca su taşar. Kabuk karşılığında kopçanın dönmesi suyun tutulmasını sağlar.', 3),
      sirala([
        'Bir geçitte bir ses dolaşırmış, sahibi bilinmezmiş.',
        'Bir kız, sözleri geri veren ama ıslığı yutan bir vadide yankısını ararmış.',
        'Bir kayaya seslenince sesi iki ayrı yönden dönmüş; yolun nerede olduğunu şaşırmış.',
        'Kız ıslığı bilen arkadaşını çağırmış; arkadaşının tekrarlanmayan tek ıslığı gerçek yolu göstermiş.',
        'Geçit açık kalmış; sizin de sesiniz kendi sahibini bulsun.',
      ], 'Vadi sözü geri verir ama ıslığı tekrarlamaz. İki ses karışınca arkadaşının tek ıslığı gerçek yönü gösterir.', 3),
      sirala([
        'Toprak, tohumların hikâyesini ezbere bildiği vakitlerde…',
        'Bir bahçıvan her bahar iki ayrı avuca iki ayrı tohumu koyarmış.',
        'Rüzgâr, ilaç otu yerine uyku otunu pazardaki ekim sepetine sürüklemiş.',
        'Bahçıvan tohumun çıkardığı ninniyi duyup sepeti değiştirmiş; pazar uykuya dalmaktan kurtulmuş.',
        'Filizler doğru yerde büyümüş; bahçenizde karışıklık olmasın.',
      ], 'İki tohumun ayrılığı önceden verilir, rüzgâr ayrımı bozar. Ninni uyku tohumunu ele verince bahçıvan yanlış sepeti düzeltir.', 3),
      sirala([
        'Günün ve gecenin sınırı bir ipe çizildiği zamanlarda…',
        'Bir boyacı şehrin saat kulesinde ipin gündüz tarafını sarıya boyarmış.',
        'Çırak, boyayı bitirince gecenin siyah fırçasını sarı kovaya bırakmış; şafak bir daha açılmamış.',
        'Boyacı fırçayı ay ışığında temizlemiş, sarıyı yeniden karıp ipin gündüz tarafına sürmüş.',
        'Şafak dönmüş; yeni güne uyananların içi ferah olsun.',
      ], 'Önce ipin ve sarı boyanın işlevi anlatılır. Boya kirlenince gündüz gelmez; doğru rengin yeniden sürülmesi bu düzeni geri getirir.', 3),
      sirala([
        'Bir zamanlar her ada, adını suyuna fısıldarmış.',
        'Denizci kardeşler dönüş yolunu bulmak için adaların seslerini kaydeden bir kavanoz yapmış.',
        'Fırtınada kavanoz çatlamış; onları eve götüren ada adı dışarı kaçmış.',
        'Kardeşler kalan adları sırayla dinleyip eksik adayı aramış; kendi kıyıları en son yanıt vermiş.',
        'Evlerine dönmüşler; dinleyen de güvenle dönülecek bir yer bulsun.',
      ], 'Kavanozun ne işe yaradığını bilmeden çatlağın sonucunu anlayamayız. Ardından eksik sesin aranması ve gerçek adanın yanıtı çözüm gelir.', 3),
      sirala([
        'Uzun yıllar önce güneş, yeryüzüne her sabah bir mektup yollarmış.',
        'Bir fırıncı mektubu açmadan hamuruna başlamazmış.',
        'Bir sabah mektup boş çıkmış; ne zaman ekmek pişireceğini bilememiş.',
        'Camdaki buğuda ince bir ışık görünce kâğıdı ısıtmış; soluk yazı ortaya çıkmış.',
        'Ekmekler zamanında çıkmış; sizin de fırınınızdan taze koku yayılsın.',
      ], 'Mektubun işlevi fırıncı tanıtılırken anlaşılır. Boş sayfa sorunu, ışıkla beliren yazı sorunun çözümüdür.', 2),
      sirala([
        'Köylerin gölgeleri gece yer değiştirirken…',
        'Bir bekçi kasabanın ışıklarını akşamları tek bir düğmeyle yakarmış.',
        'Düğmenin içindeki tık sesi kaybolunca ışıkların yanması durmuş.',
        'Bekçi sesi bir çekirgenin kıpırtısında tanımış; çekirgeyi düğmenin yanında zıplatmış.',
        'Kasaba aydınlanmış; gecenizde ışığınız eksik kalmasın.',
      ], 'Önce dış görünüşte sıradan olan düğmeyi tanırız. Sesin yitmesi düğümdür; sese yeniden kavuşmak ışıkları geri getirir.', 2),
      sirala([
        'Göller henüz yüzlerini birbirinden saklamazken…',
        'Bir kayıkçı, gideceği yönü suya düşen küçük yıldızdan anlarmış.',
        'Yüksek bir saz göle eğilip yıldızın yansımasını gizlemiş.',
        'Kayıkçı sazın ucuna minik bir taş bağlayınca sap yana dönmüş, yıldız yeniden görünmüş.',
        'Kayık limana varmış; sizin yolunuzda da gökyüzü açık olsun.',
      ], 'Yıldızın yön göstermesi serimde verilir. Sazın gölge etmesi düğümdür; sazın yana çevrilmesi yönü yeniden görünür kılar.', 2),
      sirala([
        'Evvel vakit, balıkların gölgesinin kıyıya vurduğu günlerde…',
        'Usta, ıslanınca maviye dönen tek bir taşı çırağına vermiş.',
        'Gelgit eski yolu silmiş; birbirine benzeyen iki patikadan birinin girişine su taşmış.',
        'Çırak taşı patikaların girişine değdirmiş; rengini değiştirmeyen yüksek yoldan geçmiş.',
        'Taş cebine dönmüş; yolunu seçenlerin aklı açık olsun.',
      ], 'Taşın renk kuralı serimde verilir. Patikalar karışınca çırak bu kuralı kullanır: suya inen yol taşın rengini değiştirir.', 3),
      sirala([
        'Bir dağın iki adla çağrıldığı zamanlar varmış.',
        'Bir habercinin elinde biri göl, öbürü dağ geçidine ait iki mühür varmış.',
        'Mühürler çantada yer değiştirince dağ geçidinin kapısı göl mührünü kabul etmemiş.',
        'Haberci kapıdaki kaya çizgisini görünce dağ mührünü tanıyıp doğru izi basmış.',
        'Haber vaktinde ulaşmış; sözünüz doğru kapıyı bulsun.',
      ], 'Önce iki ayrı mühür tanıtılır. Karışıklık kapının açılmasını engeller, kaya resmi doğru mührü bulmayı ve geçmeyi sağlar.', 3),
      sirala([
        'Vaktiyle kışın ilk çanı yalnız dönüp bakanlara duyulurmuş.',
        'Evine dönen gezgin, yol ayrımına küçük bir kâğıt fener asmış.',
        'Kar yağınca doğru yolun izleriyle yanlış yolun izleri birbirine karışmış.',
        'Gezgin geriye dönüp bakmış; çanı duyduğu tarafta feneri de görmüş ve o yolu seçmiş.',
        'Gezgin kışa geç kalmamış; siz de işaretlerinizi yitirmeyin.',
      ], 'Fener yol ayrımında önceden asılır. Kar ayak izlerini bozduktan sonra gezgin, çanı duyma ve feneri görme ipuçlarını birleştirir.', 3),
    ],
  },
]
