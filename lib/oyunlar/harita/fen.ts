import type { HaritaOyunu, HaritaParca, HaritaTur } from './tip'

const parcalar = (adlar: readonly string[], onek = 'p'): HaritaParca[] =>
  adlar.map((ad, i) => ({ id: onek + i, ad }))

function sec(soru: string, adlar: readonly string[], dogru: readonly number[], aciklama: string): HaritaTur {
  return { tur: 'sec', soru, parcalar: parcalar(adlar), dogru: dogru.map(i => 'p' + i), aciklama }
}

function esle(
  soru: string, gruplar: readonly string[], kartlar: readonly (readonly [string, number])[], aciklama: string,
): HaritaTur {
  return {
    tur: 'esle', soru, aciklama,
    parcalar: parcalar(kartlar.map(([ad]) => ad)),
    hedefler: parcalar(gruplar, 'h'),
    dogru: Object.fromEntries(kartlar.map(([, hedef], i) => ['p' + i, 'h' + hedef])),
  }
}

function sayi(
  soru: string, degerler: readonly (readonly [string, number, number, number, number?])[],
  aciklama: string, baglam?: string,
): HaritaTur {
  return {
    tur: 'sayi', soru, aciklama, baglam,
    alanlar: degerler.map(([ad, dogru, min, max, adim]) => ({ ad, dogru, min, max, adim })),
  }
}
function denkle(
  tepkime: string, giris: readonly (readonly [string, number])[],
  cikis: readonly (readonly [string, number])[], aciklama: string,
): HaritaTur {
  return sayi(
    'Her formülün katsayısını ayarla. En küçük pozitif tam sayıları kullan.',
    [...giris.map(([ad, n]) => [ad + ' (giren)', n, 1, 16] as const),
      ...cikis.map(([ad, n]) => [ad + ' (ürün)', n, 1, 16] as const)],
    aciklama, tepkime,
  )
}

const atomlar = [
  denkle('Mg + O₂ → MgO', [['Mg', 2], ['O₂', 1]], [['MgO', 2]], '2Mg + O₂ → 2MgO. İki tarafta 2 Mg ve 2 O atomu bulunur.'),
  denkle('Al + O₂ → Al₂O₃', [['Al', 4], ['O₂', 3]], [['Al₂O₃', 2]], '4Al + 3O₂ → 2Al₂O₃. Oksijen sayısını 6’da eşitle, sonra alüminyum katsayısını 4 yap.'),
  denkle('Fe₂O₃ + CO → Fe + CO₂', [['Fe₂O₃', 1], ['CO', 3]], [['Fe', 2], ['CO₂', 3]], 'Fe₂O₃ + 3CO → 2Fe + 3CO₂. Her iki tarafta 2 Fe, 3 C ve 6 O bulunur.'),
  denkle('CaCO₃ → CaO + CO₂', [['CaCO₃', 1]], [['CaO', 1], ['CO₂', 1]], 'Bu denklem zaten dengededir: her iki tarafta 1 Ca, 1 C ve 3 O vardır.'),
  denkle('K₂CO₃ + HCl → KCl + H₂O + CO₂', [['K₂CO₃', 1], ['HCl', 2]], [['KCl', 2], ['H₂O', 1], ['CO₂', 1]], 'K₂CO₃ + 2HCl → 2KCl + H₂O + CO₂. K için 2KCl, ardından Cl ve H için 2HCl gerekir.'),
  denkle('Na₂SO₄ + BaCl₂ → BaSO₄ + NaCl', [['Na₂SO₄', 1], ['BaCl₂', 1]], [['BaSO₄', 1], ['NaCl', 2]], 'Na₂SO₄ + BaCl₂ → BaSO₄ + 2NaCl. Başlangıçtaki 2 Na ve 2 Cl iki NaCl’de bulunur.'),
  denkle('C₃H₈ + O₂ → CO₂ + H₂O', [['C₃H₈', 1], ['O₂', 5]], [['CO₂', 3], ['H₂O', 4]], 'C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. Ürünlerde 6 + 4 = 10 O atomu bulunduğu için 5 O₂ gerekir.'),
  denkle('NaHCO₃ → Na₂CO₃ + CO₂ + H₂O', [['NaHCO₃', 2]], [['Na₂CO₃', 1], ['CO₂', 1], ['H₂O', 1]], '2NaHCO₃ → Na₂CO₃ + CO₂ + H₂O. İki tarafta 2 Na, 2 H, 2 C ve 6 O bulunur.'),
] as const

