import type { HaritaOyunu } from './tip'

/** 10. sınıf fonksiyonlar ve 9. sınıf köklü sayılar için aralık turları. */
const kokSorulari = [
  [7, 2], [13, 3], [24, 4], [37, 6],
  [55, 7], [72, 8], [98, 9], [145, 12],
] as const

// [tepe x, tepe y, a, ikinci noktanın x'i]
const parabolSorulari = [
  [2, -1, 2, 4],
  [-2, 3, -1, -1],
  [3, 1, 1, 0],
  [-1, -3, 3, 1],
  [0, 4, -2, 2],
  [1, -2, 1, -1],
  [-3, 2, 1, -1],
  [0, -2, -3, -2],
] as const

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

type OlasilikVerisi = {
  soru: string
  toplam: number
  olaylar: readonly (readonly [olay: string, sayi: number])[]
}
const olasilikSorulari: readonly OlasilikVerisi[] = [
  {
    soru: 'Adil bir zarın çift geldiği biliniyor. Olayları bu bilgiye göre olasılıklarıyla eşleştir.',
    toplam: 3,
    olaylar: [['Tek gelmesi', 0], ['4 gelmesi', 1], ['2’den büyük gelmesi', 2], ['6’dan büyük olmaması', 3]],
  },
  {
    soru: 'Adil bir zar 2’den büyük geldi. Her olayın yeni olasılığını yerleştir.',
    toplam: 4,
    olaylar: [['Asal gelmesi', 2], ['6 gelmesi', 1], ['En çok 5 gelmesi', 3], ['3’ten küçük gelmesi', 0]],
  },
  {
    soru: 'Adil bir para iki kez atılıyor. En az bir atışın tura olduğu biliniyor. Olayları eşleştir.',
    toplam: 3,
    olaylar: [['İlk atışın tura gelmesi', 2], ['İki kez tura gelmesi', 1], ['İki kez yazı gelmesi', 0], ['En fazla bir yazı gelmesi', 3]],
  },
  {
    soru: 'Dört kart eş olasılıkla seçiliyor: 2, 3, 6, 9. Seçilen kart 3’ten küçük değil. Olayları eşleştir.',
    toplam: 3,
    olaylar: [['9 yazması', 1], ['Tek sayı yazması', 2], ['7 yazması', 0], ['3’ün katı olması', 3]],
  },
  {
    soru: 'Kutuda eş olasılıkla seçilen 4 mavi üçgen, 2 mavi kare, 2 kırmızı kare var. Seçilen parça mavi. Olayları eşleştir.',
    toplam: 6,
    olaylar: [['Kare olması', 2], ['Üçgen olması', 4], ['Kırmızı olması', 0], ['Daire olmaması', 6]],
  },
  {
    soru: 'Bir grupta 3 gitar, 2 bateri ve 1 keman öğrencisi var; herkes tek enstrüman çalıyor. Rastgele öğrenci seçildi ve keman çalmadığı öğrenildi. Olayları eşleştir.',
    toplam: 5,
    olaylar: [['Bateri çalması', 2], ['Gitar çalması', 3], ['Keman çalması', 0], ['Gitar veya bateri çalması', 5]],
  },
  {
    soru: 'Zar 1 ile 6 arasındaki değerleri eş olasılıkla verir. Gelen değerin tek olduğu biliniyor. Olayları eşleştir.',
    toplam: 3,
    olaylar: [['5’ten büyük gelmesi', 0], ['4’ten küçük gelmesi', 2], ['1 gelmesi', 1], ['Çift sayı olmaması', 3]],
  },
  {
    soru: 'Üç kırmızı, iki yeşil ve bir mor top arasından eş olasılıkla bir top çekildi. Topun yeşil olmadığı biliniyor. Olayları eşleştir.',
    toplam: 4,
    olaylar: [['Mor olması', 1], ['Kırmızı olması', 3], ['Yeşil olması', 0], ['Kırmızı veya mor olması', 4]],
  },
]

