import type { HaritaOyunu, HaritaTur } from './tip'

type SekilTuru = Extract<HaritaTur, { tur: 'harita' }>
type SayiTuru = Extract<HaritaTur, { tur: 'sayi' }>
type Yol = NonNullable<SekilTuru['yollar']>[number]

const ince = (d: string, cizgi = 'var(--muted-foreground)', genislik = 0.55): Yol => ({ d, cizgi, genislik })
const kalin = (d: string): Yol => ince(d, 'var(--foreground)', 0.95)
const vurgu = (d: string): Yol => ince(d, 'var(--konu-fizik-koyu)', 1.15)
const alan = (ad: string, dogru: number, max: number, min = 0, adim = 1): SayiTuru['alanlar'][number] =>
  ({ ad, min, max, adim, baslangic: min, dogru })

// A–D, seri devrenin dış bağlantıları; E ve F, iki düğüm arasında
// öğrencinin denememesi gereken ek yollar. Çizim tamamen sanaldır.
const kablolar = [
  { id: 'a', ad: 'A', x: 28, y: 12, seciliYol: 'M20 12H36', uc: 'M20 12h2m12 0h2' },
  { id: 'b', ad: 'B', x: 72, y: 12, seciliYol: 'M64 12H80', uc: 'M64 12h2m12 0h2' },
  { id: 'c', ad: 'C', x: 28, y: 48, seciliYol: 'M20 48H36', uc: 'M20 48h2m12 0h2' },
  { id: 'd', ad: 'D', x: 72, y: 48, seciliYol: 'M64 48H80', uc: 'M64 48h2m12 0h2' },
]
const kopruler = [
  { id: 'e', ad: 'E', x: 39, y: 30, seciliYol: 'M39 12V48' },
  { id: 'f', ad: 'F', x: 61, y: 30, seciliYol: 'M61 12V48' },
]
const devreSekli = [
  kalin('M20 12H12V26M12 34V48H20 M80 12H88V21M88 39V48H80 M36 12H45 M55 12H64 M36 48H64'),
  // Pil levhaları ve kutup işaretleri.
  vurgu('M7 26H17M9 34H15 M5 19h4m-2-2v4 M5 40h4'),
  // Ampul ve direnç.
  kalin('M55 12A5 5 0 1 1 45 12A5 5 0 1 1 55 12Z M47 9l6 6m0-6-6 6 M85 21h6v18h-6Z'),
  // Noktalar potansiyel köprü konumunu gösterir, bu dikey yollar bağlı değildir.
  ince('M39 12v3m0 3v2m0 20v2m0 3v3M61 12v3m0 3v2m0 20v2m0 3v3'),
]
const telTurlari: SekilTuru[] = [
  ['a', 'b'], ['c', 'd'], ['a', 'c'], ['b', 'd'], ['a', 'd'], ['b', 'c'],
].map((dogru) => {
  const harfler = dogru.map(id => id.toUpperCase()).join(' ve ')
  return {
    tur: 'harita',
    soru: 'Ampul, direnç ve pil tek bir kapalı çevrimde kalacak. Yalnızca kopuk iletkenleri bağla.',
    baglam: 'Sanal devrede solda pil, üstte ampul, sağda direnç var. Noktalara dokunarak tel ekleyebilir veya kaldırabilirsin.',
    altyazi: 'E ve F hattı mevcut bir tel değil, olası ek bağlantıdır.',
    aciklama: `${harfler} devrenin açık uçlarını birleştirir. Akımın ampul ve dirençten sırayla geçmesi gerekir; içeriye ek bir köprü çizme.`,
    noktalar: [...kablolar.filter(k => dogru.includes(k.id)).map(({ uc: _uc, ...k }) => k), ...kopruler],
    dogru,
    yollar: [...devreSekli, ...kablolar.map(k => dogru.includes(k.id) ? ince(k.uc) : kalin(k.seciliYol))],
  }
})
const ohmTurlari: SayiTuru[] = [
  { tur: 'sayi', soru: '6 V’luk sanal pil ve 3 Ω direnç için akım göstergesini ayarla.', alanlar: [alan('Akım (A)', 2, 6)], aciklama: 'I = V / R = 6 / 3 = 2 A.' },
  { tur: 'sayi', soru: '4 V’luk sanal pilde hedef akım 2 A. Takılacak direnci ayarla.', alanlar: [alan('Direnç (Ω)', 2, 12, 1)], aciklama: 'R = V / I = 4 / 2 = 2 Ω.' },
  { tur: 'sayi', soru: '4 Ω dirençten 2 A geçmesi için sanal güç kaynağını ayarla.', alanlar: [alan('Gerilim (V)', 8, 12)], aciklama: 'V = I × R = 2 × 4 = 8 V.' },
  { tur: 'sayi', soru: 'Sanal devrede 12 V sabit kalsın ama akım 3 A değerinden 1 A değerine insin. Son direnci ayarla.', alanlar: [alan('Son direnç (Ω)', 12, 18, 1)], aciklama: 'Gerekli direnç 12 / 1 = 12 Ω. Akım üçte bire indiği için direnç üç katına çıkar.' },
  { tur: 'sayi', soru: '6 V’luk sanal pilde 2 Ω ve 4 Ω seri bağlandı. Eşdeğer direnci ve pil akımını ayarla.', alanlar: [alan('Eşdeğer direnç (Ω)', 6, 12, 1), alan('Pil akımı (A)', 1, 6)], aciklama: 'Seri dirençler toplanır: 2 + 4 = 6 Ω. Akım 6 / 6 = 1 A.' },
  { tur: 'sayi', soru: '6 V’luk sanal pilde iki adet 6 Ω direnç paralel bağlı. Her koldaki akımı ve pil akımını ayarla.', alanlar: [alan('Bir kolun akımı (A)', 1, 6), alan('Pil akımı (A)', 2, 6)], aciklama: 'Her kol pilin 6 V gerilimini görür: 6 / 6 = 1 A. Pil akımı iki kolun toplamı olan 2 A’dır.' },
]

