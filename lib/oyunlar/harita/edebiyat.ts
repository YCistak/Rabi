import type { HaritaOyunu } from './tip'

type Tur = HaritaOyunu['turlar'][number]

const parcalariHazirla = (adlar: readonly string[], onEk = 'p') =>
  adlar.map((ad, i) => ({ id: `${onEk}${i}`, ad }))

const sec = (soru: string, adlar: string[], dogru: number[], aciklama: string): Tur =>
  ({ tur: 'sec', soru, parcalar: parcalariHazirla(adlar), dogru: dogru.map((i) => `p${i}`), aciklama })

const sirala = (adlar: [string, string, string, string, string], aciklama: string): Tur => {
  const parcalar = parcalariHazirla(adlar)
  // Başlangıç sırası motor tarafından karıştırılır; doğrulama kart ID'lerine dayanır.
  return {
    tur: 'sirala',
    soru: 'Karışan masal kartlarını diz: döşeme → serim → düğüm → çözüm → dilek.',
    parcalar: [parcalar[3], parcalar[1], parcalar[4], parcalar[0], parcalar[2]],
    dogru: parcalar.map(({ id }) => id),
    aciklama,
  }
}

const esle = (soru: string, gruplar: string[], adlar: string[], dogru: number[], aciklama: string): Tur => {
  const parcalar = parcalariHazirla(adlar)
  return {
    tur: 'esle', soru, parcalar, hedefler: parcalariHazirla(gruplar, 'h'),
    dogru: Object.fromEntries(parcalar.map(({ id }, i) => [id, `h${dogru[i]}`])), aciklama,
  }
}

const dizeSec = (soru: string, dizeler: readonly [readonly string[], readonly string[]], dogru: readonly number[], aciklama: string): Tur => {
  const satirlar = dizeler.map((dize, satir) => parcalariHazirla(dize, `d${satir}-`))
  return {
    tur: 'sec', dizilim: 'dize', soru, parcalar: satirlar.flat(), aciklama,
    satirlar: satirlar.map((dize) => dize.map(({ id }) => id)),
    dogru: satirlar.flatMap((dize) => dogru.map((i) => dize[i].id)),
  }
}

const siir = (dizeler: [string[], string[]], redif: number[], uyak: number, gerekce: string): Tur[] => [
  dizeSec('İki dizeyi oku. Her iki dize sonunda aynı görevde kullanılan bütün ekleri (redifi) işaretle.',
    dizeler, redif, gerekce),
  dizeSec('Redifi işaretleme. Her iki dizede rediften önceki ortak kök sesini (uyağı) işaretle.',
    dizeler, [uyak], gerekce),
]

const kameraGruplari = ['Kahraman', 'Gözlemci', 'Hâkim (ilahi)']
const kamera = (parcalar: string[], dogru: number[], aciklama: string): Tur =>
  esle('Aynı olaya bakan üç anlatıcıyı, anlattıklarına göre ait oldukları gruba yerleştir.',
    kameraGruplari, parcalar, dogru, aciklama)

