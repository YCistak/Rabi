import { describe, expect, it } from 'vitest'
import { SESLI_AD_TABLOSU, SESLI_IPUCU_ADLARI, SESLI_SORU_ADLARI, edebiyataYakinMi } from './sesli-adlar'
import { sesliMetniCoz } from './sesli-giris'
import { HAZIR_SABLONLAR } from './sablonlar'
import { dersinGrubu } from './toplu-grup'

/** Konuşmadaki adın sonuna gelen bütün desteklenen ek ve tamlayan biçimleri. */
const AD_BICIMLERI = [
  (ad: string) => ad,
  (ad: string) => `${ad}'i`,
  (ad: string) => `${ad}'e`,
  (ad: string) => `${ad}'de`,
  (ad: string) => `${ad}'den`,
  (ad: string) => `${ad}'le`,
  (ad: string) => `${ad}'im`,
  (ad: string) => `${ad} dersi`,
  (ad: string) => `${ad} dersinden`,
  (ad: string) => `${ad} testi`,
  (ad: string) => `${ad} testinde`,
  (ad: string) => `${ad} testinden`,
  (ad: string) => `${ad} soruları`,
  (ad: string) => `${ad} sorularından`,
] as const

const SORU_DURUMU = { sablonlar: HAZIR_SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' as const }

describe('sesli ad tablosu', () => {
  // Üretici test: her ad × ek biçimi için çözücüyü çağırır (binlerce çağrı); tam takım paralel
  // çalışırken varsayılan 5 sn yetmez, deneme kipindeki kardeşi gibi geniş süre alır.
  it('her günlük ders adı ve ek biçimini Soru Takibi’nde kanonik derse yazar', () => {
    for (const ad of SESLI_SORU_ADLARI) {
      for (const bicim of AD_BICIMLERI) {
        const sonuc = sesliMetniCoz(`${bicim(ad.ad)} 10 soru çözdüm`, SORU_DURUMU)
        expect(sonuc.sorular, `${ad.ad} / ${bicim.name || 'biçim'}`).toEqual([
          { ders: ad.soruDersi, toplam: 10, dogru: 0, yanlis: 0 },
        ])
      }
    }
  }, 60_000)

  it('her şablonda geçerli ders/grup adını ve bütün ek biçimlerini deneme sonucuna yazar', () => {
    for (const sablon of HAZIR_SABLONLAR) {
      const secenek = { sablonlar: HAZIR_SABLONLAR, varsayilanSablonId: sablon.id, kip: 'deneme' as const }
      for (const ad of SESLI_AD_TABLOSU) {
        // "Edebiyat Sosyal 1" şablondaki iki ayrı sosyal alt testi kapsar;
        // mevcut toplu sonuç modeli yalnız Sosyal/Fen tutabildiğinden onu
        // sayıya bölmeden ders adı gibi kaydetmek güvenli değildir.
        if (ad.ad === 'edebiyat sosyal 1') continue
        const adayDersler = sablon.dersler.filter((ders) => ad.dersKimlikleri.includes(ders.id))
        // Emre'nin kuralı: 'Edebiyat da Türkçe de Türk Dili ve Edebiyatı da aynı şey.'
        // TYT'de ders turkce; AYT EA/Sözel ve seviye tespitte edebiyat.
        // İkisi birden olan şablon varsa söylenen ada en yakın olan seçilir.
        // Aynı şablonda Tarih-1 ve Tarih-2 gibi birden çok hedefe giden yalın
        // adlar güvenle tek derse yazılamaz; çözücü bunları bilerek atlar.
        const ders =
          adayDersler.length === 1
            ? adayDersler[0]
            : adayDersler.length > 1 && adayDersler.some((d) => d.id === 'turkce') && adayDersler.some((d) => d.id === 'edebiyat')
              ? (edebiyataYakinMi(ad.ad)
                ? adayDersler.find((d) => d.id === 'edebiyat')
                : adayDersler.find((d) => d.id === 'turkce'))
              : undefined
        const grup = ad.grup && sablon.dersler.filter((ders) => dersinGrubu(ders.id) === ad.grup).length >= 2 ? ad.grup : null
        if (!ders && !grup) continue
        for (const [bicimSirasi, bicim] of AD_BICIMLERI.entries()) {
          // 1 ve 2, bazı resmî AYT grup adlarının kendi parçasıdır; sonuç
          // sayısı sanılmaması için ayırt edici bir değer kullanılır.
          const sonuc = sesliMetniCoz(`${bicim(ad.ad)} 3 doğru 0 yanlış`, secenek)
          if (ders) {
            expect(sonuc.deneme?.dersler, `${sablon.id}: ${ad.ad} / ${bicimSirasi}`).toContainEqual({ dersId: ders.id, dogru: 3, yanlis: 0 })
          } else {
            expect(sonuc.deneme?.toplu, `${sablon.id}: ${ad.ad} / ${bicimSirasi}`).toContainEqual({ grup, dogru: 3, yanlis: 0 })
          }
        }
      }
    }
    // Bütün şablon × ad × ek birleşimi birkaç saniye sürer; varsayılan 5 sn sınırı dar.
  }, 60_000)

  it('Emre’nin kuralı: Türkçe = Edebiyat = Türk Dili ve Edebiyatı tek aile olarak şablona yazılır', () => {
    // TYT'de ders turkce
    for (const ad of ['edebiyat', 'türk dili ve edebiyatı', 'tde', 'türkçe', 'paragraf', 'dil bilgisi']) {
      const c = sesliMetniCoz(`${ad} 25 doğru 2 yanlış`, {
        sablonlar: HAZIR_SABLONLAR,
        varsayilanSablonId: 'tyt',
        kip: 'deneme',
      })
      expect(c.deneme?.dersler, ad).toEqual([{ dersId: 'turkce', dogru: 25, yanlis: 2 }])
      expect(c.denemedeYok ?? [], ad).toEqual([])
    }

    // AYT EA / Sözel ve 9. sınıf seviye tespitte ders edebiyat
    for (const sablonId of ['ayt-ea', 'ayt-soz', 'okul']) {
      for (const ad of ['türkçe', 'edebiyat', 'türk dili ve edebiyatı', 'tde', 'paragraf']) {
        const c = sesliMetniCoz(`${ad} 20 doğru 4 yanlış`, {
          sablonlar: HAZIR_SABLONLAR,
          varsayilanSablonId: sablonId,
          kip: 'deneme',
        })
        expect(c.deneme?.dersler, `${sablonId}: ${ad}`).toEqual([{ dersId: 'edebiyat', dogru: 20, yanlis: 4 }])
        expect(c.denemedeYok ?? [], `${sablonId}: ${ad}`).toEqual([])
      }
    }
  })

  it('ikisi birden olan şablonda en yakın derse yazar', () => {
    const ozelSablon = {
      id: 'ozel-karma',
      ad: 'Özel Karma',
      tur: 'ayt' as const,
      yanlisKatsayi: 4,
      hazir: false,
      dersler: [
        { id: 'turkce', ad: 'Türkçe', soruSayisi: 40 },
        { id: 'edebiyat', ad: 'Edebiyat', soruSayisi: 24 },
      ],
    }
    const secenek = { sablonlar: [ozelSablon], varsayilanSablonId: 'ozel-karma', kip: 'deneme' as const }

    expect(sesliMetniCoz('türkçe 30 doğru 5 yanlış', secenek).deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 30, yanlis: 5 },
    ])
    expect(sesliMetniCoz('paragraf 20 doğru 2 yanlış', secenek).deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 20, yanlis: 2 },
    ])
    expect(sesliMetniCoz('edebiyat 20 doğru 4 yanlış', secenek).deneme?.dersler).toEqual([
      { dersId: 'edebiyat', dogru: 20, yanlis: 4 },
    ])
    expect(sesliMetniCoz('tde 18 doğru 3 yanlış', secenek).deneme?.dersler).toEqual([
      { dersId: 'edebiyat', dogru: 18, yanlis: 3 },
    ])
  })

  it('hiçbiri olmayan şablonda (AYT Sayısal, YDT) denemedeYok listesine "Türkçe" yazar', () => {
    for (const sablonId of ['ayt-say', 'ydt']) {
      // YDT'nin kendi paragraf bölümü var: orada "paragraf" YDT'ye yazılır (3. tur kuralı).
      const adlar = ['edebiyat', 'türkçe', 'türk dili ve edebiyatı', 'tde', ...(sablonId === 'ydt' ? [] : ['paragraf'])]
      for (const ad of adlar) {
        const c = sesliMetniCoz(`${ad} 20 doğru 3 yanlış`, {
          sablonlar: HAZIR_SABLONLAR,
          varsayilanSablonId: sablonId,
          kip: 'deneme',
        })
        expect(c.deneme?.dersler ?? [], `${sablonId}: ${ad}`).toEqual([])
        expect(c.denemedeYok, `${sablonId}: ${ad}`).toEqual(['Türkçe'])
      }
    }
  })
})

