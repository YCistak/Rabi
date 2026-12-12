import { describe, expect, it } from 'vitest'
import { sesliMetniCoz, type SesliCozum } from './sesli-giris'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sohbetNiyeti, type SohbetNiyeti } from './sesli-sohbet'
import type { Sablon } from './types'

const SABLONLAR: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

type KalipTesti = {
  metin: string
  beklenen: SesliCozum
}

const bosCozum = (): SesliCozum => ({ sorular: [], deneme: null, anlasilmayan: [] })

function cozumle(metin: string): SesliCozum {
  return sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt' })
}

function denemeKipindeCozumle(metin: string): SesliCozum {
  return sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
}

/** Katalogdaki ders çekimlerinin her biri, kanonik ders adıyla eşlenmelidir. */
const DERS_YUVALARI = [
  { ders: 'Türkçe', bicimler: ['türkçe', 'türkçeyi', 'türkçeye', 'türkçede', 'türkçeden', 'türkçeyle', 'türkçem'] },
  { ders: 'Matematik', bicimler: ['matematik', 'matematiği', 'matematiğe', 'matematikte', 'matematikten', 'matematikle', 'matematiğim'] },
  { ders: 'Fizik', bicimler: ['fizik', 'fiziği', 'fiziğe', 'fizikte', 'fizikten', 'fizikle', 'fiziğim'] },
  { ders: 'Kimya', bicimler: ['kimya', 'kimyayı', 'kimyaya', 'kimyada', 'kimyadan', 'kimyayla', 'kimyam'] },
  { ders: 'Biyoloji', bicimler: ['biyoloji', 'biyolojiyi', 'biyolojiye', 'biyolojide', 'biyolojiden', 'biyolojiyle', 'biyolojim'] },
  { ders: 'Tarih', bicimler: ['tarih', 'tarihi', 'tarihe', 'tarihte', 'tarihten', 'tarihle', 'tarihim'] },
  { ders: 'Coğrafya', bicimler: ['coğrafya', 'coğrafyayı', 'coğrafyaya', 'coğrafyada', 'coğrafyadan', 'coğrafyayla', 'coğrafyam'] },
  { ders: 'Yabancı Dil', bicimler: ['yabancı dil', 'yabancı dili', 'yabancı dile', 'yabancı dilde', 'yabancı dilden', 'yabancı dille', 'yabancı dilim'] },
  { ders: 'Felsefe', bicimler: ['felsefe', 'felsefeyi', 'felsefeye', 'felsefede', 'felsefeden', 'felsefeyle', 'felsefem'] },
  { ders: 'Din Kültürü', bicimler: ['din kültürü', 'din kültürünü', 'din kültürüne', 'din kültüründe', 'din kültüründen', 'din kültürüyle', 'din kültürüm'] },
] as const

/** Rakam, yazıyla sayı ve yaklaşık sayı doldurucularının sabit kapsaması. */
const SAYI_BICIMLERI = ['50', 'elli', 'yaklaşık 50', '50 civarı', '50 kadar', '50 falan', '50 küsur', '50 gibi', 'elli tane', '50 tane'] as const

function dersCumlesi(ders: string, bicim: string, sayi: string): string {
  if (bicim === ders.toLocaleLowerCase('tr-TR')) return `${sayi} ${bicim} sorusu çözdüm`
  return `${bicim} ${sayi} soru çözdüm`
}

/** Rastgelelik yoktur: 10 ders × 7 çekim × 10 sayı biçimi = 700 cümle. */
const URETILEN_KALIPLAR: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }) =>
  bicimler.flatMap((bicim) =>
    SAYI_BICIMLERI.map((sayi) => ({
      metin: dersCumlesi(ders, bicim, sayi),
      beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 50, dogru: 0, yanlis: 0 }] },
    })),
  ),
)

/** Yeni yuvaların yanında eski temel kalıbı farklı ders/sayı dönüşümleriyle çaprazlar. */
const GENISLETILMIS_KALIPLAR: KalipTesti[] = Array.from({ length: 500 }, (_, sira) => {
  const { ders, bicimler } = DERS_YUVALARI[sira % DERS_YUVALARI.length]!
  const bicim = bicimler[sira % bicimler.length]!
  return {
    metin: dersCumlesi(ders, bicim, 'elli tane'),
    beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 50, dogru: 0, yanlis: 0 }] },
  }
})

/** Deneme kipinde de aynı ders çekimleri, seçilen sabit TYT şablonuna yazılır. */
const DENEME_KIPI_DERS_YUVALARI = [
  { dersId: 'turkce', bicimler: DERS_YUVALARI[0].bicimler },
  { dersId: 'matematik', bicimler: DERS_YUVALARI[1].bicimler },
  { dersId: 'fizik', bicimler: DERS_YUVALARI[2].bicimler },
  { dersId: 'kimya', bicimler: DERS_YUVALARI[3].bicimler },
  { dersId: 'biyoloji', bicimler: DERS_YUVALARI[4].bicimler },
  { dersId: 'tarih', bicimler: DERS_YUVALARI[5].bicimler },
  { dersId: 'cografya', bicimler: DERS_YUVALARI[6].bicimler },
  { dersId: 'felsefe', bicimler: DERS_YUVALARI[8].bicimler },
  { dersId: 'din', bicimler: DERS_YUVALARI[9].bicimler },
] as const

const DENEME_DOLGU_SOZCUKLERI = ['', 'bugün ', 'sabah ', 'akşam ', 'şey ', 'işte ', 'ee ', 'bu arada ', 'neyse ', 'lütfen '] as const

const DENEME_KIPI_KALIPLARI: KalipTesti[] = DENEME_KIPI_DERS_YUVALARI.flatMap(({ dersId, bicimler }) =>
  bicimler.flatMap((bicim) =>
    DENEME_DOLGU_SOZCUKLERI.map((dolgu) => ({
      metin: `${dolgu}${bicim} 3 doğru 1 yanlış`,
      beklenen: {
        sorular: [],
        deneme: { sablonId: 'tyt', dersler: [{ dersId, dogru: 3, yanlis: 1 }], toplu: [], toplamNet: null },
        anlasilmayan: [],
      },
    })),
  ),
)

const SONUC_KALIPLARI: KalipTesti[] = [
  {
    metin: 'matematik 50 soru çözdüm 20 doğru 20 yanlış 10 boş',
    beklenen: { ...bosCozum(), sorular: [{ ders: 'Matematik', toplam: 50, dogru: 20, yanlis: 20 }] },
  },
  {
    metin: 'fizikten elli soru yaptım 20si doğru 20si yanlış 10 tanesi ise boş',
    beklenen: { ...bosCozum(), sorular: [{ ders: 'Fizik', toplam: 50, dogru: 20, yanlis: 20 }] },
  },
  {
    metin: 'kimyadan 50 soru çözdüm hepsini doğru yaptım',
    beklenen: { ...bosCozum(), sorular: [{ ders: 'Kimya', toplam: 50, dogru: 50, yanlis: 0 }] },
  },
  {
    metin: 'biyolojide 20 doğrum 5 yanlışım var',
    beklenen: { ...bosCozum(), sorular: [{ ders: 'Biyoloji', toplam: 25, dogru: 20, yanlis: 5 }] },
  },
  {
    metin: 'tarihte 5 yanlış 30 doğru 2 boş',
    beklenen: { ...bosCozum(), sorular: [{ ders: 'Tarih', toplam: 37, dogru: 30, yanlis: 5 }] },
  },
  {
    metin: 'coğrafyadan 50 soru çözdüm 10 tanesini yanlış yaptım',
    beklenen: { ...bosCozum(), sorular: [{ ders: 'Coğrafya', toplam: 50, dogru: 40, yanlis: 10 }] },
  },
  {
    metin: 'felsefeden 50 soru çözdüm 20 doğru 20 yanlış kalanı boş',
    beklenen: { ...bosCozum(), sorular: [{ ders: 'Felsefe', toplam: 50, dogru: 20, yanlis: 20 }] },
  },
  {
    metin: 'mat 20 soru sonra fizik 15 soru ayrıca biyo 10 soru çözdüm',
    beklenen: {
      ...bosCozum(),
      sorular: [
        { ders: 'Matematik', toplam: 20, dogru: 0, yanlis: 0 },
        { ders: 'Fizik', toplam: 15, dogru: 0, yanlis: 0 },
        { ders: 'Biyoloji', toplam: 10, dogru: 0, yanlis: 0 },
      ],
    },
  },
  {
    metin: 'ayt sayısal denemesinde matematik 25 doğru 5 yanlış',
    beklenen: { ...bosCozum(), deneme: { sablonId: 'ayt-say', dersler: [{ dersId: 'matematik', dogru: 25, yanlis: 5 }], toplamNet: null } },
  },
  {
    metin: 'tyt denemesine girdim toplam 87 netim var',
    beklenen: { ...bosCozum(), deneme: { sablonId: 'tyt', dersler: [], toplamNet: 87 } },
  },
  {
    metin: 'matematiğim 25 netti',
    beklenen: bosCozum(),
  },
  {
    metin: 'fizikten 30 netim var',
    beklenen: bosCozum(),
  },
  {
    metin: 'kimyada 40 net yaptım',
    beklenen: bosCozum(),
  },
  {
    metin: 'biyoloji 18 net çıktı',
    beklenen: bosCozum(),
  },
]

/**
 * Soru kipi zinciri: toplamsız sonuçlar (toplam = d+y+b) her ders ve çekimde,
 * zincirin sonundaki tek sonuçlu ders de dahil, sırayla kendi dersine bağlanır.
 */
const ZINCIR_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }, sira) => {
  const sonraki = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
  return [0, 3].flatMap((cekim) => [
    {
      metin: `${bicimler[cekim]} 30 doğru 5 yanlış ${sonraki.bicimler[cekim]} 10 doğru`,
      beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 35, dogru: 30, yanlis: 5 }, { ders: sonraki.ders, toplam: 10, dogru: 10, yanlis: 0 }] },
    },
    {
      metin: `${bicimler[cekim]} 30 soru 3 yanlış ${sonraki.bicimler[cekim]} 20 soru hepsi doğru`,
      beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 30, dogru: 27, yanlis: 3 }, { ders: sonraki.ders, toplam: 20, dogru: 20, yanlis: 0 }] },
    },
  ])
})

/**
 * 6. tur yuvaları (katalog → DİKTE BOZULMALARI / ÖNİŞLEME → Düzeltme): yeniden başlama,
 * ders taşıyan güçlü işaret, "doğrusu", etiket düzeltmesi, "N daha", sonuç önce ders sonda.
 */
const SORU_DUZELTME_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }, sira) => {
  const b = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
  const a0 = bicimler[0]
  const b0 = b.bicimler[0]
  const tek = (toplam: number, dogru: number, yanlis: number) => ({ ...bosCozum(), sorular: [{ ders, toplam, dogru, yanlis }] })
  return [
    { metin: `${a0} 20. yok ya, ${a0} 26 soru 5 yanlış`, beklenen: tek(26, 21, 5) },
    { metin: `${bicimler[4]} 20 soru yok ${bicimler[4]} 26 soru 5 yanlış`, beklenen: tek(26, 21, 5) },
    ...['özür dilerim', 'pardon', 'yok yok', 'yanlış söyledim'].map((isaret) => ({
      metin: `${b0} 15 soru ${isaret} ${a0} 15 soru 1 yanlış`,
      beklenen: tek(15, 14, 1),
    })),
    { metin: `${b0} 24 soru 6 yanlış yok yok ${b0} değil ${a0} 24 soru 6 yanlış`, beklenen: tek(24, 18, 6) },
    { metin: `${a0} 50 soru 10 yanlış doğrusu 7 yanlış 3 boş`, beklenen: tek(50, 40, 7) },
    { metin: `${a0} 40 soru 5 yanlış pardon 5 boş 3 yanlış`, beklenen: tek(40, 32, 3) },
    { metin: `${a0} 30 soru çözdüm akşam bir 20 daha çözdüm`, beklenen: tek(50, 0, 0) },
    {
      metin: `18 doğru 3 yanlış 4 boş ${a0}, 20 doğru 2 yanlış ${b0}`,
      beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 25, dogru: 18, yanlis: 3 }, { ders: b.ders, toplam: 22, dogru: 20, yanlis: 2 }] },
    },
    // Başka derse geçen tek "yok" belirsizdir: iki ders de olduğu gibi kalır.
    {
      metin: `${a0} 40 soru 5 yanlış yok ${b0} 20 soru`,
      beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 40, dogru: 35, yanlis: 5 }, { ders: b.ders, toplam: 20, dogru: 0, yanlis: 0 }] },
    },
  ]
})

/** "doğrusu" ardındaki etiketsiz sayı doğru sayısı da olabilir: düzeltme yapılmaz, sorulur. */
const DOGRUSU_BELIRSIZ = DERS_YUVALARI.map(({ ders, bicimler }) => ({ metin: `${bicimler[0]} 20 soru doğrusu 15`, ders }))

/** Deneme kipinde: olumsuz yüklemli ders öndeki sonucu almaz; boşla uzayan dizi düzeltmesi. */
const DENEME_DUZELTME_KALIPLARI: KalipTesti[] = DENEME_KIPI_DERS_YUVALARI.flatMap(({ dersId, bicimler }, sira) => {
  const b = DENEME_KIPI_DERS_YUVALARI[(sira + 1) % DENEME_KIPI_DERS_YUVALARI.length]!
  const deneme = (dogru: number, yanlis: number) => ({
    sorular: [],
    deneme: { sablonId: 'tyt', dersler: [{ dersId, dogru, yanlis }], toplu: [], toplamNet: null },
    anlasilmayan: [],
  })
  return [
    ...['yapmadım', 'çözmedim', 'bakamadım'].map((yuklem) => ({ metin: `${bicimler[0]} 4 doğru 1 yanlış ${b.bicimler[0]} ${yuklem}`, beklenen: deneme(4, 1) })),
    { metin: `${bicimler[0]} 2 doğru 2 yanlış değil 3 doğru 1 yanlış 1 boş`, beklenen: deneme(3, 1) },
    { metin: `${bicimler[0]} 2. yok ya, ${bicimler[0]} 3 doğru 1 yanlış`, beklenen: deneme(3, 1) },
  ]
})

/**
 * 7. tur yuvaları (katalog → TUZAK SAYILAR / ÖNİŞLEME → Düzeltme, DİKTE): yalın "bir"
 * tanımlığı, sıklık ("iki kez"), duygu sözü ("moralim sıfır"), tarih sözü, bozuk sayı +
 * "yalnız", ders düzeltmesinin önündeki işaret, deneme adındaki sıra numarası.
 */
const YAYINLAR = ['limit', 'töder', 'bilgi sarmal', 'özdebir'] as const
const SORU_TUR7_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }, sira) => {
  const b = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
  const c = DERS_YUVALARI[(sira + 2) % DERS_YUVALARI.length]!
  const tek = (toplam: number, dogru: number, yanlis: number) => ({ ...bosCozum(), sorular: [{ ders, toplam, dogru, yanlis }] })
  return [
    { metin: `bugün tam bir maratondu ${bicimler[4]} 30 soru çözdüm 4 yanlış`, beklenen: tek(30, 26, 4) },
    { metin: `${bicimler[4]} yirmi soru çözdüm dürt yalnız`, beklenen: tek(20, 16, 4) },
    { metin: `${bicimler[4]} yirmi soru çözdüm dördü yalnız`, beklenen: tek(20, 16, 4) },
    { metin: `${bicimler[4]} 30 soru 5 yanlış yani ${bicimler[2]} iki kez oturdum`, beklenen: tek(30, 25, 5) },
    { metin: `${bicimler[4]} 30 soru 5 yanlış yani moralim sıfır`, beklenen: tek(30, 25, 5) },
    { metin: `14 kasım 2026 tarihinde ${bicimler[4]} 30 soru 3 yanlış`, beklenen: tek(30, 27, 3) },
    {
      metin: `${b.bicimler[0]} 20 soru 2 yanlış, pardon ${c.bicimler[0]} değil ${bicimler[0]} 30 soru 3 yanlış`,
      beklenen: { ...bosCozum(), sorular: [{ ders: b.ders, toplam: 20, dogru: 18, yanlis: 2 }, { ders, toplam: 30, dogru: 27, yanlis: 3 }] },
    },
    {
      metin: `${YAYINLAR[sira % YAYINLAR.length]} ${sira + 2}. tyt denemesi ${bicimler[0]} 3 doğru 1 yanlış`,
      beklenen: { ...bosCozum(), yanlisYer: 'deneme' as const },
    },
  ]
})

