import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliCozum } from './sesli-giris'
import {
  ACILIS_SORUSU,
  birikimeEkle,
  BOS_BIRIKIM,
  rabiCevabi,
  type SohbetBirikimi,
} from './sesli-sohbet'
import { aileSoyleyisleri, CEVAP_HAVUZU, havuzdanKuruluMu, type AileParcasi, type CevapAilesi } from './sesli-cevap-havuzu'
import type { Sablon } from './types'

const SECENEK_SABLONLAR: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

/**
 * Rabi'nin cümleleri havuzdan seçilir (lib/sesli-cevap-havuzu.ts, 2026-12-11): sabit
 * metin yerine her balonun doğru ailelerden, doğru bilgiyle (sayı, ders adı) kurulduğu sınanır.
 */
function balonlar(cevap: string[], ...beklenen: (readonly AileParcasi[])[]) {
  expect(cevap).toHaveLength(beklenen.length)
  beklenen.forEach((parcalar, i) => expect(havuzdanKuruluMu(cevap[i]!, parcalar), cevap[i]).toBe(true))
}

describe('Sabitler', () => {
  it('BOS_BIRIKIM başlangıç durumu boş sorular ve null deneme içermelidir', () => {
    expect(BOS_BIRIKIM).toEqual({
      sorular: [],
      deneme: null,
    })
  })

  it('ACILIS_SORUSU beklenen karşılama metnini içermelidir', () => {
    expect(ACILIS_SORUSU).toBe('Bugün ne çözdün?')
  })
})

describe('sohbet niyeti', () => {
  const bosCozum: SesliCozum = { sorular: [], deneme: null, anlasilmayan: [] }

  it('merhaba ve selam öneklerini mesaj sırasından bağımsız korur', () => {
    for (let sira = 0; sira < 6; sira++) {
      balonlar(rabiCevabi(bosCozum, { sablonlar: SECENEK_SABLONLAR, mesajSirasi: sira, metin: 'Merhaba abi' }), ['selamMerhaba'])
      balonlar(rabiCevabi(bosCozum, { sablonlar: SECENEK_SABLONLAR, mesajSirasi: sira, metin: 'Selam kanka' }), ['selamSelam'])
    }
    expect(aileSoyleyisleri('selamMerhaba').every((c) => c.startsWith('Merhaba'))).toBe(true)
    expect(aileSoyleyisleri('selamSelam').every((c) => c.startsWith('Selam'))).toBe(true)
  })

  it('Buradayım yanıtını yalnız varlık yoklamasında verir', () => {
    balonlar(rabiCevabi(bosCozum, { sablonlar: SECENEK_SABLONLAR, mesajSirasi: 0, metin: 'Orada mısın?' }), ['orada'])
    expect(aileSoyleyisleri('orada').every((c) => /buradayım/i.test(c))).toBe(true)
    // Öbür ailelerde "buradayım" geçmez: yoklama cevabı başka niyete karışmasın.
    for (const aile of Object.keys(CEVAP_HAVUZU) as CevapAilesi[]) {
      if (aile !== 'orada') expect(aileSoyleyisleri(aile).filter((c) => /buradayım/i.test(c)), aile).toEqual([])
    }
  })
})