const sayiYaz = (n: number) => String(n).replace('-', '−')
const noktaYaz = ([x, y]: Koordinat) => '(' + sayiYaz(x) + ', ' + sayiYaz(y) + ')'
const ortakBolen = (a: number, b: number): number => b === 0 ? a : ortakBolen(b, a % b)
const kesirYaz = (pay: number, payda: number) => {
  const d = ortakBolen(pay, payda)
  return payda / d === 1 ? String(pay / d) : (pay / d) + '/' + (payda / d)
}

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
    id: 'kok-araligi',
    ad: 'Kök Aralığı',
    ders: 'matematik',
    aciklama: 'İki ucu sayı doğrusunda yerleştir, karekökü ardışık tam sayılar arasında yakala.',
    konular: ['mat9-uslu-koklu', 'mat10-karekok'],
    turlar: kokSorulari.map(([n, alt], i) => ({
      tur: 'sayi',
      gorsel: 'dogru',
      soru: '√' + n + ' değerini içine alan en dar aralığın ardışık iki tam sayı ucunu yerleştir.',
      baglam: 'Uçların tam sayı olması gerekiyor. Kareleri karşılaştırmayı dene.',
      aciklama: alt ** 2 + ' < ' + n + ' < ' + (alt + 1) ** 2 + '. Kareköklere geçince ' + alt + ' < √' + n + ' < ' + (alt + 1) + ' elde edilir.',
      alanlar: (() => {
        // Ufak hareketlerle bulunabilecek, her turda hizası değişen bir sayı doğrusu.
        const min = Math.max(0, alt - 2 - i % 2)
        const max = min + 6
        return [
          { ad: 'Sol uç', min, max, baslangic: min, dogru: alt },
          { ad: 'Sağ uç', min, max, baslangic: max, dogru: alt + 1 },
        ]
      })(),
    })),
  },
  {
    id: 'parabol-atolyesi',
    ad: 'Parabol Atölyesi',
    ders: 'matematik',
    aciklama: 'Tepe noktasını ve eğrinin şeklini değiştir; verilen iki noktaya uyan parabolü kur.',
    konular: ['mat10-karesel'],
    turlar: parabolSorulari.map(([h, k, a, x]) => {
      const y = a * (x - h) ** 2 + k
      return {
        tur: 'sayi',
        gorsel: 'parabol',
        soru: 'Tepe noktası ' + noktaYaz([h, k]) + ' olan ve ' + noktaYaz([x, y]) + ' noktasından geçen parabolü kur.',
        baglam: 'f(x) = a·(x − h)² + k. Önce tepe noktasını, sonra a katsayısını ayarla.',
        aciklama: 'Tepe (h, k) = ' + noktaYaz([h, k]) + '. İkinci noktayı yerine koyunca a = (y − k) / (x − h)² = ' + sayiYaz(a) + ' bulunur.',
        alanlar: [
          { ad: 'a · Açılma katsayısı', min: -4, max: 4, baslangic: 1, dogru: a },
          { ad: 'h · Yatay konum', min: -4, max: 4, baslangic: 0, dogru: h },
          { ad: 'k · Dikey konum', min: -4, max: 4, baslangic: 0, dogru: k },
        ],
      }
    }),
  },
  {
    id: 'koordinat-avi',
    ad: 'Koordinat Avı',
    ders: 'matematik',
    aciklama: 'Koordinat düzleminde yansımaları, taşımaları ve orta noktaları bul.',
    konular: ['mat10-nokta'],
    turlar: koordinatSorulari.map(([soru, cevap, aciklama], i) => ({
      tur: 'harita',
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
  {
    id: 'olasilik-esleyici',
    ad: 'Olasılık Eşleyici',
    ders: 'matematik',
    aciklama: 'Verilen bilgiyle olası sonuçları daralt ve olayları doğru olasılıklarla eşleştir.',
    konular: ['mat10-kosullu'],
    turlar: olasilikSorulari.map(({ soru, toplam, olaylar }) => ({
      tur: 'esle',
      soru,
      aciklama: 'Koşula uyan ' + toplam + ' eş olasılıklı sonuç kalır. '
        + olaylar.map(([ad, sayi]) => ad + ': ' + sayi + '/' + toplam + ' = ' + kesirYaz(sayi, toplam)).join(' · '),
      parcalar: olaylar.map(([ad], i) => ({ id: String(i), ad })),
      hedefler: olaylar.map(([, sayi]) => sayi).sort((a, b) => a - b)
        .map((sayi) => ({ id: String(sayi), ad: kesirYaz(sayi, toplam) })),
      dogru: Object.fromEntries(olaylar.map(([, sayi], i) => [String(i), String(sayi)])),
    })),
  },
]
