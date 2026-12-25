import { describe, expect, it } from 'vitest'
import {
  ANTLASMA_HAVUZU,
  TARIH_DONEM_ADI,
  sutunBasligi,
  type AntlasmaMaddesi,
} from './antlasma-havuzu'
import { EL_BOYUTU, antlasmasiniBul, elHazirla, eslesiyorMu } from './antlasma'
import { bankaCevabiMetni, bankaKimligi, bankaSorusuMetni, bankadakiSorulariGuncelle, bankayiGuncelle, testiIsle, type BankaKaydi } from './banka'
import { ZORLUKLAR, zorluktaSuz } from './ritim'

/** Sabit sıra üreten sahte rastgele — testler tekrarlanabilir olsun. */
function sahteRastgele(degerler: number[]): () => number {
  let sira = 0
  return () => degerler[sira++ % degerler.length]
}

describe('antlaşma havuzu', () => {
  it('aynı madde iki kez geçmiyor', () => {
    // Aynı metin iki antlaşmaya bağlıysa sorunun iki doğru cevabı olur;
    // oyuncu doğru bildiği hâlde yanlış sayılır.
    const gorulen = new Set<string>()
    const tekrar = ANTLASMA_HAVUZU.filter((e) => {
      if (gorulen.has(e.madde)) return true
      gorulen.add(e.madde)
      return false
    })
    expect(tekrar).toEqual([])
  })

  it('hiçbir alan boş değil', () => {
    const bos = ANTLASMA_HAVUZU.filter((e) => e.madde.trim() === '' || e.antlasma.trim() === '')
    expect(bos).toEqual([])
  })

  it('her dönemin adı tanımlı', () => {
    for (const es of ANTLASMA_HAVUZU) {
      expect(TARIH_DONEM_ADI[es.donem], es.madde).toBeTruthy()
    }
  })

  /*
    Madde kutusu telefonda üç satıra sığacak kadar dar. Uzun bir madde kutuyu
    büyütüp diğerlerini ekrandan taşırıyor — okunamayan soru sorulmamış
    sorudur.
  */
  it('madde metinleri kutuya sığacak kadar kısa', () => {
    for (const es of ANTLASMA_HAVUZU) {
      expect(es.madde.length, es.madde).toBeLessThanOrEqual(110)
    }
  })

  it('antlaşma adları tuşa sığacak kadar kısa', () => {
    for (const es of ANTLASMA_HAVUZU) {
      expect(es.antlasma.length, es.antlasma).toBeLessThanOrEqual(40)
    }
  })

  it('her antlaşma adı yılıyla yazılmış', () => {
    // Yıl hem aynı adı taşıyan iki antlaşmayı ayırıyor (İstanbul 1700/1913,
    // Ankara 1921/1926) hem de maddeyle birlikte tarihi öğretiyor; aynı adlılarda
    // karşı taraf da yazılı.
    for (const es of ANTLASMA_HAVUZU) {
      expect(es.antlasma, es.antlasma).toMatch(/\(\d{4}(, [^()]+)?\)$/)
    }
  })

  it('aynı adlı antlaşmaların hepsinde yıldan sonra taraf yazıyor', () => {
    // İstanbul (1479/1533/1700/1913) ve Ankara (1921/1926) ayrı antlaşmalar;
    // yalnız yıl yazarsa oyuncu aynı adı farklı tarihle görüp hata sanıyor.
    const adlar = new Map<string, Set<string>>()
    for (const es of ANTLASMA_HAVUZU) {
      const ad = es.antlasma.replace(/\s*\(.*\)$/, '')
      adlar.set(ad, (adlar.get(ad) ?? new Set()).add(es.antlasma))
    }
    const ayniAdlilar = [...adlar.entries()].filter(([, kume]) => kume.size > 1)
    expect(ayniAdlilar.map(([ad]) => ad)).toEqual(expect.arrayContaining(['Ankara Antlaşması', 'İstanbul Antlaşması']))
    for (const [, kume] of ayniAdlilar) {
      for (const tam of kume) expect(tam, tam).toMatch(/\(\d{4}, [^)]+\)$/)
      const taraflar = [...kume].map((t) => t.match(/, ([^)]+)\)$/)![1])
      expect(new Set(taraflar).size).toBe(taraflar.length)
    }
    expect(adlar.get('İstanbul Antlaşması')!.size).toBe(4)
    expect(adlar.get('Ankara Antlaşması')!.size).toBe(2)
  })

  it('banka listesi eski adlı kaydı güncel adla gösteriyor, bilinmeyeni kayıttaki adla', () => {
    const madde = 'Azak Kalesi ve çevresi Rusya’ya bırakıldı; Rusya İstanbul’da sürekli elçi bulundurabilecekti.'
    const eski = { oyun: 'antlasma', madde, antlasma: 'İstanbul Antlaşması (1700)' } as const
    expect(bankaCevabiMetni(eski)).toBe('İstanbul Antlaşması (1700, Rusya)')
    const kalkmis = { oyun: 'antlasma', madde: 'havuzda olmayan madde', antlasma: 'Eski (1800)' } as const
    expect(bankaCevabiMetni(kalkmis)).toBe('Eski (1800)')
    // Kayıt kimliği madde metninden: ad değişimi eski kaydı öksüz bırakmaz.
    expect(bankaKimligi(eski)).toBe(bankaKimligi({ ...eski, antlasma: 'İstanbul Antlaşması (1700, Rusya)' }))
  })

  it('her dönem tek başına el kurabiliyor', () => {
    // Tek dönemlik el oyunun asıl zorluğu: karışık elde öğrenci maddeyi
    // okumadan tarihe bakarak eşleştirir.
    const antlasmalar = new Map<string, Set<string>>()
    for (const es of ANTLASMA_HAVUZU) {
      const kume = antlasmalar.get(es.donem) ?? new Set<string>()
      kume.add(es.antlasma)
      antlasmalar.set(es.donem, kume)
    }
    for (const [donem, kume] of antlasmalar) {
      expect(kume.size, donem).toBeGreaterThanOrEqual(EL_BOYUTU)
    }
  })

  it('bir turu doldurmaya yetecek kadar madde var', () => {
    expect(ANTLASMA_HAVUZU.length).toBeGreaterThan(EL_BOYUTU * 10)
  })
})