/** Deneme kipinde 7. tur: "dedim ama aslında" dizi düzeltmesi, uzatılmış ikiz harf, ders adedi, "neredeyse full". */
const TYT_SORU_SAYISI = new Map(SABLONLAR.find((s) => s.id === 'tyt')!.dersler.map((d) => [d.id, d.soruSayisi]))
const DENEME_TUR7_KALIPLARI: KalipTesti[] = DENEME_KIPI_DERS_YUVALARI.flatMap(({ dersId, bicimler }, sira) => {
  const b = DENEME_KIPI_DERS_YUVALARI[(sira + 1) % DENEME_KIPI_DERS_YUVALARI.length]!
  const c = DENEME_KIPI_DERS_YUVALARI[(sira + 2) % DENEME_KIPI_DERS_YUVALARI.length]!
  const deneme = (dersler: { dersId: string; dogru: number; yanlis: number }[]) => ({
    sorular: [],
    deneme: { sablonId: 'tyt', dersler, toplu: [], toplamNet: null },
    anlasilmayan: [],
  })
  const tek = (dogru: number, yanlis: number) => deneme([{ dersId, dogru, yanlis }])
  const ad = bicimler[0]
  const n = TYT_SORU_SAYISI.get(dersId)!
  const nB = TYT_SORU_SAYISI.get(b.dersId)!
  return [
    { metin: `${ad} 3 doğru 1 yanlış dedim ama aslında 4 doğru 1 yanlış`, beklenen: tek(4, 1) },
    { metin: `${ad}${ad.at(-1)} üçç doğruu bir yanlışş`, beklenen: tek(3, 1) },
    { metin: `${ad} 3 doğru 1 yanlış yani dokuz dersi de saydım`, beklenen: tek(3, 1) },
    { metin: `${ad} 3 doğru 1 yanlış neredeyse full geliyordu`, beklenen: tek(3, 1) },
    {
      metin: `${b.bicimler[0]} 2 doğru 1 yanlış, pardon ${c.bicimler[0]} değil ${ad} 3 doğru 1 yanlış`,
      beklenen: deneme([{ dersId: b.dersId, dogru: 2, yanlis: 1 }, { dersId, dogru: 3, yanlis: 1 }]),
    },
    {
      metin: `2. ve 4. sorular yanlış ${bicimler[3]} gerisi doğru, ${b.bicimler[3]} 1. soru yanlış gerisi doğru`,
      beklenen: deneme([{ dersId, dogru: n - 2, yanlis: 2 }, { dersId: b.dersId, dogru: nB - 1, yanlis: 1 }]),
    },
  ]
})

/** Denemede net düzeltmesi ondalığı bölmez; YDT'de "netim … net" toplam nettir. */
const NET_TUR7_KALIPLARI = [
  { metin: 'toplam netim 79,5 yok yok 82,25 net', sablon: 'tyt', net: 82.25 },
  { metin: 'netim 64,5 pardon 68,75 net geldi', sablon: 'tyt', net: 68.75 },
  { metin: 'ydt netim 64,5 yok pardon 68,75 net geldi', sablon: 'ydt', net: 68.75 },
  { metin: 'YDT netimi 73,75 net olarak yazar mısın', sablon: 'ydt', net: 73.75 },
] as const

/** Deneme kipinde "N soru daha çözdüm", "N soru DERS ve N soru DERS çalışmamı" günlük sorudur. */
const DENEME_GUNLUK_TUR7 = DERS_YUVALARI.map(({ bicimler }, sira) => {
  const b = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
  return [
    `sabah 20 ${bicimler[0]} çözdüm sonra akşam ${bicimler[4]} 15 soru daha çözdüm`,
    `bugünkü 40 soru ${bicimler[0]} ve 30 soru ${b.bicimler[0]} çalışmamı kaydeder misin`,
  ]
}).flat()

/**
 * 8. tur yuvaları (katalog → ÖNİŞLEME → Düzeltme, TUZAK SAYILAR, HESAPLI SAYILAR, Sınırlar):
 * konu adıyla söyleyiş geri alma, "de/da" ile gelen ders eklemedir, adı söylenen dersin
 * "toplam" sonucu, ardda adetli test ("testi 2 tane"), çalışma adedi, "N. tamam." yeniden başlama.
 */
const KONU_CIFTLERI = [
  { ders: 'Fizik', a: 'optik', b: 'elektrik' },
  { ders: 'Matematik', a: 'türev', b: 'limit' },
  { ders: 'Türkçe', a: 'paragraf', b: 'noktalama' },
  { ders: 'Kimya', a: 'mol', b: 'asit baz' },
  { ders: 'Biyoloji', a: 'hücre', b: 'genetik' },
] as const
const SORU_TUR8_KALIPLARI: KalipTesti[] = [
  ...KONU_CIFTLERI.flatMap(({ ders, a, b }) => [
    { metin: `${a} 20 soru yok hayır ${b} 20 soru 3 yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 20, dogru: 17, yanlis: 3 }] } },
    { metin: `${a} 20 soru pardon ${b} 25 soru 3 yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 25, dogru: 22, yanlis: 3 }] } },
    // Tek "yok" başka söyleyişe geçişte belirsizdir; iki çalışma toplanır.
    { metin: `${a} 20 soru yok ${b} 20 soru`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 40, dogru: 0, yanlis: 0 }] } },
  ]),
  ...DERS_YUVALARI.flatMap(({ ders, bicimler }, sira) => {
    const b = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
    const tek = (toplam: number, dogru: number, yanlis: number) => ({ ...bosCozum(), sorular: [{ ders, toplam, dogru, yanlis }] })
    return [
      {
        metin: `${bicimler[4]} 15 değil 18 yanlış söyledim, ${b.bicimler[4]} de 20 soru 2 yanlış`,
        beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 18, dogru: 0, yanlis: 0 }, { ders: b.ders, toplam: 20, dogru: 18, yanlis: 2 }] },
      },
      {
        metin: `${bicimler[4]} 20 soru çözdüm ${b.bicimler[4]} 25 soru 3 yanlış akşam ${bicimler[4]} 15 soru daha çözdüm bütün ${bicimler[4]} toplam 5 yanlışım çıktı`,
        beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 35, dogru: 30, yanlis: 5 }, { ders: b.ders, toplam: 25, dogru: 22, yanlis: 3 }] },
      },
      { metin: `${bicimler[0]} testi 2 tane her biri 14 soru, 3 yanlış`, beklenen: tek(28, 25, 3) },
      { metin: `şu iki çalışmamı ekler misin: ${bicimler[4]} 32 soru çözdüm 2 yanlış`, beklenen: tek(32, 30, 2) },
      // "daha" ile süren ikinci söyleyiş bilinçli eklemedir.
      { metin: `${bicimler[0]} 20 soru çözdüm akşam ${bicimler[4]} 10 soru daha çözdüm`, beklenen: tek(30, 0, 0) },
    ]
  }),
]
/** Sorulması gereken (kayda yazılmayan) 8. tur söyleyişleri; yanındaki ders korunur. */
const SORU_TUR8_SORULANLAR = DERS_YUVALARI.flatMap(({ ders, bicimler }, sira) => {
  const b = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
  return [
    { metin: `${bicimler[0]} testi 2 tane çözdüm`, ders, kalan: [] as { ders: string; toplam: number; dogru: number; yanlis: number }[] },
    { metin: `${bicimler[0]} 15. tamam. ${bicimler[0]} 19 soru 2 yanlış`, ders, kalan: [] },
    { metin: `${bicimler[0]} 15. neyse. ${bicimler[0]} 23 soru`, ders, kalan: [] },
    {
      metin: `${b.bicimler[0]} 30 soru 3 yanlış, ${bicimler[0]} 15. tamam. ${bicimler[0]} 19 soru 2 yanlış`,
      ders,
      kalan: [{ ders: b.ders, toplam: 30, dogru: 27, yanlis: 3 }],
    },
  ]
})

