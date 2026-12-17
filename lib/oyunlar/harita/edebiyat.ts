import type { HaritaOyunu } from './tip'

type Tur = HaritaOyunu['turlar'][number]

const parcalariHazirla = (adlar: readonly string[]) =>
  adlar.map((ad, i) => ({ id: `p${i}`, ad }))

/** Her görevde tam iki dize ve tek hedef var. İki dize için ayrı ayrı dokunulmaz. */
const siir = (
  dizeler: readonly [string, string], soru: string,
  adlar: readonly [string, string, string], dogru: number, aciklama: string,
): Tur => {
  const parcalar = parcalariHazirla(adlar)
  return {
    tur: 'sec', tekSecim: true, soru,
    baglam: dizeler.join('\n'),
    parcalar, dogru: [parcalar[dogru].id], aciklama,
  }
}

const sirala = (adlar: [string, string, string, string, string], aciklama: string): Tur => {
  const parcalar = parcalariHazirla(adlar)
  // Başlangıç sırası motor tarafından karıştırılır; doğrulama kart ID'lerine dayanır.
  return {
    tur: 'sirala',
    soru: 'Kartları tutup sürükle; masalı başlangıçtan sona diz.',
    baglam: 'Döşeme → Serim → Düğüm → Çözüm → Dilek',
    parcalar: [parcalar[3], parcalar[1], parcalar[4], parcalar[0], parcalar[2]],
    dogru: parcalar.map(({ id }) => id),
    aciklama,
  }
}

export const edebiyatOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'siir-laboratuvari',
    ad: 'Şiir Laboratuvarı',
    aciklama: 'İki dizeyi oku, ortak sona bak ve redifi ya da uyağı tek dokunuşla seç.',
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
      'Taş ve yaş isimlerinden sonra gelen “-lar” çoğul, “-da” bulunma eki. İkisini de almak gerekir; “aş” ise kökün parçası ve uyak.'),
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
      '“Duman” ve “zaman”da “man”dan önceki sesler farklıdır. Ortak son üç sesi alırız: “man” zengin uyak.'),
      siir([
        'Bir sürü yıldız taşmış masallardan',
        'Çocuk kuş katlar renkli kâğıtlardan',
      ], '“Masal” ve “kâğıt”ın son sesleri farklı. Eklerin tamamı hangisi?',
      ['-dan', 'kâğıt', '-lardan'], 2,
      'Çoğul eki “-lar” ile ayrılma eki “-dan” redif. “Masal” ve “kâğıt”ta ortak son ses yok; burada redif var ama uyak yok.'),
      siir([
        'Denizin aynasına eğildi yorgun yüz',
        'Çeteleye bir çizgi daha attı: oldu yüz',
      ], '“Yüz” sözcüklerinin anlamı farklı. Bu ses benzerliğinin adı ne?',
      ['Cinaslı uyak', 'Sözcük hâlinde redif', 'Uyak yok'], 0,
      'İlk “yüz” çehre, ikincisi sayı. Sesleri aynı ama anlamları farklı olduğundan redif değil, cinaslı uyak.'),
      siir([
        'Bir arının izi var bahçedeki gülde',
        'Son kıvılcım gizlenmiş ocaktaki külde',
      ], '“-de” bulunma ekini ayır. Gül ve külün uyak parçasını seç.',
      ['ülde', 'ül', 'l'], 1,
      'İkisi de “-de” bulunma ekiyle biter. Onu ayırınca “gül” ve “kül”deki “ül” sesleri tam uyak yapar.'),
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
    ],
  },
]
