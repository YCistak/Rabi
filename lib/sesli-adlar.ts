/**
 * Sesle söylenebilecek ders ve deneme grubu adlarının tek kaynağı.
 *
 * Resmî adlar şablonlar ve ÖSYM test adlarından türetilir. Konuşma dilindeki
 * ek adlar ise aşağıdaki dar ekleme listesinde tutulur; çözücü başka bir
 * eş anlamlı listesinden ders ya da grup tanımaz.
 */

import { CALISMA_DERSLERI } from './dersler'
import { sadelestir } from './metin'
import { HAZIR_SABLONLAR, OSYM_TEST_ADI } from './sablonlar'
import type { TopluGrup } from './types'

export type SesliAd = {
  /** Karşılaştırmaya hazır, Türkçe karakterleri sadeleştirilmiş ad. */
  ad: string
  /** Günlük soru takibinde yazılacak kanonik ders; gruplarda `null`. */
  soruDersi: string | null
  /** Deneme şablonunda eşleşebilecek ders kimlikleri. */
  dersKimlikleri: readonly string[]
  /** Ders yerine toplu sonuç tutan deneme grubu. */
  grup: TopluGrup | null
}

type BirikenAd = {
  soruDersleri: Set<string>
  dersKimlikleri: Set<string>
  gruplar: Set<TopluGrup>
}

const biriken = new Map<string, BirikenAd>()

/**
 * İki harfli kısaltmalar ("tr") başka sözcüklerin parçası ya da hece olarak da
 * duyulabilir; yalnız yanında sayı ya da "dersi/testi/soru" geçerken ders sayılır.
 * Genel üç harf sınırının tek istisnası bu listedir.
 */
export const KISA_SESLI_ADLAR: ReadonlySet<string> = new Set(['tr'])

function ekle(ad: string, secenek: { soruDersi?: string; dersKimlikleri?: readonly string[]; grup?: TopluGrup } = {}): void {
  const sade = sadeAd(ad)
  if (sade.length < 3 && !KISA_SESLI_ADLAR.has(sade)) return
  const kayit = biriken.get(sade) ?? { soruDersleri: new Set(), dersKimlikleri: new Set(), gruplar: new Set() }
  if (secenek.soruDersi) kayit.soruDersleri.add(secenek.soruDersi)
  for (const kimlik of secenek.dersKimlikleri ?? []) kayit.dersKimlikleri.add(kimlik)
  if (secenek.grup) kayit.gruplar.add(secenek.grup)
  biriken.set(sade, kayit)
}

