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

export const fenOyunlari: readonly HaritaOyunu[] = [
  { id: 'kim-atom-terazisi', ad: 'Atom Terazisi', aciklama: 'Formülleri değiştirmeden katsayıları ayarla, atomları dengele.', ders: 'kimya', konular: ['kim10-denklestirme'], turlar: atomlar },
  { id: 'kim-mol-sayaci', ad: 'Mol Sayacı', aciklama: 'Kütle, mol ve tanecik sayaçlarını doğru seviyeye getir.', ders: 'kimya', konular: ['kim10-mol', 'kim10-hesap'], turlar: mol },
  { id: 'kim-piston-istasyonu', ad: 'Piston İstasyonu', aciklama: 'Basınç, hacim ve sıcaklık değişince ideal gaz göstergelerini ayarla.', ders: 'kimya', konular: ['kim10-gaz-yasa', 'kim10-ideal'], turlar: gaz },
  { id: 'kim-derisim-olcer', ad: 'Derişim Ölçer', aciklama: 'Çözeltileri paylaştır, seyrelt ve derişim göstergesini ayarla.', ders: 'kimya', konular: ['kim10-derisim'], turlar: derisim },
  { id: 'kim-cozunurluk-masasi', ad: 'Çözünürlük Masası', aciklama: 'Doygunluk bölmelerini doldur ve çökelecek miktarı tahmin et.', ders: 'kimya', konular: ['kim10-cozunme', 'kim10-cozunurluk', 'kim10-etkileyen', 'kim10-cozelti-sinif'], turlar: cozunme },
]