/*
  Zorluk burada döneme bağlı; testin işi bunun **mekanik** karşılığını korumak.
  Süzülmüş havuzda tek dönemden dört antlaşma kalmazsa eller karışık kurulur ve
  oyunun asıl zorluğu (aynı dönemden dört antlaşma) kaybolur.
*/
describe('zorluk dağılımı', () => {
  it('her seviyede el kurmaya yetecek madde var', () => {
    for (const zorluk of ZORLUKLAR) {
      expect(zorluktaSuz(ANTLASMA_HAVUZU, zorluk).length, zorluk).toBeGreaterThan(EL_BOYUTU * 2)
    }
  })

  it('her seviyede tek dönemden el kurulabiliyor', () => {
    for (const zorluk of ZORLUKLAR) {
      const donemler = new Map<string, Set<string>>()
      for (const es of zorluktaSuz(ANTLASMA_HAVUZU, zorluk)) {
        const kume = donemler.get(es.donem) ?? new Set<string>()
        kume.add(es.antlasma)
        donemler.set(es.donem, kume)
      }
      const yeterli = [...donemler.values()].filter((k) => k.size >= EL_BOYUTU)
      expect(yeterli.length, zorluk).toBeGreaterThan(0)
    }
  })

  it('bir dönemin bütün maddeleri aynı seviyede', () => {
    const seviye = new Map<string, string>()
    for (const es of ANTLASMA_HAVUZU) {
      const onceki = seviye.get(es.donem)
      if (onceki === undefined) seviye.set(es.donem, es.zorluk)
      else expect(es.zorluk, es.donem).toBe(onceki)
    }
  })
})

describe('sutunBasligi', () => {
  it('belge dönemlerinde antlaşma demiyor', () => {
    expect(sutunBasligi('belgeler')).toBe('Belgeler')
    expect(sutunBasligi('inkilap')).toBe('Belgeler')
    expect(sutunBasligi('lozan' as never)).toBe('Antlaşmalar')
    expect(sutunBasligi(null)).toBe('Antlaşma ve belgeler')
  })
})