/** Konuşma metnindeki normalleştirmeyle aynı, karakter kaybına dayanıklı yazım. */
function sadeAd(metin: string): string {
  return sadelestir(metin)
    .replaceAll('ç', 'c')
    .replaceAll('ğ', 'g')
    .replaceAll('ı', 'i')
    .replaceAll('ö', 'o')
    .replaceAll('ş', 's')
    .replaceAll('ü', 'u')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

const KANONIK_SORU_DERSI: Record<string, string> = {
  turkce: 'Türkçe',
  edebiyat: 'Türkçe',
  matematik: 'Matematik',
  fizik: 'Fizik',
  kimya: 'Kimya',
  biyoloji: 'Biyoloji',
  tarih: 'Tarih',
  tarih1: 'Tarih',
  tarih2: 'Tarih',
  cografya: 'Coğrafya',
  cografya1: 'Coğrafya',
  cografya2: 'Coğrafya',
  felsefe: 'Felsefe',
  din: 'Din Kültürü',
  ydt: 'Yabancı Dil',
}

const GRUP_TESTLERI: Partial<Record<keyof typeof OSYM_TEST_ADI, TopluGrup>> = {
  'tyt-sosyal': 'sosyal',
  'tyt-fen': 'fen',
}

export const TURKCE_AILESI_KIMLIKLERI: readonly string[] = ['turkce', 'edebiyat']

/**
 * Türkçe ailesinde Türkçe ve Edebiyat'ın ikisi birden olan şablonda söylenen
 * adın Edebiyat'a mı yakın olduğu: "edebiyat", "tde", "edb", "edeb".
 */
export function edebiyataYakinMi(ad: string): boolean {
  return ad.includes('edebiyat') || ad === 'tde' || ad === 'edb' || ad === 'edeb'
}

// Hazır şablonlardaki bütün ders adları yeni şablonla birlikte kendiliğinden
// eklenir. Aynı kimlik farklı şablonlarda tekrar etse de küme tek kaydı korur.
for (const sablon of HAZIR_SABLONLAR) {
  for (const ders of sablon.dersler) {
    const dersKimlikleri =
      ders.id === 'turkce' || ders.id === 'edebiyat'
        ? TURKCE_AILESI_KIMLIKLERI
        : [ders.id]
    ekle(ders.ad, { soruDersi: KANONIK_SORU_DERSI[ders.id], dersKimlikleri })
  }
}

// ÖSYM adının hem tam biçimi ("TYT Temel Matematik") hem sınav öneki
// çıkarılmış biçimi konuşmada kullanılabilir.
for (const [test, ad] of Object.entries(OSYM_TEST_ADI) as [keyof typeof OSYM_TEST_ADI, string][]) {
  const grup = GRUP_TESTLERI[test]
  const dersler = HAZIR_SABLONLAR.flatMap((s) => s.dersler).filter((d) => d.osymTesti === test)
  const turkceAilesi = dersler.some((d) => d.id === 'turkce' || d.id === 'edebiyat')
  const secenek = grup
    ? { grup }
    : {
        soruDersi: dersler.map((d) => KANONIK_SORU_DERSI[d.id]).find((d): d is string => d !== undefined),
        dersKimlikleri: turkceAilesi ? TURKCE_AILESI_KIMLIKLERI : [...new Set(dersler.map((d) => d.id))],
      }
  ekle(ad, secenek)
  ekle(ad.replace(/^(?:TYT|AYT)\s+/u, ''), secenek)
}

const EK_ADLAR: readonly { adlar: readonly string[]; soruDersi?: string; dersKimlikleri?: readonly string[] }[] = [
  // Emre'nin kuralı: 'Edebiyat da Türkçe de Türk Dili ve Edebiyatı da aynı şey.'
  // Türkçe ailesi tek aile; aday kimliklerine hem 'turkce' hem 'edebiyat' girer.
  {
    adlar: [
      'türkçe', 'türkçe testi', 'türk', 'paragraf', 'dil bilgisi', 'dilbilgisi',
      'edebiyat', 'türk dili ve edebiyatı', 'tde', 'edb', 'edeb', 'tr',
    ],
    soruDersi: 'Türkçe',
    dersKimlikleri: TURKCE_AILESI_KIMLIKLERI,
  },
  { adlar: ['mat', 'matematik', 'temel matematik', 'temel mat', 'tyt matematik', 'ayt matematik', 'geometri', 'geo', 'problem'], soruDersi: 'Matematik', dersKimlikleri: ['matematik'] },
  { adlar: ['fizik', 'fiz', 'fzk'], soruDersi: 'Fizik', dersKimlikleri: ['fizik'] },
  { adlar: ['kimya', 'kim', 'kmy'], soruDersi: 'Kimya', dersKimlikleri: ['kimya'] },
  { adlar: ['biyoloji', 'biyo', 'bio', 'biy', 'byl'], soruDersi: 'Biyoloji', dersKimlikleri: ['biyoloji'] },
  { adlar: ['tarih', 'tar', 'trh', 'inkılap', 'inkılap tarihi'], soruDersi: 'Tarih', dersKimlikleri: ['tarih', 'tarih1', 'tarih2'] },
  { adlar: ['coğrafya', 'coğ', 'cog'], soruDersi: 'Coğrafya', dersKimlikleri: ['cografya', 'cografya1', 'cografya2'] },
  { adlar: ['felsefe', 'fel', 'fels', 'felsefe grubu', 'psikoloji', 'sosyoloji', 'mantık'], soruDersi: 'Felsefe', dersKimlikleri: ['felsefe'] },
  { adlar: ['din', 'din kültürü', 'din kültürü ve ahlak bilgisi', 'dkab'], soruDersi: 'Din Kültürü', dersKimlikleri: ['din'] },
  { adlar: ['ingilizce', 'ing', 'yabancı dil', 'ydt', 'yds', 'dil'], soruDersi: 'Yabancı Dil', dersKimlikleri: ['ydt'] },
]

for (const ekAd of EK_ADLAR) for (const ad of ekAd.adlar) ekle(ad, ekAd)

/**
 * Konuşma tanımanın ya da hızlı yazmanın ders adını bozduğu biçimler. Ad gibi
 * eklenir ki çekimli hâlleri ("biyolojikten") de tanınsın; tanıyıcıya ipucu
 * olarak verilmez, yoksa yanlış biçimi özendirir. Yalnız YKS sohbetinde başka
 * anlama gelmeyen bozulmalar buraya girer ("fiziksel" gibi gerçek sözcükler girmez).
 */
const YANLIS_DUYULAN_ADLAR: readonly { adlar: readonly string[]; soruDersi: string; dersKimlikleri: readonly string[] }[] = [
  { adlar: ['biyolojik', 'biyolji', 'biyolij', 'biyaloji', 'bioloji'], soruDersi: 'Biyoloji', dersKimlikleri: ['biyoloji'] },
  // "proplem", "problen", "jeometri": yazarken ve dikte ederken ünsüzü kayan biçimler; hiçbiri Türkçe sözcük değildir.
  {
    adlar: ['geometrik', 'geomatri', 'matamatik', 'matemetik', 'matematk', 'matametik', 'matemitik', 'jeometri', 'geometi', 'proplem', 'problen'],
    soruDersi: 'Matematik',
    dersKimlikleri: ['matematik'],
  },
  { adlar: ['cografiya', 'coğrafiya', 'corafya', 'coğrafia', 'corafiya'], soruDersi: 'Coğrafya', dersKimlikleri: ['cografya', 'cografya1', 'cografya2'] },
  { adlar: ['edebiat', 'edebiyet', 'türçe', 'parakraf'], soruDersi: 'Türkçe', dersKimlikleri: TURKCE_AILESI_KIMLIKLERI },
  { adlar: ['inglizce', 'ingilizice', 'ingilice', 'ingilisce'], soruDersi: 'Yabancı Dil', dersKimlikleri: ['ydt'] },
  // Hızlı yazarken son ünlüsü düşen ad ("felsef 3 dogru"); Türkçede başka sözcük değildir.
  { adlar: ['felsef', 'felsafe'], soruDersi: 'Felsefe', dersKimlikleri: ['felsefe'] },
  { adlar: ['dinkültürü'], soruDersi: 'Din Kültürü', dersKimlikleri: ['din'] },
]

/**
 * Telefon diktesinin ders adını bozduğu biçimler: ilk ünsüz değişir ("vizik"),
 * son hece düşer ("fizi") ya da ad iki sözcüğe bölünür ("bi oloji", "ede biyat").
 * Gerçek sözcük olanlar ("coğrafi") buraya girmez; önişlemede yalnız sayıdan önce düzeltilir.
 */
const DIKTE_BOZULMALARI: typeof YANLIS_DUYULAN_ADLAR = [
  { adlar: ['vizik', 'fizi', 'fi zik'], soruDersi: 'Fizik', dersKimlikleri: ['fizik'] },
  { adlar: ['bi oloji', 'bi yoloji'], soruDersi: 'Biyoloji', dersKimlikleri: ['biyoloji'] },
  { adlar: ['ede biyat', 'para graf'], soruDersi: 'Türkçe', dersKimlikleri: TURKCE_AILESI_KIMLIKLERI },
  { adlar: ['prob lem'], soruDersi: 'Matematik', dersKimlikleri: ['matematik'] },
]

for (const kume of [...YANLIS_DUYULAN_ADLAR, ...DIKTE_BOZULMALARI]) for (const ad of kume.adlar) ekle(ad, kume)

/**
 * Yazarak anlatan öğrencinin kullandığı İngilizce ders adları ("today 50 math").
 * Türkçe sohbette başka anlama gelmezler; ama Türkçe konuşma tanıyıcıya ipucu
 * verilirse Türkçe sözcükleri bu yazımlara çekebilir, o yüzden ipucuna girmezler.
 */
const INGILIZCE_ADLAR: readonly { adlar: readonly string[]; soruDersi: string; dersKimlikleri: readonly string[] }[] = [
  { adlar: ['turkish', 'turkish literature'], soruDersi: 'Türkçe', dersKimlikleri: TURKCE_AILESI_KIMLIKLERI },
  { adlar: ['math', 'maths', 'mathematics', 'geometry'], soruDersi: 'Matematik', dersKimlikleri: ['matematik'] },
  { adlar: ['physics'], soruDersi: 'Fizik', dersKimlikleri: ['fizik'] },
  { adlar: ['chemistry'], soruDersi: 'Kimya', dersKimlikleri: ['kimya'] },
  { adlar: ['biology'], soruDersi: 'Biyoloji', dersKimlikleri: ['biyoloji'] },
  { adlar: ['history'], soruDersi: 'Tarih', dersKimlikleri: ['tarih', 'tarih1', 'tarih2'] },
  { adlar: ['geography'], soruDersi: 'Coğrafya', dersKimlikleri: ['cografya', 'cografya1', 'cografya2'] },
  { adlar: ['philosophy'], soruDersi: 'Felsefe', dersKimlikleri: ['felsefe'] },
  { adlar: ['english'], soruDersi: 'Yabancı Dil', dersKimlikleri: ['ydt'] },
]

for (const kume of INGILIZCE_ADLAR) for (const ad of kume.adlar) ekle(ad, kume)
const ipucuDisiAdlar = new Set([...YANLIS_DUYULAN_ADLAR, ...DIKTE_BOZULMALARI, ...INGILIZCE_ADLAR].flatMap((kume) => kume.adlar.map(sadeAd)))

/**
 * AYT'deki numaralı testler. "tarih 1 9 doğru 1 yanlış"taki 1 ad parçasıdır,
 * "tarih 1 yanlış"taki 1 ise sonuç; bu ayrımı çözücü `NUMARALI_SESLI_ADLAR`
 * ile yapar (adın ardından sonuç etiketi gelirse numaralı ad sayılmaz).
 * Yalın "tarih" Sözel'de iki teste birden gittiği için belirsiz kalır; numaralı
 * ad yalnız o numaralı derse gider, numarasız şablonlarda (TYT) ad olmaz.
 */
// Telefonun bozduğu adlar da numara alır ("cografiya bir beş doğru"); tek tablodan türetilir.
const bozukKokler = (soruDersi: string) =>
  [...YANLIS_DUYULAN_ADLAR, ...DIKTE_BOZULMALARI].filter((kume) => kume.soruDersi === soruDersi).flatMap((kume) => kume.adlar)
const NUMARALI_DERSLER: readonly { kokler: readonly string[]; soruDersi: string; kimlik: (no: 1 | 2) => string }[] = [
  { kokler: ['tarih', 'tar', ...bozukKokler('Tarih')], soruDersi: 'Tarih', kimlik: (no) => `tarih${no}` },
  { kokler: ['coğrafya', 'coğ', 'cog', ...bozukKokler('Coğrafya')], soruDersi: 'Coğrafya', kimlik: (no) => `cografya${no}` },
]
const bozukKokSet = new Set([...bozukKokler('Tarih'), ...bozukKokler('Coğrafya')])
const NUMARA_SOZLERI = { 1: { yazi: 'bir', sira: 'birinci' }, 2: { yazi: 'iki', sira: 'ikinci' } } as const
const numaralilar = new Set<string>()
for (const { kokler, soruDersi, kimlik } of NUMARALI_DERSLER) {
  for (const no of [1, 2] as const) {
    const { yazi, sira } = NUMARA_SOZLERI[no]
    for (const kok of kokler) {
      // "tarih bir/iki" sayıya çevrildiği için çoğu zaman "tarih 1/2" olarak
      // gelir; yazılı biçim yalnız ekli hâlde ("tarih ikide") kalır.
      // Bozuk biçim dikteden gelir; dikte numarayı bitişik ya da tireli yazmaz.
      const numaraliAdlar = bozukKokSet.has(kok) ? [`${kok} ${no}`, `${kok} ${yazi}`] : [`${kok} ${no}`, `${kok}${no}`, `${kok}-${no}`, `${kok} ${yazi}`]
      for (const ad of numaraliAdlar) {
        ekle(ad, { soruDersi, dersKimlikleri: [kimlik(no)] })
        numaralilar.add(sadeAd(ad))
        if (bozukKokSet.has(kok)) ipucuDisiAdlar.add(sadeAd(ad))
      }
      ekle(`${sira} ${kok}`, { soruDersi, dersKimlikleri: [kimlik(no)] })
      if (bozukKokSet.has(kok)) ipucuDisiAdlar.add(sadeAd(`${sira} ${kok}`))
    }
  }
}
/** Sonu numara olan, ardından sonuç etiketi gelince ad sayılmayan adlar. */
export const NUMARALI_SESLI_ADLAR: ReadonlySet<string> = numaralilar

const GRUP_ADLARI: readonly { grup: TopluGrup; adlar: readonly string[] }[] = [
  { grup: 'fen', adlar: ['fen', 'fen bilimleri', 'fen bilgisi', 'fen testi', 'fen bilimleri testi', 'fenler'] },
  {
    grup: 'sosyal',
    adlar: [
      'sosyal', 'sos', 'sosyal bilimler', 'sosyal bilgiler', 'sosyal testi', 'sosyal bilimler testi', 'sosyaller',
      'sosyal bilimler 1', 'sosyal bilimler 2', 'edebiyat sosyal 1',
      // Yanlış yazım/duyma: "sosyel" Türkçe sözcük değildir, "social" İngilizceye kaçıştır.
      'sosyel', 'social',
    ],
  },
]

for (const { grup, adlar } of GRUP_ADLARI) for (const ad of adlar) ekle(ad, { grup })

/** Çözücünün ders ve grup tanımada kullandığı tek, kapsamlı tablo. */
export const SESLI_AD_TABLOSU: readonly SesliAd[] = [...biriken.entries()]
  .map(([ad, kayit]) => ({
    ad,
    // Birden çok günlük hedefi olan isimler güvenli değildir; bu tabloda böyle
    // bir durum oluşursa soru kipinde uydurmak yerine tanınmaz bırakılır.
    soruDersi: kayit.soruDersleri.size === 1 ? [...kayit.soruDersleri][0]! : null,
    dersKimlikleri: [...kayit.dersKimlikleri],
    grup: kayit.gruplar.size === 1 ? [...kayit.gruplar][0]! : null,
  }))
  .sort((a, b) => b.ad.length - a.ad.length || a.ad.localeCompare(b.ad, 'tr-TR'))

/** Şablon değişince tablonun resmî ders kapsamı eksilmesin diye testlerde de kullanılır. */
export const RESMI_SESLI_ADLAR = SESLI_AD_TABLOSU.filter((ad) => ad.dersKimlikleri.length > 0 || ad.grup !== null)

/** Konuşma tanıyıcıya ipucu verilecek adlar; yanlış duyma biçimleri ve İngilizce adlar hariç. */
export const SESLI_IPUCU_ADLARI: readonly string[] = SESLI_AD_TABLOSU.filter((ad) => !ipucuDisiAdlar.has(ad.ad)).map((ad) => ad.ad)

/**
 * Yalnız Soru Takibi'nde ders yerine söylenen konu adları ("limitten 20 soru").
 * Her öğrencinin aynı derse bağladığı adlar seçilir; iki derse açılabilenler
 * (atom, denklem, basınç, enerji, vektör) ve gündelik anlamı baskın olanlar
 * (dalga, hareket, gaz, baz, kelime) girmez. Denemede ders adı yerine konu
 * söylenmez; bu yüzden deneme kimliği yoktur ve deneme tablosuna katılmaz.
 */
const KONU_ADLARI: readonly { soruDersi: string; adlar: readonly string[] }[] = [
  {
    soruDersi: 'Matematik',
    adlar: [
      'limit', 'türev', 'integral', 'logaritma', 'üçgen', 'fonksiyon', 'polinom', 'olasılık',
      'trigonometri', 'permütasyon', 'kombinasyon', 'binom', 'karmaşık sayılar', 'üslü sayılar',
      'köklü sayılar', 'mutlak değer', 'bölünebilme', 'çember', 'parabol', 'analitik geometri',
      // AYT konuları (20. tur). "dizi" tekili gündelik (dizi izledim) olduğu için yalnız çoğul.
      'diziler', 'katı cisimler', 'dörtgenler', 'çokgenler', 'dönüşüm geometrisi',
      // Öğrenci kısaltması ve sık yanlış yazımlar (Türkçe sözcük değiller).
      'trigo', 'entegral', 'logoritma',
    ],
  },
  {
    soruDersi: 'Biyoloji',
    adlar: [
      'hücre', 'genetik', 'kalıtım', 'ekoloji', 'sindirim', 'fotosentez', 'mitoz', 'mayoz',
      'boşaltım', 'dolaşım sistemi', 'sinir sistemi', 'protein sentezi',
      // AYT konuları (20. tur).
      'solunum', 'hücresel solunum', 'solunum sistemi', 'endokrin', 'endokrin sistem', 'hormonlar', 'duyu organları',
      'bağışıklık sistemi', 'destek ve hareket sistemi', 'üreme sistemi', 'nükleik asitler', 'genden proteine', 'kemosentez',
    ],
  },
  {
    soruDersi: 'Kimya',
    adlar: [
      'mol', 'asit baz', 'organik kimya', 'asitler ve bazlar', 'organik', 'gazlar', 'periyodik sistem', 'periyodik tablo',
      'kimyasal tepkimeler', 'tepkime', 'çözeltiler', 'elektrokimya',
      // AYT konuları (20. tur).
      'kimyasal denge', 'elektroliz', 'hidrokarbonlar', 'alkoller', 'karbon kimyası', 'redoks', 'çözünürlük',
      'aldehitler', 'ketonlar', 'esterler', 'eterler', 'karboksilik asitler', 'hibritleşme',
    ],
  },
  {
    soruDersi: 'Fizik',
    adlar: [
      'kuvvet ve hareket', 'kuvvet', 'elektrik', 'optik', 'dalgalar', 'manyetizma', 'momentum', 'tork', 'elektrostatik',
      // AYT konuları (20. tur). Yalın "hareket" gündeliktir; nitelenmiş hareket adları tek anlamlıdır.
      'çembersel hareket', 'basit harmonik hareket', 'dönme hareketi', 'atışlar', 'eğik atış', 'yatay atış',
      'elektromanyetik indüksiyon', 'alternatif akım', 'transformatörler', 'fotoelektrik olay', 'kütle çekim',
      'özel görelilik', 'manyetik alan', 'sığaçlar',
    ],
  },
  {
    soruDersi: 'Tarih',
    adlar: [
      'osmanlı', 'osmanlı tarihi', 'inkılap tarihi', 'kurtuluş savaşı', 'ilk türk devletleri',
      'türk islam devletleri', 'çağdaş türk ve dünya tarihi',
      // AYT konuları (20. tur).
      'milli mücadele', 'atatürk ilkeleri', 'atatürkçülük', 'soğuk savaş', 'birinci dünya savaşı', 'ikinci dünya savaşı',
      'selçuklular', 'haçlı seferleri',
    ],
  },
  {
    soruDersi: 'Coğrafya',
    adlar: [
      'harita', 'iklim', 'nüfus', 'yer şekilleri',
      // AYT konuları (20. tur).
      'türkiye ekonomisi', 'şehirlerin fonksiyonları', 'bölgesel kalkınma projeleri', 'doğal afetler',
      'ekonomik faaliyetler', 'doğal sistemler', 'beşeri sistemler', 'küresel ortam',
    ],
  },
  {
    soruDersi: 'Türkçe',
    adlar: [
      'sözcükte anlam', 'cümlede anlam', 'anlatım bozukluğu', 'yazım kuralları', 'noktalama',
      // AYT edebiyat konuları (20. tur).
      'şiir bilgisi', 'söz sanatları', 'nazım biçimleri',
    ],
  },
  // Nitelikli ders adları (20. tur): niteleyici + ders adı tek addır. Ayrı okununca niteleyici
  // ad ile önündeki sonuç arasına girip "sonuç önce, ders sonda" düzenini bozuyordu
  // ("19 doğru 1 yanlış modern fizik, …"); "fiziki coğrafya"daki "fiziki" de Fizik'in dikte
  // bozulmasıyla, "din felsefesi" Din Kültürü ile çakışıp soruluyordu.
  { soruDersi: 'Fizik', adlar: ['modern fizik', 'atom fiziği', 'nükleer fizik'] },
  { soruDersi: 'Biyoloji', adlar: ['bitki biyolojisi', 'hücre biyolojisi', 'insan fizyolojisi'] },
  { soruDersi: 'Kimya', adlar: ['anorganik kimya', 'çekirdek kimyası'] },
  {
    soruDersi: 'Türkçe',
    adlar: [
      'divan edebiyatı', 'halk edebiyatı', 'tanzimat edebiyatı', 'servetifünun edebiyatı', 'fecriati edebiyatı',
      'milli edebiyat', 'cumhuriyet edebiyatı', 'cumhuriyet dönemi edebiyatı',
    ],
  },
  { soruDersi: 'Tarih', adlar: ['islam tarihi', 'çağdaş tarih'] },
  { soruDersi: 'Coğrafya', adlar: ['fiziki coğrafya', 'beşeri coğrafya', 'iktisadi coğrafya', 'ekonomik coğrafya', 'türkiye coğrafyası'] },
  {
    soruDersi: 'Felsefe',
    adlar: ['bilgi felsefesi', 'ahlak felsefesi', 'varlık felsefesi', 'siyaset felsefesi', 'sanat felsefesi', 'din felsefesi', 'bilim felsefesi'],
  },
  {
    soruDersi: 'Yabancı Dil',
    // İngilizce yazılan dil bilgisi konuları (20. tur); Türkçe "gramer" iki dile de açıldığı için girmez.
    adlar: [
      'ingilizce kelime', 'vocabulary', 'grammar', 'phrasal verbs', 'relative clauses', 'cloze test', 'tenses', 'modals',
      'conditionals', 'passive voice', 'prepositions', 'noun clauses', 'adverbial clauses', 'reading',
    ],
  },
]

/**
 * İki derse açılan konu adları (atom: Kimya/Fizik, basınç: Fizik/Coğrafya, denklem:
 * Matematik/Kimya, vektör: Matematik/Fizik). Hiçbir derse
 * yazılmaz; soru kipinde yalnız sınır olarak tanınır ki "paragraf 30 soru 2 yanlış bir de
 * basınç 15 soru" içindeki 15 soru önceki derse kaymasın ve yalnız o parça sorulsun.
 * "enerji" girmez: gündelik anlamı ("enerjim yok") baskındır.
 */
export const BELIRSIZ_KONU_ADLARI: readonly string[] = ['atom', 'denklem', 'basinc', 'vektor']

/** Soru kipine özel konu adları; deneme ve grup tanımada kullanılmaz. */
export const SESLI_KONU_ADLARI: readonly (SesliAd & { soruDersi: string })[] = KONU_ADLARI.flatMap(({ soruDersi, adlar }) =>
  adlar.map((ad) => ({ ad: sadeAd(ad), soruDersi, dersKimlikleri: [] as readonly string[], grup: null })),
).filter((konu) => !biriken.has(konu.ad))

/** Günlük soru kipinde gerçekten yazılabilecek kanonik dersler (ders adları ve konu adları). */
export const SESLI_SORU_ADLARI = [
  ...SESLI_AD_TABLOSU.filter(
    (ad): ad is SesliAd & { soruDersi: string } => ad.soruDersi !== null && CALISMA_DERSLERI.includes(ad.soruDersi),
  ),
  ...SESLI_KONU_ADLARI,
].sort((a, b) => b.ad.length - a.ad.length || a.ad.localeCompare(b.ad, 'tr-TR'))