const mol = [
  sayi('Tam 36 g suyu mol rafına taşı. Kaç mol H₂O eder? (M = 18 g/mol)', [['Mol H₂O', 2, 0, 12, 0.25]], 'Mol sayısı = kütle ÷ molar kütle = 36 ÷ 18 = 2 mol.'),
  sayi('0,5 mol CO₂ için kütle tartısını ayarla. (M = 44 g/mol)', [['Kütle (g)', 22, 0, 100]], 'Kütle = mol sayısı × molar kütle = 0,5 × 44 = 22 g.'),
  sayi('2 mol H₂O için atom gruplarının mol sayaçlarını ayrı ayrı ayarla.', [['H atomu (mol)', 4, 0, 10], ['O atomu (mol)', 2, 0, 10]], 'Her H₂O’da iki H atomu, bir O atomu vardır. 2 mol molekülde sırasıyla 4 ve 2 mol atom bulunur.'),
  sayi('İki kapta 32 g O₂ ve 32 g CH₄ var. Mol sayaçlarını ayarla. (M: O₂ = 32, CH₄ = 16 g/mol)', [['O₂ (mol)', 1, 0, 8, 0.25], ['CH₄ (mol)', 2, 0, 8, 0.25]], 'Kütleler eşit ama molar kütleler farklı: 32÷32 = 1, 32÷16 = 2 mol.'),
  sayi('Bir modelde Nₐ tanecik 1 mole karşılık gelir. 0,75 mol He kaç Nₐ atomdur?', [['Nₐ katsayısı', 0.75, 0, 4, 0.25]], 'He tek atomludur; 0,75 mol He, 0,75 × Nₐ helyum atomudur.'),
  sayi('Kapta 1 mol CO₂ ve 0,5 mol O₂ var. Toplam kaç mol oksijen atomu bulunur?', [['O atomu (mol)', 3, 0, 12, 0.25]], 'CO₂’den 1×2 = 2, O₂’den 0,5×2 = 1 mol. Toplam 3 mol O atomu vardır.'),
  sayi('12 g C ile aynı sayıda atom içerecek He kütlesini ayarla. (M: C = 12, He = 4 g/mol)', [['He kütlesi (g)', 4, 0, 24]], '12 g C, 1 mol C atomudur. Aynı sayıda atom için 1 mol He gerekir; kütlesi 4 g’dır.'),
  sayi('Bir denklem modelinde 3 mol Mg tamamen tepkimeye giriyor. Tüketilen O₂ ve oluşan MgO miktarlarını ayarla.', [['O₂ (mol)', 1.5, 0, 8, 0.25], ['MgO (mol)', 3, 0, 8, 0.25]], 'Katsayılar 2 mol Mg başına 1 mol O₂ tüketilip 2 mol MgO oluştuğunu gösterir. Üç mol için değerler 1,5 ve 3’tür.', '2Mg + O₂ → 2MgO'),
  sayi('Bir denklem modelinde 2 mol CaCO₃ tamamen ayrışıyor. Açığa çıkan CO₂’nin kütlesini ayarla. (M = 44 g/mol)', [['CO₂ (g)', 88, 0, 120]], 'Mol oranı 1:1; 2 mol CO₂ oluşur. Kütle 2 × 44 = 88 g’dır.', 'CaCO₃ → CaO + CO₂'),
] as const

const gaz = [
  sayi('Sıcaklık ve gaz miktarı sabit. Piston 8 L’deyken basınç 1 atm. Piston 4 L’ye inerse yeni basınç nedir?', [['Basınç (atm)', 2, 0.25, 6, 0.25]], 'P₁V₁ = P₂V₂; 1×8 = P₂×4, dolayısıyla P₂ = 2 atm.'),
  sayi('Gaz miktarı ve hacim sabit. Basınç 300 K’de 2 atm. 450 K’de basıncı ayarla.', [['Basınç (atm)', 3, 0.25, 6, 0.25]], 'Hacim sabitken P/T sabittir. Mutlak sıcaklık 1,5 katı olunca basınç 3 atm olur.'),
  sayi('Basınç ve gaz miktarı sabit. Hacim 300 K’de 3 L. Sıcaklık 500 K’ye çıkınca hacim ne olur?', [['Hacim (L)', 5, 0, 18, 0.25]], 'V/T sabit: 3/300 = V/500, yani V = 5 L. Sıcaklık Kelvin ile alınır.'),
  sayi('Basınç ve sıcaklık sabit. 1 mol ideal gaz 6 L. Mol sayısı 2,5’e yükselirse piston kaç litreyi gösterir?', [['Hacim (L)', 15, 0, 24, 0.25]], 'Aynı sıcaklık ve basınçta V/n sabittir. 6×2,5 = 15 L.'),
  sayi('Miktar sabit. Başlangıçta 2 atm, 6 L ve 300 K. Son durumda 3 L ve 450 K için basıncı ayarla.', [['Basınç (atm)', 6, 0.25, 10, 0.25]], 'P₁V₁/T₁ = P₂V₂/T₂. Hacmin yarıya inmesi basıncı iki katına, mutlak sıcaklığın artması ayrıca 1,5 katına çıkarır.'),
  esle('Her ideal gaz deneyinde grafiğin nasıl değiştiğini seç. n her zaman sabit.', ['Doğru orantılı', 'Ters orantılı'], [['T sabitken basınç P ve hacim V', 1], ['P sabitken hacim V ve mutlak sıcaklık T', 0], ['V sabitken basınç P ve mutlak sıcaklık T', 0]], 'P×V = nRT. Sabit kalan değişkenleri belirleyince ilgili ikili arasındaki orantı ortaya çıkar.'),
] as const

