import type { HaritaOyunu } from './tip'

type Koordinat = readonly [x: number, y: number]
const koordinatSorulari: readonly (readonly [soru: string, cevap: Koordinat, ipucu: string])[] = [
  ['A(−2, 3) noktasını işaretle.', [-2, 3], 'Başlangıçtan 2 birim sola ve 3 birim yukarı git.'],
  ['(3, 2) noktasının y eksenine göre yansımasını işaretle.', [-3, 2], 'Y eksenine göre yansımada x’in işareti değişir, y aynı kalır.'],
  ['(−2, 1) noktasının x eksenine göre yansımasını işaretle.', [-2, -1], 'X eksenine göre yansımada x aynı kalır ve y’nin işareti değişir.'],
  ['(1, −2) noktasının orijine göre simetriğini işaretle.', [-1, 2], 'Orijine göre simetride iki koordinat da işaret değiştirir.'],
  ['A(−3, −1) ve B(1, 3) noktalarının tam ortasını işaretle.', [-1, 1], 'Apsislerin ortalaması −1, ordinatların ortalaması 1’dir.'],
  ['(−1, −3) noktasını 3 birim sağa ve 2 birim yukarı taşı.', [2, -1], 'X’e 3 ve y’ye 2 ekle: −1 + 3 = 2 ve −3 + 2 = −1.'],
  ['A(−2, 4) ve B(4, −2) noktalarının tam ortasını işaretle.', [1, 1], 'Her eksende iki koordinatı ayrı ayrı topla ve ikiye böl.'],
  ['Y ekseninin üzerinde, orijinin 2 birim altındaki noktayı işaretle.', [0, -2], 'Y ekseni üzerindeki her noktanın x koordinatı 0’dır. Aşağıdaki noktaların y koordinatı negatiftir.'],
]

const bolenSorulari = [
  { a: 36, b: 84, degerler: [1, 2, 3, 4, 6, 9, 12, 18, 21, 24], kat: false },
  { a: 48, b: 80, degerler: [1, 2, 3, 4, 5, 8, 10, 12, 16, 24], kat: false },
  { a: 42, b: 70, degerler: [1, 2, 5, 6, 7, 10, 14, 21, 28, 35], kat: false },
  { a: 45, b: 75, degerler: [1, 3, 5, 9, 15, 18, 25, 30, 45, 75], kat: false },
  { a: 18, b: 30, degerler: [36, 50, 60, 90, 120, 150, 180, 240, 270, 300], kat: true },
  { a: 12, b: 18, degerler: [12, 18, 24, 36, 48, 54, 72, 94, 108, 144], kat: true },
  { a: 16, b: 24, degerler: [16, 24, 32, 48, 60, 72, 96, 144, 192, 240], kat: true },
  { a: 28, b: 42, degerler: [56, 70, 84, 126, 154, 168, 224, 252, 280, 336], kat: true },
]

const sayiYaz = (n: number) => String(n).replace('-', '−')
const noktaYaz = ([x, y]: Koordinat) => '(' + sayiYaz(x) + ', ' + sayiYaz(y) + ')'
const ortakBolen = (a: number, b: number): number => b === 0 ? a : ortakBolen(b, a % b)
// 0–100 × 0–60 görünümde, eksenler farklı SVG ölçeklerinde çizilir.
const gx = (x: number) => 50 + 11 * x
const gy = (y: number) => 30 - 7 * y
const gridYollari = [-3, -2, -1, 0, 1, 2, 3].flatMap((i) => [
  { d: 'M' + gx(i) + ' 6V54', genislik: i === 0 ? 0.55 : 0.2, cizgi: i === 0 ? '#64748b' : '#94a3b8' },
  { d: 'M12 ' + gy(i) + 'H88', genislik: i === 0 ? 0.55 : 0.2, cizgi: i === 0 ? '#64748b' : '#94a3b8' },
]).concat([
  { d: 'M85 28.5L88 30 85 31.5M48.5 9L50 6 51.5 9', genislik: 0.55, cizgi: '#64748b' },
])

function adayNoktalar([x, y]: Koordinat, i: number): Koordinat[] {
  const sabitler: Koordinat[] = [[-3, -3], [3, 3], [-3, 3], [3, -3], [0, 0], [2, 2], [-2, -2]]
  const adaylar: Koordinat[] = [[x, y], [-x, y], [x, -y], [-x, -y], [y, x], [x + 1, y], [x, y - 1]]
  const benzersiz = new Map<string, Koordinat>()
  for (const nokta of adaylar.concat(sabitler.slice(i % 4), sabitler)) {
    if (nokta.every((v) => Math.abs(v) <= 3)) benzersiz.set(noktaYaz(nokta), nokta)
  }
  return Array.from(benzersiz.values()).slice(0, 8).sort(([ax, ay], [bx, by]) => ax - bx || ay - by)
}

export const matematikOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'koordinat-avi',
    ad: 'Koordinat Avı',
    ders: 'matematik',
    aciklama: 'Koordinat düzleminde yansımaları, taşımaları ve orta noktaları bul.',
    konular: ['mat10-nokta'],
    turlar: koordinatSorulari.map(([soru, cevap, aciklama], i) => ({
      tur: 'harita',
      tekSecim: true,
      etiketleriGizle: true,
      soru,
      aciklama: aciklama + ' Doğru nokta ' + noktaYaz(cevap) + '.',
      altyazi: 'Yatay eksen x, dikey eksen y. Koyu çizgilerin kesişimi (0, 0); çizgiler arası 1 birim.',
      yollar: gridYollari,
      noktalar: adayNoktalar(cevap, i).map(([x, y]) => ({
        id: x + ':' + y,
        ad: noktaYaz([x, y]),
        x: gx(x),
        y: gy(y),
      })),
      dogru: [cevap.join(':')],
    })),
  },
  {
    id: 'bolen-elegi',
    ad: 'Bölen Eleği',
    ders: 'matematik',
    aciklama: 'Bütün ortak bölenleri veya ortak katları, sayı taşlarını ayıklayarak bul.',
    konular: ['mat10-ebob-ekok', 'mat10-asal-carpan'],
    turlar: bolenSorulari.map(({ a, b, degerler, kat }) => {
      const ebob = ortakBolen(a, b)
      const ekok = (a / ebob) * b
      const dogru = degerler.filter((n) => kat ? n % ekok === 0 : ebob % n === 0)
      return {
        tur: 'sec',
        soru: a + ' ve ' + b + ' sayılarının aşağıda verilen ortak ' + (kat ? 'katlarının' : 'bölenlerinin') + ' tamamını işaretle.',
        aciklama: (kat
          ? 'EKOK ' + ekok + ' olduğundan ortak katlar ' + ekok + '’ın katlarıdır.'
          : 'EBOB ' + ebob + ' olduğundan ortak bölenler ' + ebob + ' sayısını tam böler.')
          + ' İşaretlenecek taşlar: ' + dogru.join(', ') + '.',
        parcalar: degerler.map((n) => ({ id: String(n), ad: String(n) })),
        dogru: dogru.map(String),
      }
    }),
  },
]
