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
    tekSecim: true,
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
    tekSecim: true,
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

// Aynı bağıntının farklı yönlerini çalıştıran turlar deterministik üretilir.
const uret = <T>(adet: number, kur: (i: number) => T): T[] => Array.from({ length: adet }, (_, i) => kur(i))
const dereceli = <T extends HaritaTur>(tur: T, zorluk: 1 | 2 | 3) => ({ ...tur, zorluk })
const giris = (ad: string, dogru: number, enAz = 0) => alan(ad, dogru, Math.max(8, Math.abs(dogru) * 2 + 1), enAz, 0.25)
const sayiTuru = (soru: string, alanlar: SayiTuru['alanlar'], aciklama: string, zorluk: 1 | 2 | 3, baglam?: string) =>
  dereceli({ tur: 'sayi', soru, alanlar, aciklama, baglam } satisfies SayiTuru, zorluk)
const tr = (sayi: number) => String(sayi).replace('.', ',')

const devreOlcumleri = [
  ...uret(42, i => {
    const r = 2 + i % 7
    const akim = 1 + Math.floor(i / 7) * 0.5
    const volt = r * akim
    const veri = `Sanal devre: ${tr(volt)} V · ${r} Ω`
    switch (i % 3) {
      case 0: return sayiTuru(`${veri}. Akımölçerin değerini gir.`, [giris('Akım (A)', akim)],
        `I = V / R = ${tr(volt)} / ${r} = ${tr(akim)} A.`, 1)
      case 1: return sayiTuru(`Sanal devrede ${tr(volt)} V ve ${tr(akim)} A okundu. Direnci bul.`, [giris('Direnç (Ω)', r)],
        `R = V / I = ${tr(volt)} / ${tr(akim)} = ${r} Ω.`, 1)
      default: return sayiTuru(`${r} Ω dirençten ${tr(akim)} A geçmesi için sanal pilin gerilimini ayarla.`, [giris('Gerilim (V)', volt)],
        `V = I × R = ${tr(akim)} × ${r} = ${tr(volt)} V.`, 1)
    }
  }),
  ...uret(18, i => {
    const a = 2 + i % 6
    const b = 1 + Math.floor(i / 6)
    const akim = 1 + i % 3
    const pil = (a + b) * akim
    return sayiTuru(`${pil} V’luk sanal pile ${a} Ω ve ${b} Ω seri bağlandı. Eşdeğer direnci ve birinci direncin gerilimini gir.`,
      [giris('Eşdeğer direnç (Ω)', a + b), giris('Birinci dirençteki gerilim (V)', a * akim)],
      `Seride dirençler toplanır (${a + b} Ω), akım hepsinden aynı geçer (${akim} A). İlk dirençte ${a} × ${akim} = ${a * akim} V düşer.`, 2)
  }),
  ...uret(18, i => {
    const a = 2 + i % 6
    const b = a * (2 + Math.floor(i / 6))
    const akimB = 0.5 + (i % 3) * 0.5
    const pil = b * akimB
    const akimA = pil / a
    return sayiTuru(`${tr(pil)} V’luk sanal pile ${a} Ω ve ${b} Ω paralel bağlandı. İlk koldaki akımı ve toplam akımı bul.`,
      [giris('İlk koldaki akım (A)', akimA), giris('Pil akımı (A)', akimA + akimB)],
      `Gerilim iki kolda da ${tr(pil)} V’tur. Kol akımları ${tr(akimA)} A ve ${tr(akimB)} A; pil akımı bunların toplamıdır.`, 3)
  }),
  ...uret(12, i => {
    const ilk = 3 + i % 4
    const oran = 2 + i % 3
    const gerilim = ilk * oran * (1 + Math.floor(i / 4))
    const ilkAkim = gerilim / ilk
    const karsiAkim = gerilim / (ilk * oran)
    return sayiTuru(`${gerilim} V’luk sanal pile ${ilk} Ω direnç bağlı. Buna ${ilk * oran} Ω direnç paralel ekleniyor. Önceki pil akımını ve eklendikten sonraki pil akımını gir.`,
      [giris('Önceki akım (A)', ilkAkim), giris('Yeni pil akımı (A)', ilkAkim + karsiAkim)],
      `İlk koldaki akım ${ilkAkim} A olarak kalır. İkinci koldan ${karsiAkim} A daha çekilir; pilin akımı ${ilkAkim + karsiAkim} A olur.`, 3)
  }),
]