/** Deneme kipinde 8. tur: "buçuk neet", buçuklu net düzeltmesi, "sosyal 2 kısmında", "|" karne, "3D N. deneme". */
const NET_TUR8_KALIPLARI = [
  { metin: 'tete toplam seksen iki buçuk neet geldi', sablon: 'tyt', net: 82.5 },
  { metin: 'toplam 70 buçuk yok yok 72 buçuk net', sablon: 'tyt', net: 72.5 },
  { metin: 'ydt 60 buçuk değil 63 buçuk net çıktı', sablon: 'ydt', net: 63.5 },
  { metin: 'ayt sayısal 41 buçuk pardon 44 buçuk net', sablon: 'ayt-say', net: 44.5 },
] as const
const DENEME_TUR8_KALIPLARI: { metin: string; sablon: string; dersler: { dersId: string; dogru: number; yanlis: number }[] }[] = [
  ...(['1', '2'] as const).flatMap((no) =>
    ['kısmında', 'testinde', 'bölümünde'].map((soz) => ({
      metin: `edebiyat 20 doğru 2 yanlış sosyal ${no} ${soz} tarih 8 doğru 1 yanlış coğrafya 5 doğru`,
      sablon: 'ayt-soz',
      dersler: [
        { dersId: 'edebiyat', dogru: 20, yanlis: 2 },
        { dersId: `tarih${no}`, dogru: 8, yanlis: 1 },
        { dersId: `cografya${no}`, dogru: 5, yanlis: 0 },
      ],
    })),
  ),
  {
    metin: 'Matematik 40 32 4 4 31 | Fizik 14 11 2 1 10,5 | Kimya 13 10 2 1 9,5 | Biyoloji 13 12 1 0 11,75',
    sablon: 'ayt-say',
    dersler: [
      { dersId: 'matematik', dogru: 32, yanlis: 4 },
      { dersId: 'fizik', dogru: 11, yanlis: 2 },
      { dersId: 'kimya', dogru: 10, yanlis: 2 },
      { dersId: 'biyoloji', dogru: 12, yanlis: 1 },
    ],
  },
  {
    metin: 'Türkçe 40 30 6 4 28,5 | Temel Matematik 40 25 10 5 22,5',
    sablon: 'tyt',
    dersler: [
      { dersId: 'turkce', dogru: 30, yanlis: 6 },
      { dersId: 'matematik', dogru: 25, yanlis: 10 },
    ],
  },
  ...[2, 4, 6].flatMap((n) => [
    { metin: `ydt 3D ${n}. deneme: 70 d 6 y 4 b`, sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 70, yanlis: 6 }] },
    { metin: `tyt 3D ${n}. deneme türkçe 30 doğru 4 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 4 }] },
  ]),
]
/** Deneme kipinde 8. tur günlük soru: "N soru daha DERS", ayraçsız "N soru DERS" zinciri, ardda kalan sonuç. */
const DENEME_GUNLUK_TUR8 = DERS_YUVALARI.map(({ bicimler }, sira) => {
  const b = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
  const c = DERS_YUVALARI[(sira + 2) % DERS_YUVALARI.length]!
  return [
    `sabah 25 soru ${bicimler[0]} çözdüm akşam 15 soru daha ${bicimler[0]} çözdüm 3 yanlış`,
    `bugün 30 soru ${bicimler[0]} 25 soru ${b.bicimler[0]} 20 soru ${c.bicimler[0]} çözdüm`,
    `rica etsem bugünkü 45 soru ${bicimler[0]} çalışmamı kaydeder misin? 6 yanlışım çıktı.`,
  ]
}).flat()

/**
 * 9. tur yuvaları (katalog → DİKTE BOZULMALARI, Düzeltme, DENEME SONUCU YUVALARI, SOHBET):
 * gerçek sözcüğe bölünen ders adları ("kimi ya", "fiziki", "edebi") yalnız ardından sayı
 * ya da "değil + ders" gelirse ders adıdır; noktalı bozuk sayı ("Dürt. Yanlış."); toplamlı
 * dizi düzeltmesine boş eklenmesi; saat/tarihten sonra bölünmüş "3 4 5" yayını.
 */
const DIKTE_ADLARI_TUR9 = [
  { soz: 'kimi ya', ders: 'Kimya', dersId: 'kimya' },
  { soz: 'fiziki', ders: 'Fizik', dersId: 'fizik' },
  { soz: 'edebi', ders: 'Türkçe', dersId: 'turkce' },
] as const
const SAYI_YAZIMLARI_TUR9 = [
  { yazi: '25', deger: 25 },
  { yazi: 'yirmi beş', deger: 25 },
  { yazi: 'yirmibeş', deger: 25 },
  { yazi: 'otuz 2', deger: 32 },
  { yazi: 'onsekiz', deger: 18 },
] as const
const SORU_TUR9_KALIPLARI: KalipTesti[] = [
  ...DIKTE_ADLARI_TUR9.flatMap(({ soz, ders }) =>
    SAYI_YAZIMLARI_TUR9.flatMap(({ yazi, deger }) => [
      { metin: `Rabia ${soz} ${yazi} soru çözdüm üç yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: deger, dogru: deger - 3, yanlis: 3 }] } },
      { metin: `${soz} ${yazi} soru meş yanış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: deger, dogru: deger - 5, yanlis: 5 }] } },
      { metin: `${soz}. ${yazi}. Soru. Dürt. Yanlış.`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: deger, dogru: deger - 4, yanlis: 4 }] } },
    ]),
  ),
  ...DIKTE_ADLARI_TUR9.flatMap(({ soz, ders }) =>
    DIKTE_ADLARI_TUR9.filter((b) => b.ders !== ders).map((b) => ({
      // "A değil B": düzeltilen ad da gerçek sözcük olabilir; A'ya hiçbir şey yazılmaz.
      metin: `${soz} 22 soru 4 yanlış yok yok ${soz} değil ${b.soz} 22 soru 4 yanlış`,
      beklenen: { ...bosCozum(), sorular: [{ ders: b.ders, toplam: 22, dogru: 18, yanlis: 4 }] },
    })),
  ),
  ...DERS_YUVALARI.flatMap(({ ders, bicimler }) => {
    const tek = (toplam: number, dogru: number, yanlis: number) => ({ ...bosCozum(), sorular: [{ ders, toplam, dogru, yanlis }] })
    return [
      { metin: `${bicimler[0]} 40 soru 34 doğru 6 yanlış değil 32 doğru 5 yanlış 3 boş`, beklenen: tek(40, 32, 5) },
      { metin: `${bicimler[0]}. Yirmi sekiz. Soru. Dürt. Yanlış.`, beklenen: tek(28, 24, 4) },
      { metin: `akşam 9da 3 4 5 ${bicimler[4]} 40 soru çözdüm 3 yanlış`, beklenen: tek(40, 37, 3) },
      { metin: `10 aralık 2026 tarihinde 3 4 5 ${bicimler[4]} 30 soru çözdüm 2 yanlış`, beklenen: tek(30, 28, 2) },
      { metin: `${bicimler[4]} 24 soru çözdüm hepsi doğru muydu yok 3 yanlışım var`, beklenen: tek(24, 21, 3) },
    ]
  }),
]
/** Gerçek sözcük olarak kullanılan "kimi", "fiziki", "edebi" veri değildir (yanlış pozitif yasak). */
const SORU_TUR9_VERISIZ = [
  'bugün kimi ya geldi kimi gelmedi',
  'fiziki olarak çok yoruldum',
  'edebi eserler okudum biraz',
  'kimi ya, bunu da sorarsın',
  'fiziki şartlar kötüydü ama çalıştım',
  'edebi bir dili var bu kitabın',
]
/** Deneme kipinde 9. tur: dikte adları, ayraç düzeltmesi, iç konuşma, sonuç önce + grup/numaralı ad. */
const DENEME_TUR9_KALIPLARI: { metin: string; sablon: string; dersler: { dersId: string; dogru: number; yanlis: number }[]; toplu?: { grup: string; dogru: number; yanlis: number }[] }[] = [
  ...DIKTE_ADLARI_TUR9.flatMap(({ soz, dersId }) => [
    { metin: `Ruby tete ye ${soz} beş doğru iki yalnız`, sablon: 'tyt', dersler: [{ dersId, dogru: 5, yanlis: 2 }] },
    { metin: `${soz} meş doğru bir yalnız`, sablon: 'tyt', dersler: [{ dersId, dogru: 5, yanlis: 1 }] },
    { metin: `${soz} 6/1`, sablon: 'tyt', dersler: [{ dersId, dogru: 6, yanlis: 1 }] },
  ]),
  ...(['turkce', 'matematik'] as const).flatMap((dersId) => {
    const ad = dersId === 'turkce' ? 'türkçe' : 'matematik'
    return [
      { metin: `${ad} 30/5 değil 32/4`, sablon: 'tyt', dersler: [{ dersId, dogru: 32, yanlis: 4 }] },
      { metin: `${ad} 30/5 pardon 31/6`, sablon: 'tyt', dersler: [{ dersId, dogru: 31, yanlis: 6 }] },
      { metin: `${ad} 30 doğru hepsi doğru muydu yok 28 doğru 2 yanlış`, sablon: 'tyt', dersler: [{ dersId, dogru: 28, yanlis: 2 }] },
      { metin: `${ad}. Yirmi altı. Doğru. Dürt. Yanlış.`, sablon: 'tyt', dersler: [{ dersId, dogru: 26, yanlis: 4 }] },
    ]
  }),
  { metin: 'ydt 62/10 değil 65/8', sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 65, yanlis: 8 }] },
  // Kişi kıyası: güncel sonuç öncesi ders adı korunur; arddaki toplam net bunu değiştirmez (İş 2).
  ...['kankam', 'arkadaşım', 'kardeşim'].flatMap((kisi) =>
    ['', ', şimdi 81,75 net geldi', ', geçen denemede 74 netti şimdi 81,75 net geldi', ' toplam 80 net'].map((kuyruk) => ({
      metin: `${kisi} türkçe 37 yaptı ben 33 doğru 5 yanlış${kuyruk}`,
      sablon: 'tyt',
      dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 5 }],
    })),
  ),
  {
    metin: '16 doğru 3 yanlış sosyal, 13 doğru 3 yanlış fen',
    sablon: 'tyt',
    dersler: [],
    toplu: [{ grup: 'fen', dogru: 13, yanlis: 3 }, { grup: 'sosyal', dogru: 16, yanlis: 3 }],
  },
  {
    metin: '34 doğru 4 yanlış türkçe, 15 doğru 2 yanlış sosyal',
    sablon: 'tyt',
    dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }],
    toplu: [{ grup: 'sosyal', dogru: 15, yanlis: 2 }],
  },
  ...(['1', '2'] as const).flatMap((no) => [
    {
      metin: `5 doğru 1 yanlış din, 7 doğru 2 yanlış tarih ${no}`,
      sablon: 'ayt-soz',
      dersler: [{ dersId: 'din', dogru: 5, yanlis: 1 }, { dersId: `tarih${no}`, dogru: 7, yanlis: 2 }],
    },
    {
      metin: `21 doğru 2 yanlış edebiyat, 8 doğru 1 yanlış tarih ${no}, 5 doğru 1 yanlış coğrafya ${no}`,
      sablon: 'ayt-soz',
      dersler: [
        { dersId: 'edebiyat', dogru: 21, yanlis: 2 },
        { dersId: `tarih${no}`, dogru: 8, yanlis: 1 },
        { dersId: `cografya${no}`, dogru: 5, yanlis: 1 },
      ],
    },
  ]),
]
/** Kendi sonucu söylenmiş dersin soru sayısını aşan net ders neti olamaz: toplam nettir. */
const NET_TUR9_KALIPLARI = [
  { metin: 'türkçe 33 doğru 5 yanlış, şimdi 81,75 net geldi', sablon: 'tyt', net: 81.75 },
  { metin: 'matematik 30 doğru 6 yanlış 77 net', sablon: 'tyt', net: 77 },
  { metin: 'kankam türkçe 37 yaptı ben 33 doğru 5 yanlış, geçen denemede 74 netti şimdi 81,75 net geldi', sablon: 'tyt', net: 81.75 },
  { metin: 'fizik 10 doğru 2 yanlış bugün 52,5 net', sablon: 'ayt-say', net: 52.5 },
] as const
/** Denemede doğru ile yanlışın arasına giren etiketsiz sayı belirsizdir: sorulur, yutulmaz. */
const DENEME_TUR9_SORULANLAR = [
  'türkçe 30 doğru 34 5 yanlış',
  'matematik 22 doğru 25 6 yanlış',
  'türkçe 30 doğru dedim ama 34müş aslında 5 yanlışım var',
  'türkçe 30 dedim ama 34müş aslında 5 yanlışım var',
]
/** Deneme kipinde veri taşımayan sohbet: olumsuz ad listesi ve gelecek zamanlı plan anlaşılmayan değildir. */
const DENEME_TUR9_VERISIZ = [
  { metin: 'tarih coğrafya yok', sablon: 'tyt' },
  { metin: 'tarih ve coğrafya yok', sablon: 'tyt' },
  { metin: 'kimya yapmadım', sablon: 'tyt' },
  { metin: 'fizik kimya biyoloji yok', sablon: 'ayt-say' },
  { metin: 'Ruby yarın ydt denemesine giricem', sablon: 'ydt' },
  { metin: 'yarın ayt sayısal denemesine gireceğim', sablon: 'ayt-say' },
] as const

/**
 * 10. tur yuvaları (katalog → Kesinlik kuralları, TUZAK SAYILAR, DENEME SONUCU YUVALARI):
 * iyelikli ders adedi ("5 dersimi ekler misin"), sonuç ardında söylenen toplam sahibi
 * ("toplamda 3 yanlışım çıktı biyolojiden"), testin son N sorusu ("son 10 soruya
 * yetişemedim"), dersi söylenmemiş "dün N soru çözmüştüm" ve bileşik sınav süresi.
 */
const SORU_TUR10_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }) => {
  const tek = (toplam: number, dogru: number, yanlis: number) => ({ ...bosCozum(), sorular: [{ ders, toplam, dogru, yanlis }] })
  return [
    { metin: `rica etsem bugünkü 5 dersimi sırasıyla ekler misin: ${bicimler[4]} 30 soru 3 yanlış`, beklenen: tek(30, 27, 3) },
    { metin: `3 dersimden biri şu ${bicimler[4]} 26 soru çözdüm 2 yanlış`, beklenen: tek(26, 24, 2) },
    { metin: `sabah 18 soru ${bicimler[0]} çözdüm akşam bir 12 daha ${bicimler[0]} çözdüm toplamda 3 yanlışım çıktı ${bicimler[4]}`, beklenen: tek(30, 27, 3) },
    { metin: `son 10 soruya yetişemedim vaktim bitti ama ${bicimler[4]} 24 soru çözdüm 3 yanlış`, beklenen: tek(24, 21, 3) },
    { metin: `${bicimler[4]} 24 soru çözdüm 3 yanlış son beş soruya bakamadım`, beklenen: tek(24, 21, 3) },
    { metin: `dün 50 soru çözmüştüm bugün ${bicimler[4]} 30 soru çözdüm 2 yanlış`, beklenen: tek(30, 28, 2) },
    // Ders adı hemen ardında: dün kayıt gününü değiştirmez, kayıttır (07 #106).
    { metin: `dün 40 soru çözmüştüm ${bicimler[4]}`, beklenen: tek(40, 0, 0) },
  ]
})
/** Kayıt dışı sayı taşıyan, verisiz soru kipi cümleleri: ne kayıt ne "anlayamadım". */
const SORU_TUR10_VERISIZ = [
  'dün 50 soru çözmüştüm hedefim 80 soruydu',
  'dün 30 soru çözmüştüm',
  'son 10 soruya yetişemedim',
  'son beş soruya bakamadım',
]
/** Deneme kipinde 10. tur: bileşik sınav süresi ve testin son N sorusu sorulmaz. */
const DENEME_TUR10_KALIPLARI = (['türkçe', 'matematik'] as const).flatMap((ad) => {
  const dersId = ad === 'türkçe' ? 'turkce' : 'matematik'
  return [
    `bugün denemenin 2 saat 45 dakika başında oturdum ${ad} 30 doğru 5 yanlış`,
    `deneme 2 saat 30 dakika sürdü ${ad} 30 doğru 5 yanlış`,
    `${ad} 30 doğru 5 yanlış son 8 soruya yetişemedim bile`,
    `${ad}de son 6 soruya hiç bakamadım 30 doğru 5 yanlış`,
  ].map((metin) => ({ metin, dersler: [{ dersId, dogru: 30, yanlis: 5 }] }))
})

/**
 * 11. tur yuvaları (katalog → HESAPLI SAYILAR "paylaştırılan sonuç", Kesinlik kuralları
 * "aynı ders ikinci kez", DENEME SONUCU YUVALARI "net + yanlış", "dün kıyası"):
 * sayısız ortak sonuç ("ikisinde de hiç yanlış yok"), yeniden anılan dersin sonucu bütün
 * sonuçsuz kayıtlarınındır, denemede doğru = net + yanlış / 4.
 */
const ILGI_HALI: Record<string, string> = {
  Türkçe: 'türkçenin', Matematik: 'matematiğin', Fizik: 'fiziğin', Kimya: 'kimyanın', Biyoloji: 'biyolojinin',
  Tarih: 'tarihin', Coğrafya: 'coğrafyanın', 'Yabancı Dil': 'yabancı dilin', Felsefe: 'felsefenin', 'Din Kültürü': 'din kültürünün',
}
const SORU_TUR11_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }) => {
  const tek = (toplam: number, dogru: number, yanlis: number) => ({ ...bosCozum(), sorular: [{ ders, toplam, dogru, yanlis }] })
  return [
    { metin: `sabah 16 ${bicimler[0]} akşam 14 ${bicimler[0]} daha çözdüm ikisinde de hiç yanlış yok`, beklenen: tek(30, 30, 0) },
    { metin: `sabah 20 ${bicimler[0]} akşam 10 ${bicimler[0]} daha çözdüm ikisinde de hepsi doğru`, beklenen: tek(30, 30, 0) },
    { metin: `önce ${bicimler[4]} 18 soru çözdüm akşam tekrar ${bicimler[4]} 12 soru daha çözdüm ${ILGI_HALI[ders]} hepsi doğru`, beklenen: tek(30, 30, 0) },
    { metin: `${bicimler[4]} 20 soru çözdüm sonra yine ${bicimler[4]} 10 soru daha çözdüm ${ILGI_HALI[ders]} 3'ü yanlış`, beklenen: tek(30, 27, 3) },
  ]
})
/** Deneme kipinde 11. tur: ders neti + yanlış → doğru; tam sayı çıkmazsa sorulur. */
const NET_YANLIS_TUR11 = [
  { ad: 'türkçe', dersId: 'turkce', net: '30', yanlis: 4, dogru: 31 },
  { ad: 'matematik', dersId: 'matematik', net: '24,5', yanlis: 6, dogru: 26 },
  { ad: 'mat', dersId: 'matematik', net: 'yirmi altı virgül yetmiş beş', yanlis: 5, dogru: 28 },
  { ad: 'fizik', dersId: 'fizik', net: '5,75', yanlis: 1, dogru: 6 },
  { ad: 'kimya', dersId: 'kimya', net: '4,5', yanlis: 2, dogru: 5 },
  { ad: 'biyoloji', dersId: 'biyoloji', net: 'üç buçuk', yanlis: 2, dogru: 4 },
  { ad: 'tarih', dersId: 'tarih', net: '3,75', yanlis: 1, dogru: 4 },
  { ad: 'türkçeden', dersId: 'turkce', net: '31,25', yanlis: 3, dogru: 32 },
] as const
const DENEME_TUR11_KALIPLARI = [
  ...NET_YANLIS_TUR11.map(({ ad, dersId, net, yanlis, dogru }) => ({ metin: `${ad} ${net} net ${yanlis} yanlış`, sablon: 'tyt', dersler: [{ dersId, dogru, yanlis }], toplu: [] as { grup: string; dogru: number; yanlis: number }[] })),
  { metin: 'türkçe 30 net 4 yanlış 2 boş matematik 24 net 8 yanlış', sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 31, yanlis: 4 }, { dersId: 'matematik', dogru: 26, yanlis: 8 }], toplu: [] },
  { metin: 'fen 12,25 net 3 yanlış sosyal 14,5 net 2 yanlış', sablon: 'tyt', dersler: [], toplu: [{ grup: 'fen', dogru: 13, yanlis: 3 }, { grup: 'sosyal', dogru: 15, yanlis: 2 }] },
  { metin: 'tarih 1 7,5 net 2 yanlış coğrafya 1 4,75 net 1 yanlış', sablon: 'ayt-ea', dersler: [{ dersId: 'tarih1', dogru: 8, yanlis: 2 }, { dersId: 'cografya1', dogru: 5, yanlis: 1 }], toplu: [] },
  { metin: 'ydt 65,5 net 6 yanlış', sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 67, yanlis: 6 }], toplu: [] },
  // Geçmiş tuzağı adı da örtüyordu; kıyas kuralı adı güncel sonuca bırakır.
  { metin: 'dün türkçe 28 doğruydu bugün 34 doğru 4 yanlış yaptım', sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }], toplu: [] },
  { metin: 'dün matematik 20 doğru yapmıştım bugün 26 doğru 6 yanlış geldi', sablon: 'tyt', dersler: [{ dersId: 'matematik', dogru: 26, yanlis: 6 }], toplu: [] },
  { metin: 'dün fenden 11 doğru yapmıştım bugün 15 doğru 3 yanlış geldi', sablon: 'tyt', dersler: [], toplu: [{ grup: 'fen', dogru: 15, yanlis: 3 }] },
]
/** Net + yanlış tam sayı doğru vermiyorsa ("30,75 doğru") ders sorulur, yazılmaz. */
const DENEME_TUR11_SORULANLAR = ['türkçe 30 net 3 yanlış', 'fen 10 net 2 yanlış', 'matematik 25,5 net 1 yanlış']
/** Deneme kipinde 11. tur: veri taşımayan söyleyişler; ne kayıt ne anlaşılmayan. */
const DENEME_TUR11_VERISIZ = [
  { metin: 'kimyaya bakmadım bile', sablon: 'tyt' },
  { metin: 'fiziğe daha girmedim', sablon: 'tyt' },
  { metin: 'tarih 2 coğrafya 2 yok', sablon: 'ayt-soz' },
  { metin: 'dur bir dakika kitapçığı açayım', sablon: 'tyt' },
  { metin: 'bir dakika rabi karneye bakıyorum', sablon: 'tyt' },
]

/**
 * 12. tur yuvaları (katalog → Önişleme "harf hatası", "numaralı ad bitişik sayı",
 * Kesinlik kuralları "dün + bugün aynı ders", SOHBET "Rabi'ye istek"): hızlı yazımda
 * tek harfi kayan uzun ad, soru kipinde "tar22d3y", dünkü adın bugün yeniden anılması,
 * "full çalıştım" zarfı, sayısız istek/soru niyetleri.
 */