type GrafikVerisi = { konumlar: readonly [number, number, number, number]; dogru: number; soru: string; aciklama: string }
const grafikVerileri: readonly GrafikVerisi[] = [
  { konumlar: [0, 2, 2, 5], dogru: 1, soru: 'Aracın durduğu zaman aralığının başlangıcını işaretle.', aciklama: '1 ve 2. saniyeler arasında konum değişmez. Yatay parçanın başlangıcı 1. saniyedir.' },
  { konumlar: [4, 1, 2, 4], dogru: 0, soru: 'Aracın negatif yönde ilerlediği tek parçanın başlangıcını işaretle.', aciklama: 'İlk parçada konum 4 m’den 1 m’ye düşer. Eğimin negatif olduğu bu parça 0. saniyede başlar.' },
  { konumlar: [1, 2, 5, 7], dogru: 1, soru: 'Aracın süratinin en büyük olduğu parçanın başlangıcını işaretle.', aciklama: 'Her parça 1 s sürer. En büyük konum değişimi 1–2. saniye aralığındaki 3 m’dir.' },
  { konumlar: [6, 5, 2, 2], dogru: 2, soru: 'Araç hareket ettikten sonra hangi anda durdu? Grafiğe dokun.', aciklama: '2–3. saniye aralığında konum 2 m’de sabittir; yatay parça 2. saniyede başlar.' },
  { konumlar: [1, 3, 6, 4], dogru: 2, soru: 'Aracın pozitif yönden negatif yöne döndüğü köşeyi işaretle.', aciklama: 'Eğim 2. saniyeye kadar pozitif, hemen sonrasında negatiftir. Dönüş grafiğin tepesindedir.' },
  { konumlar: [6, 4, 1, 2], dogru: 2, soru: 'Aracın negatif yönden pozitif yöne döndüğü köşeyi işaretle.', aciklama: 'Eğim 2. saniyeye kadar negatif, hemen sonrasında pozitiftir. Dönüş grafiğin en alçak noktasındadır.' },
]
const grafikTurlari: SekilTuru[] = grafikVerileri.map(v => {
  const noktalar = v.konumlar.map((konum, zaman) => ({ id: `t${zaman}`, ad: `${zaman} sn`, x: 16 + 23 * zaman, y: 50 - 5.3 * konum }))
  return {
    tur: 'harita',
    soru: v.soru,
    baglam: 'Yatay eksen zaman (s), dikey eksen konum (m). Her parça 1 saniye sürüyor.',
    altyazi: 'Her yatay ızgara aralığı 1 metre. Bu grafik yolun şekli değil, konumun zamanla değişimidir.',
    aciklama: v.aciklama,
    noktalar,
    dogru: [`t${v.dogru}`],
    yollar: [
      ...Array.from({ length: 8 }, (_, i) => ince(`M16 ${50 - 5.3 * i}H85`, 'var(--border)', 0.35)),
      ...noktalar.map(n => ince(`M${n.x} 12V50`, 'var(--border)', 0.35)),
      kalin('M16 11V50H91'),
      vurgu(noktalar.map((n, i) => `${i ? 'L' : 'M'}${n.x} ${n.y}`).join(' ')),
    ],
  }
})