type HareketVerisi = { x: readonly number[]; adim: number; baslik: string; dogru: readonly number[]; aciklama: string }
function hareketGrafigi(v: HareketVerisi, zorluk: 1 | 2 | 3) {
  const enAlt = Math.min(0, ...v.x)
  const enUst = Math.max(0, ...v.x)
  const boy = 36 / (enUst - enAlt || 1)
  const duzey = (x: number) => 48 - (x - enAlt) * boy
  const noktalar = v.x.map((konum, i) => ({ id: `t${i}`, ad: `${i * v.adim} s`, x: 15 + i * (70 / (v.x.length - 1)), y: duzey(konum) }))
  return dereceli({
    tur: 'harita',
    tekSecim: v.dogru.length === 1,
    soru: v.baslik,
    baglam: `Konum–zaman grafiği. Köşeler arasında ${v.adim} saniye var.`,
    altyazi: 'Yatay eksen zaman, dikey eksen konumdur. Bir parçanın başlangıcı sol ucudur.',
    dogru: v.dogru.map(i => `t${i}`),
    aciklama: v.aciklama,
    noktalar,
    yollar: [
      ...noktalar.map(n => ince(`M${n.x} 8V52`, 'var(--border)', 0.35)),
      kalin('M15 8V52H90'),
      ince(`M15 ${duzey(0)}H90`),
      vurgu(noktalar.map((n, i) => `${i ? 'L' : 'M'}${n.x} ${n.y}`).join(' ')),
    ],
  } satisfies SekilTuru, zorluk)
}
const ardArda = (ilk: number, farklar: readonly number[]) => farklar.reduce<number[]>((yerler, dx) => [...yerler, yerler.at(-1)! + dx], [ilk])
const hareketDeneyleri = [
  ...uret(24, i => {
    const sinif = i % 4
    const merkez = Math.floor(i / 4) - 2
    const duz = i % 3
    const adim = 1 + i % 2
    const degisim = i % 2 === 0 ? 1 : -1
    if (sinif === 0) {
      const farklar = [3, -4, 2].map((d, j) => j === duz ? 0 : d * degisim)
      return hareketGrafigi({ x: ardArda(merkez, farklar), adim, dogru: [duz],
        baslik: 'Süratin sıfır olduğu parçanın başlangıcını işaretle.',
        aciklama: `Araç ${duz * adim} ve ${(duz + 1) * adim}. saniyeler arasında yerinde duruyor; grafik bu parçada yatay.` }, 1)
    }
    if (sinif === 1) {
      const farklar = [3, -4, 2].map((d, j) => j === duz ? 6 * degisim : d)
      return hareketGrafigi({ x: ardArda(merkez, farklar), adim, dogru: [duz],
        baslik: 'En büyük süratin görüldüğü parçanın başlangıcını işaretle.',
        aciklama: `Sürat eğimin büyüklüğüdür; eğim eksi olsa da en dik parça ${duz * adim}. saniyede başlar.` }, 2)
    }
    if (sinif === 2) {
      const pozitif = duz === 0 ? [1, 2] : duz === 1 ? [0, 2] : [0, 1]
      const farklar = [2, 4, 3].map((d, j) => j === duz ? -d * degisim : d * degisim)
      return hareketGrafigi({ x: ardArda(merkez, farklar), adim, dogru: pozitif,
        baslik: `Hareketin ${degisim === 1 ? 'pozitif' : 'negatif'} yönde olduğu tüm parçaların başlangıcını işaretle.`,
        aciklama: `Hareket yönünü konumun işareti değil, grafiğin eğiminin işareti belirler. Uyan bölümler ${pozitif.map(k => k * adim).join(' ve ')}. saniyede başlar.` }, 2)
    }
    const hedef = 1 + (Math.floor(i / 4) % 2)
    const farklar = [3, 2, 4].map((d, j) => j < hedef ? -d : d)
    return hareketGrafigi({ x: ardArda(merkez, farklar), adim, dogru: [hedef], baslik: 'Negatiften pozitife yön değiştirdiği köşeyi işaretle.',
      aciklama: `${hedef * adim}. saniyedeki köşeden önce eğim negatif, sonra pozitif. Grafik o köşede bir vadiden çıkıyor.` }, 2)
  }),
  ...uret(24, i => {
    const d = (i % 8) + 2
    const t = 1 + (i % 2)
    const x0 = 2 + Math.floor(i / 6)
    const farklar = i % 2 ? [-d, 0, Math.floor(d / 2)] : [d, -d, 2]
    const konumlar = ardArda(x0, farklar)
    const yol = farklar.reduce((t, s) => t + Math.abs(s), 0)
    const dx = konumlar.at(-1)! - x0
    const baglam = konumlar.map((x, j) => `${j * t} s: ${x} m`).join(' · ')
    switch (i % 3) {
      case 0: return sayiTuru('Bir aracın zamanlara göre konumu aşağıda. Toplam yolu ve işaretli yer değiştirmeyi gir.',
        [giris('Toplam yol (m)', yol), giris('Yer değiştirme (m)', dx, -14)],
        `Yol, parça uzunluklarının toplamı ${yol} m’dir. Yer değiştirme son konum eksi ilk konumdur: ${dx} m.`, 3, baglam)
      case 1: return sayiTuru(`Aracın ilk ${t} saniyedeki hızını ve süratini gir.`,
        [giris('Hız (m/s)', farklar[0]! / t, -14), giris('Sürat (m/s)', Math.abs(farklar[0]!) / t)],
        `İlk parçada hız (${farklar[0]} m) / (${t} s) = ${tr(farklar[0]! / t)} m/s. Sürat bu değerin büyüklüğüdür.`, 2, baglam)
      default: return sayiTuru('Aracın hareketinin sonunda ilk konumunun ne kadar ilerisinde ya da gerisinde olduğunu işaretli değerle ifade et.',
        [giris('Son konum − ilk konum (m)', dx, -14)], `Son konum ${konumlar.at(-1)} m, ilk konum ${x0} m. Fark ${dx} m.`, 1, baglam)
    }
  }),
]