/** Tek harf düşürülmüş ya da komşu iki harfi yer değiştirmiş biçim (ilk harf korunur). */
const harfDusur = (ad: string, yer: number) => ad.slice(0, yer) + ad.slice(yer + 1)
const harfKaydir = (ad: string, yer: number) => ad.slice(0, yer) + ad[yer + 1] + ad[yer] + ad.slice(yer + 2)
const HARF_HATASI_ADLARI = [
  { ad: 'matematik', ders: 'Matematik' }, { ad: 'biyoloji', ders: 'Biyoloji' }, { ad: 'cografya', ders: 'Coğrafya' },
  { ad: 'felsefe', ders: 'Felsefe' }, { ad: 'edebiyat', ders: 'Türkçe' }, { ad: 'paragraf', ders: 'Türkçe' },
  { ad: 'geometri', ders: 'Matematik' }, { ad: 'ingilizce', ders: 'Yabancı Dil' },
] as const
const SORU_TUR12_KALIPLARI: KalipTesti[] = [
  ...HARF_HATASI_ADLARI.flatMap(({ ad, ders }) => {
    const tek = { ...bosCozum(), sorular: [{ ders, toplam: 30, dogru: 26, yanlis: 4 }] }
    return [
      { metin: `${harfDusur(ad, 4)} 30 soru 4 yanlis`, beklenen: tek },
      { metin: `${harfKaydir(ad, 3)} 30 soru 4 yanlis`, beklenen: tek },
      { metin: `${harfDusur(ad, ad.length - 2)}30 soru 4y`, beklenen: tek },
    ]
  }),
  { metin: 'cografyda 25 soru 3 yanlis', beklenen: { ...bosCozum(), sorular: [{ ders: 'Coğrafya', toplam: 25, dogru: 22, yanlis: 3 }] } },
  { metin: 'biyolij28d2y tar22d3y cog16d1y', beklenen: { ...bosCozum(), sorular: [
    { ders: 'Biyoloji', toplam: 30, dogru: 28, yanlis: 2 }, { ders: 'Tarih', toplam: 25, dogru: 22, yanlis: 3 }, { ders: 'Coğrafya', toplam: 17, dogru: 16, yanlis: 1 },
  ] } },
  ...DERS_YUVALARI.flatMap(({ ders, bicimler }) => [
    { metin: `dün 40 ${bicimler[0]} yaptım bugün 30 ${bicimler[0]} 3 yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 30, dogru: 27, yanlis: 3 }] } },
    { metin: `bugün full çalıştım ${bicimler[0]} 20 soru 2 yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 20, dogru: 18, yanlis: 2 }] } },
  ]),
  { metin: 'vizik yirmi dört soru yaptım yirmi dolu dürt yalnız', beklenen: { ...bosCozum(), sorular: [{ ders: 'Fizik', toplam: 24, dogru: 20, yanlis: 4 }] } },
]
/** Bilinen adın çekimi ("edebiyatı", "matematiği") harf hatası sayılıp bozulmaz. */
const SORU_TUR12_KORUNANLAR = [
  { metin: 'türk dili ve edebiyatı 25 soru', beklenen: { ...bosCozum(), sorular: [{ ders: 'Türkçe', toplam: 25, dogru: 0, yanlis: 0 }] } },
  { metin: 'matematiği 20 soru 2 yanlış', beklenen: { ...bosCozum(), sorular: [{ ders: 'Matematik', toplam: 20, dogru: 18, yanlis: 2 }] } },
]
const DENEME_TUR12_KALIPLARI = [
  { metin: 'biyolij4d1y kim6d1y', sablon: 'tyt', dersler: [{ dersId: 'biyoloji', dogru: 4, yanlis: 1 }, { dersId: 'kimya', dogru: 6, yanlis: 1 }] },
  { metin: 'cografyda 1 5/1 tar1 8/1', sablon: 'ayt-ea', dersler: [{ dersId: 'cografya1', dogru: 5, yanlis: 1 }, { dersId: 'tarih1', dogru: 8, yanlis: 1 }] },
  { metin: 'son 15 dakika zor yetiştirdim türkçe 30 doğru 5 yanlış', sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }] },
  { metin: 'son on dakika vaktim yetmedi matematik 25 doğru 6 yanlış', sablon: 'tyt', dersler: [{ dersId: 'matematik', dogru: 25, yanlis: 6 }] },
]
/** Sayısız istek ve sorular kendi niyetini alır (veri yok, "anlayamadım" yok). */
const NIYET_TUR12: { metin: string; niyet: SohbetNiyeti }[] = [
  { metin: 'dünkünü sil', niyet: 'sil' }, { metin: 'son eklediğimi silebilir misin', niyet: 'sil' },
  { metin: 'hepsini temizle baştan başlayalım', niyet: 'sil' }, { metin: 'yanlışlıkla gönderdim iptal eder misin', niyet: 'sil' },
  { metin: 'son eklediğim dersi kaldırır mısın', niyet: 'sil' },
  { metin: 'kaydetmeden kapatırsam hepsi gider mi', niyet: 'kapatma' }, { metin: 'kaydetmeden çıkarsam silinir mi', niyet: 'kapatma' },
  { metin: 'kaç soru yazdın', niyet: 'ozet' }, { metin: 'az önce ne kaydettin rabi', niyet: 'ozet' },
  { metin: 'hangi dersleri ekledin listeler misin', niyet: 'ozet' }, { metin: 'toplam kaç soru oldu şimdi', niyet: 'ozet' },
  { metin: 'hangi dersler eksik kaldı', niyet: 'ozet' },
  { metin: 'neden anlamadın', niyet: 'sitem' }, { metin: 'neden beni hep yanlış anlıyorsun ya', niyet: 'sitem' },
  { metin: 'sesimi neden yarım kesiyorsun', niyet: 'sitem' },
  { metin: 'yanlış yazdın nasıl düzeltebilirim', niyet: 'duzelt' }, { metin: 'yanlış girdim nasıl düzeltebilirim', niyet: 'duzelt' },
  { metin: 'dünkü kayıtlarımı buradan görebilir miyim', niyet: 'gecmis' }, { metin: 'önceki denememle kıyaslar mısın', niyet: 'gecmis' },
  { metin: 'bugünkü hedefime ne kadar kaldı', niyet: 'hedef' },
  { metin: 'deneme türünü değiştirebilir miyim', niyet: 'tur' },
  { metin: 'boşları da söylemem gerekiyor mu', niyet: 'bos' },
  { metin: 'karneyi okutup girebilir miyim', niyet: 'okut' },
  { metin: 'toplam neti sen mi hesaplıyorsun', niyet: 'net' },
  { metin: 'tamam hepsi bu kadar bugünlük bitti', niyet: 'bitti' },
]

/**
 * 13. tur yuvaları (katalog → Kesinlik kuralları "belirsiz miktar" sınırı, DENEME SONUCU
 * YUVALARI "sayısız ad yorumu", "sosyal N tarafı", TUZAK SAYILAR "3D TG", DİKTE
 * BOZULMALARI "dürt doğum"): sayılı sonuçtan sonraki "çok/baya" yorumun zarfıdır;
 * sonucu başka biçimde söylenmiş dersin sayısız anılışı yorumdur.
 */
const YORUM_ZARFLARI = ['çok yoruldum vallahi', 'baya iyi hissediyorum', 'çok rahatladım şimdi', 'çok sağ ol'] as const
const SORU_TUR13_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }) => [
  ...YORUM_ZARFLARI.map((zarf) => ({
    metin: `${bicimler[4]} yirmi soru yaptım üçü yanlış ${zarf}`,
    beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 20, dogru: 17, yanlis: 3 }] },
  })),
  { metin: `${bicimler[0]} 16 soru hepsi doğru çok rahatladım`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 16, dogru: 16, yanlis: 0 }] } },
  { metin: `${bicimler[0]} 18 soru 2 yanlış baya zorlandım`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 18, dogru: 16, yanlis: 2 }] } },
])
/** Sayısı söylenmemiş "yanlışım çok" hâlâ belirsiz miktardır: toplam kaydedilir, sorulur. */
const SORU_TUR13_BELIRSIZLER = DERS_YUVALARI.map(({ ders, bicimler }) => ({ metin: `${bicimler[0]} 20 soru yanlışım çok`, ders }))
type DenemeTur13 = { metin: string; sablon: string; dersler: { dersId: string; dogru: number; yanlis: number }[]; toplu?: { grup: string; dogru: number; yanlis: number }[] }
const DENEME_TUR13_KALIPLARI: DenemeTur13[] = [
  ...([['fizik', 'fizikte'], ['kimya', 'kimyada'], ['biyoloji', 'biyolojide']] as const).flatMap(([ad, ekli]) => [
    { metin: `fen 14 doğru 3 yanlış normalde ${ekli} hep zorlanırdım bu sefer iyi geldi`, sablon: 'tyt', dersler: [], toplu: [{ grup: 'fen', dogru: 14, yanlis: 3 }] },
    { metin: `türkçe 33 doğru 5 yanlış ${ad} beni çok şaşırttı fen toplamda 13 doğru 4 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 5 }], toplu: [{ grup: 'fen', dogru: 13, yanlis: 4 }] },
  ]),
  ...(['tarih', 'cografya'] as const).flatMap((kok) => {
    const ad = kok === 'tarih' ? 'tarih' : 'coğrafya'
    const ekli = kok === 'tarih' ? 'tarihte' : 'coğrafyada'
    return [
      { metin: `${ad} 1 5 doğru 1 yanlış ${ad} 2 8 doğru 2 yanlış ${ekli} biraz dikkat hatam olmuş`, sablon: 'ayt-soz', dersler: [{ dersId: `${kok}1`, dogru: 5, yanlis: 1 }, { dersId: `${kok}2`, dogru: 8, yanlis: 2 }] },
      { metin: `${ekli} çok zorlandım ama ${ad} bir 5 doğru ${ad} iki 9 doğru 1 yanlış`, sablon: 'ayt-soz', dersler: [{ dersId: `${kok}1`, dogru: 5, yanlis: 0 }, { dersId: `${kok}2`, dogru: 9, yanlis: 1 }] },
    ]
  }),
  ...['sosyal iki tarafına geçtim', 'sosyal 2 tarafında', 'sosyal iki kısmında'].map((baslik) => ({
    metin: `tarih bir 8 doğru 1 yanlış ${baslik} tarih ikide 9 doğru 1 yanlış`, sablon: 'ayt-soz', dersler: [{ dersId: 'tarih1', dogru: 8, yanlis: 1 }, { dersId: 'tarih2', dogru: 9, yanlis: 1 }],
  })),
  ...['dürt doğum iki yanlış', 'dürt dolu iki yanlış', 'dürt doğum iki yalnız'].map((sonuc) => ({
    metin: `coğ 1 ${sonuc} tarih 1 8 doğru 1 yanlış`, sablon: 'ayt-soz', dersler: [{ dersId: 'cografya1', dogru: 4, yanlis: 2 }, { dersId: 'tarih1', dogru: 8, yanlis: 1 }],
  })),
  ...['3D TG-5', '3D tg 5', 'Özdebir TG-9'].map((yayin) => ({
    metin: `${yayin} tyt puanım 435,2 geldi türkçe 35 doğru 3 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 35, yanlis: 3 }],
  })),
  ...['son dört soruya hiç bakamadım bile', 'son 4 soruya hiç yetişemedim', 'son beş soruya hiç bakamadım'].map((yorum) => ({
    metin: `matematikte ${yorum} türkçe 35 doğru 4 yanlış matematik 25 doğru 7 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 35, yanlis: 4 }, { dersId: 'matematik', dogru: 25, yanlis: 7 }],
  })),
]
/** Sonucu hiç söylenmemiş dersin sayısız anılışı hâlâ sorulur (yorum kuralı genişlemez). */
const DENEME_TUR13_SORULANLAR = [
  { metin: 'türkçe 33 doğru 5 yanlış coğrafyada biraz hatam olmuş', sablon: 'tyt' },
  { metin: 'türkçe 33 doğru 5 yanlış fizikte hep zorlanırdım', sablon: 'tyt' },
  { metin: 'tarih 1 5 doğru 1 yanlış coğrafyada biraz dikkat hatam olmuş', sablon: 'ayt-soz' },
]

/**
 * 14. tur yuvaları (katalog → DİKTE BOZULMALARI "tarif", DENEME SONUCU YUVALARI "iki deneme",
 * "alt bölüm yanlış duyuşu", "yazıyla virgüllü toplam net", "satır içi ❌", Kip sınırı
 * "günlük kaynak sözü / soru takibi", TUZAK SAYILAR "yarın … var", Kesinlik kuralları
 * "belirsiz konu adı sınırı", "aynı sonucun yeniden söylenmesi").
 */
const SORU_TUR14_KALIPLARI: KalipTesti[] = [
  ...['tarif', 'tariften', 'tarifte'].flatMap((ad) => [
    { metin: `${ad} 24 soru çözdüm dördü yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders: 'Tarih', toplam: 24, dogru: 20, yanlis: 4 }] } },
    { metin: `rabia ${ad} otuz soru üç yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders: 'Tarih', toplam: 30, dogru: 27, yanlis: 3 }] } },
  ]),
  ...DERS_YUVALARI.flatMap(({ ders, bicimler }) => [
    ...['var o yüzden', 'var bu yüzden', 'olduğu için', 'var diye'].map((kapanis) => ({
      metin: `yarın ${bicimler[0]} yazılısı ${kapanis} ${bicimler[4]} 30 soru çözdüm 4 yanlış`,
      beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 30, dogru: 26, yanlis: 4 }] },
    })),
    { metin: `${bicimler[0]} 35 soru 3 yanlış 32 doğru 3 yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 35, dogru: 32, yanlis: 3 }] } },
    { metin: `${bicimler[0]} 35 soru 3 yanlış hepsi doğru muydu yok 32 doğru 3 yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 35, dogru: 32, yanlis: 3 }] } },
  ]),
]
/** İki derse açılan konu adı kendi parçasında sorulur; önceki dersin kaydı korunur. */
const SORU_TUR14_BELIRSIZ_KONULAR = DERS_YUVALARI.flatMap(({ ders, bicimler }) =>
  ['basınç', 'atom', 'denklemlerden', 'vektörlerden'].map((konu) => ({ metin: `${bicimler[0]} 30 soru 2 yanlış bir de ${konu} 15 soru çözdüm`, ders })),
)
/** Soru kipinde ekin ayrı yazıldığı sınav adı + "toplam" + yazıyla küsuratlı net: Denemeler'e yönlendirilir. */
const SORU_TUR14_DENEME = ['tete de toplam yetmiş sekiz buçuk net çıkardım', 'tyt de toplam 78 buçuk net yaptım', 'tyt de genel 80 virgül 25 net', 'ayt de toplam 50 buçuk net geldi']
type DenemeTur14 = { metin: string; sablon: string; dersler: { dersId: string; dogru: number; yanlis: number }[] }
const DENEME_TUR14_KALIPLARI: DenemeTur14[] = [
  ...['matematik', 'matemitik', 'matametik'].flatMap((mat) =>
    ['jeometri', 'geometrik', 'geomatri'].map((geo) => ({
      metin: `${mat} yirmi doğru dört yanlış ${geo} sekiz doğru bir yanlış`, sablon: 'tyt', dersler: [{ dersId: 'matematik', dogru: 28, yanlis: 5 }],
    })),
  ),
  { metin: 'tarif 4 doğru 1 yanlış coğrafya 4 doğru', sablon: 'tyt', dersler: [{ dersId: 'tarih', dogru: 4, yanlis: 1 }, { dersId: 'cografya', dogru: 4, yanlis: 0 }] },
  { metin: 'tarif bir sekiz doğru bir yanlış edebiyat 20 doğru', sablon: 'ayt-ea', dersler: [{ dersId: 'tarih1', dogru: 8, yanlis: 1 }, { dersId: 'edebiyat', dogru: 20, yanlis: 0 }] },
  { metin: 'tarif iki 8 doğru 2 yanlış coğrafya iki 9 doğru', sablon: 'ayt-soz', dersler: [{ dersId: 'tarih2', dogru: 8, yanlis: 2 }, { dersId: 'cografya2', dogru: 9, yanlis: 0 }] },
  ...['❌', '✖', '❎'].map((isaret) => ({
    metin: `mat 25/7 fiz 6/1 kim 5/2 ${isaret} biyoloji`, sablon: 'tyt',
    dersler: [{ dersId: 'matematik', dogru: 25, yanlis: 7 }, { dersId: 'fizik', dogru: 6, yanlis: 1 }, { dersId: 'kimya', dogru: 5, yanlis: 2 }],
  })),
  { metin: 'türkçe 30 doğru 5 yanlış ❌ matematik', sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }] },
]
/** Tek mesajda iki deneme: hiçbiri seçili denemeye yazılmaz, sorulur. */
const DENEME_TUR14_IKI_DENEME: { metin: string; sablon: string }[] = [
  { metin: 'sabahki denemede 72 net akşamkinde 78 net yaptım', sablon: 'tyt' },
  { metin: 'sabahkinde 70 net akşamkinde 75 net', sablon: 'tyt' },
  { metin: '1. denemede 61 net 2. denemede 66,5 net', sablon: 'tyt' },
  { metin: '1. denemesinde türkçe 30 doğru 2. denemesinde türkçe 33 doğru', sablon: 'tyt' },
  { metin: 'sabah tyt öğlen ayt girdim tytde türkçe 32 doğru aytde matematik 28 doğru', sablon: 'tyt' },
  { metin: 'tytde 80 net aytde 50 net', sablon: 'ayt-say' },
  { metin: 'sabah ayt sözel girdim 54 net akşam tyt girdim 81 net', sablon: 'ayt-soz' },
  { metin: 'öğleden önceki denemede edebiyat 19 doğru öğleden sonraki denemede edebiyat 22 doğru', sablon: 'ayt-ea' },
]
/** Net sözü olmadan yazıyla virgüllü toplam: toplam/sınav sözünün ardındaysa toplam nettir. */
const DENEME_TUR14_VIRGULLU_NET: { metin: string; sablon: string; net: number }[] = [
  { metin: 'sözel toplam altmış üç virgül yirmi beş', sablon: 'ayt-soz', net: 63.25 },
  { metin: 'toplam seksen bir virgül beş', sablon: 'tyt', net: 81.5 },
  { metin: 'tyt toplam 72 virgül 75', sablon: 'tyt', net: 72.75 },
  { metin: 'genel yetmiş virgül elli', sablon: 'tyt', net: 70.5 },
]
/** Deneme kipinde günlük soru: ders ile sayı arasında kaynak sözü, zaman ayraçlı zincir, ekran adı. */
const DENEME_GUNLUK_TUR14 = [
  'okulda biyoloji ödevinden 30 soru çözdüm 3 yanlış',
  'kimya fasikülünden 20 soru çözdüm',
  'fizik kitabından 25 soru yaptım 4 yanlış',
  'matematik soru bankasından 40 soru çözdüm',
  'sabah 20 soru geometri akşam 30 soru problem çözdüm',
  'öğlen 15 soru fizik akşam 10 soru kimya çözdüm',
  'bugün çözdüğüm soruları da soru takibine ekle',
  'bunları soru takibine yaz',
]

/**
 * 15. tur yuvaları: uzun gün sonu anlatımı (katalog → TUZAK SAYILAR "3D N. sınav denemesi",
 * "N dakika boyunca", "bir gün(dü)", "beni yedi", "ayraçlı sonuç + sınav", "dersi bilinmeyen
 * adet"; DİKTE BOZULMALARI "harf okunuşu + bir de"; Kesinlik kuralları "çıplak sayı + bir de",
 * "baştaki sayısız yorum", "sırayla + sonraki ders"; Kip sınırı "prova / denemesinin",
 * "günlük devamı"; DENEME SONUCU YUVALARI "liste başlığı anlatışı", "hedef + ama",
 * "numaralı liste sonraki adın", "sonuç-önce düzeninden önce yorum adı").
 */
const SORU_TUR15_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }, i) => {
  const { ders: ders2, bicimler: b2 } = DERS_YUVALARI[(i + 1) % DERS_YUVALARI.length]!
  const kayit = (d: string, toplam: number, dogru: number, yanlis: number) => ({ ders: d, toplam, dogru, yanlis })
  return [
    { metin: `${bicimler[0]} 20 soru 18 de 2 ye bir de ${b2[0]} 16 soru 15 de 1 ye`, beklenen: { ...bosCozum(), sorular: [kayit(ders, 20, 18, 2), kayit(ders2, 16, 15, 1)] } },
    { metin: `bugün dikkatsizlikten çok yanlış yaptım sinir oldum kendime neyse ${bicimler[4]} 40 soru 5 yanlış`, beklenen: { ...bosCozum(), sorular: [kayit(ders, 40, 35, 5)] } },
    { metin: `${bicimler[4]} 30 soru 3 yanlış sonra ${b2[4]} 20 soru yaptım süre beni yedi`, beklenen: { ...bosCozum(), sorular: [kayit(ders, 30, 27, 3), kayit(ders2, 20, 0, 0)] } },
  ]
})
/** Sırayla dağıtılan liste, ardından gelen dersin kaydını bozmaz. */
const SORU_TUR15_SIRAYLA: KalipTesti[] = DERS_YUVALARI.filter(({ ders }) => !['Matematik', 'Fizik', 'Kimya'].includes(ders)).map(({ ders, bicimler }) => ({
  metin: `matematik 40 soru fizik 30 soru kimya 20 soru. yanlışlar sırayla 6 4 2 bir de ${bicimler[0]} 20 soru hepsi doğru`,
  beklenen: {
    ...bosCozum(),
    sorular: [
      { ders: 'Matematik', toplam: 40, dogru: 34, yanlis: 6 },
      { ders: 'Fizik', toplam: 30, dogru: 26, yanlis: 4 },
      { ders: 'Kimya', toplam: 20, dogru: 18, yanlis: 2 },
      { ders, toplam: 20, dogru: 20, yanlis: 0 },
    ],
  },
}))
/** Sorulan parça yalnız kendisidir; çevresindeki dersler kaydedilir. */
const SORU_TUR15_SORULANLAR = DERS_YUVALARI.flatMap(({ ders, bicimler }, i) => {
  const { ders: ders2, bicimler: b2 } = DERS_YUVALARI[(i + 1) % DERS_YUVALARI.length]!
  return [
    { metin: `${bicimler[4]} 32 soru yaptım 6 yanlış ondan sonra bir de 25 soru çözdüm ama hangi dersti hatırlamıyorum`, kalan: [{ ders, toplam: 32, dogru: 26, yanlis: 6 }] },
    { metin: `${bicimler[4]} 32 soru yaptım 6 yanlış sonra 20 soru daha çözdüm dersini unuttum`, kalan: [{ ders, toplam: 32, dogru: 26, yanlis: 6 }] },
    {
      metin: `${bicimler[4]} 30 soru 25 bir de ${b2[4]} 14 soru hallettim hepsi doğru`,
      kalan: [{ ders, toplam: 30, dogru: 0, yanlis: 0 }, { ders: ders2, toplam: 14, dogru: 14, yanlis: 0 }],
    },
  ]
})
/** Soru kipinde prova ve "denemesinin sonuçları": Denemeler'e yönlendirilir. */
const SORU_TUR15_DENEME = [
  'bugün okul tyt provasına girdik türkçe 33 doğru 5 yanlış matematik 24 doğru 7 yanlış',
  'ayt provasında matematik 30 doğru 4 yanlış',
  'özdebir tg-8 ayt sayısal denemesinin sonuçları açıklandı matematik 33 doğru 4 yanlış',
  'tyt denemesinin sonucu geldi türkçe 35 doğru 3 yanlış',
]
type DenemeTur15 = { metin: string; sablon: string; dersler: { dersId: string; dogru: number; yanlis: number }[]; toplu?: { grup: string; dogru: number; yanlis: number }[]; net?: number | null }
const DENEME_TUR15_KALIPLARI: DenemeTur15[] = [
  ...[3, 4, 5, 9].flatMap((n) => [
    { metin: `3D ${n}. tyt denemesine girdim türkçe 30 doğru 5 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }] },
    { metin: `ruby bugün 3D ${n}. tete denemesinde matematik 27 doğru 5 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'matematik', dogru: 27, yanlis: 5 }] },
    { metin: `3D ${n}. ayt sayısal denemesinde fizikten 11 doğru 2 yanlış`, sablon: 'ayt-say', dersler: [{ dersId: 'fizik', dogru: 11, yanlis: 2 }] },
    { metin: `3D ${n}. ayt eşit ağırlık denemesinde edebiyat 21 doğru 2 yanlış`, sablon: 'ayt-ea', dersler: [{ dersId: 'edebiyat', dogru: 21, yanlis: 2 }] },
    { metin: `3D ${n}. ayt sözel denemesinde din 6 doğru`, sablon: 'ayt-soz', dersler: [{ dersId: 'din', dogru: 6, yanlis: 0 }] },
    { metin: `3D ${n}. ydt denemesinde ingilizceden 68 doğru 8 yanlış`, sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 68, yanlis: 8 }] },
  ]),
  ...['165 dakika boyunca kafam şişti', '180 dk boyunca hiç kalkmadım'].map((sure) => ({
    metin: `${sure} türkçe 33 doğru 5 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 5 }],
  })),
  ...['çok garip bir gündü', 'harika bir gün oldu', 'yorucu bir gündü açıkçası'].map((giris) => ({
    metin: `${giris} türkçe 34 doğru 4 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }],
  })),
  ...['problemler beni yedi', 'paragraflar kafamı yedi', 'süre beni yedi bitirdi'].map((yorum) => ({
    metin: `geometri güzeldi ama ${yorum} matematik 20 doğru 4 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'matematik', dogru: 20, yanlis: 4 }],
  })),
  ...['doğruları ayrı yanlışları ayrı saydım', 'doğruları ve yanlışları sırayla söyleyeyim'].map((giris) => ({
    metin: `${giris} türkçe 34 doğru matematik 26 doğru yanlışlar sırayla 4 7`, sablon: 'tyt',
    dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }, { dersId: 'matematik', dogru: 26, yanlis: 7 }],
  })),
  { metin: 'sosyal 15-3 fen 12-4 sınav 165 dakika sürdü', sablon: 'tyt', dersler: [], toplu: [{ grup: 'sosyal', dogru: 15, yanlis: 3 }, { grup: 'fen', dogru: 12, yanlis: 4 }] },
  { metin: '1) türkçe 33-5 2) matematik 24-7 3) fen 12-4 sınav bitti', sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 5 }, { dersId: 'matematik', dogru: 24, yanlis: 7 }], toplu: [{ grup: 'fen', dogru: 12, yanlis: 4 }] },
  ...['ama diğer dersler kurtardı', 'ama türkçe iyiydi'].map((ara) => ({
    metin: `hedefim matematikte 32 doğruydu 26 doğru 6 yanlışta kaldım ${ara} türkçe 36 doğru 3 yanlış`, sablon: 'tyt',
    dersler: [{ dersId: 'matematik', dogru: 26, yanlis: 6 }, { dersId: 'turkce', dogru: 36, yanlis: 3 }],
  })),
  ...['matematikte çok zorlandım', 'matematik kötüydü valla'].map((yorum) => ({
    metin: `${yorum} 6. 19. ve 33. sorular yanlış türkçede gerisi doğru matematikte 24 doğru 7 yanlış`, sablon: 'tyt',
    dersler: [{ dersId: 'turkce', dogru: 37, yanlis: 3 }, { dersId: 'matematik', dogru: 24, yanlis: 7 }],
  })),
  ...[['biyolojiyle başladım', 'biyoloji', 'biyoloji'], ['kimyayla başladım çok rahattı', 'kimya', 'kimya']].map(([yorum, ad, id]) => ({
    metin: `${yorum} 12 doğru 1 yanlış ${ad}, 10 doğru 2 yanlış fizik, 33 doğru 4 yanlış matematik`, sablon: 'ayt-say',
    dersler: [{ dersId: id!, dogru: 12, yanlis: 1 }, { dersId: 'fizik', dogru: 10, yanlis: 2 }, { dersId: 'matematik', dogru: 33, yanlis: 4 }],
  })),
  { metin: 'ydt 64/10 değil 68/7 çıktı puanım 475 falan olur', sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 68, yanlis: 7 }] },
  { metin: 'ydt 62/10 değil 65/8 çıktı akşam 9da baktım', sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 65, yanlis: 8 }] },
  ...['11. sınıf dil denememiz açıklandı', 'dil denemem bugün geldi'].map((giris) => ({ metin: `${giris} ydt netim 71,25 net çıktı`, sablon: 'ydt', dersler: [], net: 71.25 })),
]
/** Deneme kipinde günlük anlatım başladıysa konusu ders adı olmayan aynı kalıp da günlüktür. */
const DENEME_GUNLUK_TUR15: { metin: string; sablon: string }[] = [
  { metin: 'ingilizceden 60 soru çözdüm 6 yanlış sonra 30 soru kelime çözdüm 2 yanlış', sablon: 'ydt' },
  { metin: 'gözlerim yoruldu okumaktan ama ingilizceden 60 soru çözdüm 6 yanlış bir de 25 soru gramer çözdüm 3 yanlış', sablon: 'ydt' },
  { metin: 'matematikten 40 soru çözdüm 5 yanlış sonra 20 soru türev yaptım 2 yanlış', sablon: 'tyt' },
]