const derisim = [
  sayi('Bir kapta 18 g tuz ve 72 g su var. Kütlece tuz yüzdesi göstergesini ayarla.', [['Tuz (% m/m)', 20, 0, 100]], 'Çözelti 90 g, tuz 18 g: 100×18/90 = %20. Paydada yalnız su değil tüm çözelti vardır.'),
  sayi('200 g kütlece %12 tuz çözeltisi için su ve tuz kütlelerini ayrı ayarla.', [['Tuz (g)', 24, 0, 200], ['Su (g)', 176, 0, 200]], '0,12×200 = 24 g tuz; 200−24 = 176 g su gerekir.'),
  sayi('50 g kütlece %20 çözeltiye 50 g su ekleniyor. Tuz kaybı yok. Yeni yüzdeyi bul.', [['Tuz (% m/m)', 10, 0, 100]], 'Başta 10 g tuz var. Su eklenince tuz değişmez, toplam kütle 100 g: %10.'),
  sayi('0,5 mol çözünen içeren çözeltinin son hacmi 250 mL. Molarite göstergesini ayarla.', [['Derişim (mol/L)', 2, 0, 8, 0.25]], '250 mL = 0,25 L. M = 0,5 / 0,25 = 2 mol/L.'),
  sayi('2 mol/L çözeltinin 250 mL’si, saf suyla 1 L’ye tamamlanıyor. Yeni molarite nedir?', [['Derişim (mol/L)', 0.5, 0, 8, 0.25]], 'Başlangıçta 2×0,25 = 0,5 mol çözünen vardır; aynı miktar 1 L’ye yayılır.'),
  sayi('100 g ve %10 tuz içeren çözeltiyi, 100 g ve %30 tuz içeren çözeltiyle karıştır. Yeni yüzdeyi ayarla.', [['Tuz (% m/m)', 20, 0, 100]], 'Kayıp yoksa 10 + 30 = 40 g tuz, toplam 200 g çözelti: %20.'),
] as const

const cozunme = [
  esle('Örnekleri, belirtilen sıcaklıkta 100 g suda en çok 30 g çözünebilen A maddesi için sınıflandır.', ['Doymamış çözelti', 'Doymuş çözelti', 'Doymuş çözelti + katı'], [['20 g A tamamen çözünmüş', 0], ['30 g A tamamen çözünmüş', 1], ['38 g A eklenmiş, sistem dengeye ulaşmış', 2]], 'Sınır 30 g’dır. 38 g eklenmişse 30 g çözünür ve 8 g katı kalır.'),
  sayi('Deney modelinde X’in çözünürlüğü 40 °C’de 60 g/100 g su, 20 °C’de 35 g/100 g su. 40 °C’de doygun ve 100 g su içeren bir çözelti 20 °C’ye soğutuluyor. Dengede kaç gram X katı hâle geçer?', [['Katı X (g)', 25, 0, 60]], 'Çözücü miktarı değişmezse çözünen sınırı 60 g’dan 35 g’a iner; fark 25 g’dır.'),
  sayi('Y’nin çözünürlüğü 100 g suda 24 g. Aynı sıcaklıkta 50 g suya 17 g Y ekleniyor. Dengede ne kadar Y çözünür, ne kadarı katı kalır?', [['Çözünen Y (g)', 12, 0, 24], ['Katı Y (g)', 5, 0, 24]], '50 g su için sınır 12 g’dır. Geriye 17−12 = 5 g katı kalır.'),
  esle('Gündelik karışımları uygun bölmeye taşı (karıştırma sonrası belirtilen gözlem geçerli).', ['Homojen çözelti', 'Heterojen karışım'], [['Şeker tamamen çözünmüş su', 0], ['İki ayrı sıvı tabakası olan yağ-su', 1], ['Kum taneleri görünen su', 1], ['Tortu içermeyen tuzlu su', 0]], 'Homojen çözeltide bileşim her noktada aynıdır; ayrı tabaka veya görünen katı, heterojenliğe işaret eder.'),
  sec('Aynı sıcaklık ve çözücü miktarında katı A’nın çözünme hızını artırabilecek işlemleri seç; denge çözünürlüğünü sormuyoruz.', ['Katıyı daha küçük parçalara ayırmak', 'Karışımı karıştırmak', 'Aynı kabı hareketsiz tutmak', 'Daha iri A parçaları kullanmak'], [0, 1], 'Yüzeyi büyütmek ve karıştırmak çözünmeyi hızlandırabilir; aynı sıcaklıkta doygunluk sınırını değiştirmez.'),
  esle('Gaz çözünürlüğü için değişimi yönüyle eşleştir. Kimyasal reaksiyon yok, diğer değişkenler sabit.', ['Genellikle artırır', 'Genellikle azaltır'], [['Gazın sıvı üzerindeki kısmi basıncını yükseltmek', 0], ['Aynı kısmi basınçta sıcaklığı yükseltmek', 1], ['Sabit sıcaklıkta kısmi basıncı düşürmek', 1]], 'Seyreltik ideal modelde gaz çözünürlüğü kısmi basınçla artar; çoğu gaz suda ısınınca daha az çözünür.'),
] as const