const dalgaDeneyleri = [
  ...uret(32, i => {
    const f = 1 + i % 8
    const boy = 2 + i % 7
    const hiz = boy * f
    const kat = 2 + Math.floor(i / 8)
    switch (i % 4) {
      case 0: return sayiTuru(`Dalga ${hiz} m/s hızla yayılıyor. Kaynak ${f} Hz. Ardışık iki çukur arası kaç metre?`,
        [giris('Uzaklık (m)', boy)], `Komşu iki çukur arası bir dalga boyudur: ${hiz} / ${f} = ${boy} m.`, 1)
      case 1: return sayiTuru(`Bir dalga tepesi ${kat} s’de ${kat * hiz} m yer değiştiriyor; komşu tepeler arası ${boy} m. Hızı ve frekansı bul.`,
        [giris('Hız (m/s)', hiz), giris('Frekans (Hz)', f)], `Önce v = yol / süre = ${hiz} m/s; ardından f = v / λ = ${hiz} / ${boy} = ${f} Hz.`, 2)
      case 2: return sayiTuru(`Aynı kaynakla ikinci ortamda dalga hızı ${kat} katına çıktı. İlk ortamda ${boy} m olan dalga boyu ikinci ortamda kaç metredir?`,
        [giris('İkinci dalga boyu (m)', boy * kat)], `Frekans kaynağa bağlıdır ve aynı kalır. Hız ${kat} katına çıkınca λ = v / f de ${kat} katına çıkar: ${boy * kat} m.`, 2)
      default: return sayiTuru(`Kaynak ${kat} saniyede ${kat * f} dalga üretiyor. Yakın iki tepe arası ${boy} m. Kaynak ${f * 2} Hz’e ayarlansa, aynı ortamda yeni dalga boyu nedir?`,
        [giris('Yeni dalga boyu (m)', boy / 2)], `İlk frekans ${f} Hz’dir. Ortam aynı olduğu için yayılma hızı sabitken f iki katına çıkar; dalga boyu ${tr(boy / 2)} m olur.`, 3)
    }
  }),
  ...uret(12, i => {
    const baslangic = 3 + i * 2
    const boy = 2 + (i % 5) * 2
    const dalgaSayisi = 2 + i % 4
    const sor = i % 3
    const tepe = baslangic + boy * dalgaSayisi
    const baglam = `Bir dalga dizisindeki tepeler eşit aralıklı. Başlangıç tepesi ${baslangic}. metre işaretinde.`
    if (sor === 0) return sayiTuru(`Komşu tepeler ${boy} m arayla diziliyor. Başlangıçtan sonraki ${dalgaSayisi}. tepenin konumunu gir.`,
      [giris('Tepenin konumu (m)', tepe)], `${dalgaSayisi} aralık × ${boy} m + ${baslangic} m = ${tepe} m.`, 1, baglam)
    if (sor === 1) return sayiTuru(`Başlangıçtan sonraki ${dalgaSayisi}. tepe ${tepe}. metrede. Başlangıç tepesini izleyen ilk çukur nerede?`,
      [giris('Çukurun konumu (m)', baslangic + boy / 2)],
      `Tepeler arası ${boy} m. İlk çukur başlangıçtan yarım dalga boyu sonra, ${baslangic + boy / 2}. metrededir.`, 3, baglam)
    return sayiTuru(`Başlangıçtan sonraki ${dalgaSayisi}. tepe ${tepe}. metrede. Dalga boyunu bul.`,
      [giris('Dalga boyu (m)', boy)], `(${tepe} − ${baslangic}) / ${dalgaSayisi} = ${boy} m.`, 2, baglam)
  }),
]