/**
 * 16. tur yuvaları: kısa/orta cümleler (katalog → SAYI "tamlayan hâlli yazılı sayı";
 * Kesinlik kuralları "birkaçı / birazı"; DÜZELTME "hâlli ders adıyla A değil B"; DENEME SONUCU
 * YUVALARI "belirsiz miktar", "DERS-i N yaptım"; TUZAK SAYILAR "N puanım M"; tek dersli net;
 * SOHBET "ortadaki hitap", "numaralı ad + zamir + olumsuz").
 */
const SORU_TUR16_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }, i) => {
  const { bicimler: b2 } = DERS_YUVALARI[(i + 1) % DERS_YUVALARI.length]!
  const kayit = (toplam: number, dogru: number, yanlis: number) => ({ ders, toplam, dogru, yanlis })
  return [
    { metin: `${bicimler[4]} kırkın otuz beşi doğru üçü yanlış`, beklenen: { ...bosCozum(), sorular: [kayit(40, 35, 3)] } },
    { metin: `${bicimler[3]} otuzun yirmi beşi doğru geldi`, beklenen: { ...bosCozum(), sorular: [kayit(30, 25, 0)] } },
    { metin: `pardon ${b2[0]} değil ${bicimler[1]} 25 soru çözdüm`, beklenen: { ...bosCozum(), sorular: [kayit(25, 0, 0)] } },
  ]
})
/** Belirsiz miktar ("birkaçı", "birazı") toplamı korur, sonucu sorar. */
const SORU_TUR16_SORULANLAR = DERS_YUVALARI.flatMap(({ ders, bicimler }) =>
  ['birkaçı yanlış', 'birazı yanlış', "30'unun birkaçı yanlış"].map((sonuc) => ({
    metin: sonuc.startsWith('30') ? `${bicimler[4]} ${sonuc}` : `${bicimler[4]} 30 soru çözdüm ${sonuc}`,
    kalan: [{ ders, toplam: 30, dogru: 0, yanlis: 0 }],
  })),
)
/** Ortadaki hitap niyeti bölmez. */
const SOHBET_TUR16: { metin: string; niyet: SohbetNiyeti }[] = [
  { metin: 'Tamam rabi bugünlük bu kadar başka bir şey yok', niyet: 'bitti' },
  { metin: 'peki rabi bu kadar', niyet: 'bitti' },
  { metin: 'tamam ruby başka ders yok', niyet: 'bitti' },
]
type DenemeTur16Sorulan = { metin: string; sablon: string; dersler: { dersId: string; dogru: number; yanlis: number }[]; toplu?: { grup: string; dogru: number; yanlis: number }[] }
const BELIRSIZ_DENEME_SOZLERI = ['çoğu doğru', 'birkaçı yanlış', 'neredeyse hepsi doğru', 'yarısından fazlası doğru', 'bayağısı doğru', 'çoğu boş kaldı']
/** Denemede sayıya dökülemeyen sonuç: ders kaydedilmez, sorulur; öteki dersler kalır. */
const DENEME_TUR16_SORULANLAR: DenemeTur16Sorulan[] = BELIRSIZ_DENEME_SOZLERI.flatMap((soz) => [
  { metin: `türkçe 34 doğru 4 yanlış matematiğin ${soz}`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }] },
  { metin: `sosyal 16 doğru 2 yanlış fenden ${soz}`, sablon: 'tyt', dersler: [], toplu: [{ grup: 'sosyal', dogru: 16, yanlis: 2 }] },
  { metin: `matematik 31 doğru 4 yanlış kimyanın ${soz}`, sablon: 'ayt-say', dersler: [{ dersId: 'matematik', dogru: 31, yanlis: 4 }] },
  { metin: `tarih 1 9 doğru 1 yanlış coğrafya 2nin ${soz}`, sablon: 'ayt-soz', dersler: [{ dersId: 'tarih1', dogru: 9, yanlis: 1 }] },
  { metin: `edebiyat 20 doğru 2 yanlış dinin de ${soz}`, sablon: 'ayt-soz', dersler: [{ dersId: 'edebiyat', dogru: 20, yanlis: 2 }] },
]).concat([
  // "DERS-i N yaptım": soru/tane sözü yok; günlük değil, etiketi eksik deneme sonucu.
  { metin: 'bugün denemede matematiği 30 yaptım', sablon: 'tyt', dersler: [] },
  { metin: 'türkçeyi 35 yaptım sosyalden 16 doğru 2 yanlış', sablon: 'tyt', dersler: [], toplu: [{ grup: 'sosyal', dogru: 16, yanlis: 2 }] },
  { metin: 'edebiyatı 20 yaptım tarih 1 8 doğru 1 yanlış', sablon: 'ayt-ea', dersler: [{ dersId: 'tarih1', dogru: 8, yanlis: 1 }] },
])
const DENEME_TUR16_KALIPLARI: DenemeTur15[] = [
  ...['tg-11', 'tg 7'].map((kod) => ({ metin: `özdebir ${kod} puanım 425,5 sıralamam 18 bin toplam 84,75 net`, sablon: 'tyt', dersler: [], net: 84.75 })),
  ...['ydt bugün 71,75 net geldi', 'ydt geçen denemede 64 netti bugün 71,75 net geldi', 'ingilizce bu sefer 71,75 net'].map((metin) => ({ metin, sablon: 'ydt', dersler: [], net: 71.75 })),
  ...['tarih 2 coğrafya 2 yok bugün onlara bakmadım', 'tarih 2 coğrafya 2 yok şimdilik'].map((metin) => ({ metin, sablon: 'ayt-soz', dersler: [], net: null })),
]