// Atom Terazisi: aynı denklemin katsayı sırasını değiştirip yeni soru
// saymıyoruz. Türler sentez, ayrışma, yer değiştirme ve yanmayı kapsar.
const denklemBankasi: readonly (readonly [string, readonly number[], 1 | 2 | 3, string])[] = [
  ['H₂ + O₂ → H₂O', [2, 1, 2], 1, 'O₂’deki iki O, ürün tarafında iki su molekülü ister.'],
  ['N₂ + H₂ → NH₃', [1, 3, 2], 1, 'İki N atomunu iki NH₃’e dağıtınca altı H atomu gerekir.'],
  ['Na + O₂ → Na₂O', [4, 1, 2], 1, 'O₂’deki iki O için iki Na₂O, dolayısıyla dört Na gerekir.'],
  ['Ca + O₂ → CaO', [2, 1, 2], 1, 'Her CaO bir O tuttuğu için O₂’ye karşı iki CaO yazılır.'],
  ['C + O₂ → CO₂', [1, 1, 1], 1, 'Bir C ve iki O zaten iki tarafta da vardır.'],
  ['Fe + O₂ → Fe₂O₃', [4, 3, 2], 2, 'İki ürün birimi altı O ve dört Fe içerir.'],
  ['CO + O₂ → CO₂', [2, 1, 2], 1, 'İki CO iki O getirir; bir O₂ iki O daha verir.'],
  ['H₂O₂ → H₂O + O₂', [2, 2, 1], 1, 'Dört H atomu iki suda, dört O atomunun ikisi suda ikisi O₂’dedir.'],
  ['H₂O → H₂ + O₂', [2, 2, 1], 1, 'O₂ için gereken iki O atomu iki su molekülünden gelir.'],
  ['Mg + HCl → MgCl₂ + H₂', [1, 2, 1, 1], 1, 'MgCl₂ için iki Cl gerekir; iki HCl bir H₂ de sağlar.'],
  ['Zn + HCl → ZnCl₂ + H₂', [1, 2, 1, 1], 1, 'Cl atomlarını ikişer say; H₂ kendiliğinden dengeye gelir.'],
  ['HCl + Ca(OH)₂ → CaCl₂ + H₂O', [2, 1, 1, 2], 2, 'İki OH grubunun her biri bir H ile suya geçer.'],
  ['H₂SO₄ + KOH → K₂SO₄ + H₂O', [1, 2, 1, 2], 2, 'K₂SO₄ için iki KOH; iki OH ile iki su gerekir.'],
  ['H₃PO₄ + NaOH → Na₃PO₄ + H₂O', [1, 3, 1, 3], 2, 'PO₄ korunur; üç Na ve üç suya karşı üç NaOH gerekir.'],
  ['AgNO₃ + NaCl → AgCl + NaNO₃', [1, 1, 1, 1], 1, 'Ag, Na ve Cl ile NO₃ grubu zaten dengededir.'],
  ['CaCl₂ + Na₂CO₃ → CaCO₃ + NaCl', [1, 1, 1, 2], 2, 'İki Na ve iki Cl üründe iki NaCl oluşturur.'],
  ['AlCl₃ + NaOH → Al(OH)₃ + NaCl', [1, 3, 1, 3], 2, 'Al(OH)₃’te üç OH; girendeki üç Cl için üç NaCl gerekir.'],
  ['FeCl₃ + KOH → Fe(OH)₃ + KCl', [1, 3, 1, 3], 2, 'Üç OH ve üç Cl’ye göre KOH ile KCl’nin katsayıları üç olur.'],
  ['CaCl₂ + Na₃PO₄ → Ca₃(PO₄)₂ + NaCl', [3, 2, 1, 6], 3, 'Ürün birimi üç Ca ve iki PO₄ ister; geriye altı Na ile altı Cl kalır.'],
  ['Al₂(SO₄)₃ + Ca(OH)₂ → Al(OH)₃ + CaSO₄', [1, 3, 2, 3], 3, 'Üç sülfat için üç CaSO₄, iki Al için iki Al(OH)₃ yazılır.'],
  ['Na₂CO₃ + HCl → NaCl + H₂O + CO₂', [1, 2, 2, 1, 1], 2, 'İki Na için iki NaCl, iki H için bir H₂O gerekir.'],
  ['CaCO₃ + HCl → CaCl₂ + H₂O + CO₂', [1, 2, 1, 1, 1], 2, 'CaCl₂’nin iki Cl atomu iki HCl’den gelir.'],
  ['MgCO₃ → MgO + CO₂', [1, 1, 1], 1, 'Bir Mg, bir C ve üç O iki tarafta da korunur.'],
  ['Mg(OH)₂ → MgO + H₂O', [1, 1, 1], 1, 'İki O atomından biri MgO’ya, öbürü H₂O’ya gider.'],
  ['Al(OH)₃ → Al₂O₃ + H₂O', [2, 1, 3], 2, 'İki Al(OH)₃, altı H atomu sağlar; bu da üç H₂O eder.'],
  ['Cu(OH)₂ → CuO + H₂O', [1, 1, 1], 1, 'İki H ve iki O atomu CuO ile su arasında korunur.'],
  ['Fe₃O₄ + CO → Fe + CO₂', [1, 4, 3, 4], 3, 'Oksitteki dört O, dört CO’yu CO₂’ye dönüştürür.'],
  ['CH₄ + O₂ → CO₂ + H₂O', [1, 2, 1, 2], 2, 'Dört H için iki H₂O; ürünlerdeki toplam dört O için iki O₂ gerekir.'],
  ['C₂H₆ + O₂ → CO₂ + H₂O', [2, 7, 4, 6], 3, 'İki C₂H₆ için dört CO₂ ve altı H₂O gerekir; toplam 14 O atomu eder.'],
  ['C₂H₄ + O₂ → CO₂ + H₂O', [1, 3, 2, 2], 2, 'İki CO₂ ve iki H₂O’da toplam altı O atomu vardır.'],
  ['C₄H₁₀ + O₂ → CO₂ + H₂O', [2, 13, 8, 10], 3, 'İki C₄H₁₀ için sekiz CO₂ ile on H₂O gerekir; toplam 26 O atomu.'],
  ['C₂H₅OH + O₂ → CO₂ + H₂O', [1, 3, 2, 3], 3, 'Ürünlerdeki yedi O’nun biri etanolden, altısı üç O₂’den gelir.'],
  ['CH₃OH + O₂ → CO₂ + H₂O', [2, 3, 2, 4], 3, 'Sekiz ürün O atomunun ikisini CH₃OH getirir; kalan altı atom üç O₂’dendir.'],
  ['C₆H₁₂O₆ + O₂ → CO₂ + H₂O', [1, 6, 6, 6], 3, 'On sekiz ürün O atomunun altısı glikozdan, on ikisi O₂’den gelir.'],
  ['C₆H₁₂O₆ → C₂H₅OH + CO₂', [1, 2, 2], 2, 'İki etanol dört C, iki CO₂ kalan iki C atomunu taşır.'],
]
const ekAtomlar: HaritaTur[] = denklemBankasi.map(([tepkime, katsayilar, zorluk, aciklama]) => {
  const [giren, urun] = tepkime.split(' → ').map(k => k.split(' + '))
  return { ...denkle(tepkime, giren.map((f, i) => [f, katsayilar[i]]), urun.map((f, i) => [f, katsayilar[giren.length + i]]), aciklama), zorluk }
})