const enerjiDeneyleri = [
  ...uret(24, i => {
    const m = 1 + i % 6
    const h = 3 + Math.floor(i / 6) * 3 + i % 2
    const sh = h - (1 + i % 3)
    const v = 2 + i % 4 + Math.floor(i / 4)
    const g = 10
    const pot = m * g * h
    const kin = m * v * v / 2
    switch (i % 4) {
      case 0: return sayiTuru(`${m} kg’lık araba zeminden ${h} m yüksekte. Zemini sıfır kabul edip çekim potansiyel enerjisini ayarla.`,
        [giris('Potansiyel enerji (J)', pot)], `Eₚ = mgh = ${m} × 10 × ${h} = ${pot} J.`, 1, 'g = 10 m/s².')
      case 1: return sayiTuru(`${m} kg’lık araba yatay pistte ${v} m/s süratle gidiyor. Kinetik enerjisini bul.`,
        [giris('Kinetik enerji (J)', kin)], `Eₖ = mv² / 2 = ${m} × ${v}² / 2 = ${tr(kin)} J.`, 1)
      case 2: return sayiTuru(`${m} kg’lık oyuncak araba ${h} m yüksekte durgun bırakılıyor. ${sh} m yüksekliğe geldiğinde kinetik enerjisi ve toplam mekanik enerjisi nedir?`,
        [giris('Kinetik enerji (J)', m * g * (h - sh)), giris('Mekanik enerji (J)', pot)],
        `Sürtünmesiz pistte kaybedilen ${m * g * (h - sh)} J potansiyel enerji kinetiğe dönüşür. Toplam ${pot} J değişmez.`, 3, 'Sürtünme ve dönme enerjisi ihmal ediliyor; g = 10 m/s².')
      default: return sayiTuru(`${m} kg’lık araç ${h} m yüksekte ${v} m/s hızla geçiyor. O anda toplam mekanik enerjiyi bul.`,
        [giris('Mekanik enerji (J)', pot + kin)], `${pot} J çekim potansiyel enerjisi ve ${tr(kin)} J kinetik enerji toplanır: ${tr(pot + kin)} J.`, 2, 'Yükseklik zemine göre; g = 10 m/s².')
    }
  }),
  ...uret(24, i => {
    const b = 2 + i % 6
    const a = 1 + Math.floor(i / 6)
    const zemin = i % 4
    const ters = Math.floor(i / 2) % 2
    const ogeler: readonly Arac[] = [[1, b + a, 2 + zemin + a], [2, zemin, b + 1], [3, a, 2]]
    const olcut = i % 3
    const etiket = ['kinetik', 'çekim potansiyel', 'mekanik'][olcut]!
    const aracEnerjisi = ([m, h, v]: Arac) => (olcut !== 0 ? m * 10 * h : 0) + (olcut !== 1 ? m * v * v / 2 : 0)
    // Eşitlik bir sıralama görevinde ikinci doğru cevap doğurur; bunları soru yapma.
    if (new Set(ogeler.map(aracEnerjisi)).size !== ogeler.length) return null
    const sira = ogeler.map((arac, j) => {
      const [m, h, v] = arac
      const ad = ['A', 'B', 'C'][j]!
      const veri = olcut === 0 ? `${m} kg, ${v} m/s` : olcut === 1 ? `${m} kg, ${h} m yüksekte` : `${m} kg, ${h} m yüksekte, ${v} m/s`
      return { id: ad, ad: `${ad} · ${veri}`, enerji: aracEnerjisi(arac) }
    })
    return dereceli({
      tur: 'sirala',
      soru: `Arabaları ${etiket} enerjisine göre ${ters ? 'en büyükten en küçüğe' : 'en küçükten en büyüğe'} sırala.`,
      baglam: 'g = 10 m/s²; yükseklikler zemine göre.',
      aciklama: sira.map(a => `${a.id} = ${tr(a.enerji)} J`).join(' · '),
      parcalar: sira.map(({ id, ad }) => ({ id, ad })),
      dogru: [...sira].sort((a, b) => (ters ? -1 : 1) * (a.enerji - b.enerji)).map(a => a.id),
    } satisfies EnerjiTuru, olcut === 2 ? 3 : 2)
  }).filter(t => t !== null),
]