/**
 * 17. tur yuvaları: klavyeyle yazılmış mesajlar (katalog → KLAVYE YAZIMI: komşu tuş/yer
 * değiştirme etiket hataları, WhatsApp kısaltmaları, düşük ünlülü fiil ekleri, ekli ünsüz
 * iskeleti, `sf` sayfa kısaltması, başlık satırlı tablo, bilinmeyen ünsüz kısaltma satırı;
 * Kesinlik kuralları "N daha + hepsi doğru"; KİP SINIRI "TYT sonucum"; SOHBET kısaltmalı niyetler).
 */
const ascii = (s: string) => s.replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]!)
const KLAVYE_ETIKETLERI = [
  ['dpgru', 'yanlsi'],
  ['dofru', 'yamlis'],
  ['dogry', 'yankış'],
  ['dorgu', 'tanlış'],
] as const
const SORU_TUR17_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }, i): KalipTesti[] => {
  const [d, y] = KLAVYE_ETIKETLERI[i % KLAVYE_ETIKETLERI.length]!
  const ad = ascii(bicimler[0])
  const kayit = (toplam: number, dogru: number, yanlis: number) => ({ ders: ders as string, toplam, dogru, yanlis })
  return [
    { metin: `${ad} 30 soru 24 ${d} 4 ${y}`, beklenen: { ...bosCozum(), sorular: [kayit(30, 24, 4)] } },
    { metin: `slm bgn ${ad} 25 soru yaptm 3 yanlis tmm`, beklenen: { ...bosCozum(), sorular: [kayit(25, 22, 3)] } },
    { metin: `sabah 15 ${ad} aksam 15 ${ad} daha hepsi dogru`, beklenen: { ...bosCozum(), sorular: [kayit(30, 30, 0)] } },
    { metin: `3D yayinlari sf 44-59 ${ad} 24 soru 3 yanlis`, beklenen: { ...bosCozum(), sorular: [kayit(24, 21, 3)] } },
    { metin: `dun 30 ${ad} cozmustum bgn 45 ${ad} 6 yanlis`, beklenen: { ...bosCozum(), sorular: [kayit(45, 39, 6)] } },
  ]
}).concat(
  [
    ['fzikten', 'Fizik'],
    ['trhten', 'Tarih'],
    ['cgrfdan', 'Coğrafya'],
    ['mtmtkten', 'Matematik'],
  ].map(([ad, ders]) => ({ metin: `${ad} 22 sru cozdum 18i dogru 3u yanlis`, beklenen: { ...bosCozum(), sorular: [{ ders: ders!, toplam: 22, dogru: 18, yanlis: 3 }] } })),
  [
    { metin: 'DERS SORU DOGRU YANLIS\nturkce 40 35 3\nmat 30 24 4', sorular: [{ ders: 'Türkçe', toplam: 40, dogru: 35, yanlis: 3 }, { ders: 'Matematik', toplam: 30, dogru: 24, yanlis: 4 }] },
    { metin: 'ders | s | d | y\nfizik | 20 | 17 | 2\nkimya | 15 | 12 | 3', sorular: [{ ders: 'Fizik', toplam: 20, dogru: 17, yanlis: 2 }, { ders: 'Kimya', toplam: 15, dogru: 12, yanlis: 3 }] },
  ].map(({ metin, sorular }) => ({ metin, beklenen: { ...bosCozum(), sorular } })),
)
/** Hiçbir derse açılmayan ünsüz kısaltma satırı yalnız kendisi sorulur. */
const SORU_TUR17_SORULANLAR = DERS_YUVALARI.flatMap(({ ders, bicimler }) =>
  ['kmz 15 soru 2 yanlış', 'flz 15/2', 'xyz: 15 soru'].flatMap((satir) => [
    { metin: `${ascii(bicimler[0])} 30 soru 4 yanlis\n${satir}`, kalan: [{ ders, toplam: 30, dogru: 26, yanlis: 4 }], sorulan: [satir] },
    { metin: `${ascii(bicimler[0])} 30 soru 4 yanlis; ${satir}`, kalan: [{ ders, toplam: 30, dogru: 26, yanlis: 4 }], sorulan: [satir] },
  ]),
)
/** Soru kipinde "TYT sonucum …": deneme sonucudur, Denemeler'e yönlendirilir. */
const SORU_TUR17_DENEME = ['tyt sonucum', '3D tyt sonucum', 'tyt netlerim', 'ayt karnem'].map((giris) => `slm rabi ${giris} turkce 33d 5y mat 26d 7y`)
const SOHBET_TUR17: { metin: string; niyet: SohbetNiyeti }[] = [
  { metin: 'bgn hic soru cozmedm yaa cok uykum var', niyet: 'cozmedim' },
  { metin: 'fzik hic cozmedm kimyaya bakmadm bile bgn', niyet: 'cozmedim' },
  { metin: 'bgn soru yok sadece konu calistm', niyet: 'cozmedim' },
  { metin: 'tarih cografya yok bgn', niyet: 'cozmedim' },
  { metin: 'baska bise yok bgnluk bu kdr tmm', niyet: 'bitti' },
  { metin: 'baska ders yok bu kdr yeter tmm', niyet: 'bitti' },
  { metin: 'bosver onu gecelim ya', niyet: 'gec' },
  { metin: 'evt evt tmm anlastik', niyet: 'onay' },
  { metin: 'rabi orda misin beni duyuyo musun', niyet: 'orada' },
  { metin: 'moralim cok bozuk yaa calisasim gelmiyo', niyet: 'moral' },
]
const DENEME_TUR17_KALIPLARI: DenemeTur15[] = KLAVYE_ETIKETLERI.flatMap(([d, y]) => [
  { metin: `turkce 34 ${d} 4 ${y} matemtik 28 ${d} 6 ${y}`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }, { dersId: 'matematik', dogru: 28, yanlis: 6 }] },
  { metin: `slm rabi bgn ydt girdm inglzce 66 ${d} 10 ${y} 4 bos`, sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 66, yanlis: 10 }] },
  { metin: `sosyel 15 ${d} 3 ${y} fen 12 ${d} 5 ${y}`, sablon: 'tyt', dersler: [], toplu: [{ grup: 'sosyal', dogru: 15, yanlis: 3 }, { grup: 'fen', dogru: 12, yanlis: 5 }] },
])

/**
 * 18. tur yuvaları: verisiz ya da az verili mesajlar (katalog → SOHBET 18. tur satırları,
 * Kesinlik kuralları "Rabi'ye istek/sitem veri değildir", "ek iş bağlacından sonraki test adedi",
 * TUZAK SAYILAR "gelecek/varsayım neti", "fiilden önceki doğru zarfı", "ekli 3D", "geniş zamanlı plan",
 * deneme kıyası "önceki + ortaç").
 */
const SOHBET_TUR18: { metin: string; niyet: SohbetNiyeti }[] = [
  ...['geri al onu', 'rabi geri alır mısın', 'baştan alalım her şey karıştı', 'baştan başlayalım', 'hepsini sıfırla', 'yazdıklarımı sıfırlar mısın', 'son dersi listeden çıkarır mısın', 'onu karttan çıkar'].map((metin) => ({ metin, niyet: 'sil' as const })),
  ...['önceki kaydı güncelleyebilir misin', 'sonucu nereden değiştireceğim', 'yanlış söyledim düzeltebilir miyiz', 'doğruyu güncellemek istiyorum', 'nasıl geri alıp düzeltebilirim'].map((metin) => ({ metin, niyet: 'duzelt' as const })),
  ...['şimdiye kadar söylediklerimi özetle', 'bana bir özet çıkarır mısın', 'hangi dersleri girdim sayar mısın', 'neleri kaydettiğini söyler misin', 'bugün ne kadar soru girmiş oldum', 'listede hangi dersler görünüyor', 'kalan hangi dersleri söylemedim'].map((metin) => ({ metin, niyet: 'ozet' as const })),
  ...['bu söylediklerim nereye kaydoluyor', 'sonuçlar nereye gidiyor'].map((metin) => ({ metin, niyet: 'kayit' as const })),
  ...['deneme mi soru mu seçeyim', 'soru mu deneme mi bilemedim', 'burası doğru yer mi'].map((metin) => ({ metin, niyet: 'kip' as const })),
  ...['boş bıraktıklarımı da tek tek söylemek zorunda mıyım', 'boşları söylemezsem sorun olur mu'].map((metin) => ({ metin, niyet: 'bos' as const })),
  { metin: 'şimdi çıkarsam yazdıklarım uçar mı', niyet: 'kapatma' },
  ...['bunu dünküne ekler misin', 'dün olarak kaydedebilir miyiz', 'geçen haftaki denemeye yazabilir miyiz', 'geçen haftaki sorularımı nereden görebilirim'].map((metin) => ({ metin, niyet: 'gecmis' as const })),
  ...['off yine anlamadın', 'hep eksik yazıyorsun', 'beni hiç dinlemiyorsun', 'beni duymuyor musun', 'yine yanlış yazıyorsun dersleri', 'ses gitti mikrofona basıyorum algılamıyor', 'mikrofon bozuldu galiba', 'sesim yarıda kesiliyor', 'karnemi okurken yarıda kesiyorsun', 'hiçbir şeyi doğru almıyorsun ki'].map((metin) => ({ metin, niyet: 'sitem' as const })),
  ...['moralim acayip bozuk', 'çalışasım hiç yok', 'sınav yaklaştıkça panikliyorum', 'başım çatlıyor devam edemeyeceğim'].map((metin) => ({ metin, niyet: 'moral' as const })),
  ...['bugün harika gitti', 'kendimle gurur duyuyorum', 'keyfim çok yerinde', 'enerjim tavan', 'sonunda kafama yattı', 'çok mutluyum', 'süper hissediyorum', 'acayip iyi geçti kendime güvenim geldi', 'beklediğimden çok iyi yaptım'].map((metin) => ({ metin, niyet: 'sevinc' as const })),
  ...['hafta sonu matematik kasacağım', 'haftaya ayt çalışmaya başlayacağım', 'akşam tekrar edeceğim', 'birazdan oturup çözerim'].map((metin) => ({ metin, niyet: 'plan' as const })),
  ...['bugün hiç soru açmadım', 'kimyaya hiç dokunmadım'].map((metin) => ({ metin, niyet: 'cozmedim' as const })),
  ...['bu kadar yeter başka eklemeyeceğim', 'tamamdır bu kadar', 'tamamdır başka ders yok', 'diğer derslerin hepsini boş bıraktım'].map((metin) => ({ metin, niyet: 'bitti' as const })),
  ...['sadece ders adını söylesem olur mu', 'konu adını desem anlar mısın'].map((metin) => ({ metin, niyet: 'yardim' as const })),
  { metin: 'toplam neti söylemesem sen kendin hesaplıyor musun', niyet: 'net' },
]
/** Rabi'ye istek/sitem içindeki ders adı sorulmaz; iki kipte de veri yoktur. */
const TUR18_ISTEKLER = DERS_YUVALARI.flatMap(({ bicimler }) => [
  `${bicimler[0]} satırını kaldırır mısın`,
  `${bicimler[1]} yanlış söyledim düzeltebilir miyiz`,
  `az önce girdiğim ${bicimler[1]} siler misin`,
  `${bicimler[1]} geri al`,
])
/** Soru kipi: geniş zamanlı plan, ekli 3D, ek iş bağlacından sonraki test adedi. */
const SORU_TUR18_KALIPLARI: (KalipTesti & { sorulan?: string[] })[] = DERS_YUVALARI.flatMap(({ ders, bicimler }): (KalipTesti & { sorulan?: string[] })[] => [
  { metin: `birazdan ${bicimler[4]} 40 soru çözerim herhalde`, beklenen: bosCozum() },
  { metin: `akşam ${bicimler[4]} 30 soru daha yaparım`, beklenen: bosCozum() },
  { metin: `3Dden 30 soru ${bicimler[0]} 3 yanlış`, beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 30, dogru: 27, yanlis: 3 }] } },
  {
    metin: `${bicimler[0]} 40 soru 3 yanlış bir de iki test çözdüm`,
    beklenen: { ...bosCozum(), sorular: [{ ders, toplam: 40, dogru: 37, yanlis: 3 }], anlasilmayan: ['iki test'] },
  },
])
/** Deneme kipi: gelecek/varsayım neti, "neti doğru hesapladın mı", "önceki yazdıklarımı silme". */
const DENEME_TUR18_KALIPLARI: DenemeTur15[] = [
  ...['yarın 70 net yapacağım', '70 net yapsam yeter mi', 'haftaya 70 net hedefliyorum ama', 'yarınki denemede 70 net yapıcam inşallah'].flatMap((plan) => [
    { metin: `${plan} bugün türkçe 30 doğru 5 yanlış`, sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }], net: null },
    { metin: `${plan} bugün 77,25 net geldi`, sablon: 'tyt', dersler: [], net: 77.25 },
  ]),
  ...['neti doğru hesapladın mı', 'doğru yazdın mı', 'doğru aldın mı'].map((soru) => ({
    metin: `türkçe 31 net 4 yanlış matematik 25 net 4 yanlış ${soru}`,
    sablon: 'tyt',
    dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 4 }, { dersId: 'matematik', dogru: 26, yanlis: 4 }],
  })),
  ...['önceki yazdıklarımı silme üstüne ekle', 'eski söylediklerimi bırak', 'geçen eklediklerim kalsın'].map((giris) => ({
    metin: `${giris} fizik 6 doğru 1 yanlış kimya 5 doğru 2 yanlış`,
    sablon: 'tyt',
    dersler: [{ dersId: 'fizik', dogru: 6, yanlis: 1 }, { dersId: 'kimya', dogru: 5, yanlis: 2 }],
  })),
  // Önünde sayı ya da "hepsi" varsa "doğru" etikettir: "coğrafya 5 doğru yazdın mı".
  { metin: 'edebiyat 21 doğru 2 yanlış coğrafya 1 5 doğru yazdın mı', sablon: 'ayt-ea', dersler: [{ dersId: 'edebiyat', dogru: 21, yanlis: 2 }, { dersId: 'cografya1', dogru: 5, yanlis: 0 }] },
]

/**
 * 19. tur yuvaları: sessiz yanlış veri sınırları (katalog → Kesinlik kuralları "bugün sınırı",
 * "dünkü ad", "olay adı ve sıfat", "ters söyleyiş", "dünkü çalışmanın geçmiş kipli sonucu";
 * TUZAK SAYILAR "ayrılma ekli test sözü", "ondalık geçmiş sayı"; ÖNİŞLEME "etiket devri",
 * "art arda işaret"; DENEME "sonda sayısız yeniden anılan ad", "tireli numaralı ad").
 */