describe('kısaltma, ekli biçim, konu ve numaralı ders adları', () => {
  const soru = (metin: string) => sesliMetniCoz(metin, SORU_DURUMU)
  const deneme = (metin: string, sablonId: string) =>
    sesliMetniCoz(metin, { sablonlar: HAZIR_SABLONLAR, varsayilanSablonId: sablonId, kip: 'deneme' })

  it('kısaltmaları kanonik derse yazar', () => {
    const beklenen: [string, string][] = [
      ['edb', 'Türkçe'], ['edeb', 'Türkçe'], ['tr', 'Türkçe'], ['ing', 'Yabancı Dil'], ['biy', 'Biyoloji'],
      ['fiz', 'Fizik'], ['kim', 'Kimya'], ['cog', 'Coğrafya'], ['coğ', 'Coğrafya'], ['tar', 'Tarih'],
      ['fel', 'Felsefe'], ['mat', 'Matematik'], ['geo', 'Matematik'],
    ]
    for (const [ad, ders] of beklenen) {
      expect(soru(`${ad} 20 soru çözdüm`).sorular, ad).toEqual([{ ders, toplam: 20, dogru: 0, yanlis: 0 }])
    }
    expect(deneme('tr 33/5 mat 22/7 fen 9/4 sos 15/2', 'tyt').deneme?.toplu).toEqual([
      { grup: 'fen', dogru: 9, yanlis: 4 },
      { grup: 'sosyal', dogru: 15, yanlis: 2 },
    ])
  })

  it('"tr" yalnız sayı ya da ders sözcüğü yanında ders adıdır; "kimden" gibi sözcükler ders olmaz', () => {
    expect(soru('tr dersi 10 soru çözdüm').sorular).toEqual([{ ders: 'Türkçe', toplam: 10, dogru: 0, yanlis: 0 }])
    expect(soru('tr gibi bir şey 10 soru çözdüm').sorular).toEqual([])
    expect(soru('kimden 20 soru çözdüm').sorular).toEqual([])
  })

  it('çoğul ve iyelikli biçimleri soru kipinde tanır', () => {
    for (const [metin, ders] of [
      ['problemlerden 25 soru çözdüm', 'Matematik'],
      ['paragraflar 30 soru', 'Türkçe'],
      ['türkçemde 30 soru', 'Türkçe'],
      ['matematiğimde 30 soru', 'Matematik'],
      ['fiziğinden 30 soru', 'Fizik'],
      ['biyolojik 30 soru', 'Biyoloji'],
    ] as const) {
      expect(soru(metin).sorular, metin).toEqual([{ ders, toplam: metin.includes('25') ? 25 : 30, dogru: 0, yanlis: 0 }])
    }
  })

  it('denemede çoğul ad yorumdur, ders sonucu bölünmez', () => {
    const c = deneme('türkçe 31 doğru 6 yanlış paragraflarda zorlandım matematikte problemler kötüydü 17 doğru 9 yanlış', 'tyt')
    expect(c.anlasilmayan).toEqual([])
    expect(c.deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 31, yanlis: 6 },
      { dersId: 'matematik', dogru: 17, yanlis: 9 },
    ])
  })

  it('konu adları yalnız soru kipinde derse gider', () => {
    for (const [metin, ders] of [
      ['limitten 20 soru çözdüm', 'Matematik'],
      ['hücreden 20 soru çözdüm', 'Biyoloji'],
      ['mol konusundan 20 soru çözdüm', 'Kimya'],
      ['kuvvet ve hareket 20 soru', 'Fizik'],
      ['osmanlı tarihinden 20 soru', 'Tarih'],
      ['iklim 20 soru', 'Coğrafya'],
      ['ilk türk devletleri 20 soru', 'Tarih'],
    ] as const) {
      expect(soru(metin).sorular, metin).toEqual([{ ders, toplam: 20, dogru: 0, yanlis: 0 }])
    }
    const c = deneme('türkçe 30 doğru 5 yanlış limitte çok zorlandım', 'tyt')
    expect(c.anlasilmayan).toEqual([])
    expect(c.denemedeYok ?? []).toEqual([])
  })

  it('İngilizce ders adlarını tanır ama tanıyıcıya ipucu vermez', () => {
    expect(soru('today 50 math 10 physics').sorular).toEqual([
      { ders: 'Matematik', toplam: 50, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 10, dogru: 0, yanlis: 0 },
    ])
    for (const [metin, ders] of [
      ['chemistry 20 soru', 'Kimya'], ['biology 20 soru', 'Biyoloji'], ['history 20 soru', 'Tarih'],
      ['geography 20 soru', 'Coğrafya'], ['turkish 20 soru', 'Türkçe'], ['english 20 soru', 'Yabancı Dil'],
    ] as const) {
      expect(soru(metin).sorular, metin).toEqual([{ ders, toplam: 20, dogru: 0, yanlis: 0 }])
    }
    expect(deneme('math 30 doğru 6 yanlış', 'tyt').deneme?.dersler).toEqual([{ dersId: 'matematik', dogru: 30, yanlis: 6 }])
    for (const ad of ['math', 'physics', 'chemistry', 'biology', 'history', 'geography', 'turkish']) {
      expect(SESLI_IPUCU_ADLARI).not.toContain(ad)
    }
  })

  it('son ünlüsü düşmüş "felsef" Felsefe; doğru yazımla çakışıp belirsizleşmez', () => {
    expect(deneme('tarıh 4 dogru 1 yanlis felsef 3 dogru 2 yanlis', 'tyt').deneme?.dersler).toEqual([
      { dersId: 'tarih', dogru: 4, yanlis: 1 },
      { dersId: 'felsefe', dogru: 3, yanlis: 2 },
    ])
    // AYT EA'da felsefe yok: doğru yazım da "felsef-e" diye okunabildiği için belirsiz sayılmamalı.
    const c = deneme('felsefe 4 doğru 1 yanlış', 'ayt-ea')
    expect(c.anlasilmayan).toEqual([])
    expect(c.denemedeYok).toEqual(['Felsefe'])
  })

  it('numaralı AYT derslerini ayırır; ardından sonuç gelen numara sonuç sayısıdır', () => {
    expect(deneme('tarih 1 9 doğru 1 yanlış tarih iki 10 doğru 1 yanlış', 'ayt-soz').deneme?.dersler).toEqual([
      { dersId: 'tarih1', dogru: 9, yanlis: 1 },
      { dersId: 'tarih2', dogru: 10, yanlis: 1 },
    ])
    for (const [metin, dersId] of [
      ['tarih1 4d 2y', 'tarih1'], ['birinci coğrafya 4 doğru 2 yanlış', 'cografya1'], ['ikinci tarih 4 doğru 2 yanlış', 'tarih2'],
      ['tarih ikide 4 doğru 2 yanlış', 'tarih2'], ['coğrafya ikiden 4 doğru 2 yanlış', 'cografya2'], ['tarih 2 de 4 doğru 2 yanlış', 'tarih2'],
    ] as const) {
      expect(deneme(metin, 'ayt-soz').deneme?.dersler, metin).toEqual([{ dersId, dogru: 4, yanlis: 2 }])
    }
    // Sözel'de yalın "tarih" iki teste gidebilir; tahmin edilmez.
    expect(deneme('tarih 9 doğru 1 yanlış', 'ayt-soz').deneme?.dersler).toEqual([])
    // TYT'de numaralı test yok: "tarih 1 3" = 1 doğru 3 yanlış.
    expect(deneme('tarih 1 3', 'tyt').deneme?.dersler).toEqual([{ dersId: 'tarih', dogru: 1, yanlis: 3 }])
  })
})
