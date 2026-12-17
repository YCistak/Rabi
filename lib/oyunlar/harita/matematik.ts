import type { HaritaOyunu, HaritaTur } from './tip'

type Koordinat = readonly [x: number, y: number]
type Zorluk = 1 | 2 | 3
type KoordinatTuru = Extract<HaritaTur, { tur: 'harita' }>
type BolenTuru = Extract<HaritaTur, { tur: 'sec' }>

const adimlar = [-3, -2, -1, 0, 1, 2, 3] as const
const duzlem = adimlar.flatMap((x) => adimlar.map((y): Koordinat => [x, y]))
const sayiYaz = (n: number) => String(n).replace('-', '−')
const noktaYaz = ([x, y]: Koordinat) => '(' + sayiYaz(x) + ', ' + sayiYaz(y) + ')'
const noktaId = ([x, y]: Koordinat) => x + ':' + y
const gx = (x: number) => 50 + 11 * x
const gy = (y: number) => 30 - 7 * y
const gridYollari = adimlar.flatMap((i) => [
  { d: 'M' + gx(i) + ' 6V54', genislik: i === 0 ? 0.55 : 0.2, cizgi: i === 0 ? '#64748b' : '#94a3b8' },
  { d: 'M12 ' + gy(i) + 'H88', genislik: i === 0 ? 0.55 : 0.2, cizgi: i === 0 ? '#64748b' : '#94a3b8' },
]).concat([
  { d: 'M85 28.5L88 30 85 31.5M48.5 9L50 6 51.5 9', genislik: 0.55, cizgi: '#64748b' },
])

/** Aynı tur tanımını her cihazda aynı şekilde üretir; tur örneklemesi ayrıca yapılır. */
function karistir<T>(dizi: readonly T[], tohum: number): T[] {
  const sonuc = [...dizi]
  let durum = (tohum + 1) >>> 0
  for (let i = sonuc.length - 1; i > 0; i--) {
    durum = (Math.imul(durum, 1_664_525) + 1_013_904_223) >>> 0
    const j = Math.floor(durum / 4_294_967_296 * (i + 1))
    ;[sonuc[i], sonuc[j]] = [sonuc[j], sonuc[i]]
  }
  return sonuc
}

function adayNoktalar(cevap: Koordinat, tohum: number): Koordinat[] {
  const [x, y] = cevap
  const adaylar: Koordinat[] = [[-x, y], [x, -y], [-x, -y], [y, x]]
  const sonuc: Koordinat[] = [cevap]
  for (const nokta of [...adaylar, ...karistir(duzlem, tohum)]) {
    const [u, v] = nokta
    // 320 px telefonda düğme merkezleri birbirini örtmemeli. Sadece
    // işaretlenen noktalar arasından seçim var; komşu ızgara çizgileri pasif.
    if (sonuc.every(([a, b]) => Math.abs(a - u) >= 2 || Math.abs(b - v) >= 2)) sonuc.push(nokta)
    if (sonuc.length === 8) break
  }
  return sonuc.sort(([ax, ay], [bx, by]) => ax - bx || ay - by)
}

function koordinatHavuzu(): KoordinatTuru[] {
  const turlar: KoordinatTuru[] = []
  const tur = (soru: string, cevap: Koordinat, aciklama: string, zorluk: Zorluk) => {
    turlar.push({
      tur: 'harita',
      tekSecim: true,
      etiketleriGizle: true,
      zorluk,
      soru,
      aciklama: aciklama + ' Doğru nokta ' + noktaYaz(cevap) + '.',
      altyazi: 'Yatay eksen x, dikey eksen y. Koyu çizgilerin kesişimi (0, 0); çizgiler arası 1 birim.',
      yollar: gridYollari,
      noktalar: adayNoktalar(cevap, turlar.length).map(([x, y]) => ({
        id: noktaId([x, y]),
        ad: noktaYaz([x, y]),
        x: gx(x),
        y: gy(y),
      })),
      dogru: [noktaId(cevap)],
    })
  }

  for (const cevap of duzlem) {
    tur(noktaYaz(cevap) + ' noktasına dokun.', cevap,
      'İlk sayı yatay yönü, ikinci sayı dikey yönü gösterir. Negatif x sola, negatif y aşağı götürür.', 1)
  }

  for (const n of adimlar.filter((x) => x !== 0)) {
    tur('X ekseninde, orijinin ' + Math.abs(n) + ' birim ' + (n < 0 ? 'solundaki' : 'sağındaki') + ' noktayı bul.',
      [n, 0], 'X eksenindeki bir noktanın y koordinatı 0’dır.', 1)
    tur('Y ekseninde, orijinin ' + Math.abs(n) + ' birim ' + (n < 0 ? 'altındaki' : 'üstündeki') + ' noktayı bul.',
      [0, n], 'Y eksenindeki bir noktanın x koordinatı 0’dır.', 1)
  }

  const yansimalar = [
    { ad: 'x eksenine göre', aciklama: 'X aynı kalır, y’nin işareti değişir.', uygula: ([x, y]: Koordinat): Koordinat => [x, -y], zorluk: 2 },
    { ad: 'y eksenine göre', aciklama: 'Y aynı kalır, x’in işareti değişir.', uygula: ([x, y]: Koordinat): Koordinat => [-x, y], zorluk: 2 },
    { ad: 'orijine göre', aciklama: 'İki koordinat da işaret değiştirir.', uygula: ([x, y]: Koordinat): Koordinat => [-x, -y], zorluk: 2 },
    { ad: 'y = x doğrusuna göre', aciklama: 'Y = x doğrusuna göre yansımada x ve y yer değiştirir.', uygula: ([x, y]: Koordinat): Koordinat => [y, x], zorluk: 3 },
  ] as const
  for (const yansima of yansimalar) {
    const girdiler = karistir(duzlem.filter((p) => noktaId(yansima.uygula(p)) !== noktaId(p)), yansima.ad.length)
    for (const p of girdiler.slice(0, 24)) {
      tur(noktaYaz(p) + ' noktasının ' + yansima.ad + ' yansımasını işaretle.', yansima.uygula(p), yansima.aciklama, yansima.zorluk)
    }
  }

  for (const [i, [x, y]] of duzlem.entries()) {
    const ayni = (p: Koordinat) => p[0] === x || p[1] === y
    const [a, b] = karistir(duzlem.filter((p) => !ayni(p)), 57 + i)[0]
    const sag = x - a
    const yukari = y - b
    tur(noktaYaz([a, b]) + ' noktasını ' + Math.abs(sag) + ' birim ' + (sag < 0 ? 'sola' : 'sağa')
      + ' ve ' + Math.abs(yukari) + ' birim ' + (yukari < 0 ? 'aşağı' : 'yukarı') + ' taşı.',
    [x, y], 'Yatay hareket x’i, dikey hareket y’yi değiştirir. Sola ve aşağı hareketleri çıkarma olarak yaz.', 2)

    // Orta nokta ızgaranın içinde tam sayı; uç noktalar gerekirse dışında.
    const u = i % 3 + 1
    const v = (i % 2 ? -1 : 1) * (i % 4 + 1)
    const p: Koordinat = [x - u, y - v]
    const q: Koordinat = [x + u, y + v]
    tur('A' + noktaYaz(p) + ' ve B' + noktaYaz(q) + ' noktalarının tam ortasını işaretle.',
      [x, y], 'Yatay koordinatların toplamını ikiye, dikey koordinatların toplamını da ayrı olarak ikiye böl.', 3)
  }

  return turlar
}