describe('birikimeEkle', () => {
  it('aynı ders tekrar geldiğinde toplam, doğru ve yanlış sayıları toplanır', () => {
    const baslangic: SohbetBirikimi = {
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }],
      deneme: null,
    }

    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 20, dogru: 18, yanlis: 2 }],
      deneme: null,
      anlasilmayan: [],
    }

    const sonuc = birikimeEkle(baslangic, cozum)

    expect(sonuc.sorular).toEqual([
      { ders: 'Matematik', toplam: 60, dogru: 50, yanlis: 10 },
    ])
  })

  it('yeni ders eklendiğinde sona eklenir ve önceki derslerin sırası korunur', () => {
    const baslangic: SohbetBirikimi = {
      sorular: [
        { ders: 'Türkçe', toplam: 40, dogru: 0, yanlis: 0 },
        { ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 },
      ],
      deneme: null,
    }

    const cozum: SesliCozum = {
      sorular: [
        { ders: 'Matematik', toplam: 50, dogru: 0, yanlis: 0 },
        { ders: 'Fizik', toplam: 25, dogru: 0, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    }

    const sonuc = birikimeEkle(baslangic, cozum)

    expect(sonuc.sorular).toEqual([
      { ders: 'Türkçe', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 },
      { ders: 'Matematik', toplam: 50, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 25, dogru: 0, yanlis: 0 },
    ])
  })

  it('girdi nesnelerini ve alt dizilerini mutasyona uğratmaz (saf fonksiyon)', () => {
    const baslangic: SohbetBirikimi = {
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 30, yanlis: 10 }],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }],
        toplu: [],
        toplamNet: 80,
      },
    }

    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 20, dogru: 15, yanlis: 5 }],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'matematik', dogru: 25, yanlis: 4 }],
        toplu: [],
        toplamNet: 85,
      },
      anlasilmayan: ['anlasilmayan parca'],
    }

    const baslangicKopya = JSON.parse(JSON.stringify(baslangic))
    const cozumKopya = JSON.parse(JSON.stringify(cozum))

    const sonuc = birikimeEkle(baslangic, cozum)

    expect(baslangic).toEqual(baslangicKopya)
    expect(cozum).toEqual(cozumKopya)
    expect(sonuc).not.toBe(baslangic)
    expect(sonuc.sorular).not.toBe(baslangic.sorular)
    expect(sonuc.deneme).not.toBe(baslangic.deneme)
  })

  it('deneme birikimde yoksa yenisi alınır', () => {
    const baslangic: SohbetBirikimi = {
      sorular: [],
      deneme: null,
    }

    const cozum: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'turkce', dogru: 35, yanlis: 4 }],
        toplu: [],
        toplamNet: 85.5,
      },
      anlasilmayan: [],
    }

    const sonuc = birikimeEkle(baslangic, cozum)

    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [{ dersId: 'turkce', dogru: 35, yanlis: 4 }],
      toplu: [],
      toplamNet: 85.5,
    })
  })

  it('deneme aynı şablonda ise aynı ders düzeltilir, yeni ders sona eklenir', () => {
    const baslangic: SohbetBirikimi = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [
          { dersId: 'turkce', dogru: 30, yanlis: 5 },
          { dersId: 'matematik', dogru: 25, yanlis: 3 },
        ],
        toplu: [],
        toplamNet: null,
      },
    }

    const cozum: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [
          { dersId: 'turkce', dogru: 34, yanlis: 4 },
          { dersId: 'fizik', dogru: 6, yanlis: 1 },
        ],
        toplu: [],
        toplamNet: 90,
      },
      anlasilmayan: [],
    }

    const sonuc = birikimeEkle(baslangic, cozum)

    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [
        { dersId: 'turkce', dogru: 34, yanlis: 4 },
        { dersId: 'matematik', dogru: 25, yanlis: 3 },
        { dersId: 'fizik', dogru: 6, yanlis: 1 },
      ],
      toplu: [],
      toplamNet: 90,
    })
  })

  it('deneme aynı şablonda yeni toplamNet null ise eskisini korur, null değilse yenisini alır', () => {
    const baslangicNetli: SohbetBirikimi = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [],
        toplu: [],
        toplamNet: 80,
      },
    }

    const netDegismeyenCozum: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'turkce', dogru: 35, yanlis: 3 }],
        toplu: [],
        toplamNet: null,
      },
      anlasilmayan: [],
    }

    const sonuc1 = birikimeEkle(baslangicNetli, netDegismeyenCozum)
    expect(sonuc1.deneme?.toplamNet).toBe(80)

    const netGuncelleyenCozum: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [],
        toplu: [],
        toplamNet: 88.5,
      },
      anlasilmayan: [],
    }

    const sonuc2 = birikimeEkle(sonuc1, netGuncelleyenCozum)
    expect(sonuc2.deneme?.toplamNet).toBe(88.5)
  })

  it('farklı sablonId gelirse yeni deneme eskisinin tamamen yerine geçer', () => {
    const baslangic: SohbetBirikimi = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }],
        toplu: [],
        toplamNet: 80,
      },
    }

    const cozumAyt: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'ayt-say',
        dersler: [{ dersId: 'matematik', dogru: 35, yanlis: 3 }],
        toplu: [],
        toplamNet: 65,
      },
      anlasilmayan: [],
    }

    const sonuc = birikimeEkle(baslangic, cozumAyt)

    expect(sonuc.deneme).toEqual({
      sablonId: 'ayt-say',
      dersler: [{ dersId: 'matematik', dogru: 35, yanlis: 3 }],
      toplu: [],
      toplamNet: 65,
    })
  })

  it('çözümde deneme null ise mevcut deneme korunur', () => {
    const baslangic: SohbetBirikimi = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 6 }],
        toplu: [],
        toplamNet: null,
      },
    }

    const cozum: SesliCozum = {
      sorular: [{ ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    }

    const sonuc = birikimeEkle(baslangic, cozum)

    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 6 }],
      toplu: [],
      toplamNet: null,
    })
    expect(sonuc.sorular).toEqual([
      { ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 },
    ])
  })

  it('anlasilmayan parçalar birikime girmez', () => {
    const baslangic = BOS_BIRIKIM
    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: ['fizik 15 soru', 'gece cozulenler'],
    }

    const sonuc = birikimeEkle(baslangic, cozum)

    expect(sonuc).toEqual({
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }],
      deneme: null,
    })
    expect((sonuc as Record<string, unknown>).anlasilmayan).toBeUndefined()
  })
})