const SORU_TUR19_KALIPLARI: KalipTesti[] = DERS_YUVALARI.flatMap(({ ders, bicimler }, sira): KalipTesti[] => {
  const diger = DERS_YUVALARI[(sira + 1) % DERS_YUVALARI.length]!
  const kayit = (toplam: number, yanlis: number) => ({ ...bosCozum(), sorular: [{ ders, toplam, dogru: toplam - yanlis, yanlis }] })
  const ters = `${bicimler[0]} 20 soru ${diger.bicimler[0]} 15 soru pardon ikisinin sayılarını ters söyledim`
  return [
    { metin: `dün 25 ${diger.bicimler[0]} yaptım bugün ise 20 ${bicimler[0]} 1 yanlış`, beklenen: kayit(20, 1) },
    { metin: `dün ${diger.bicimler[0]} çalıştım bugün 25 ${bicimler[0]} 2 yanlış`, beklenen: kayit(25, 2) },
    { metin: `okulda ${diger.bicimler[0]} yazılısı vardı o yüzden geç oturdum bugün 32 ${bicimler[0]} 3 yanlış`, beklenen: kayit(32, 3) },
    { metin: `12. föy 4. testten 20 ${bicimler[0]} sorusu 2 yanlış`, beklenen: kayit(20, 2) },
    { metin: `${bicimler[0]} 24 soru 7 yanlış yok yanlış 7 değil 4`, beklenen: kayit(24, 4) },
    { metin: `${bicimler[0]} 30 soru 6 yanlış pardon 4`, beklenen: kayit(30, 4) },
    { metin: ters, beklenen: { ...bosCozum(), anlasilmayan: [ters] } },
    { metin: `${diger.bicimler[0]} 20 ${bicimler[0]} 15 yerlerini karıştırdım ${diger.bicimler[0]} 15 ${bicimler[0]} 20`, beklenen: { ...bosCozum(), sorular: [{ ders: diger.ders, toplam: 15, dogru: 0, yanlis: 0 }, { ders, toplam: 20, dogru: 0, yanlis: 0 }] } },
    { metin: `dün 40 soru çözmüştüm 6 yanlıştı bugün ${bicimler[4]} 28 soru 3 yanlış`, beklenen: kayit(28, 3) },
    { metin: `fiziki olarak çok yoruldum ama ${bicimler[4]} 20 soru 2 yanlış çözdüm`, beklenen: kayit(20, 2) },
  ]
})
/** Soru kipi, veri yok: dünkü geçmiş kipli adetler kayıt da soru da değildir. */
const SORU_TUR19_VERISIZ = ['geçen hafta 200 soru çözmüştüm dün de 50 soru çözmüştüm', 'dün de 40 soru çözmüştüm', 'fiziki olarak çok yoruldum bugün']
const TYT_TUR19_DERSLERI = [
  { id: 'turkce', ad: 'türkçe', bulunma: 'türkçede', soru: 40 },
  { id: 'matematik', ad: 'matematik', bulunma: 'matematikte', soru: 40 },
  { id: 'tarih', ad: 'tarih', bulunma: 'tarihte', soru: 5 },
  { id: 'cografya', ad: 'coğrafya', bulunma: 'coğrafyada', soru: 5 },
  { id: 'felsefe', ad: 'felsefe', bulunma: 'felsefede', soru: 5 },
  { id: 'din', ad: 'din', bulunma: 'dinde', soru: 5 },
  { id: 'fizik', ad: 'fizik', bulunma: 'fizikte', soru: 7 },
  { id: 'kimya', ad: 'kimya', bulunma: 'kimyada', soru: 7 },
  { id: 'biyoloji', ad: 'biyoloji', bulunma: 'biyolojide', soru: 6 },
] as const
const tytSirasi = (id: string) => SABLONLAR.find((s) => s.id === 'tyt')!.dersler.findIndex((d) => d.id === id)
/** Deneme kipi: sondaki sayısız aynı ad yorumdur, iki dersin sonucu yer değiştirmez. */
const DENEME_TUR19_KALIPLARI: DenemeTur15[] = [
  ...TYT_TUR19_DERSLERI.map((a, i) => {
    const b = TYT_TUR19_DERSLERI[(i + 1) % TYT_TUR19_DERSLERI.length]!
    const [ad, ay, bd, by] = [a.soru - 2, 1, b.soru - 3, 2]
    return {
      metin: `${a.ad} ${ad} doğru ${ay} yanlış ${b.ad} ${bd} doğru ${by} yanlış ${a.bulunma} biraz dikkat hatam olmuş`,
      sablon: 'tyt',
      dersler: [{ dersId: a.id, dogru: ad, yanlis: ay }, { dersId: b.id, dogru: bd, yanlis: by }].sort((x, y) => tytSirasi(x.dersId) - tytSirasi(y.dersId)),
    }
  }),
  ...['tyt', 'ayt', 'ydt'].map((sinav) => ({ metin: `geçen ${sinav} 62,5 netti bu sefer 69,75 net çıktı`, sablon: sinav === 'tyt' ? 'tyt' : sinav === 'ayt' ? 'ayt-say' : 'ydt', dersler: [], net: 69.75 })),
  { metin: 'geçen deneme 68,25 netti şimdi 72,5 net', sablon: 'tyt', dersler: [], net: 72.5 },
  { metin: 'matematik 26 doğru 6 yanlış değil pardon 28 doğru 5 yanlış', sablon: 'tyt', dersler: [{ dersId: 'matematik', dogru: 28, yanlis: 5 }] },
  { metin: 'türkçe 32 doğru 6 yanlış değil yok 34 doğru 4 yanlış', sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }] },
  { metin: 'türkçe 30 doğru 5 yanlış pardon 3', sablon: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 3 }] },
  { metin: 'coğrafya-2 8 doğru 2 yanlış coğrafya-2 biraz zordu', sablon: 'ayt-soz', dersler: [{ dersId: 'cografya2', dogru: 8, yanlis: 2 }] },
  {
    metin: 'sosyal bilimler 1 testinde tarih 9 doğru 1 yanlış coğrafya 5 doğru 1 yanlış sosyal bilimler 2 testinde tarih 9 doğru 2 yanlış coğrafya 8 doğru 2 yanlış coğrafyada dikkat hatam olmuş',
    sablon: 'ayt-soz',
    dersler: [{ dersId: 'tarih1', dogru: 9, yanlis: 1 }, { dersId: 'cografya1', dogru: 5, yanlis: 1 }, { dersId: 'tarih2', dogru: 9, yanlis: 2 }, { dersId: 'cografya2', dogru: 8, yanlis: 2 }],
  },
]

/**
 * 20. tur yuvaları: AYT ve YDT (katalog → DERS "AYT konuları", "Nitelikli ders adları",
 * "Numaralı AYT dersleri" olumsuz yüklem; Kip sınırı iki sözcüklü alan adı, olumsuz günlük
 * yüklem, kesmeli ek; TUZAK SAYILAR "öğrencinin sınıfı", "son N dakika acele"; DENEME tireli
 * sosyal başlığı, "8/1 coğrafya", çoğul liste başlığı).
 */
const TUR20_KONULARI = [
  { ders: 'Matematik', konu: 'diziler' }, { ders: 'Matematik', konu: 'katı cisimler' },
  { ders: 'Kimya', konu: 'kimyasal denge' }, { ders: 'Kimya', konu: 'elektroliz' }, { ders: 'Kimya', konu: 'hidrokarbonlar' },
  { ders: 'Fizik', konu: 'çembersel hareket' }, { ders: 'Fizik', konu: 'basit harmonik hareket' }, { ders: 'Fizik', konu: 'alternatif akım' },
  { ders: 'Fizik', konu: 'fotoelektrik olay' }, { ders: 'Fizik', konu: 'modern fizik' },
  { ders: 'Biyoloji', konu: 'hücresel solunum' }, { ders: 'Biyoloji', konu: 'endokrin sistem' }, { ders: 'Biyoloji', konu: 'bitki biyolojisi' },
  { ders: 'Tarih', konu: 'milli mücadele' }, { ders: 'Coğrafya', konu: 'türkiye ekonomisi' }, { ders: 'Coğrafya', konu: 'doğal afetler' },
  { ders: 'Coğrafya', konu: 'fiziki coğrafya' }, { ders: 'Türkçe', konu: 'divan edebiyatı' }, { ders: 'Felsefe', konu: 'din felsefesi' },
  { ders: 'Yabancı Dil', konu: 'phrasal verbs' }, { ders: 'Yabancı Dil', konu: 'tenses' },
] as const
const SORU_TUR20_KALIPLARI: KalipTesti[] = TUR20_KONULARI.flatMap(({ ders, konu }, i): KalipTesti[] => {
  const diger = TUR20_KONULARI.slice(i + 1).concat(TUR20_KONULARI.slice(0, i)).find((k) => k.ders !== ders)!
  const kayit = (d: string, toplam: number, yanlis: number) => ({ ders: d, toplam, dogru: toplam - yanlis, yanlis })
  return [
    { metin: `${konu} 24 soru 3 yanlış`, beklenen: { ...bosCozum(), sorular: [kayit(ders, 24, 3)] } },
    { metin: `bugün ${konu} 30 soru çözdüm hepsi doğru`, beklenen: { ...bosCozum(), sorular: [kayit(ders, 30, 0)] } },
    {
      metin: `18 doğru 2 yanlış ${konu}, 22 doğru 3 yanlış ${diger.konu}`,
      beklenen: { ...bosCozum(), sorular: [kayit(ders, 20, 2), kayit(diger.ders, 25, 3)] },
    },
  ]
})
/** Belirsiz konu (iki derse açılır) yazılmaz, kendi parçasıyla sorulur. */
const SORU_TUR20_BELIRSIZ = ['denge', 'hız konusundan', 'radyoaktiviteden'].map((konu) => `${konu} 20 soru çözdüm 2 yanlış`)
/** Ders + kaynak sözü + aynı dersin konusu tek anılıştır: öndeki sahipsiz sonuç ona eklenmez, sorulur. */
const SORU_TUR20_TEK_ANILIS = [
  'kalp damar 14 soru 1 yanlış bir de kimya kitabından çözeltiler 22 soru 2 yanlış',
  'kalp damar 14 soru 1 yanlış bir de ayt kimya 1001 soru kitabından çözeltiler 22 soru 2 yanlış yaptım',
  'şey 20 soru 3 yanlış sonra matematik fasikülünden türev 25 soru 2 yanlış',
]
/** Öğrencinin sınıfı durum sözüdür: veri de soru da yoktur. */
const SORU_TUR20_VERISIZ = [
  'selam rabi nasılsın bugün 12. sınıf çok yorucu geçti', '12. sınıf çok yorucu', 'ben 11. sınıfım', 'on ikinci sınıf çok zor',
  '10. sınıfta çok ders var', 'on birinci sınıftayım',
]
/** Soru kipi: iki sözcüklü alan adıyla toplam net Denemeler'e yönlendirilir. */
const SORU_TUR20_DENEME = [
  'özdebir ayt eşit ağırlıkta toplam elli sekiz buçuk net yaptım', 'ayt eşit ağırlıkta 58 net yaptım', 'ayt eşit ağırlık toplam 58,25 net',
]
const DENEME_TUR20_KALIPLARI: DenemeTur15[] = [
  ...['yapmadım', 'çözmedim', 'bakmadım', 'yapamadım'].flatMap((fiil) => [
    { metin: `tarih 1 coğrafya 1 ${fiil}`, sablon: 'ayt-ea', dersler: [] },
    { metin: `tarih-1 coğrafya-1 ${fiil}`, sablon: 'ayt-soz', dersler: [] },
    { metin: `matematik 28 doğru 5 yanlış tarih 1 coğrafya 1 ${fiil}`, sablon: 'ayt-ea', dersler: [{ dersId: 'matematik', dogru: 28, yanlis: 5 }] },
    { metin: `edebiyat 20 doğru 2 yanlış tarih 2 ${fiil}`, sablon: 'ayt-soz', dersler: [{ dersId: 'edebiyat', dogru: 20, yanlis: 2 }] },
  ]),
  {
    metin: 'sosyal-1 bölümünde edebiyat 22/2 tarih 8/1 coğrafya 5/1 sosyal-2 bölümünde tarih 9/2 coğrafya 9/1 felsefe 10/1 din 6/0',
    sablon: 'ayt-soz',
    dersler: [
      { dersId: 'edebiyat', dogru: 22, yanlis: 2 }, { dersId: 'tarih1', dogru: 8, yanlis: 1 }, { dersId: 'cografya1', dogru: 5, yanlis: 1 },
      { dersId: 'tarih2', dogru: 9, yanlis: 2 }, { dersId: 'cografya2', dogru: 9, yanlis: 1 }, { dersId: 'felsefe', dogru: 10, yanlis: 1 }, { dersId: 'din', dogru: 6, yanlis: 0 },
    ],
  },
  ...['sosyal 1 kısmında', 'sosyal bilimler-1 testinde', 'sosyal-1 tarafında'].map((baslik) => ({
    metin: `${baslik} tarih 8/1 coğrafya 5/1 sosyal 2 kısmında tarih 9/2 coğrafya 8/2`,
    sablon: 'ayt-soz',
    dersler: [{ dersId: 'tarih1', dogru: 8, yanlis: 1 }, { dersId: 'cografya1', dogru: 5, yanlis: 1 }, { dersId: 'tarih2', dogru: 9, yanlis: 2 }, { dersId: 'cografya2', dogru: 8, yanlis: 2 }],
  })),
  { metin: 'sosyal-1 bölümünde tde 22/2 tarih 8/1 coğrafya 5/0 mat 30/5', sablon: 'ayt-ea', dersler: [{ dersId: 'edebiyat', dogru: 22, yanlis: 2 }, { dersId: 'tarih1', dogru: 8, yanlis: 1 }, { dersId: 'cografya1', dogru: 5, yanlis: 0 }, { dersId: 'matematik', dogru: 30, yanlis: 5 }] },
  {
    metin: 'doğrular 31 12 10 11 yanlışlar 5 1 2 2 matematik fizik kimya biyoloji sırasıyla',
    sablon: 'ayt-say',
    dersler: [{ dersId: 'matematik', dogru: 31, yanlis: 5 }, { dersId: 'fizik', dogru: 12, yanlis: 1 }, { dersId: 'kimya', dogru: 10, yanlis: 2 }, { dersId: 'biyoloji', dogru: 11, yanlis: 2 }],
  },
  {
    metin: 'doğrular 34 20 10 11 yanlışlar 4 7 3 5 türkçe mat sosyal fen sırasıyla',
    sablon: 'tyt',
    dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }, { dersId: 'matematik', dogru: 20, yanlis: 7 }],
    toplu: [{ grup: 'sosyal', dogru: 10, yanlis: 3 }, { grup: 'fen', dogru: 11, yanlis: 5 }],
  },
  ...['acele ettim', 'telaş yaptım'].map((yorum) => ({
    metin: `kelime 2 yanlış gramer 2 yanlış toplam 69 doğru son 10 dakika biraz ${yorum}`, sablon: 'ydt', dersler: [{ dersId: 'ydt', dogru: 69, yanlis: 4 }],
  })),
]
/** Deneme kipi: kesmeli ekli günlük çalışma Soru Takibi'ne gider, sorulmaz. */
const DENEME_TUR20_GUNLUK = [
  { metin: "bugün ingilizce kelimeden 50 soru grammar'dan 30 soru çözdüm", sablon: 'ydt' },
  { metin: "bugün matematik'ten 50 soru çözdüm", sablon: 'tyt' },
  { metin: "fizik'ten 20 soru kimya'dan 15 soru çözdüm", sablon: 'ayt-say' },
]

const derseGoreSirala = (cozum: SesliCozum): SesliCozum => ({ ...cozum, sorular: [...cozum.sorular].sort((a, b) => a.ders.localeCompare(b.ders)) })