describe('elHazirla', () => {
  it('dört madde ve dört antlaşma verir', () => {
    const el = elHazirla()!
    expect(el.esler).toHaveLength(EL_BOYUTU)
    expect(el.maddeler).toHaveLength(EL_BOYUTU)
    expect(el.antlasmalar).toHaveLength(EL_BOYUTU)
  })

  it('bir elde aynı antlaşmadan iki madde olmuyor', () => {
    // Olsaydı o antlaşmanın tuşu iki maddeye birden uyar, doğru cevap yanlış
    // sayılırdı.
    for (let i = 0; i < 300; i++) {
      const el = elHazirla()!
      expect(new Set(el.antlasmalar).size, el.antlasmalar.join(', ')).toBe(EL_BOYUTU)
    }
  })

  it('gösterilen metinler seçilen eşlerle birebir aynı', () => {
    const el = elHazirla()!
    expect([...el.maddeler].sort()).toEqual(el.esler.map((e) => e.madde).sort())
    expect([...el.antlasmalar].sort()).toEqual(el.esler.map((e) => e.antlasma).sort())
  })

  it('iki sütun ayrı karıştırılıyor', () => {
    let farkliSira = 0
    for (let i = 0; i < 50; i++) {
      const el = elHazirla()!
      if (el.maddeler.join('|') !== el.esler.map((e) => e.madde).join('|')) farkliSira++
    }
    expect(farkliSira).toBeGreaterThan(0)
  })

  it('kullanılmış maddeleri tekrar sormuyor', () => {
    const ilk = elHazirla()!
    const kullanilan = new Set(ilk.esler.map((e) => e.madde))
    const ikinci = elHazirla(kullanilan)!
    for (const es of ikinci.esler) {
      expect(kullanilan.has(es.madde), es.madde).toBe(false)
    }
  })

  it('tek dönem yetiyorsa el o dönemden kurulur', () => {
    for (let i = 0; i < 50; i++) {
      const el = elHazirla()!
      if (el.donem !== null) {
        expect(new Set(el.esler.map((e) => e.donem))).toEqual(new Set([el.donem]))
      }
    }
  })

  it('tek dönem yetmezse karışık el kurar', () => {
    const havuz: AntlasmaMaddesi[] = [
      { madde: 'a1', antlasma: 'A (1900)', donem: 'klasik', zorluk: 'orta' },
      { madde: 'a2', antlasma: 'B (1901)', donem: 'klasik', zorluk: 'orta' },
      { madde: 'b1', antlasma: 'C (1902)', donem: 'kurtulus', zorluk: 'orta' },
      { madde: 'b2', antlasma: 'D (1903)', donem: 'kurtulus', zorluk: 'orta' },
    ]
    const el = elHazirla(new Set(), havuz)!
    expect(el.donem).toBeNull()
    expect(el.esler).toHaveLength(EL_BOYUTU)
  })

  it('madde kalmayınca null döner', () => {
    const hepsi = new Set(ANTLASMA_HAVUZU.map((e) => e.madde))
    expect(elHazirla(hepsi)).toBeNull()
  })

  it('tek antlaşmalı havuzda el kurulamaz', () => {
    const havuz: AntlasmaMaddesi[] = Array.from({ length: 20 }, (_, i) => ({
      madde: `m${i}`,
      antlasma: 'Tek Antlaşma (1900)',
      donem: 'klasik' as const,
      zorluk: 'orta' as const,
    }))
    expect(elHazirla(new Set(), havuz, sahteRastgele([0.3, 0.7]))).toBeNull()
  })
})

describe('eşleştirme', () => {
  const el = elHazirla()!

  it('doğru çifti tanır', () => {
    const es = el.esler[0]
    expect(eslesiyorMu(el, es.madde, es.antlasma)).toBe(true)
  })

  it('yanlış çifti reddeder', () => {
    const [ilk, ikinci] = el.esler
    expect(eslesiyorMu(el, ilk.madde, ikinci.antlasma)).toBe(false)
  })

  it('maddenin antlaşmasını bulur', () => {
    const es = el.esler[1]
    expect(antlasmasiniBul(el, es.madde)).toBe(es.antlasma)
    expect(antlasmasiniBul(el, 'olmayan madde')).toBeNull()
  })
})