describe('rabiCevabi', () => {
  it('tek ders doğru/yanlış yokken virgüllü özet üretir', () => {
    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 80, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(cevap, [['soruTekDers', { ders: 'Matematik', toplam: 80 }]], ['kapanis'])
  })

  it('tek ders doğru/yanlış varken ayrıntılı özet üretir', () => {
    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }],
      deneme: null,
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 1,
    })

    balonlar(cevap, [['soruTekDersSonuclu', { ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }]], ['kapanis'])
  })

  it('birden çok ders (2-4 ders) özetini ders ve soru sayılarıyla birleştirir', () => {
    const ikiDers: SesliCozum = {
      sorular: [
        { ders: 'Matematik', toplam: 80, dogru: 0, yanlis: 0 },
        { ders: 'Kimya', toplam: 65, dogru: 0, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    }

    expect(
      rabiCevabi(ikiDers, { sablonlar: SECENEK_SABLONLAR, mesajSirasi: 2 }),
    ).toSatisfy((cevap: string[]) => {
      balonlar(cevap, [['soruCokDers', { dersler: 'Matematik 80, Kimya 65' }]], ['kapanis'])
      return true
    })

    const dortDers: SesliCozum = {
      sorular: [
        { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
        { ders: 'Fizik', toplam: 30, dogru: 0, yanlis: 0 },
        { ders: 'Kimya', toplam: 25, dogru: 0, yanlis: 0 },
        { ders: 'Biyoloji', toplam: 20, dogru: 0, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    }

    expect(
      rabiCevabi(dortDers, { sablonlar: SECENEK_SABLONLAR, mesajSirasi: 0 }),
    ).toSatisfy((cevap: string[]) => {
      balonlar(cevap, [['soruCokDers', { dersler: 'Matematik 40, Fizik 30, Kimya 25, Biyoloji 20' }]], ['kapanis'])
      return true
    })
  })

  it('çok ders (5 ders) için en çok 4 dersi sayıp "ve 1 ders daha" ekler', () => {
    const besDers: SesliCozum = {
      sorular: [
        { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
        { ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 },
        { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
        { ders: 'Biyoloji', toplam: 15, dogru: 0, yanlis: 0 },
        { ders: 'Türkçe', toplam: 25, dogru: 0, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(besDers, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 3,
    })

    balonlar(cevap, [['soruCokDersFazla', { dersler: 'Matematik 40, Kimya 30, Fizik 20, Biyoloji 15', kalan: 1 }]], ['kapanis'])
  })

  it('çok ders (6 ders) için "ve 2 ders daha" ekler', () => {
    const altiDers: SesliCozum = {
      sorular: [
        { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
        { ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 },
        { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
        { ders: 'Biyoloji', toplam: 15, dogru: 0, yanlis: 0 },
        { ders: 'Türkçe', toplam: 25, dogru: 0, yanlis: 0 },
        { ders: 'Tarih', toplam: 10, dogru: 0, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(altiDers, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(cevap, [['soruCokDersFazla', { dersler: 'Matematik 40, Kimya 30, Fizik 20, Biyoloji 15', kalan: 2 }]], ['kapanis'])
  })

  it('deneme anlaşıldığında şablon ve ders adlarını gerçek adlarla yazar', () => {
    const cozum: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [
          { dersId: 'turkce', dogru: 33, yanlis: 4 },
          { dersId: 'matematik', dogru: 29, yanlis: 6 },
        ],
        toplu: [],
        toplamNet: null,
      },
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(
      cevap,
      [['denemeDersOzetiBaslikli', { baslik: 'TYT denemesi', ozet: 'Türkçe 33 doğru 4 yanlış, Temel Matematik 29 doğru 6 yanlış.' }]],
      ['kapanis'],
    )
  })

  it('deneme şablonunda veya listesinde bulunamayan ders/şablon kimliğini korur', () => {
    const cozum: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'bilinmeyen-sablon',
        dersler: [{ dersId: 'bilinmeyen-ders', dogru: 10, yanlis: 2 }],
        toplu: [],
        toplamNet: null,
      },
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(
      cevap,
      [['denemeDersOzetiBaslikli', { baslik: 'bilinmeyen-sablon denemesi', ozet: 'bilinmeyen-ders 10 doğru 2 yanlış.' }]],
      ['kapanis'],
    )
  })

  it('denemede yalnız toplam net söylendiyse ondalık virgülle özetler', () => {
    const bucukluNet: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [],
        toplu: [],
        toplamNet: 85.5,
      },
      anlasilmayan: [],
    }

    expect(
      rabiCevabi(bucukluNet, {
        sablonlar: SECENEK_SABLONLAR,
        mesajSirasi: 0,
      }),
    ).toSatisfy((cevap: string[]) => {
      balonlar(cevap, [['denemeToplamNetBaslikli', { baslik: 'TYT denemesi', net: '85,5' }]], ['kapanis'])
      return true
    })

    const tamNet: SesliCozum = {
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [],
        toplu: [],
        toplamNet: 90,
      },
      anlasilmayan: [],
    }

    expect(
      rabiCevabi(tamNet, {
        sablonlar: SECENEK_SABLONLAR,
        mesajSirasi: 0,
      }),
    ).toSatisfy((cevap: string[]) => {
      balonlar(cevap, [['denemeToplamNetBaslikli', { baslik: 'TYT denemesi', net: 90 }]], ['kapanis'])
      return true
    })
  })

  it('anlaşılmayan parça ile anlaşılan ders birlikte geldiğinde uyarı kapanış sorusunun yerine ikinci balondur', () => {
    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 80, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: ['sosyal 15 doğru'],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    // Kısa parça tırnaksız, olduğu gibi anılır.
    // "Bir daha söyler misin?" ile "Başka var mı?" art arda iki soru olmasın.
    balonlar(cevap, [['soruTekDers', { ders: 'Matematik', toplam: 80 }]], [['anlasilmayanKisa', { parca: 'sosyal 15 doğru' }]])
  })

  it('uzun anlaşılmayan parçanın yalnız ilk sözcükleri … ile anılır', () => {
    const uzunParca = 'kimyadan çözdüğüm soruların ikinci testi çok zordu'
    expect(uzunParca.length).toBeGreaterThan(40)

    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [uzunParca],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(cevap, [['soruTekDers', { ders: 'Matematik', toplam: 40 }]], [['anlasilmayanUzun', { bas: 'kimyadan çözdüğüm soruların…' }]])
  })

  it('kısaltma emojiyi ortadan bölmez', () => {
    const parca = `${'a'.repeat(39)}🎉🎉 devam`
    const cevap = rabiCevabi(
      { sorular: [], deneme: null, anlasilmayan: [parca] },
      { sablonlar: SECENEK_SABLONLAR, mesajSirasi: 0 },
    )
    const metin = cevap.join(' ')
    // Biçim cevap havuzundan gelir; tek koşul emojinin yarım kalmaması.
    expect(metin).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/)
  })

  it('hiçbir şey anlaşılmadığında tek balon ve örnekli yönlendirme döner', () => {
    const cozum: SesliCozum = {
      sorular: [],
      deneme: null,
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(cevap, ['anlasilmayanOrnek'])
  })

  it('yalnızca anlaşılmayan parça olduğunda tek balon olarak uyarı döner', () => {
    const cozum: SesliCozum = {
      sorular: [],
      deneme: null,
      anlasilmayan: ['otuz beş sosyoloji'],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(cevap, [['anlasilmayanKisa', { parca: 'otuz beş sosyoloji' }]])
  })

  it('hedefeKalan verildiğinde toplam soru hedefe eşit veya büyükse kutlama cümlesi ekler', () => {
    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 80, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
      hedefeKalan: 50,
    })

    balonlar(cevap, [['soruTekDers', { ders: 'Matematik', toplam: 80 }], 'hedefTamam'], ['kapanis'])
  })

  it('hedefeKalan henüz sağlanmadıysa veya 0/negatif ise kutlama cümlesi eklemez', () => {
    const cozum: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    }

    const cevapYetmeyen = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
      hedefeKalan: 50,
    })
    balonlar(cevapYetmeyen, [['soruTekDers', { ders: 'Matematik', toplam: 40 }]], ['kapanis'])

    const cevapSifir = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
      hedefeKalan: 0,
    })
    balonlar(cevapSifir, [['soruTekDers', { ders: 'Matematik', toplam: 40 }]], ['kapanis'])

    const cevapNull = rabiCevabi(cozum, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
      hedefeKalan: null,
    })
    balonlar(cevapNull, [['soruTekDers', { ders: 'Matematik', toplam: 40 }]], ['kapanis'])
  })

  it('kapanış sorusu havuzdan gelir; art arda iki mesajda aynı soru tekrar etmez', () => {
    const cozum: SesliCozum = {
      sorular: [{ ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    }

    const kapanislar = Array.from({ length: 30 }, (_, sira) => rabiCevabi(cozum, { sablonlar: SECENEK_SABLONLAR, mesajSirasi: sira })[1]!)
    for (const [sira, kapanis] of kapanislar.entries()) {
      expect(aileSoyleyisleri('kapanis'), `${sira}`).toContain(kapanis)
      if (sira > 0) expect(kapanis, `${sira}`).not.toBe(kapanislar[sira - 1])
    }
    // Aynı girdi her zaman aynı cümleyi verir (deterministik).
    expect(rabiCevabi(cozum, { sablonlar: SECENEK_SABLONLAR, mesajSirasi: 7 })[1]).toBe(kapanislar[7])
  })

  it('hem soru hem deneme anlaşıldığında özetler tek balonda birleşir', () => {
    const karma: SesliCozum = {
      sorular: [{ ders: 'Matematik', toplam: 80, dogru: 0, yanlis: 0 }],
      deneme: {
        sablonId: 'tyt',
        dersler: [],
        toplu: [],
        toplamNet: 87,
      },
      anlasilmayan: [],
    }

    const cevap = rabiCevabi(karma, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })

    balonlar(
      cevap,
      [['soruTekDers', { ders: 'Matematik', toplam: 80 }], ['denemeToplamNetBaslikli', { baslik: 'TYT denemesi', net: 87 }]],
      ['kapanis'],
    )
  })

  it('gerçek sesliMetniCoz çıktılarıyla uçtan uca doğru yanıtlar üretir', () => {
    const cozum1 = sesliMetniCoz('Matematik 40 soru çözdüm 32 doğru 8 yanlış', {
      sablonlar: SECENEK_SABLONLAR,
      varsayilanSablonId: 'tyt',
    })
    const cevap1 = rabiCevabi(cozum1, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 0,
    })
    balonlar(cevap1, [['soruTekDersSonuclu', { ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }]], ['kapanis'])

    const cozum2 = sesliMetniCoz('bugün çok yoruldum', {
      sablonlar: SECENEK_SABLONLAR,
      varsayilanSablonId: 'tyt',
    })
    const cevap2 = rabiCevabi(cozum2, {
      sablonlar: SECENEK_SABLONLAR,
      mesajSirasi: 1,
    })
    balonlar(cevap2, ['anlasilmayanOrnek'])

    let birikim = BOS_BIRIKIM
    birikim = birikimeEkle(birikim, cozum1)
    expect(birikim.sorular).toEqual([
      { ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 },
    ])
  })
})