const tr = (n: number) => String(Number(n.toFixed(4))).replace('.', ',')
const ekSayi = (zorluk: 1 | 2 | 3, ...girdi: Parameters<typeof sayi>): HaritaTur => ({ ...sayi(...girdi), zorluk })

// Her oyun birden fazla bağımsız senaryo ailesini döndürür. Soruda yazan
// verilerden ve cevap anahtarından aynı anda üretilen açıklama çelişmez.
const maddeler = [
  ['H₂O', 18, 3], ['CO₂', 44, 3], ['O₂', 32, 2], ['N₂', 28, 2],
  ['CH₄', 16, 5], ['NH₃', 17, 4], ['H₂', 2, 2], ['C₂H₆', 30, 8],
] as const
const ekMol: HaritaTur[] = [
  ...maddeler.flatMap(([f, m, atom], i) => [
    ...[0.25, 1.5, 2.5].map(n => ekSayi(n < 1 ? 2 : 1,
      `${tr(m * n)} g ${f} kaç mol eder? Molar kütle ${m} g/mol.`,
      [[`${f} (mol)`, n, 0, 8, 0.25]],
      `Madde miktarı kütle / molar kütledir: ${tr(m * n)} ÷ ${m} = ${tr(n)} mol.`)),
    ...[0.75, 1.75, 3].map(n => ekSayi(n === 3 ? 1 : 2,
      `${tr(n)} mol ${f} için kütle tartısını ayarla. Molar kütle ${m} g/mol.`,
      [['Kütle (g)', n * m, 0, 150, 0.25]],
      `Kütle = mol × molar kütle = ${tr(n)} × ${m} = ${tr(n * m)} g.`)),
    ...[0.5, 1.25].map(n => ekSayi(2,
      `${tr(n)} mol ${f} molekülünde toplam kaç mol atom vardır? Bütün elementleri say.`,
      [['Toplam atom (mol)', atom * n, 0, 24, 0.25]],
      `Bir ${f} molekülü toplam ${atom} atom taşır; ${tr(n)} × ${atom} = ${tr(atom * n)} mol atom.`)),
    ...[2.25, 4.5].map(n => {
      const [g, digerM] = maddeler[(i + 1) % maddeler.length]
      const a = i % 2 === 0 ? 0.5 : 1.5
      return ekSayi(3,
        `Kapta ${tr(n * m)} g ${f} ve ${tr(a * digerM)} g ${g} var. Toplam kaç mol molekül bulunur? Molar kütleler sırasıyla ${m} ve ${digerM} g/mol.`,
        [['Toplam molekül (mol)', n + a, 0, 12, 0.25]],
        `Her kütleyi kendi molar kütlesine böl: ${tr(n)} + ${tr(a)} = ${tr(n + a)} mol molekül.`)
    }),
  ]),
  ...[1, 2.5, 4, 5.5, 6, 7].flatMap(n => [
    ekSayi(3, `Denklem modelinde ${tr(n)} mol CaCO₃ tamamen ayrışıyor. Açığa çıkan CO₂’nin kütlesini ayarla. M(CO₂) = 44 g/mol.`,
      [['CO₂ (g)', n * 44, 0, 400]], `Mol oranı 1:1’dir. ${tr(n)} mol CO₂ × 44 g/mol = ${tr(n * 44)} g.`, 'CaCO₃ → CaO + CO₂'),
    ekSayi(3, `Denklem modelinde ${tr(n)} mol H₂ tamamen tükendiğinde kaç mol O₂ harcanır ve kaç mol H₂O oluşur?`,
      [['O₂ (mol)', n / 2, 0, 8, 0.25], ['H₂O (mol)', n, 0, 8, 0.25]],
      `Mol oranı 2:1:2’dir; O₂ miktarı H₂’nin yarısı, H₂O miktarı H₂’ye eşittir.`, '2H₂ + O₂ → 2H₂O'),
  ]),
]