const aynaDeneyleri = [
  ...uret(24, i => {
    const aynaX = 39 + (i % 3) * 10
    const uzaklik = 13 + (i % 4) * 4
    const y = 16 + (i % 5) * 7
    const yon = i % 2 ? 1 : -1
    const x = aynaX + yon * uzaklik
    const goruntuX = aynaX - yon * uzaklik
    const yanY = y + (y >= 30 ? -12 : 12)
    const yakinX = goruntuX + yon * 10
    const hedefler = [[goruntuX, y], [yakinX, y], [goruntuX, yanY], [yakinX, yanY]] as const
    const noktalar = uret(4, j => {
      const sira = (i + j) % 4
      const [x, y] = hedefler[sira]!
      return { id: `g${sira}`, ad: String.fromCharCode(65 + j), x, y }
    })
    return dereceli({
      tur: 'harita', tekSecim: true, noktalar, dogru: ['g0'],
      soru: 'Üçgenin sanal görüntüsünü işaretle.',
      baglam: 'Dikey çizgi düzlem aynayı gösteriyor. Üçgen cismin konumu.',
      altyazi: 'Ayna ortada olmak zorunda değil. Uzaklığı çizginin iki yanından karşılaştır.',
      aciklama: 'Görüntü ayna çizgisinin öbür yanında, cisimle aynı yükseklikte ve aynaya aynı uzaklıktadır.',
      yollar: [vurgu(`M${aynaX} 6V54`), kalin(`M${x} ${y - 3}l3 6h-6z`),
        ...[5, 10, 15, 20, 25, 30].flatMap(d => [-1, 1].map(i => ince(`M${aynaX + i * d} 7V53`, 'var(--border)', 0.22)))],
    } satisfies SekilTuru, 1)
  }),
  ...uret(16, i => {
    const hedefY = 25 + (i % 4) * 3
    const yon = i % 2 ? -1 : 1
    const normalUzakligi = 4 + Math.floor(i / 4) * 2
    const kaynakX = i % 4 < 2 ? 20 : 80
    const kaynakY = hedefY - yon * normalUzakligi
    const yanitlar = [-normalUzakligi, normalUzakligi, normalUzakligi + 9, -normalUzakligi - 9]
    return dereceli({
      tur: 'harita', tekSecim: true,
      soru: 'Gelen ışın aynaya değdi. Yansıyan ışının geçtiği noktayı işaretle.',
      baglam: 'Kalın eğik çizgi gelen ışın, ince yatay çizgi ayna normalidir. Işın normalin öbür tarafında, normale aynı açıyla yansır.',
      aciklama: 'Yansıyan ışın aynanın arkasına geçmez. Gelme ve yansıma açıları normalden ölçülür; eşit yatay uzaklıkta dikey farkları eşit ve ters işaretlidir.',
      noktalar: yanitlar.map((d, j) => ({ id: `i${d}`, ad: String.fromCharCode(65 + j), x: kaynakX,
        y: hedefY + d, seciliYol: `M50 ${hedefY}L${kaynakX} ${hedefY + d}` })),
      dogru: [`i${yon * normalUzakligi}`],
      yollar: [ince(`M11 ${hedefY}H89`), vurgu('M50 6V54'), kalin(`M${kaynakX} ${kaynakY}L50 ${hedefY}`)],
    } satisfies SekilTuru, 3)
  }),
  ...uret(12, i => {
    const ilk = 8 + i % 6 * 3
    const fark = 2 + Math.floor(i / 3)
    const yaklasti = i % 2 === 0
    const yeni = ilk + (yaklasti ? -fark : fark)
    return sayiTuru(`Cisim ile düzlem ayna arasında ${ilk} cm var. Cisim aynaya ${fark} cm ${yaklasti ? 'yaklaşıyor' : 'uzaklaşıyor'}. Son durumda cisim ile görüntüsü arasındaki uzaklığı hesapla.`,
      [giris('Cisim–görüntü aralığı (cm)', yeni * 2)],
      `Son durumda aynaya uzaklık ${yeni} cm. Görüntü de aynanın arkasında ${yeni} cm uzakta: aralık ${yeni * 2} cm olur.`, 2)
  }),
  ...uret(12, i => {
    const eski = 10 + (i % 6) * 3
    const kayma = 1 + (i % 5)
    const yana = i % 2 ? 'doğru' : 'uzağa'
    const yeni = eski + (yana === 'doğru' ? -kayma : kayma)
    return sayiTuru(`Ayna başlangıçta duran cisimden ${eski} cm uzakta. Ayna ${kayma} cm ${yana === 'doğru' ? 'cisme doğru' : 'cisimden uzağa'} kayıyor. Yeni cisim–görüntü aralığı ve görüntünün aldığı yol nedir?`,
      [giris('Cisim–görüntü aralığı (cm)', 2 * yeni), giris('Görüntünün aldığı yol (cm)', 2 * kayma)],
      `Ayna cisme ${yeni} cm uzakta, görüntü de aynanın diğer yanında ${yeni} cm uzakta: toplam ${2 * yeni} cm. Cisim sabitken ayna ${kayma} cm kayarsa görüntü ${2 * kayma} cm kayar.`, 3)
  }),
]