describe('elHazirla + geçmiş', () => {
  it('dönem seçerken görülmüş maddeleri çok olan dönemi atlıyor', () => {
    // Dönem A'da 8 antlaşmadan yalnızca 3'ü görülmemiş (el için yetmiyor), B'nin
    // hepsi görülmemiş: geçmiş dönem seçimini de etkilemeli.
    const havuz: AntlasmaMaddesi[] = []
    for (let i = 0; i < 8; i++) {
      havuz.push({ madde: `A-m${i}`, antlasma: `A-ant${i}`, donem: 'klasik', zorluk: 'orta' })
      havuz.push({ madde: `B-m${i}`, antlasma: `B-ant${i}`, donem: 'gerileme', zorluk: 'orta' })
    }
    const gorulen = [0, 1, 2, 3, 4].map((i) => `antlasma:A-m${i}`)
    for (let i = 0; i < 100; i++) {
      const el = elHazirla(new Set(), havuz, Math.random, gorulen)!
      expect(el.donem).toBe('gerileme')
    }
  })
})

describe('tarihsel bilgi düzeltmeleri', () => {
  const ornekler = [
    ['Belgrad ve Azak Kalesi geri alındı; Rusya Karadeniz’de savaş ve ticaret gemisi bulunduramayacaktı.',
      'Belgrad geri alındı; Azak, kalesi yıkılmak üzere Rusya’ya bırakıldı; Karadeniz Rus gemilerine kapalı kaldı.',
      'Belgrad Antlaşması (1739)'],
    ['Ülkedeki bütün okullar Maarif Vekâleti’ne bağlandı, medreseler kapatıldı.',
      'Tüm eğitim kurumları, medreseler dâhil, Maarif Vekâleti’ne bağlandı.',
      'Tevhid-i Tedrisat Kanunu (1924)'],
    ['Her vatandaş öz adından başka bir soyadı taşıyacak; ağa, hacı, paşa gibi unvanlar kullanılmayacaktı.',
      'Her Türk vatandaşı soyadı taşıyacaktı; yazışmalarda önce öz ad, sonra soyadı kullanılacaktı.',
      'Soyadı Kanunu (1934)'],
  ] as const

  it.each(ornekler)('eski maddeyi havuzdan kaldırır: %s', (eski, yeni, antlasma) => {
    expect(ANTLASMA_HAVUZU.some((e) => e.madde === eski)).toBe(false)
    expect(ANTLASMA_HAVUZU).toContainEqual(expect.objectContaining({ madde: yeni, antlasma }))
  })

  it.each(ornekler)('eski banka kaydının metnini korunan kimlikle günceller: %s', (eski, yeni, antlasma) => {
    const kayit: BankaKaydi = {
      id: `antlasma:${eski}`, soru: { oyun: 'antlasma', madde: eski, antlasma },
      kacKez: 3, eklenme: '2026-10-01', sonYanlis: '2026-10-02',
    }
    const yeniSoru = { oyun: 'antlasma', madde: yeni, antlasma } as const
    expect(bankaSorusuMetni(kayit.soru)).toBe(yeni)
    const banka = bankadakiSorulariGuncelle([kayit])
    expect(banka).toEqual([{ ...kayit, soru: yeniSoru }])
    expect(bankadakiSorulariGuncelle(banka)).toBe(banka)
    expect(bankaKimligi(yeniSoru)).toBe(kayit.id)
    const sonuc = bankayiGuncelle(banka, [{ soru: yeniSoru, dogruMu: false }], '2026-10-03')
    expect(sonuc).toEqual([{ ...kayit, soru: yeniSoru, kacKez: 4, sonYanlis: '2026-10-03' }])
    expect(testiIsle(sonuc, [kayit.id])).toEqual([])
  })

  it('geçmişteki eski madde kimliğiyle yeni metni sona atar', () => {
    const [eski, yeni, antlasma] = ornekler[0]
    const havuz: AntlasmaMaddesi[] = [
      { madde: yeni, antlasma, donem: 'gerileme', zorluk: 'zor' },
      ...Array.from({ length: 4 }, (_, i) => ({
        madde: `başka madde ${i}`, antlasma: `başka antlaşma ${i}`, donem: 'gerileme' as const, zorluk: 'zor' as const,
      })),
    ]
    const el = elHazirla(new Set(), havuz, sahteRastgele([0.999]), [`antlasma:${eski}`])!
    expect(el.esler).toHaveLength(4)
    expect(el.esler.map((e) => e.madde)).not.toContain(yeni)
  })
})