const gazOranlari = [
  [4, 8], [5, 10], [6, 3], [8, 2], [12, 8], [6, 4], [10, 4], [9, 6],
] as const
const ekGaz: HaritaTur[] = [
  ...gazOranlari.flatMap(([v1, v2]) => [1, 2, 3].filter(p => Number.isInteger(4 * p * v1 / v2)).map(p => {
    const p2 = p * v1 / v2
    return ekSayi(1, `Sıcaklık ve gaz miktarı sabit. ${v1} L’de ${p} atm olan ideal gazın hacmi ${v2} L yapılırsa basınç kaç atm olur?`,
      [['Son basınç (atm)', p2, 0.25, 16, 0.25]], `Boyle: P₂ = P₁ × V₁ / V₂ = ${p} × ${v1} / ${v2} = ${tr(p2)} atm.`)
  })),
  ...[[2, 300, 450], [4, 400, 250], [6, 300, 350], [8, 400, 300], [6, 240, 300], [10, 400, 500], [3, 300, 600], [4, 320, 480]]
    .flatMap(([v, t1, t2]) => {
      const son = v * t2 / t1
      return [
        ekSayi(2, `Basınç ve gaz miktarı sabitken ${v} L gaz ${t1} K’den ${t2} K’ye getiriliyor. Son hacmi ayarla.`,
          [['Son hacim (L)', son, 0, 24, 0.25]], `Charles: V₂ = V₁ × T₂/T₁ = ${v} × ${t2}/${t1} = ${tr(son)} L.`),
        ekSayi(2, `Hacim ve gaz miktarı sabitken ${t1} K’de basınç ${v} atm. ${t2} K’de basıncı bul.`,
          [['Son basınç (atm)', son, 0, 24, 0.25]], `P/T sabittir. ${v} × ${t2}/${t1} = ${tr(son)} atm.`),
      ]
    }),
  ...[[2, 8, 4, 300, 450], [4, 6, 12, 300, 450], [2, 10, 5, 400, 300], [3, 8, 4, 400, 300],
    [4, 6, 12, 500, 750], [1, 6, 3, 240, 360], [3, 12, 6, 600, 300], [5, 10, 10, 200, 300]]
    .flatMap(([p, v1, v2, t1, t2]) => {
      const yeni = p * v1 * t2 / (v2 * t1)
      return [
        ekSayi(3, `Kapalı pistonun ilk durumu ${p} atm, ${v1} L ve ${t1} K. İkinci durum ${v2} L ve ${t2} K. Son basıncı ayarla.`,
          [['Son basınç (atm)', yeni, 0, 24, 0.25]], `Sabit madde miktarında P₂=P₁V₁T₂/(V₂T₁): ${p}×${v1}×${t2}/(${v2}×${t1}) = ${tr(yeni)} atm.`),
        ekSayi(3, `Kapalı pistonun ilk durumu ${p} atm, ${v1} L ve ${t1} K. İkinci durum ${tr(yeni)} atm ve ${v2} L. Son sıcaklığı ayarla.`,
          [['Son sıcaklık (K)', t2, 100, 1200, 10]], `P₁V₁/T₁ = P₂V₂/T₂. Son sıcaklık ${tr(yeni)}×${v2}×${t1}/(${p}×${v1}) = ${t2} K.`),
      ]
    }),
  ...[2, 3, 4, 5, 6, 8].flatMap(v => [0.5, 1.5, 3].map(n => ekSayi(2,
    `Sabit sıcaklık ve basınçta 1 mol ideal gaz ${v} L kaplıyor. ${tr(n)} mol aynı gazın hacmi ne olur?`,
    [['Hacim (L)', n * v, 0, 30, 0.25]],
    `Aynı sıcaklık ve basınçta V/n sabittir: ${tr(n)} × ${v} = ${tr(n * v)} L.`))),
]