const ortakBolen = (a: number, b: number): number => b === 0 ? a : ortakBolen(b, a % b)
const ortakKat = (a: number, b: number): number => (a / ortakBolen(a, b)) * b
const bolenler = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0)
const katAmaOrtakDegil = (taban: number, sayilar: readonly number[]) =>
  Array.from({ length: 8 }, (_, i) => taban * (i + 1)).filter((k) => !sayilar.every((n) => k % n === 0))
const veriYaz = (sayilar: readonly number[]) => sayilar.slice(0, -1).join(', ') + ' ve ' + sayilar.at(-1)

function bolenHavuzu(): BolenTuru[] {
  const turlar: BolenTuru[] = []
  const tur = (sayilar: readonly number[], kat: boolean, zorluk: Zorluk) => {
    const ebob = sayilar.reduce(ortakBolen)
    const ekok = sayilar.reduce(ortakKat)
    const tohum = turlar.length
    const dogru = kat
      ? karistir([ekok, ekok * 2, ekok * 3, ekok * 4, ekok * 5], tohum).slice(0, 3 + tohum % 2)
      : bolenler(ebob)
    const yanlislar = kat
      ? sayilar.flatMap((n) => katAmaOrtakDegil(n, sayilar))
      : sayilar.flatMap((n) => bolenler(n).filter((d) => ebob % d !== 0))

    const yanlis = karistir([...new Set(yanlislar)], 818 + tohum).slice(0, Math.max(2, 10 - dogru.length))
    const taslar = karistir([...dogru, ...yanlis], 242 + tohum)
    turlar.push({
      tur: 'sec',
      zorluk,
      soru: veriYaz(sayilar) + ' sayılarının kartlarda verilen ortak ' + (kat ? 'katlarının' : 'bölenlerinin') + ' tamamını işaretle.',
      aciklama: (kat
        ? 'EKOK = ' + ekok + '. Kartlardan bu sayının tam katı olanları seç.'
        : 'EBOB = ' + ebob + '. Kartlardan bu sayıyı tam bölenleri seç.')
        + ' Doğru taşlar: ' + [...dogru].sort((a, b) => a - b).join(', ') + '.',
      parcalar: taslar.map((n) => ({ id: String(n), ad: String(n) })),
      dogru: dogru.map(String),
    })
  }

  const ortaklar = [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30, 32, 36]
  const carpanlar = [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5]] as const
  for (const d of ortaklar) {
    for (const [a, b] of carpanlar) {
      const sayilar = [d * a, d * b]
      const zorluk: Zorluk = d <= 10 && a <= 2 ? 1 : 2
      tur(sayilar, false, zorluk)
      tur(sayilar, true, zorluk)
    }
  }

  for (const d of ortaklar.slice(0, 14)) {
    for (const katsayilar of [[2, 3, 4], [2, 3, 5], [3, 4, 6]]) {
      const sayilar = katsayilar.map((a) => d * a)
      tur(sayilar, false, 3)
      tur(sayilar, true, 3)
    }
  }
  return turlar
}

export const matematikOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'koordinat-avi',
    ad: 'Koordinat Avı',
    ders: 'matematik',
    aciklama: 'Koordinat düzleminde yansımaları, taşımaları ve orta noktaları bul.',
    konular: ['mat10-nokta'],
    turlar: koordinatHavuzu(),
  },
  {
    id: 'bolen-elegi',
    ad: 'Bölen Eleği',
    ders: 'matematik',
    aciklama: 'Bütün ortak bölenleri veya ortak katları, sayı taşlarını ayıklayarak bul.',
    konular: ['mat10-ebob-ekok', 'mat10-asal-carpan'],
    turlar: bolenHavuzu(),
  },
]