type DalgaVerisi = readonly [soru: string, ad: string, dogru: number, max: number, aciklama: string]
const dalgaVerileri: readonly DalgaVerisi[] = [
  ['Su dalgası 2 Hz ile 6 m/s hızla yayılıyor. İki komşu tepe arasını ayarla.', 'Dalga boyu (m)', 3, 8, 'λ = v / f = 6 / 2 = 3 m. Komşu iki tepe arasındaki uzaklık bir dalga boyudur.'],
  ['Sanal kaynak 1 saniyede 4 salınım üretiyor. Dalga boyu 2 m. Dalga hızını ayarla.', 'Dalga hızı (m/s)', 8, 14, 'Frekans 4 Hz olduğundan v = λ × f = 2 × 4 = 8 m/s.'],
  ['Kaynak 12 saniyede 6 tam salınım yapıyor. Bir tam salınımın süresini göster.', 'Periyot (s)', 2, 8, 'Bir salınımın süresi 12 / 6 = 2 s. Periyot, frekansın tersidir.'],
  ['Bir dalganın ardışık tepeleri 0 ve 4 metre işaretlerinde. Aynı dalgada üçüncü tepeyi yerleştir.', 'Üçüncü tepenin konumu (m)', 8, 14, 'Komşu tepeler 4 m aralıklıdır. Sıradaki tepe 4 + 4 = 8 m’dedir.'],
  ['Su dalgasının hızı bir bölgede 12 m/s, diğerinde 6 m/s. Kaynak 3 Hz’de kalıyor. İkinci bölge için dalga boyunu ayarla.', 'İkinci bölgenin dalga boyu (m)', 2, 8, 'Ortam geçişinde frekans değişmez. İkinci bölgede λ = 6 / 3 = 2 m olur.'],
  ['Kaynak birinci ölçümde 2 Hz, ikinci ölçümde 4 Hz. Ortam aynı, hız 8 m/s. İkinci ölçümde dalga boyunu ayarla.', 'İkinci ölçümde dalga boyu (m)', 2, 8, 'Yayılma hızı değişmedi; frekans iki katına çıkınca dalga boyu yarıya iner: 8 / 4 = 2 m.'],
]
const dalgaTurlari: SayiTuru[] = dalgaVerileri.map(([soru, ad, dogru, max, aciklama]) => ({
  tur: 'sayi', soru, alanlar: [alan(ad, dogru, max)], aciklama,
}))

type EnerjiTuru = Extract<HaritaTur, { tur: 'sirala' }>
type Arac = readonly [m: number, h: number, v: number]
const araclar: readonly (readonly [Arac, Arac, Arac])[] = [
  [[2, 1, 4], [1, 3, 2], [1, 0, 6]],
  [[1, 0, 2], [1, 0, 6], [1, 0, 4]],
  [[3, 4, 0], [1, 2, 0], [2, 3, 0]],
  [[2, 1, 0], [1, 2, 4], [1, 0, 4]],
  [[2, 0, 2], [1, 1, 2], [2, 2, 0]],
  [[2, 1, 6], [2, 2, 0], [3, 0, 4]],
]
const enerjiTurlari: EnerjiTuru[] = araclar.map((grup, i) => {
  const olcut = (i === 1 ? 'kinetik' : i === 2 ? 'potansiyel' : 'mekanik') as 'kinetik' | 'potansiyel' | 'mekanik'
  const satirlar = grup.map(([m, h, v], j) => {
    const harf = ['A', 'B', 'C'][j]
    const ad = olcut === 'kinetik' ? `${harf}: ${m} kg · ${v} m/s`
      : olcut === 'potansiyel' ? `${harf}: ${m} kg · ${h} m` : `${harf}: ${m} kg · ${h} m · ${v} m/s`
    return {
      id: harf, ad, enerji: (olcut !== 'kinetik' ? m * 10 * h : 0) + (olcut !== 'potansiyel' ? m * v * v / 2 : 0),
    }
  })
  const baglam = olcut === 'kinetik' ? 'Kütle ve sürat verildi. Kinetik enerji için E = m·v² / 2.'
    : olcut === 'potansiyel' ? 'Kütle ve yükseklik verildi. g = 10 m/s², E = m·g·h.'
      : 'Sırasıyla kütle, yükseklik ve sürat verildi. g = 10 m/s². Mekanik enerji, potansiyel ve kinetik enerjinin toplamıdır.'
  return {
    tur: 'sirala',
    soru: `Arabaları ${olcut} enerjisi en düşük olandan en yükseğe doğru diz.`,
    baglam,
    aciklama: satirlar.map(s => `${s.id}: ${s.enerji} J`).join(' · '),
    parcalar: satirlar.map(({ id, ad }) => ({ id, ad })),
    dogru: [...satirlar].sort((a, b) => a.enerji - b.enerji).map(s => s.id),
  }
})