const ekDerisim: HaritaTur[] = [
  ...[10, 15, 20, 25, 30, 35, 40, 45].flatMap(p => [100, 200].map(toplam => {
    const madde = p * toplam / 100
    return ekSayi(1, `Homojen bir model çözeltide ${madde} g X ve ${toplam - madde} g çözücü var. X’in kütle yüzdesini ayarla.`,
      [['X (% m/m)', p, 0, 100]], `Çözelti kütlesi ${toplam} g. Yüzde = 100 × ${madde}/${toplam} = %${p}.`)
  })),
  ...[8, 12, 16, 24, 28, 32].flatMap(p => [125, 250].map(toplam => {
    const madde = p * toplam / 100
    return ekSayi(2, `Kütlece %${p} X içeren ${toplam} g model çözelti için X ve çözücünün kütlesini ayarla.`,
      [['X (g)', madde, 0, 250], ['Çözücü (g)', toplam - madde, 0, 250]],
      `X: ${toplam} × ${p}/100 = ${madde} g. Çözücü: ${toplam} − ${madde} = ${toplam - madde} g.`)
  })),
  ...[1, 1.5, 2, 3, 4].flatMap(c => [250, 500, 1500].map(ml => {
    const n = c * ml / 1000
    return ekSayi(2,
      `${ml} mL çözeltide derişim ${tr(c)} mol/L. Çözeltideki X miktarı kaç mol?`,
      [['X (mol)', n, 0, 10, 0.125]],
      `Hacmi litreye çevir: ${ml} mL = ${tr(ml/1000)} L. n=M×V=${tr(c)}×${tr(ml/1000)}=${tr(n)} mol.`)
  })),
  ...[1, 2, 3, 4, 6].flatMap(c => [2, 4, 8].map(kat => {
    const v1 = 125
    const v2 = v1 * kat
    return ekSayi(3,
      `${tr(c)} mol/L X çözeltisinin ${v1} mL’si saf çözücüyle ${v2} mL’ye tamamlanıyor. Yeni derişimi ayarla.`,
      [['Son derişim (mol/L)', c / kat, 0, 8, 0.125]],
      `Çözünen miktarı korunur. Hacim ${kat} katına çıkınca derişim ${tr(c)}/${kat} = ${tr(c/kat)} mol/L olur.`)
  })),
  ...[8, 12, 16, 20, 24, 28, 32, 36].map(p => ekSayi(3,
    `Kütlece %${p} X içeren 150 g çözeltiyle kütlece %${p + 4} X içeren 50 g çözelti karıştırılıyor. Hiç kayıp yok. Son yüzde nedir?`,
    [['X (% m/m)', p + 1, 0, 100]],
    `Çözünenler toplanır: ${tr(1.5 * p)} + ${tr((p + 4) / 2)} = ${tr(2 * p + 2)} g. Toplam 200 g’da yüzde %${p + 1} olur.`)),
  ...[10, 20, 30, 40, 50, 60].map(p => ekSayi(3,
    `100 g kütlece %${p} X çözeltisinden çözelti sıçramadan 20 g saf çözücü buharlaşıyor. X uçucu değil ve katı ayrılmıyor. Son yüzdeyi ayarla.`,
    [['X (% m/m)', 1.25 * p, 0, 100, 0.25]],
    `Çözünen ${p} g olarak kalır, çözelti 80 g’a iner. 100 × ${p}/80 = %${tr(1.25 * p)}.`)),
]