export const edebiyatOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'siir-laboratuvari',
    ad: 'Şiir Laboratuvarı',
    aciklama: 'Dizelerin sonunu parçala; redifi ve uyağı ayır.',
    ders: 'turkce',
    konular: ['trk10-ahenk'],
    turlar: [
      ...siir([
        ['Akşamın son ışığı kaldı', 't', 'aş', '-lar', '-da'],
        ['Eski bir vedanın izi var', 'y', 'aş', '-lar', '-da'],
      ], [3, 4], 2,
      'Taş ve yaş (gözyaşı) köklerinde “aş” tam uyaktır. Her iki sözcükte “-lar” çoğul, “-da” bulunma eki; birlikte rediftir.'),
      ...siir([
        ['Bahar gelince ısınır köye giden', 'y', 'ol', '-um'],
        ['Çantayı tepeye taşırken yorulur', 'k', 'ol', '-um'],
      ], [3], 2,
      '“-um” iki sözcükte de birinci tekil kişi iyelik eki (benim yolum, benim kolum). Köklerdeki “ol” tam uyaktır.'),
      ...siir([
        ['Uzakta rüzgârla konuşur ince', 'd', 'al', '-lar'],
        ['Kıyıda sabahı bekler unutulmuş', 's', 'al', '-lar'],
      ], [3], 2,
      '“Dallar” ve “sallar” burada isimdir. İkisinde “-lar” çoğul eki (redif), kök sonundaki “al” tam uyaktır.'),
      ...siir([
        ['Sabahın çiyi duruyor bahçedeki', 'g', 'ül', '-de'],
        ['Son kıvılcım gizlenmiş ocaktaki', 'k', 'ül', '-de'],
      ], [3], 2,
      'Her iki “-de” bulunma eki olduğu için rediftir. “Gül” ve “kül” köklerinin sonundaki “ül” tam uyaktır.'),
      ...siir([
        ['Birlikte çözeriz eskiden kalan', 's', 'ır', '-lar', '-ı'],
        ['Baharda dolaşırız köyün ardındaki', 'k', 'ır', '-lar', '-ı'],
      ], [3, 4], 2,
      '“Sırları” ve “kırları” belirtili nesnedir. “-lar” çoğul, “-ı” belirtme hâli eki; bunlar redif. “ır” tam uyaktır.'),
      ...siir([
        ['Kervanın izi silinir uzak', 'çö', 'l', '-ler', '-de'],
        ['Köprüler titrer taşkın', 'se', 'l', '-ler', '-de'],
      ], [3, 4], 2,
      '“-ler” ve “-de” redif. “Çöl” ve “sel” köklerinin sonundaki tek ortak ses “l” olduğu için yarım uyak var.'),
      ...siir([
        ['Vapurun izi kaybolur', 'du', 'man', '-lar', '-da'],
        ['Bir mektup dost olur zor', 'za', 'man', '-lar', '-da'],
      ], [3, 4], 2,
      '“-lar” ve “-da” redif. Köklerdeki ortak “man” üç ses içerir; bu yüzden zengin uyaktır.'),
      dizeSec('Anlamları farklı olduğu hâlde aynı sesle biten iki sözcüğü işaretle (cinaslı uyak).', [
        ['Denizin aynasına eğildi yorgun', 'yüz'],
        ['Çeteleye bir çizgi daha attı: oldu', 'yüz'],
      ], [1], 'İlk “yüz” çehre, ikinci “yüz” sayıdır. Aynı görev ve anlamı taşımadıkları için redif değil, cinaslı uyaktır.'),
      dizeSec('Her iki dizede redif olan sözcüğü işaretle.', [
        ['Yola bir umutla', 'baktım', 'bugün'],
        ['Küçük bir çiçekle', 'uyandım', 'bugün'],
      ], [2], 'Dize sonunda aynı görevde ve anlamda yinelenen “bugün” sözcük hâlinde rediftir.'),
      dizeSec('Her iki dizede redif olan ekleri işaretle.', [
        ['Bir sürü yıldız taşmış', 'masal', '-lar', '-dan'],
        ['Çocuk katlayıp kuş yapar', 'kâğıt', '-lar', '-dan'],
      ], [2, 3], 'Çoğul “-lar” ve ayrılma eki “-dan” rediftir. “Masal” ile “kâğıt” ortak sesle bitmediğinden bu dizelerde uyak yoktur.'),
    ],
  },
  {
    id: 'masali-onar',
    ad: 'Masalı Onar',
    aciklama: 'Karışmış masal parçalarını olay akışına göre birleştir.',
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
    ],
  },
  {
    id: 'imge-avi',
    ad: 'İmge Avı',
    aciklama: 'Dizeleri hangi duyuya seslendiklerine göre yerleştir.',
    ders: 'turkce',
    konular: ['trk10-imge'],
    turlar: [
      esle('Dizeleri baskın duyusal ipucuna göre grupla.', ['Görme', 'İşitme', 'Dokunma'], [
        'Sabah göğün eteğine kızıl bir şerit dikti.',
        'Perdenin ardında rüzgâr ince ince ıslık çaldı.',
        'Sis, alnıma ıslak bir bez gibi yapıştı.',
        'Ay, suyun yüzünde soluk bir ayna bıraktı.',
      ], [0, 1, 2, 0], 'Kızıl şerit ve ayna renge/görüntüye, ıslık sese, ıslak bez ciltte hissedilen yüzeye işaret eder.'),
      esle('Her dizeyi öne çıkan duyuyla eşleştir.', ['Tat', 'Koku', 'İşitme'], [
        'Sessiz odada saat, duvara damla damla vurdu.',
        'Tarçın kokusu mutfağın eşiğinde nöbet tuttu.',
        'Dilimde ekşi bir erik gibi yuvarlandı yaz.',
        'Ocaktan yükselen is kokusu paltoma sığındı.',
      ], [2, 1, 0, 1], 'Saatin vuruşu işitsel; tarçın ve is kokusal; eriğin ekşiliği tatsal imgeyi kurar.'),
      esle('Dizedeki fiziksel ipucu hangi duyuya ait?', ['Dokunma', 'Görme', 'Tat'], [
        'Çatıda gece, mor bir leke gibi büyüdü.',
        'Sözlerin dilimde yanık şekerin acılığını bıraktı.',
        'Soğuk, avucumu ince bir iğne gibi deldi.',
        'Puslu kıyıdan geçti beyaz bir yelken çizgisi.',
      ], [1, 2, 0, 1], 'Mor leke ile beyaz çizgi görsel, acılık tatsal, soğuk ve iğne hissi dokunsaldır.'),
      esle('Bu dört şiir parçasındaki duyusal ipuçlarını yerleştir.', ['İşitme', 'Koku', 'Dokunma'], [
        'Merdiven her adımda kısa bir gıcırtı yuttu.',
        'Sıcak taş, ayağımın altına ateşten bir el koydu.',
        'Yağmur sonrası toprak kokusunu cebime doldurdum.',
        'Bir çan sesi dar sokakta yuvarlandı.',
      ], [0, 2, 1, 0], 'Gıcırtı ve çan duyulur; taşın sıcaklığı hissedilir; toprak kokusu burna seslenir.'),
      esle('Baskın algıya göre ayır; bütün kutulara kart yerleştir.', ['Görme', 'Koku', 'Tat'], [
        'Çayda acı bir kabuk tadı kaldı.',
        'Lacivert göğe tek beyaz yıldız takıldı.',
        'Yasemin kokusu bütün koridoru yürüdü.',
        'Deniz, dudağımda tuzlu bir çizgi bıraktı.',
      ], [2, 0, 1, 2], 'Acı ve tuzlu tat; renkler görme; yasemin kokusu koku duyusunu öne çıkarır.'),
      esle('Şairin sözle kurduğu görüntü, ses ve hisleri ayır.', ['Görme', 'İşitme', 'Dokunma'], [
        'Atkı, boynuma pürüzlü bir kabuk gibi sürttü.',
        'Bir vapur düdüğü sabahı ortadan ikiye böldü.',
        'Güneş, karşı duvara sarı bir pencere çizdi.',
        'Kuru yapraklar adımlarımın altında çıtırdadı.',
      ], [2, 1, 0, 1], 'Pürüz ve sürtünme dokunsal; düdük ile çıtırtı işitsel; sarı pencere görseldir.'),
    ],
  },
  {
    id: 'anlatici-kamerasi',
    ad: 'Anlatıcı Kamerası',
    aciklama: 'Aynı olayın üç anlatımını bakış açılarına göre ayır.',
    ders: 'turkce',
    konular: ['trk9-anlatici'],
    turlar: [
      kamera([
        'Kapıyı çaldım. Beni bekliyorlar mıydı, bilmiyordum.',
        'Elif kapıyı iki kez çaldı ve duvara yaslandı.',
        'Elif annesini özlüyordu; içerideki annesi de onun geldiğini seziyordu.',
      ], [0, 1, 2], 'İlk anlatıcı olayın içinde ve kendi bilgisiyle sınırlı. İkincisi yalnız görüleni, üçüncüsü iki kişinin de iç dünyasını aktarır.'),
      kamera([
        'Cem zili duyunca korktu; öğretmeni onun aksine rahatlamıştı.',
        'Zil çalınca defterimi çantaya sığdıramadım.',
        'Zil çaldı. Cem defterini kapatıp çantasına koydu.',
      ], [2, 0, 1], 'İki kişinin duygularını kesin bilmek hâkim anlatıcıya, kendi çantasını anlatmak kahramana, hareketleri izlemek gözlemciye örnektir.'),
      kamera([
        'Selin mavi zarfı açtı; içindeki kâğıdı masaya bıraktı.',
        'Selin’in gönlü yerinden oynadı; babası da mutfakta zarfı düşünüyordu.',
        'Zarfı yavaşça açtım. Yıllardır bu mektubu bekliyordum.',
      ], [1, 2, 0], 'İlk metin dışarıdan, ikincisi birbirinden ayrı iki zihnin içinden, üçüncüsü zarfı açan kişinin kendi ağzından anlatır.'),
      kamera([
        'Tren giderken pencereye koştum; el sallayanı seçemedim.',
        'Emre, Deniz’in kendisini affetmeyeceğini sanıyordu. Deniz ise ona kızgın bile değildi.',
        'Emre camı açtı. Perondaki Deniz elini kaldırdı.',
      ], [0, 2, 1], 'Kahraman anlatıcı göremediğini söyler. Hâkim anlatıcı, Emre’nin yanlış düşüncesini de Deniz’in gerçek duygusunu da bilir. Kamera sadece hareketi kaydeder.'),
      kamera([
        'Pazarcı teraziyi düzeltti. Çocuk torbayı iki eliyle tuttu.',
        'Torbayı iki elle tuttum; içindekiler yere yuvarlanmasın istedim.',
        'Çocuk elmalar düşecek diye korkuyordu. Pazarcı da kardeşini anımsamıştı.',
      ], [1, 0, 2], 'Dış hareket gözlemciye, kendi niyetini anlatmak kahramana, iki kişinin iç dünyasını anlatmak hâkim bakışa örnektir.'),
      kamera([
        'Ayşe anahtarın kaybolduğundan emindi. Oysa Ali anahtarın cebinde kaldığını biliyordu.',
        'Ayşe çantasını boşalttı; Ali cebinden anahtarı çıkardı.',
        'Çantamı ters çevirdim. Ali anahtarı uzatana kadar onu kayıp sandım.',
      ], [2, 1, 0], 'İlk anlatıcı iki kişinin farkındalığını bilir; ikincisi görüntüyü verir; üçüncüsünde arayan kişi kendi yanılgısını anlatır.'),
    ],
  },
  {
    id: 'yeni-lisan-dosyasi',
    ad: 'Yeni Lisan Dosyası',
    aciklama: 'Metin ipuçlarından Millî Edebiyat’ın dil, ölçü ve konu anlayışını çıkar.',
    ders: 'turkce',
    konular: ['trk10-milli', 'trk10-milli-turler'],
    turlar: [
      sec('Yeni Lisan anlayışını destekleyen tüm editör notlarını işaretle.', [
        'Yazı dilini günlük konuşmaya yaklaştır.',
        'Yabancı dil kurallarıyla kurulan ağır tamlamaları azalt.',
        'Türkçede yerleşmiş her yabancı kökenli kelimeyi mutlaka at.',
        'Yazı ile konuşma dili arasındaki farkı özellikle büyüt.',
      ], [0, 1], 'Yeni Lisan konuşma ve yazı dilini yakınlaştırmayı, Türkçeye yabancı dil bilgisi kurallarıyla ağırlaşan ifadeleri azaltmayı savunur. Yabancı kökenli her kelimeyi atmakla aynı şey değildir.'),
      sec('Millî Edebiyat’ın genel şiir tercihleriyle uyumlu notların tümünü işaretle. Tek tek şairler için kural çıkarmıyoruz.', [
        'Yalnız aruzla yazılabilir; hece dışlanır.',
        'Konuşma dilinden uzak, ağır tamlamalar öne çıkar.',
        'Hece ölçüsüne yönelinir.',
        'Sade söyleyiş ve memleket konuları öne çıkabilir.',
      ], [2, 3], 'Hece ve sade söyleyiş eğilimdir. Aynı yıllarda şiir yazmış herkesin bu eğilime uyması gerekmez.'),
      sec('“Köyün kuyusu çekilince komşular, suyu sırayla kullanmaya karar verdi.” Metinden doğrudan çıkarılabilen ipuçlarını işaretle.', [
        'Gündelik sözcüklerle kurulmuş, anlaşılır bir cümledir.',
        'Metin hece ölçüsüyle yazılmış bir şiirdir.',
        'Köy yaşamına ve ortak bir soruna yer verir.',
        'Yalnız bu cümleye bakarak kesin yayın yılı saptanabilir.',
      ], [0, 2], 'Sade dil ve köyün ortak sorunu metinde görülebilir; bunlar Millî Edebiyat’la uyumlu ipuçlarıdır, tek başına dönemi kanıtlamaz.'),
      sec('Millî Edebiyat ile ilgili bir tanıtım panosuna girebilecek doğru notları işaretle.', [
        'Yeni Lisan tartışmalarında Genç Kalemler önemli bir dergidir.',
        'Ömer Seyfettin dönemin hikâye yazarları arasındadır.',
        'Beş Hececiler, hece ölçüsünü öne çıkaran şiir çizgisini sürdürmüştür.',
        'Dönemin bütün yazarlarının tek türü şiirdir.',
      ], [0, 1, 2], 'Dergi, hikâye ve şiir farklı kanallardır. Akımın etkisi tek bir yazı türüyle sınırlı değildir.'),
      sec('“Köyün ıssız patikasında sabahı bekledik.” Bu tek cümleden hangi sonuçlar güvenle çıkar?', [
        'Ömer Seyfettin’in kaleminden çıktığı kanıtlanmıştır.',
        'Yerle ilgili “köy” ve “patika” ipuçları vardır.',
        'Anlatım ağır yabancı tamlamalar içermiyor.',
        'Yalnızca bu cümle hangi edebî döneme ait olduğunu kesin kanıtlar.',
      ], [1, 2], 'Mekân ve dil özellikleri görülebilir. Yazar ve dönem için bağlam, tarih ya da daha geniş metin gerekir.'),
      sec('Rabi bir sergi hazırlıyor. Hikâye, roman ve şiiri doğru tanıtan kartları işaretle.', [
        'Ömer Seyfettin: Olay merkezli hikâyeleriyle bilinir.',
        'Ateşten Gömlek: Halide Edip Adıvar’ın romanıdır.',
        'Beş Hececiler: Yalnız roman yazan bir topluluktur.',
        'Refik Halit Karay: Memleket Hikâyeleri’nin yazarıdır.',
      ], [0, 1, 3], 'Beş Hececiler bir şair topluluğudur. Diğer üç kart doğru yazar–tür veya yazar–eser bağlantısı kurar.'),
    ],
  },
]