type AynaVerisi = readonly [x: number, y: number, kaynakSol: boolean]
const aynalar: readonly AynaVerisi[] = [[20, 20, true], [28, 40, false], [37, 16, true], [23, 31, false], [30, 44, true], [18, 25, false]]
const aynaTurlari: SekilTuru[] = aynalar.map(([x, y, kaynakSol], i) => {
  const gercekX = kaynakSol ? x : 100 - x
  const yansimaX = 100 - gercekX
  const yakinX = yansimaX + (kaynakSol ? -10 : 10)
  const yanlisY = y <= 30 ? y + 14 : y - 14
  const olasi: readonly (readonly [number, number])[] = [[yansimaX, y], [yakinX, y], [yansimaX, yanlisY], [yakinX, yanlisY]]
  return {
    tur: 'harita',
    soru: 'Düzlem aynadaki sanal görüntünün yerini işaretle.',
    baglam: 'Dikey çizgi düzlem aynayı, üçgen ise aynanın önündeki cismi temsil ediyor. Çizime üstten bakıyorsun.',
    altyazi: 'Izgaranın eşit aralıklarını kullan; cisim ile görüntü aynaya dik aynı hat üzerinde olmalıdır.',
    aciklama: 'Düzlem aynada görüntü, cismin ayna düzlemine göre tam simetriğidir. Aynaya uzaklık ve çizimdeki yatay hizası korunur.',
    dogru: ['yer'],
    noktalar: Array.from({ length: 4 }, (_, k) => {
      const sira = (k + i) % 4
      const [px, py] = olasi[sira]!
      return { id: sira === 0 ? 'yer' : `yan${sira}`, ad: String.fromCharCode(65 + k), x: px, y: py }
    }),
    yollar: [
      ...Array.from({ length: 10 }, (_, k) => ince(`M${5 + 10 * k} 8V53`, 'var(--border)', 0.3)),
      ...Array.from({ length: 5 }, (_, k) => ince(`M5 ${10 + 10 * k}H95`, 'var(--border)', 0.3)),
      vurgu('M50 7V54'),
      kalin(`M${gercekX} ${y - 3}l3 6h-6z`),
    ],
  }
})

export const fizikOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'harita-devreyi-tamamla', ad: 'Devreyi Tamamla',
    aciklama: 'Sanal devrede kopuk telleri bağla; gerilim, akım ve direnç değerlerini ayarla.',
    ders: 'fizik', konular: ['fzk10-devre', 'fzk10-akim', 'fzk10-ohm', 'fzk10-direnc-baglama'],
    turlar: [...telTurlari, ...ohmTurlari],
  },
  {
    id: 'harita-hareket-izci', ad: 'Hareket İzcisi',
    aciklama: 'Konum grafiğinden duruşu, en süratli bölümü ve yön değişimini işaretle.',
    ders: 'fizik', konular: ['fzk9-hareket', 'fzk10-sabit-hiz'], turlar: grafikTurlari,
  },
  {
    id: 'harita-dalga-istasyonu', ad: 'Dalga İstasyonu',
    aciklama: 'Dalga hızını, tepe aralığını ve periyodu ayarlayarak dalgayı tarif et.',
    ders: 'fizik', konular: ['fzk10-periyodik', 'fzk10-dalga-kavram', 'fzk10-yayilma-surati'], turlar: dalgaTurlari,
  },
  {
    id: 'harita-enerji-pisti', ad: 'Enerji Pisti',
    aciklama: 'Kütle, hız ve yükseklik kartlarını kullanıp araçları enerjilerine göre diz.',
    ders: 'fizik', konular: ['fzk10-enerji-bicim', 'fzk10-mekanik'], turlar: enerjiTurlari,
  },
  {
    id: 'harita-ayna-hatti', ad: 'Ayna Hattı',
    aciklama: 'Işığın bıraktığı görüntüyü aynanın arkasındaki doğru noktada yakala.',
    ders: 'fizik', konular: ['fzk11-duzlem-ayna'], turlar: aynaTurlari,
  },
]