describe('sesli konuşma kalıpları — üretilen katalog', () => {
  it.each(ZINCIR_KALIPLARI)('soru zinciri: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_DUZELTME_KALIPLARI)('soru düzeltme/sıra: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(DOGRUSU_BELIRSIZ)('belirsiz doğrusu sorulur: $metin', ({ metin, ders }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([{ ders, toplam: 20, dogru: 0, yanlis: 0 }])
    expect(cozum.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each(DENEME_DUZELTME_KALIPLARI)('deneme düzeltme/sıra: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.sorular).toEqual(beklenen.sorular)
    expect(cozum.deneme).toEqual(beklenen.deneme)
    expect(cozum.anlasilmayan).toEqual(beklenen.anlasilmayan)
  })

  it.each(SORU_TUR7_KALIPLARI)('soru 7. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(DENEME_TUR7_KALIPLARI)('deneme 7. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    const dersSirali = (d: SesliCozum['deneme']) => (d ? { ...d, dersler: [...d.dersler].sort((x, y) => x.dersId.localeCompare(y.dersId)) } : d)
    expect(cozum.sorular).toEqual(beklenen.sorular)
    expect(dersSirali(cozum.deneme)).toEqual(dersSirali(beklenen.deneme))
    expect(cozum.anlasilmayan).toEqual(beklenen.anlasilmayan)
  })

  it.each(NET_TUR7_KALIPLARI)('deneme net 7. tur: $metin', ({ metin, sablon, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.toplamNet).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_GUNLUK_TUR7)('deneme kipinde günlük soru yönlendirilir: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.yanlisYer).toBe('soru')
    expect(cozum.anlasilmayan).toEqual([])
    expect(cozum.deneme?.dersler).toEqual([])
  })

  it.each(SORU_TUR8_KALIPLARI)('soru 8. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR8_SORULANLAR)('soru 8. tur, sorulur: $metin', ({ metin, ders, kalan }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular.filter((s) => s.ders === ders)).toEqual([])
    expect(cozum.sorular).toEqual(kalan)
    expect(cozum.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each(NET_TUR8_KALIPLARI)('deneme net 8. tur: $metin', ({ metin, sablon, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.toplamNet).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_TUR8_KALIPLARI)('deneme 8. tur: $metin', ({ metin, sablon, dersler }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = (d: { dersId: string }[]) => [...d].sort((x, y) => x.dersId.localeCompare(y.dersId))
    expect(sirala(cozum.deneme?.dersler ?? [])).toEqual(sirala(dersler))
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_GUNLUK_TUR8)('deneme kipinde 8. tur günlük soru yönlendirilir: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.yanlisYer).toBe('soru')
    expect(cozum.anlasilmayan).toEqual([])
    expect(cozum.deneme?.dersler).toEqual([])
  })

  it.each(SORU_TUR9_KALIPLARI)('soru 9. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR9_VERISIZ)('soru 9. tur, gerçek sözcük veri değildir: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([])
  })

  it.each(DENEME_TUR9_KALIPLARI)('deneme 9. tur: $metin', ({ metin, sablon, dersler, toplu }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = <T extends { dersId?: string; grup?: string }>(d: T[]) => [...d].sort((x, y) => (x.dersId ?? x.grup ?? '').localeCompare(y.dersId ?? y.grup ?? ''))
    expect(sirala(cozum.deneme?.dersler ?? [])).toEqual(sirala(dersler))
    expect(sirala(cozum.deneme?.toplu ?? [])).toEqual(sirala(toplu ?? []))
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(NET_TUR9_KALIPLARI)('deneme net 9. tur: $metin', ({ metin, sablon, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.toplamNet).toBe(net)
    expect(cozum.deneme?.dersler.length).toBe(1)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_TUR9_SORULANLAR)('deneme 9. tur, sorulur: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.deneme?.dersler).toEqual([])
    expect(cozum.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each(DENEME_TUR9_VERISIZ)('deneme 9. tur, veri taşımayan sohbet: $metin', ({ metin, sablon }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.dersler).toEqual([])
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(SORU_TUR10_KALIPLARI)('soru 10. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR10_VERISIZ)('soru 10. tur, kayıt dışı sayı sorulmaz: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([])
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_TUR10_KALIPLARI)('deneme 10. tur: $metin', ({ metin, dersler }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.deneme?.dersler).toEqual(dersler)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(SORU_TUR11_KALIPLARI)('soru 11. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(DENEME_TUR11_KALIPLARI)('deneme 11. tur: $metin', ({ metin, sablon, dersler, toplu }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = <T extends { dersId?: string; grup?: string }>(d: readonly T[]) => [...d].sort((x, y) => (x.dersId ?? x.grup ?? '').localeCompare(y.dersId ?? y.grup ?? ''))
    expect(sirala(cozum.deneme?.dersler ?? [])).toEqual(sirala(dersler))
    expect(sirala(cozum.deneme?.toplu ?? [])).toEqual(sirala(toplu))
    expect(cozum.anlasilmayan).toEqual([])
  })

  it('deneme 11. tur: kıyas sonrası ondalık net bütün kalır', () => {
    const cozum = sesliMetniCoz('sınıf ortalaması 64 net benimki 73,5 net geldi', { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.deneme?.toplamNet).toBe(73.5)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_TUR11_SORULANLAR)('deneme 11. tur, tam sayı çıkmayan net + yanlış sorulur: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.deneme?.dersler).toEqual([])
    expect(cozum.deneme?.toplu ?? []).toEqual([])
    expect(cozum.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each(DENEME_TUR11_VERISIZ)('deneme 11. tur, veri taşımayan söz: $metin', ({ metin, sablon }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.dersler).toEqual([])
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(SORU_TUR12_KALIPLARI)('soru 12. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR12_KORUNANLAR)('soru 12. tur, bilinen adın çekimi bozulmaz: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(DENEME_TUR12_KALIPLARI)('deneme 12. tur: $metin', ({ metin, sablon, dersler }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = (d: readonly { dersId: string }[]) => [...d].sort((x, y) => x.dersId.localeCompare(y.dersId))
    expect(sirala(cozum.deneme?.dersler ?? [])).toEqual(sirala(dersler))
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(NIYET_TUR12)('12. tur istek niyeti: $metin → $niyet', ({ metin, niyet }) => {
    expect(sohbetNiyeti(metin)).toBe(niyet)
    expect(sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' }).sorular).toEqual([])
  })

  it.each(SORU_TUR13_KALIPLARI)('soru 13. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR13_BELIRSIZLER)('soru 13. tur, sayısız belirsiz miktar sorulur: $metin', ({ metin, ders }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([{ ders, toplam: 20, dogru: 0, yanlis: 0 }])
    expect(cozum.anlasilmayan).not.toEqual([])
  })

  it.each(DENEME_TUR13_KALIPLARI)('deneme 13. tur: $metin', ({ metin, sablon, dersler, toplu }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = <T extends { dersId?: string; grup?: string }>(d: readonly T[]) => [...d].sort((x, y) => (x.dersId ?? x.grup ?? '').localeCompare(y.dersId ?? y.grup ?? ''))
    expect(sirala(cozum.deneme?.dersler ?? [])).toEqual(sirala(dersler))
    expect(sirala(cozum.deneme?.toplu ?? [])).toEqual(sirala(toplu ?? []))
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_TUR13_SORULANLAR)('deneme 13. tur, sonucu olmayan dersin anılışı sorulur: $metin', ({ metin, sablon }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.anlasilmayan).not.toEqual([])
  })

  it.each(SORU_TUR14_KALIPLARI)('soru 14. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR14_BELIRSIZ_KONULAR)('soru 14. tur, belirsiz konu kendi parçasında sorulur: $metin', ({ metin, ders }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([{ ders, toplam: 30, dogru: 28, yanlis: 2 }])
    expect(cozum.anlasilmayan).not.toEqual([])
  })

  it.each(SORU_TUR14_DENEME)('soru 14. tur, deneme toplam neti yönlendirilir: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.yanlisYer).toBe('deneme')
    expect(cozum.sorular).toEqual([])
  })

  it.each(DENEME_TUR14_KALIPLARI)('deneme 14. tur: $metin', ({ metin, sablon, dersler }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = (d: readonly { dersId: string }[]) => [...d].sort((x, y) => x.dersId.localeCompare(y.dersId))
    expect(sirala(cozum.deneme?.dersler ?? [])).toEqual(sirala(dersler))
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_TUR14_IKI_DENEME)('deneme 14. tur, iki deneme sorulur: $metin', ({ metin, sablon }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme).toEqual({ sablonId: sablon, dersler: [], toplu: [], toplamNet: null })
    expect(cozum.anlasilmayan).not.toEqual([])
  })

  it.each(DENEME_TUR14_VIRGULLU_NET)('deneme 14. tur, yazıyla virgüllü toplam: $metin', ({ metin, sablon, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.toplamNet).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_GUNLUK_TUR14)('deneme kipinde 14. tur günlük soru yönlendirilir: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(cozum.yanlisYer).toBe('soru')
    expect(cozum.anlasilmayan).toEqual([])
    expect(cozum.deneme?.dersler).toEqual([])
  })

  it.each(SORU_TUR15_KALIPLARI)('soru 15. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR15_SIRAYLA)('soru 15. tur, sırayla liste sonraki dersi bozmaz: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR15_SORULANLAR)('soru 15. tur, yalnız belirsiz parça sorulur: $metin', ({ metin, kalan }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum).sorular).toEqual([...kalan].sort((a, b) => a.ders.localeCompare(b.ders)))
    expect(cozum.anlasilmayan).not.toEqual([])
  })

  it.each(SORU_TUR15_DENEME)('soru 15. tur, deneme anlatımı yönlendirilir: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.yanlisYer).toBe('deneme')
    expect(cozum.sorular).toEqual([])
  })

  it.each(DENEME_TUR15_KALIPLARI)('deneme 15. tur: $metin', ({ metin, sablon, dersler, toplu, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = <T extends object>(d: readonly T[], k: (x: T) => string) => [...d].sort((x, y) => k(x).localeCompare(k(y)))
    expect(sirala(cozum.deneme?.dersler ?? [], (d) => d.dersId)).toEqual(sirala(dersler, (d) => d.dersId))
    expect(sirala(cozum.deneme?.toplu ?? [], (t) => t.grup)).toEqual(sirala(toplu ?? [], (t) => t.grup))
    if (net !== undefined) expect(cozum.deneme?.toplamNet).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(DENEME_GUNLUK_TUR15)('deneme kipinde 15. tur günlük soru yönlendirilir: $metin', ({ metin, sablon }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.yanlisYer).toBe('soru')
    expect(cozum.anlasilmayan).toEqual([])
    expect(cozum.deneme?.dersler).toEqual([])
  })

  it.each(SORU_TUR16_KALIPLARI)('soru 16. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR16_SORULANLAR)('soru 16. tur, belirsiz miktar sorulur: $metin', ({ metin, kalan }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual(kalan)
    expect(cozum.anlasilmayan).not.toEqual([])
  })

  it.each(SOHBET_TUR16)('sohbet 16. tur, ortadaki hitap: $metin', ({ metin, niyet }) => {
    expect(sohbetNiyeti(metin)).toBe(niyet)
  })

  it.each(DENEME_TUR16_SORULANLAR)('deneme 16. tur, yalnız belirsiz parça sorulur: $metin', ({ metin, sablon, dersler, toplu }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirala = <T extends object>(d: readonly T[], k: (x: T) => string) => [...d].sort((x, y) => k(x).localeCompare(k(y)))
    expect(sirala(cozum.deneme?.dersler ?? [], (d) => d.dersId)).toEqual(sirala(dersler, (d) => d.dersId))
    expect(sirala(cozum.deneme?.toplu ?? [], (t) => t.grup)).toEqual(sirala(toplu ?? [], (t) => t.grup))
    expect(cozum.anlasilmayan).not.toEqual([])
    expect(cozum.yanlisYer ?? null).toBeNull()
  })

  it.each(DENEME_TUR16_KALIPLARI)('deneme 16. tur: $metin', ({ metin, sablon, dersler, toplu, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.dersler ?? []).toEqual(dersler)
    expect(cozum.deneme?.toplu ?? []).toEqual(toplu ?? [])
    if (net !== undefined) expect(cozum.deneme?.toplamNet ?? null).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(SORU_TUR17_KALIPLARI)('soru 17. tur, klavye: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR17_SORULANLAR)('soru 17. tur, bilinmeyen kısaltma satırı sorulur: $metin', ({ metin, kalan, sorulan }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual(kalan)
    expect(cozum.anlasilmayan).toEqual(sorulan)
  })

  it.each(SORU_TUR17_DENEME)('soru 17. tur, sınav sonucu Denemeler\'e: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([])
    expect(cozum.yanlisYer).toBe('deneme')
  })

  it.each(SOHBET_TUR17)('sohbet 17. tur, klavye kısaltması: $metin', ({ metin, niyet }) => {
    expect(sohbetNiyeti(metin)).toBe(niyet)
  })

  it.each(DENEME_TUR17_KALIPLARI)('deneme 17. tur, klavye: $metin', ({ metin, sablon, dersler, toplu }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.dersler ?? []).toEqual(dersler)
    expect(cozum.deneme?.toplu ?? []).toEqual(toplu ?? [])
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(SOHBET_TUR18)('sohbet 18. tur, verisiz mesaj: $metin', ({ metin, niyet }) => {
    expect(sohbetNiyeti(metin)).toBe(niyet)
  })

  it.each(TUR18_ISTEKLER)('18. tur, Rabi\'ye istek veri değildir: %s', (metin) => {
    expect(sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })).toEqual(bosCozum())
    const deneme = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(deneme.deneme?.dersler ?? []).toEqual([])
    expect(deneme.anlasilmayan).toEqual([])
  })

  it.each(SORU_TUR18_KALIPLARI)('soru 18. tur: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(DENEME_TUR18_KALIPLARI)('deneme 18. tur: $metin', ({ metin, sablon, dersler, toplu, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.dersler ?? []).toEqual(dersler)
    expect(cozum.deneme?.toplu ?? []).toEqual(toplu ?? [])
    if (net !== undefined) expect(cozum.deneme?.toplamNet ?? null).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(SORU_TUR19_KALIPLARI)('soru 19. tur, sessiz yanlış sınırı: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR19_VERISIZ)('soru 19. tur, geçmiş ve sıfat veri değildir: %s', (metin) => {
    expect(sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })).toEqual(bosCozum())
  })

  it.each(DENEME_TUR19_KALIPLARI)('deneme 19. tur, sessiz yanlış sınırı: $metin', ({ metin, sablon, dersler, toplu, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.dersler ?? []).toEqual(dersler)
    expect(cozum.deneme?.toplu ?? []).toEqual(toplu ?? [])
    if (net !== undefined) expect(cozum.deneme?.toplamNet ?? null).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
  })

  it.each(SORU_TUR20_KALIPLARI)('soru 20. tur, AYT konusu: $metin', ({ metin, beklenen }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(derseGoreSirala(cozum)).toEqual(derseGoreSirala(beklenen))
  })

  it.each(SORU_TUR20_BELIRSIZ)('soru 20. tur, belirsiz konu sorulur: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([])
    expect(cozum.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each(SORU_TUR20_TEK_ANILIS)('soru 20. tur, ders ve konusu tek anılış: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([])
    expect(cozum.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each(SORU_TUR20_VERISIZ)('soru 20. tur, öğrencinin sınıfı veri değildir: %s', (metin) => {
    expect(sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })).toEqual(bosCozum())
  })

  it.each(SORU_TUR20_DENEME)('soru 20. tur, alan adlı toplam net Denemeler\'e gider: %s', (metin) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
    expect(cozum.sorular).toEqual([])
    expect(cozum.anlasilmayan).toEqual([])
    expect(cozum.yanlisYer).toBe('deneme')
  })

  it.each(DENEME_TUR20_KALIPLARI)('deneme 20. tur: $metin', ({ metin, sablon, dersler, toplu, net }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    const sirali = <T extends { dersId: string }>(d: readonly T[]) => [...d].sort((a, b) => a.dersId.localeCompare(b.dersId))
    expect(sirali(cozum.deneme?.dersler ?? [])).toEqual(sirali(dersler))
    expect(cozum.deneme?.toplu ?? []).toEqual(toplu ?? [])
    if (net !== undefined) expect(cozum.deneme?.toplamNet ?? null).toBe(net)
    expect(cozum.anlasilmayan).toEqual([])
    expect(cozum.yanlisYer).toBeUndefined()
  })

  it.each(DENEME_TUR20_GUNLUK)('deneme 20. tur, kesmeli günlük çalışma: $metin', ({ metin, sablon }) => {
    const cozum = sesliMetniCoz(metin, { sablonlar: SABLONLAR, varsayilanSablonId: sablon, kip: 'deneme' })
    expect(cozum.deneme?.dersler ?? []).toEqual([])
    expect(cozum.anlasilmayan).toEqual([])
    expect(cozum.yanlisYer).toBe('soru')
  })

  it('en az 1200 cümle üretir; tüm ders ve çekim yuvaları kapsanır', () => {
    expect([...URETILEN_KALIPLAR, ...GENISLETILMIS_KALIPLAR]).toHaveLength(1200)
    expect(new Set(URETILEN_KALIPLAR.map((kalip) => kalip.beklenen.sorular[0]!.ders))).toEqual(new Set(DERS_YUVALARI.map(({ ders }) => ders)))
  })

  it.each(URETILEN_KALIPLAR)('$metin', ({ metin, beklenen }) => {
    expect(cozumle(metin)).toEqual(beklenen)
  })

  it.each(GENISLETILMIS_KALIPLAR)('$metin', ({ metin, beklenen }) => {
    expect(cozumle(metin)).toEqual(beklenen)
  })

  it.each(SONUC_KALIPLARI)('$metin', ({ metin, beklenen }) => {
    expect(cozumle(metin)).toEqual(beklenen)
  })

  it('deneme kipinde en az 400 ders çekimi üretir', () => {
    expect(DENEME_KIPI_KALIPLARI.length).toBeGreaterThanOrEqual(400)
  })

  it.each(DENEME_KIPI_KALIPLARI)('deneme: $metin', ({ metin, beklenen }) => {
    expect(denemeKipindeCozumle(metin)).toEqual(beklenen)
  })

  it("bugün 50 matematik sorusu çözdüm 20'si doğru 20'si yanlış 10 tanesi ise boş", () => {
    expect(cozumle("bugün 50 matematik sorusu çözdüm 20'si doğru 20'si yanlış 10 tanesi ise boş")).toEqual({
      ...bosCozum(),
      sorular: [{ ders: 'Matematik', toplam: 50, dogru: 20, yanlis: 20 }],
    })
  })

  it('yeni ders, geçmiş zaman, sonuç-ders sırası ve bağlam yuvalarını çözer', () => {
    expect(cozumle("matematik 50 soru çözdüm matematik sorularının 20'si doğru 10 tanesi yanlıştı kalanları boştu").sorular).toEqual([
      { ders: 'Matematik', toplam: 50, dogru: 20, yanlis: 10 },
    ])
    const deneme = cozumle('TYT denemesine girdim 20 doğru 20 yanlış Türkçe yaptım 10 doğru 30 yanlış matematik yaptım')
    expect(deneme.deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 20, yanlis: 20 },
      { dersId: 'matematik', dogru: 10, yanlis: 30 },
    ])
  })
})