const ekCozunme: HaritaTur[] = [
  ...[16, 24, 32, 40, 48, 56, 64, 72].map(sinir => {
    const aday = [sinir + 8, sinir - 6, sinir]
    return { ...esle(`Model sıcaklığında X için sınır 100 g suda ${sinir} g. 100’er g su kullanılan kapları denge durumuna göre ayır.`,
      ['Doymamış', 'Doymuş, katı yok', 'Doymuş, katı var'],
      aday.map((g, i) => [`${g} g X eklenmiş`, [2, 0, 1][i]]),
      `Sınır ${sinir} g: altındaki örnek doymamış, tam sınır doymuş ve katısız, üstündeki örnekte doymuş çözeltinin yanında 8 g katı var.`), zorluk: 1 as const }
  }),
  ...[16, 24, 32, 40, 48, 56, 64, 72].flatMap(sinir => [50, 125, 200].map(su => {
    const c = sinir * su / 100
    const ek = sinir / 8
    return ekSayi(2, `X aynı sıcaklıkta 100 g su başına ${sinir} g çözünüyor. ${su} g suya ${c + ek} g X ekleniyor. Dengede çözünmüş ve katı miktarlarını ayarla.`,
      [['Çözünen X (g)', c, 0, 160], ['Katı X (g)', ek, 0, 30]],
      `Çözünme sınırı ${sinir}×${su}/100 = ${c} g; ${c + ek} − ${c} = ${ek} g katı kalır.`)
  })),
  ...[[20, 32], [24, 40], [28, 52], [32, 56], [32, 68], [40, 80], [44, 84], [48, 96]]
    .flatMap(([dusuk, yuksek]) => [50, 100, 150].map(su => {
      const c = (yuksek - dusuk) * su / 100
      return ekSayi(3, `X’in çözünürlüğü 60 °C’de ${yuksek}, 20 °C’de ${dusuk} g/100 g su. ${su} g su içeren 60 °C’deki doymuş çözelti 20 °C’ye soğutuluyor; su kaybı yok. Dengede ayrılan X’i bul.`,
        [['Ayrılan X (g)', c, 0, 100]],
        `Sıcaklık değişimi 100 g su için ${yuksek}−${dusuk} = ${yuksek - dusuk} g fark yaratır. ${su} g su için fark ${c} g’dır.`)
    })),
  ...[12, 20, 28, 36, 44, 52, 60, 68].map(sinir => ekSayi(3,
    `Doymuş X çözeltisinde 200 g su var. Bu sıcaklıkta çözünürlük ${sinir} g/100 g su. Sıcaklık sabitken 50 g su buharlaşıyor ve denge kuruluyor. Kaç gram X katı hâle geçer?`,
    [['Katı X (g)', sinir / 2, 0, 70]],
    `100 g su kaybı ${sinir} g’lık kapasite kaybıdır. 50 g su kaybı için bu değer yarıya iner: ${sinir / 2} g.`)),
]

export const fenOyunlari: readonly HaritaOyunu[] = [
  { id: 'kim-atom-terazisi', ad: 'Atom Terazisi', aciklama: 'Formülleri değiştirmeden katsayıları ayarla, atomları dengele.', ders: 'kimya', konular: ['kim10-denklestirme'], turlar: [...atomlar, ...ekAtomlar] },
  { id: 'kim-mol-sayaci', ad: 'Mol Sayacı', aciklama: 'Kütle, mol ve tanecik sayaçlarını doğru seviyeye getir.', ders: 'kimya', konular: ['kim10-mol', 'kim10-hesap'], turlar: [...mol, ...ekMol] },
  { id: 'kim-piston-istasyonu', ad: 'Piston İstasyonu', aciklama: 'Basınç, hacim ve sıcaklık değişince ideal gaz göstergelerini ayarla.', ders: 'kimya', konular: ['kim10-gaz-yasa', 'kim10-ideal'], turlar: [...gaz, ...ekGaz] },
  { id: 'kim-derisim-olcer', ad: 'Derişim Ölçer', aciklama: 'Çözeltileri paylaştır, seyrelt ve derişim göstergesini ayarla.', ders: 'kimya', konular: ['kim10-derisim'], turlar: [...derisim, ...ekDerisim] },
  { id: 'kim-cozunurluk-masasi', ad: 'Çözünürlük Masası', aciklama: 'Doygunluk bölmelerini doldur ve çökelecek miktarı tahmin et.', ders: 'kimya', konular: ['kim10-cozunme', 'kim10-cozunurluk', 'kim10-etkileyen', 'kim10-cozelti-sinif'], turlar: [...cozunme, ...ekCozunme] },
]