export const fizikOyunlari: readonly HaritaOyunu[] = [
  {
    id: 'harita-devreyi-tamamla', ad: 'Devreyi Tamamla',
    aciklama: 'Sanal devrede kopuk telleri bağla; gerilim, akım ve direnç değerlerini ayarla.',
    ders: 'fizik', konular: ['fzk10-devre', 'fzk10-akim', 'fzk10-ohm', 'fzk10-direnc-baglama'],
    turlar: [...telTurlari, ...ohmTurlari, ...devreOlcumleri],
  },
  {
    id: 'harita-hareket-izci', ad: 'Hareket İzcisi',
    aciklama: 'Konum grafiğinden duruşu, en süratli bölümü ve yön değişimini işaretle.',
    ders: 'fizik', konular: ['fzk9-hareket', 'fzk10-sabit-hiz'], turlar: [...grafikTurlari, ...hareketDeneyleri],
  },
  {
    id: 'harita-dalga-istasyonu', ad: 'Dalga İstasyonu',
    aciklama: 'Dalga hızını, tepe aralığını ve periyodu ayarlayarak dalgayı tarif et.',
    ders: 'fizik', konular: ['fzk10-periyodik', 'fzk10-dalga-kavram', 'fzk10-yayilma-surati'], turlar: [...dalgaTurlari, ...dalgaDeneyleri],
  },
  {
    id: 'harita-enerji-pisti', ad: 'Enerji Pisti',
    aciklama: 'Kütle, hız ve yükseklik kartlarını kullanıp araçları enerjilerine göre diz.',
    ders: 'fizik', konular: ['fzk10-enerji-bicim', 'fzk10-mekanik'], turlar: [...enerjiTurlari, ...enerjiDeneyleri],
  },
  {
    id: 'harita-ayna-hatti', ad: 'Ayna Hattı',
    aciklama: 'Işığın bıraktığı görüntüyü aynanın arkasındaki doğru noktada yakala.',
    ders: 'fizik', konular: ['fzk11-duzlem-ayna'], turlar: [...aynaTurlari, ...aynaDeneyleri],
  },
]
