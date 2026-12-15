import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import {
  duyulaniDuzelt,
  enIyiAdayiSec,
  gecerliAdaySec,
  sayilariRakamaCevir,
  type SesliCozum,
  sesliMetniCoz,
  TANIMA_IPUCLARI,
} from './sesli-giris'
import type { Sablon } from './types'

const SECENEK_SABLONLAR: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

function coz(
  metin: string,
  varsayilanSablonId = 'tyt',
  sablonlar: Sablon[] = SECENEK_SABLONLAR,
): SesliCozum {
  return sesliMetniCoz(metin, { sablonlar, varsayilanSablonId })
}

describe('sayilariRakamaCevir', () => {
  it('temel yazılı sayıları rakama çevirir, sayı olmayan kelimelere dokunmaz', () => {
    expect(sayilariRakamaCevir('seksen yedi')).toBe('87')
    expect(sayilariRakamaCevir('yüz')).toBe('100')
    expect(sayilariRakamaCevir('iki yüz on')).toBe('210')
    expect(sayilariRakamaCevir('onun dışında')).toBe('onun dışında')
    expect(sayilariRakamaCevir('otuz beş')).toBe('35')
    expect(sayilariRakamaCevir('yüz yirmi')).toBe('120')
    expect(sayilariRakamaCevir('seksen')).toBe('80')
  })

  it('sayı konumundaki "on"u çevirir ama "ön" ve "ondan"a dokunmaz', () => {
    expect(sayilariRakamaCevir('on matematik')).toBe('10 matematik')
    expect(sayilariRakamaCevir('ön hazırlık yaptım')).toBe('ön hazırlık yaptım')
    expect(sayilariRakamaCevir('ondan sonra yirmi soru')).toBe('ondan sonra 20 soru')
  })

  it('ardışık iki ayrı sayıyı tek sayıda toplamaz ve sıra sayılarını bölmez', () => {
    expect(sayilariRakamaCevir('Türkçe otuz beş üç')).toBe('Türkçe 35 3')
    expect(sayilariRakamaCevir('beşinci üniteden kırk soru')).toBe('beşinci üniteden 40 soru')
    expect(sayilariRakamaCevir('bir de otuz matematik')).toBe('bir de 30 matematik')
    expect(sayilariRakamaCevir('yirmi bir soru')).toBe('21 soru')
  })

  it('yazıyla söylenmiş üleştirme ve iyelik ekli sayıları koruyarak çevirir', () => {
    expect(sayilariRakamaCevir('yirmişer soru')).toBe("20'şer soru")
    expect(sayilariRakamaCevir('yirmisi doğru')).toBe("20'si doğru")
  })
})

describe('sesliMetniCoz — temel senaryolar', () => {
  it('1. deneme neti ile onun dışındaki soru çözümlerini ayırır', () => {
    const sonuc = coz(
      'Bugün okulda TYT denemesi çözdük TYT denemesinde 87 net yaptım onun dışında 80 matematik 65 tane de kimya sorusu çözdüm',
    )
    expect(sonuc.sorular).toEqual([
      { ders: 'Matematik', toplam: 80, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 65, dogru: 0, yanlis: 0 },
    ])
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [],
      toplamNet: 87,
    })
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('2. soru bağlamında toplam, doğru ve yanlışı çözer; deneme üretmez', () => {
    const sonuc = coz('Matematik 40 soru çözdüm 32 doğru 8 yanlış')
    expect(sonuc.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }])
    expect(sonuc.deneme).toBeNull()
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it("3. çekim ekli ders ve iyelikli doğru sayısında yanlışı 0 kabul eder", () => {
    const sonuc = coz("Fizikten 25 soru çözdüm 20'si doğru")
    expect(sonuc.sorular).toEqual([{ ders: 'Fizik', toplam: 25, dogru: 20, yanlis: 0 }])
    expect(sonuc.deneme).toBeNull()
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('4. yazıyla söylenmiş soru sayısını çözer', () => {
    const sonuc = coz('otuz beş tane biyoloji sorusu çözdüm')
    expect(sonuc.sorular).toEqual([{ ders: 'Biyoloji', toplam: 35, dogru: 0, yanlis: 0 }])
    expect(sonuc.deneme).toBeNull()
  })

  it('5. tür söylenmeyen denemede varsayılan şablonu ve ders doğru/yanlışlarını alır', () => {
    const sonuc = coz('Deneme çözdüm Türkçe 32 doğru 6 yanlış matematik 28 doğru 8 yanlış')
    expect(sonuc.sorular).toEqual([])
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [
        { dersId: 'turkce', dogru: 32, yanlis: 6 },
        { dersId: 'matematik', dogru: 28, yanlis: 8 },
      ],
      toplamNet: null,
    })
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('6. deneme bağlamında etiketsiz iki sayıyı doğru ve yanlış olarak okur', () => {
    const sonuc = coz('TYT denemesinde Türkçe 35 3 matematik 30 5')
    expect(sonuc.sorular).toEqual([])
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [
        { dersId: 'turkce', dogru: 35, yanlis: 3 },
        { dersId: 'matematik', dogru: 30, yanlis: 5 },
      ],
      toplamNet: null,
    })
  })

  it("7. üleştirme ekiyle bağlanan derslerin her birine aynı soru sayısını yazar", () => {
    const sonuc = coz("Tarih ve coğrafyadan 20'şer soru çözdüm")
    expect(sonuc.sorular).toEqual([
      { ders: 'Tarih', toplam: 20, dogru: 0, yanlis: 0 },
      { ders: 'Coğrafya', toplam: 20, dogru: 0, yanlis: 0 },
    ])
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('8. paragraf sorularını Türkçe dersine yazar', () => {
    const sonuc = coz('yüz yirmi paragraf sorusu çözdüm')
    expect(sonuc.sorular).toEqual([{ ders: 'Türkçe', toplam: 120, dogru: 0, yanlis: 0 }])
  })

  it('9. geometriyi Matematik dersine yazar', () => {
    const sonuc = coz('geometri 30 soru')
    expect(sonuc.sorular).toEqual([{ ders: 'Matematik', toplam: 30, dogru: 0, yanlis: 0 }])
  })

  it('10. doğru sayısı toplamı aşarsa kaydı düşürüp anlaşılmayana ekler', () => {
    const sonuc = coz('Matematik 40 soru 45 doğru')
    expect(sonuc.sorular).toEqual([])
    expect(sonuc.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('11. aynı ders soru bağlamında birden çok kez geçerse toplar', () => {
    const sonuc = coz('20 matematik çözdüm sonra 10 matematik daha çözdüm')
    expect(sonuc.sorular).toEqual([{ ders: 'Matematik', toplam: 30, dogru: 0, yanlis: 0 }])
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('12. İngilizceyi Yabancı Dil, dini Din Kültürü dersine eşler', () => {
    expect(coz('İngilizce 50 soru').sorular).toEqual([
      { ders: 'Yabancı Dil', toplam: 50, dogru: 0, yanlis: 0 },
    ])
    expect(coz('din 15 soru').sorular).toEqual([
      { ders: 'Din Kültürü', toplam: 15, dogru: 0, yanlis: 0 },
    ])
  })

  it('13. AYT denemesi söylendiğinde AYT şablonunu seçer', () => {
    const sonuc = coz('AYT denemesinde matematik 25 doğru 5 yanlış')
    expect(sonuc.deneme?.sablonId).toBe('ayt-say')
    expect(sonuc.deneme?.dersler).toEqual([{ dersId: 'matematik', dogru: 25, yanlis: 5 }])
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('14. deneme dersinin soru sayısını aşan sonucu düşürüp anlaşılmayana yazar', () => {
    const sonuc = coz('TYT denemesinde Türkçe 45 doğru 2 yanlış')
    expect(sonuc.deneme).toBeNull()
    expect(sonuc.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('15. ders ve deneme içermeyen günlük konuşmada her şeyi boş döner', () => {
    expect(coz('bugün çok yoruldum')).toEqual({
      sorular: [],
      deneme: null,
      anlasilmayan: [],
    })
  })
})

describe('kenar durumları', () => {
  it('ünsüz yumuşaması ve farklı çekim ekleri alan ders adlarını yakalar, CALISMA_DERSLERI sırasında döner', () => {
    const sonuc = coz(
      'kimyadan 30, fiziğe 20, matematiğe 40, Türkçeden 50, biyolojiden 25 soru çözdüm',
    )
    expect(sonuc.sorular).toEqual([
      { ders: 'Türkçe', toplam: 50, dogru: 0, yanlis: 0 },
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 },
      { ders: 'Biyoloji', toplam: 25, dogru: 0, yanlis: 0 },
    ])
  })

  it('edebiyat, sosyoloji, psikoloji ve mantık alt dallarını doğru ana derse toplar', () => {
    const sonuc = coz('edebiyat 25 soru sosyoloji 10 soru psikoloji 15 soru mantıktan 10 soru')
    expect(sonuc.sorular).toEqual([
      { ders: 'Türkçe', toplam: 25, dogru: 0, yanlis: 0 },
      { ders: 'Felsefe', toplam: 35, dogru: 0, yanlis: 0 },
    ])
  })

  it('kısaltmaları tanır ama başka kelimelerin içindeki heceleri ders sanmaz', () => {
    expect(coz('mat 30 soru kim 20 soru fiz 15 soru').sorular).toEqual([
      { ders: 'Matematik', toplam: 30, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 15, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 20, dogru: 0, yanlis: 0 },
    ])
    expect(coz('bugün biraz dinlendim otomat bozuktu')).toEqual({
      sorular: [],
      deneme: null,
      anlasilmayan: [],
    })
  })

  it('soru bağlamında yalnız doğru ve yanlış söylendiyse toplamı ikisinden hesaplar', () => {
    const sonuc = coz('Matematikten 32 doğru 8 yanlış yaptım')
    expect(sonuc.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }])
  })

  it('0 soru ve 500 üstü yanlış duyulmuş sayıları reddeder', () => {
    const sifir = coz('Matematik 0 soru çözdüm')
    expect(sifir.sorular).toEqual([])
    expect(sifir.anlasilmayan.length).toBeGreaterThan(0)

    const asiri = coz('Fizikten 650 soru çözdüm')
    expect(asiri.sorular).toEqual([])
    expect(asiri.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('üleştirme eki olmadan iki derse tek sayı verilirse tahmin yürütmez', () => {
    const sonuc = coz('Tarih ve coğrafyadan 20 soru çözdüm')
    expect(sonuc.sorular).toEqual([])
    expect(sonuc.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('çalışma süresi ve sınıf bilgisini soru sayısıyla karıştırmaz', () => {
    const sonuc = coz('Bugün 2 saat 11. sınıf matematik çalıştım 80 soru çözdüm')
    expect(sonuc.sorular).toEqual([{ ders: 'Matematik', toplam: 80, dogru: 0, yanlis: 0 }])
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('YDT / dil denemesi ve seviye tespit / okul denemesi şablonlarını seçer', () => {
    const dil = coz('Dil denemesi çözdüm İngilizce 70 doğru 5 yanlış')
    expect(dil.deneme).toEqual({
      sablonId: 'ydt',
      dersler: [{ dersId: 'ydt', dogru: 70, yanlis: 5 }],
      toplamNet: null,
    })

    const okul = coz('Okul denemesinde edebiyat 25 doğru 3 yanlış')
    expect(okul.deneme).toEqual({
      sablonId: 'okul',
      dersler: [{ dersId: 'edebiyat', dogru: 25, yanlis: 3 }],
      toplamNet: null,
    })

    const seviye = coz('Seviye tespit denemesinde 82,5 net yaptım')
    expect(seviye.deneme).toEqual({
      sablonId: 'okul',
      dersler: [],
      toplamNet: 82.5,
    })
  })

  it('varsayılan şablon zaten istenen türdeyse listedeki ilk şablon yerine varsayılanı korur', () => {
    const sonuc = coz('AYT denemesinde edebiyat 20 doğru 4 yanlış', 'ayt-ea')
    expect(sonuc.deneme?.sablonId).toBe('ayt-ea')
    expect(sonuc.deneme?.dersler).toEqual([{ dersId: 'edebiyat', dogru: 20, yanlis: 4 }])
  })

  it('Emre’nin kuralı: Türkçe = Edebiyat = Türk Dili ve Edebiyatı şablondaki karşılığına yazılır', () => {
    const tytEdebiyat = sesliMetniCoz('edebiyat 32 doğru 6 yanlış', {
      sablonlar: SECENEK_SABLONLAR,
      varsayilanSablonId: 'tyt',
      kip: 'deneme',
    })
    expect(tytEdebiyat.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 6 }])

    const aytTurkce = sesliMetniCoz('türkçe 20 doğru 4 yanlış', {
      sablonlar: SECENEK_SABLONLAR,
      varsayilanSablonId: 'ayt-ea',
      kip: 'deneme',
    })
    expect(aytTurkce.deneme?.dersler).toEqual([{ dersId: 'edebiyat', dogru: 20, yanlis: 4 }])

    const aytSay = sesliMetniCoz('edebiyat 20 doğru 4 yanlış', {
      sablonlar: SECENEK_SABLONLAR,
      varsayilanSablonId: 'ayt-say',
      kip: 'deneme',
    })
    expect(aytSay.deneme?.dersler ?? []).toEqual([])
    expect(aytSay.denemedeYok).toEqual(['Türkçe'])
  })

  it('buçuklu neti ve önce soru sonra deneme anlatılan akışı çözer', () => {
    const sonuc = coz(
      'Sabah 40 paragraf sorusu çözdüm akşam TYT denemesinde seksen yedi buçuk net yaptım bir de 30 fizik sorusu çözdüm',
    )
    expect(sonuc.sorular).toEqual([
      { ders: 'Türkçe', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 30, dogru: 0, yanlis: 0 },
    ])
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [],
      toplamNet: 87.5,
    })
    expect(sonuc.anlasilmayan).toEqual([])
  })
})

describe('çözücü düzeltmeleri', () => {
  it('deneme bağlamında yalın grup adlarını toplu sonuç olarak kaydeder, kalan dersleri korur', () => {
    const sonuc = coz(
      'TYT denemesi çözdüm türkçe 30 doğru 5 yanlış sosyal 15 doğru matematik 25 doğru 3 yanlış fen 12 doğru',
    )
    expect(sonuc.sorular).toEqual([])
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'matematik', dogru: 25, yanlis: 3 },
      ],
      toplu: [
        { grup: 'sosyal', dogru: 15, yanlis: 0 },
        { grup: 'fen', dogru: 12, yanlis: 0 },
      ],
      toplamNet: null,
    })
    expect(sonuc.anlasilmayan).toEqual([])

    const uzunGrup = coz(
      'TYT denemesinde Türkçe 32 doğru 4 yanlış sosyal bilimler 14 doğru 3 yanlış matematik 28 doğru 2 yanlış fen bilimleri 15 doğru 2 yanlış',
    )
    expect(uzunGrup.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [
        { dersId: 'turkce', dogru: 32, yanlis: 4 },
        { dersId: 'matematik', dogru: 28, yanlis: 2 },
      ],
      toplu: [
        { grup: 'sosyal', dogru: 14, yanlis: 3 },
        { grup: 'fen', dogru: 15, yanlis: 2 },
      ],
      toplamNet: null,
    })
    expect(uzunGrup.anlasilmayan).toEqual([])
  })

  it('kullanıcı şablonunda "Sosyal" veya "Fen" adlı tek ders varsa doğrudan ona eşler', () => {
    const ozelSablon: Sablon = {
      id: 'ozel-tyt',
      ad: 'Özel TYT',
      tur: 'tyt',
      yanlisKatsayi: 4,
      hazir: false,
      dersler: [
        { id: 'turkce', ad: 'Türkçe', soruSayisi: 40 },
        { id: 'sosyal', ad: 'Sosyal', soruSayisi: 20 },
        { id: 'matematik', ad: 'Matematik', soruSayisi: 40 },
        { id: 'fen', ad: 'Fen', soruSayisi: 20 },
      ],
    }
    const sonuc = coz(
      'TYT denemesinde Türkçe 30 doğru 5 yanlış sosyal 15 doğru 3 yanlış matematik 25 doğru 3 yanlış fen 12 doğru 4 yanlış',
      'ozel-tyt',
      [ozelSablon],
    )
    expect(sonuc.deneme).toEqual({
      sablonId: 'ozel-tyt',
      dersler: [
        { dersId: 'turkce', dogru: 30, yanlis: 5 },
        { dersId: 'sosyal', dogru: 15, yanlis: 3 },
        { dersId: 'matematik', dogru: 25, yanlis: 3 },
        { dersId: 'fen', dogru: 12, yanlis: 4 },
      ],
      toplamNet: null,
    })
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('denemede tek bir dersin hatalı olması diğer geçerli dersleri düşürmez', () => {
    const sonuc = coz(
      'TYT denemesinde Türkçe 34 doğru 4 yanlış fizik 10 doğru 1 yanlış matematik 30 doğru 5 yanlış',
    )
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [
        { dersId: 'turkce', dogru: 34, yanlis: 4 },
        { dersId: 'matematik', dogru: 30, yanlis: 5 },
      ],
      toplamNet: null,
    })
    expect(sonuc.anlasilmayan).toEqual(['fizik 10 doğru 1 yanlış'])
  })

  it('soru takibinde "hepsi doğru / hepsini doğru yaptım / tamamı doğru" ifadelerinde doğruyu toplama eşitler', () => {
    expect(coz('kimyadan yirmi beş tane soru çözdüm hepsi doğru')).toEqual({
      sorular: [{ ders: 'Kimya', toplam: 25, dogru: 25, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    })

    expect(
      coz('fizikten 30 soru çözdüm hepsini doğru yaptım biyolojiden 20 soru çözdüm tamamı doğru'),
    ).toEqual({
      sorular: [
        { ders: 'Fizik', toplam: 30, dogru: 30, yanlis: 0 },
        { ders: 'Biyoloji', toplam: 20, dogru: 20, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    })
  })

  it('denemede "hepsi doğru / tamamı doğru / hepsini doğru yaptım" dendiğinde şablon soru sayısını yazar', () => {
    const sonuc = coz(
      'TYT denemesinde matematik hepsi doğru fizik tamamı doğru kimya hepsini doğru yaptım',
    )
    expect(sonuc.sorular).toEqual([])
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [
        { dersId: 'matematik', dogru: 40, yanlis: 0 },
        { dersId: 'fizik', dogru: 7, yanlis: 0 },
        { dersId: 'kimya', dogru: 7, yanlis: 0 },
      ],
      toplamNet: null,
    })
    expect(sonuc.anlasilmayan).toEqual([])
  })

  it('sonuç verilmeyen "3 deneme çözdüm" ifadesinde denemeyi null bırakıp ifadeyi anlaşılmayana ekler', () => {
    expect(coz('3 deneme çözdüm')).toEqual({
      sorular: [],
      deneme: null,
      anlasilmayan: ['3 deneme çözdüm'],
    })

    expect(coz('üç deneme çözdüm bir de 50 matematik sorusu çözdüm')).toEqual({
      sorular: [{ ders: 'Matematik', toplam: 50, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: ['üç deneme çözdüm'],
    })
  })

  it('deneme ve soru takibinin bir arada geçtiği karma konuşmada dört kuralı birlikte uygular', () => {
    const sonuc = coz(
      'Bugün TYT denemesi çözdüm matematik hepsi doğru sosyal 15 doğru onun dışında kimyadan yirmi beş tane soru çözdüm hepsi doğru',
    )
    expect(sonuc.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [{ dersId: 'matematik', dogru: 40, yanlis: 0 }],
      toplu: [{ grup: 'sosyal', dogru: 15, yanlis: 0 }],
      toplamNet: null,
    })
    expect(sonuc.sorular).toEqual([{ ders: 'Kimya', toplam: 25, dogru: 25, yanlis: 0 }])
    expect(sonuc.anlasilmayan).toEqual([])
  })
})

describe('duyulaniDuzelt — telefonun yanlış duyduğu sözcükler', () => {
  it('TYT için bilinen tüm yanlış duyma biçimlerini ekleri koruyarak düzeltir', () => {
    expect(duyulaniDuzelt("TT'de 85 net")).toBe("TYT'de 85 net")
    expect(duyulaniDuzelt('t t denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('tete denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('tetede 80 net')).toBe("TYT'de 80 net")
    expect(duyulaniDuzelt('te te denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('titi denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('ti ti denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt("tyt'de")).toBe("TYT'de")
    expect(duyulaniDuzelt('t y t denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt("te ye te'den")).toBe("TYT'den")
    expect(duyulaniDuzelt('teyete denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('teyte denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('tiyti denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('ttt denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('tit denemesi')).toBe('TYT denemesi')
    expect(duyulaniDuzelt('TİT denemesinde')).toBe('TYT denemesinde')
    expect(duyulaniDuzelt('tit ses çıkardı')).toBe('tit ses çıkardı')
  })

  it('AYT biçimlerini düzeltir ve AT büyük/küçük harf ayrımını korur', () => {
    expect(duyulaniDuzelt("AYT'den 65 net")).toBe("AYT'den 65 net")
    expect(duyulaniDuzelt('ayt denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt('a y t denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt("a ye te'de")).toBe("AYT'de")
    expect(duyulaniDuzelt('ayte denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt('ayteden 60 net')).toBe("AYT'den 60 net")
    expect(duyulaniDuzelt('ayyte denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt('eyte denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt('ay te denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt('a te denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt('AT denemesi')).toBe('AYT denemesi')
    expect(duyulaniDuzelt("AT'de matematik 30 doğru")).toBe("AYT'de matematik 30 doğru")
    expect(duyulaniDuzelt('at koşturdu')).toBe('at koşturdu')
    expect(duyulaniDuzelt('at denemesi')).toBe('at denemesi')
    expect(duyulaniDuzelt('At üstünde')).toBe('At üstünde')
    expect(duyulaniDuzelt('ATA')).toBe('ATA')
  })

  it('YDT biçimlerini ekleri koruyarak düzeltir', () => {
    expect(duyulaniDuzelt("ydt'de 70 doğru")).toBe("YDT'de 70 doğru")
    expect(duyulaniDuzelt('y d t denemesi')).toBe('YDT denemesi')
    expect(duyulaniDuzelt('ye de te denemesi')).toBe('YDT denemesi')
    expect(duyulaniDuzelt("yedete'den")).toBe("YDT'den")
    expect(duyulaniDuzelt('yde te denemesi')).toBe('YDT denemesi')
  })

  it('cümle başındaki ve virgül/ünlem yanındaki Rabi hitaplarını siler, "araba"ya dokunmaz', () => {
    expect(duyulaniDuzelt('Rabi, bugün 50 matematik çözdüm')).toBe('bugün 50 matematik çözdüm')
    expect(duyulaniDuzelt('Rabbi! 30 fizik çözdüm')).toBe('30 fizik çözdüm')
    expect(duyulaniDuzelt('Arabi bugün 50 matematik çözdüm')).toBe('bugün 50 matematik çözdüm')
    expect(duyulaniDuzelt('Rabia, 40 kimya çözdüm')).toBe('40 kimya çözdüm')
    expect(duyulaniDuzelt('Ravi bugün 20 biyoloji çözdüm')).toBe('bugün 20 biyoloji çözdüm')
    expect(duyulaniDuzelt('50 matematik çözdüm, Rabiye!')).toBe('50 matematik çözdüm')
    expect(duyulaniDuzelt('bugün araba yıkadım 30 matematik çözdüm')).toBe(
      'bugün araba yıkadım 30 matematik çözdüm',
    )
    expect(coz('bugün araba yıkadım 30 matematik çözdüm')).toEqual({
      sorular: [{ ders: 'Matematik', toplam: 30, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    })
  })
})

describe('çekim ekli dersler, sık konuşma kalıpları ve aday seçimi', () => {
  it('gerçek konuşmada sık geçen çekim ekli tüm ders adlarını doğru derse eşler', () => {
    expect(coz('matematikten 10 soru').sorular).toEqual([{ ders: 'Matematik', toplam: 10, dogru: 0, yanlis: 0 }])
    expect(coz('30 soru matematiği bitirdim').sorular).toEqual([{ ders: 'Matematik', toplam: 30, dogru: 0, yanlis: 0 }])
    expect(coz('fizikten 20 soru').sorular).toEqual([{ ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 }])
    expect(coz('25 soru fiziği çözdüm').sorular).toEqual([{ ders: 'Fizik', toplam: 25, dogru: 0, yanlis: 0 }])
    expect(coz('kimyadan 30 soru').sorular).toEqual([{ ders: 'Kimya', toplam: 30, dogru: 0, yanlis: 0 }])
    expect(coz('biyolojiden 35 soru').sorular).toEqual([{ ders: 'Biyoloji', toplam: 35, dogru: 0, yanlis: 0 }])
    expect(coz('türkçeden 40 soru').sorular).toEqual([{ ders: 'Türkçe', toplam: 40, dogru: 0, yanlis: 0 }])
    expect(coz('tarihten 20 soru').sorular).toEqual([{ ders: 'Tarih', toplam: 20, dogru: 0, yanlis: 0 }])
    expect(coz('coğrafyadan 15 soru').sorular).toEqual([{ ders: 'Coğrafya', toplam: 15, dogru: 0, yanlis: 0 }])
    expect(coz('geometriden 25 soru').sorular).toEqual([{ ders: 'Matematik', toplam: 25, dogru: 0, yanlis: 0 }])
    expect(coz('paragraftan 30 soru').sorular).toEqual([{ ders: 'Türkçe', toplam: 30, dogru: 0, yanlis: 0 }])
  })

  it('dört sık konuşma kalıbını eksiksiz çözer', () => {
    expect(coz("matematikten 30 soru çözdüm 5'ini yanlış yaptım")).toEqual({
      sorular: [{ ders: 'Matematik', toplam: 30, dogru: 25, yanlis: 5 }],
      deneme: null,
      anlasilmayan: [],
    })

    expect(coz('kimyadan 40 soru çözdüm 32 doğru')).toEqual({
      sorular: [{ ders: 'Kimya', toplam: 40, dogru: 32, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    })

    expect(coz('TT denemesinde türkçe 33 doğru 4 yanlış')).toEqual({
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 4 }],
        toplamNet: null,
      },
      anlasilmayan: [],
    })

    expect(coz('Arabi bugün 50 matematik çözdüm')).toEqual({
      sorular: [{ ders: 'Matematik', toplam: 50, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    })
  })

  it('gecerliAdaySec boş adayları atar, hepsi boşsa null döner (ara metin silinmesin)', () => {
    expect(gecerliAdaySec([])).toBeNull()
    expect(gecerliAdaySec([''])).toBeNull()
    expect(gecerliAdaySec(['  ', ''])).toBeNull()
    expect(gecerliAdaySec(['', 'Türkçe 40 soru'])).toBe('Türkçe 40 soru')
    expect(gecerliAdaySec(['bugün soru çözdüm', '', 'bugün kimyadan 40 soru çözdüm'])).toBe(
      'bugün kimyadan 40 soru çözdüm',
    )
  })

  it('enIyiAdayiSec en çok tanıdık sözcük içereni seçer, eşitlikte ilk adayı korur', () => {
    expect(
      enIyiAdayiSec([
        'bugün TT denemesinde 85 net yaptım',
        'bugün TYT denemesinde 85 net yaptım',
      ]),
    ).toBe('bugün TYT denemesinde 85 net yaptım')

    expect(
      enIyiAdayiSec([
        'bugün soru çözdüm',
        'bugün 40 soru çözdüm',
        'bugün kimyadan 40 soru çözdüm',
      ]),
    ).toBe('bugün kimyadan 40 soru çözdüm')

    expect(
      enIyiAdayiSec([
        'fizikten 20 soru çözdüm',
        'fizikten 20 tane çözdüm',
      ]),
    ).toBe('fizikten 20 soru çözdüm')

    expect(enIyiAdayiSec([])).toBe('')
    expect(TANIMA_IPUCLARI).toEqual(
      expect.arrayContaining(['TYT', 'AYT', 'YDT', 'Rabi', 'Matematik', 'Geometri', 'Paragraf', 'Edebiyat']),
    )
  })
})

describe('tanesi/iyelik ekli yanlış sayıları ve denemesiz TYT/AYT/YDT', () => {
  it('"N tanesini yanlış yaptım" ve ardından "de/da" ile gelen dersi eksiksiz çözer', () => {
    expect(
      coz('bugün matematikten 40 soru çözdüm 8 tanesini yanlış yaptım fizikten de 20 soru çözdüm hepsi doğru'),
    ).toEqual({
      sorular: [
        { ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 },
        { ders: 'Fizik', toplam: 20, dogru: 20, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    })
  })

  it('tanesi/tanesini/tanesinde, iyelik ekleri (8\'ini, sekizini, \'sı/\'si/\'unu) ve "hepsini doğru yaptım" ailesini çözer', () => {
    expect(
      coz('matematikten 40 soru çözdüm sekizini yanlış yaptım kimyadan da 25 soru çözdüm hepsini doğru yaptım'),
    ).toEqual({
      sorular: [
        { ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 },
        { ders: 'Kimya', toplam: 25, dogru: 25, yanlis: 0 },
      ],
      deneme: null,
      anlasilmayan: [],
    })

    expect(
      coz("türkçeden 40 soru çözdüm 8'ini yanlış yaptım biyolojiden de 30 soru çözdüm 6'sı yanlış"),
    ).toEqual({
      sorular: [
        { ders: 'Türkçe', toplam: 40, dogru: 32, yanlis: 8 },
        { ders: 'Biyoloji', toplam: 30, dogru: 24, yanlis: 6 },
      ],
      deneme: null,
      anlasilmayan: [],
    })

    expect(
      coz("tarihten 20 soru çözdüm 3 tanesi yanlış coğrafyadan da 25 soru çözdüm 4 tanesinde yanlış yaptım fizikten 30 soru çözdüm 20'si doğru kimyadan 20 soru çözdüm 9'unu yanlış yaptım"),
    ).toEqual({
      sorular: [
        { ders: 'Fizik', toplam: 30, dogru: 20, yanlis: 0 },
        { ders: 'Kimya', toplam: 20, dogru: 11, yanlis: 9 },
        { ders: 'Tarih', toplam: 20, dogru: 17, yanlis: 3 },
        { ders: 'Coğrafya', toplam: 25, dogru: 21, yanlis: 4 },
      ],
      deneme: null,
      anlasilmayan: [],
    })
  })

  it('"deneme" sözcüğü olmadan TYT/AYT/YDT + ders + doğru/yanlış ifadesini deneme olarak çözer', () => {
    expect(coz('TT Türkçe otuz iki doğru altı yanlış')).toEqual({
      sorular: [],
      deneme: {
        sablonId: 'tyt',
        dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 6 }],
        toplamNet: null,
      },
      anlasilmayan: [],
    })

    expect(coz('AYT matematik 30 doğru 5 yanlış fizik 12 doğru 2 yanlış')).toEqual({
      sorular: [],
      deneme: {
        sablonId: 'ayt-say',
        dersler: [
          { dersId: 'matematik', dogru: 30, yanlis: 5 },
          { dersId: 'fizik', dogru: 12, yanlis: 2 },
        ],
        toplamNet: null,
      },
      anlasilmayan: [],
    })

    expect(coz('YDT İngilizce 70 doğru 5 yanlış')).toEqual({
      sorular: [],
      deneme: {
        sablonId: 'ydt',
        dersler: [{ dersId: 'ydt', dogru: 70, yanlis: 5 }],
        toplamNet: null,
      },
      anlasilmayan: [],
    })
  })

  it('"Bugün 50 TYT matematik sorusu çözdüm" gibi soru çözümü ifadelerini Soru Takibi\'nde tutar', () => {
    expect(coz('Bugün 50 TYT matematik sorusu çözdüm')).toEqual({
      sorular: [{ ders: 'Matematik', toplam: 50, dogru: 0, yanlis: 0 }],
      deneme: null,
      anlasilmayan: [],
    })

    expect(coz('Bugün TYT matematikten 40 soru çözdüm 8 tanesini yanlış yaptım')).toEqual({
      sorular: [{ ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }],
      deneme: null,
      anlasilmayan: [],
    })
  })
})

describe('soru kipi — anlam kuralları', () => {
  const sor = (metin: string) => sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
  const kayit = (ders: string, toplam: number, dogru = 0, yanlis = 0) => ({ ders, toplam, dogru, yanlis })

  it('toplam söylenmeyen tek sonuçlu ders zincirin sonunda da düşmez (toplam = d+y+b)', () => {
    expect(sor('matematikte 30 doğru 5 yanlış fizikte 10 doğru')).toMatchObject({
      sorular: [kayit('Matematik', 35, 30, 5), kayit('Fizik', 10, 10, 0)],
      anlasilmayan: [],
    })
    expect(sor('felsefe 10 doğru 2 yanlış din 8 doğru').sorular).toEqual([kayit('Felsefe', 12, 10, 2), kayit('Din Kültürü', 8, 8, 0)])
    expect(sor('matematikte 3 yanlışım var').sorular).toEqual([kayit('Matematik', 3, 0, 3)])
  })

  it('"3 ders çalıştım" adedi sonraki derslerin sayılarını kaydırmaz', () => {
    expect(sor('bugün 3 ders çalıştım matematik 30 soru 3 yanlış fizik 25 soru 5 yanlış kimya 20 soru hepsi doğru')).toMatchObject({
      sorular: [kayit('Matematik', 30, 27, 3), kayit('Fizik', 25, 20, 5), kayit('Kimya', 20, 20, 0)],
      anlasilmayan: [],
    })
  })

  it('önce söylenen genel toplam derslere dağıtılınca ders kaydı sayılmaz', () => {
    expect(sor('toplamda 100 soru çözdüm 60ı matematik 40ı fizik').sorular).toEqual([kayit('Matematik', 60), kayit('Fizik', 40)])
    expect(sor('100 soru çözdüm 70 tanesi matematik 30 tanesi kimya').sorular).toEqual([kayit('Matematik', 70), kayit('Kimya', 30)])
  })

  it('ikinci kez anılan ders, yalnız toplamı bilinen kayda bağlanır; sonucu olan kayda eklenir', () => {
    expect(sor('matematik 40 fizik 20 fiziğin 3ü yanlış').sorular).toEqual([kayit('Matematik', 40), kayit('Fizik', 20, 17, 3)])
    expect(sor('türkçe 40 soru çözdüm türkçeden 6 yanlışım var').sorular).toEqual([kayit('Türkçe', 40, 34, 6)])
    expect(sor('matematikte 20 doğru 5 yanlış sonra yine matematik 10 doğru').sorular).toEqual([kayit('Matematik', 35, 30, 5)])
    expect(sor('matematik 30 doğru 10 yanlış geometri 8 doğru 2 yanlış').sorular).toEqual([kayit('Matematik', 50, 38, 12)])
  })

  it('etiketi sayıdan önce gelen sonuçları ve "bir tane bile yanlışım yok"u okur', () => {
    expect(sor('kimya 25 soru yanlışım 3').sorular).toEqual([kayit('Kimya', 25, 22, 3)])
    expect(sor('biyolojiden 15 soru çözdüm doğrum 12').sorular).toEqual([kayit('Biyoloji', 15, 12, 0)])
    expect(sor('fizik 20 soru yanlış sayım 5').sorular).toEqual([kayit('Fizik', 20, 15, 5)])
    expect(sor('matematik 40 soru yanlışım 3 doğrum 30').sorular).toEqual([kayit('Matematik', 40, 30, 3)])
    expect(sor('matematikte 30 doğrum 5 yanlışım var').sorular).toEqual([kayit('Matematik', 35, 30, 5)])
    expect(sor('biyolojiden 15 soru çözdüm bir tane bile yanlışım yok').sorular).toEqual([kayit('Biyoloji', 15, 15, 0)])
    expect(sor('bugün sadece paragraf, 30 tane, hepsi doğru değil 3 yanlış').sorular).toEqual([kayit('Türkçe', 30, 27, 3)])
  })

  it('yarı ve yüzde tam sayı çıkarsa hesaplanır; çıkmazsa toplam kalır ve sorulur', () => {
    expect(sor('kimyadan 30 soru çözdüm yarısı yanlış').sorular).toEqual([kayit('Kimya', 30, 15, 15)])
    expect(sor('matematikten 50 soru çözdüm %80 doğru').sorular).toEqual([kayit('Matematik', 50, 40, 0)])
    expect(sor('türkçe 40 soru yüzde 90 doğru').sorular).toEqual([kayit('Türkçe', 40, 36, 0)])
    const yarim = sor('biyolojiden 25 soru çözdüm yarısı yanlış')
    expect(yarim.sorular).toEqual([kayit('Biyoloji', 25)])
    expect(yarim.anlasilmayan.length).toBeGreaterThan(0)
    // %25 yanlış, 25 yanlış değildir.
    const yuzde = sor('fizikten 30 soru çözdüm %25i yanlış')
    expect(yuzde.sorular).toEqual([kayit('Fizik', 30)])
    expect(yuzde.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('belirsiz miktar uydurulmaz: toplam kaydedilir, sonuç sorulur', () => {
    for (const metin of [
      'matematikten 40 soru çözdüm çoğu doğru',
      'kimya 30 soru baya yanlış yaptım',
      'fizik 20 soru birkaç tane yanlışım var',
      'biyolojiden 25 soru çözdüm neredeyse hepsi doğru',
    ]) {
      const sonuc = sor(metin)
      expect(sonuc.sorular.map((s) => [s.dogru, s.yanlis]), metin).toEqual([[0, 0]])
      expect(sonuc.anlasilmayan.length, metin).toBeGreaterThan(0)
    }
  })

  it('dersi ya da sayısı eksik parça sessizce kaybolmaz; olumsuz ders anlaşılmayan sayılmaz', () => {
    for (const metin of ['20D 5Y', '30 doğru 5 yanlış', 'matematik 40 fizik', '2 test çözdüm', 'bugün 3 saat çalıştım', 'matematik']) {
      expect(sor(metin).anlasilmayan.length, metin).toBeGreaterThan(0)
    }
    expect(sor('kimya yapmadım biyoloji 10 doğru')).toMatchObject({ sorular: [kayit('Biyoloji', 10, 10, 0)], anlasilmayan: [] })
    expect(sor('fizik 30 kimya 0 biyoloji 20')).toMatchObject({ sorular: [kayit('Fizik', 30), kayit('Biyoloji', 20)], anlasilmayan: [] })
    expect(sor('matematik çözmedim sadece fizik 30')).toMatchObject({ sorular: [kayit('Fizik', 30)], anlasilmayan: [] })
    expect(sor('kimyaya bakmadım').anlasilmayan).toEqual([])
    expect(sor('yarın kimyaya bakacağım').anlasilmayan).toEqual([])
  })

  it('dikte tekrarı tek ders; testle söylenen adet d+y toplamına çevrilmez; gelecekteki deneme yönlendirilmez', () => {
    expect(sor('fizik fizik 20 soru çözdüm 18 doğru 2 yanlış').sorular).toEqual([kayit('Fizik', 20, 18, 2)])
    const test = sor('matematikten 3 test çözdüm 5 yanlışım var')
    expect(test.sorular).toEqual([])
    expect(test.anlasilmayan.length).toBeGreaterThan(0)
    expect(sor('teşekkürler yarın denemeye gireceğim').yanlisYer).toBeUndefined()
    expect(sor('TYT denemesinde matematik 30 doğru').yanlisYer).toBe('deneme')
  })
})

describe('deneme kipi: anlam kuralları', () => {
  const denemeCoz = (metin: string, sablonId = 'tyt') =>
    sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: sablonId, kip: 'deneme' })
  const dersler = (metin: string, sablonId = 'tyt') => denemeCoz(metin, sablonId).deneme?.dersler

  it('yalnız doğru söylenen derste yanlış, yalnız yanlış söylenende doğru sıfırdır', () => {
    expect(dersler('türkçe 20 doğru matematik 20 yanlış')).toEqual([
      { dersId: 'turkce', dogru: 20, yanlis: 0 },
      { dersId: 'matematik', dogru: 0, yanlis: 20 },
    ])
    expect(dersler('kimyada 5 yanlış')).toEqual([{ dersId: 'kimya', dogru: 0, yanlis: 5 }])
    expect(dersler('türkçe 32 doğru 4 yanlış ve matematik de 22 doğru')).toEqual([
      { dersId: 'turkce', dogru: 32, yanlis: 4 },
      { dersId: 'matematik', dogru: 22, yanlis: 0 },
    ])
    // Yanına etiketsiz sayı eklenmişse hangisi olduğu belirsizdir.
    expect(denemeCoz('türkçe 30 doğru 5').anlasilmayan).toEqual(['türkçe 30 doğru 5'])
  })

  it('etiketin sayıdan önce geldiği ve "hiç yanlış yapmadım" söyleyişleri', () => {
    expect(dersler('türkçede doğrum 30 yanlışım 6')).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 6 }])
    expect(dersler('türkçe yanlış sayım 5 doğru sayım 33')).toEqual([{ dersId: 'turkce', dogru: 33, yanlis: 5 }])
    expect(dersler('türkçede hiç yanlış yapmadım 37 doğru')).toEqual([{ dersId: 'turkce', dogru: 37, yanlis: 0 }])
    expect(dersler('yanlış 5 doğru 30 türkçe')).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 5 }])
    expect(dersler('türkçemde 33 doğru 5 yanlış var matematiğimde 24 doğru 6 yanlış')).toEqual([
      { dersId: 'turkce', dogru: 33, yanlis: 5 },
      { dersId: 'matematik', dogru: 24, yanlis: 6 },
    ])
    // Ad numarası sanılan sayı, ardından sonuç etiketi gelince sonuçtur.
    expect(dersler('tarih 2 doğru 3 yanlış')).toEqual([{ dersId: 'tarih', dogru: 2, yanlis: 3 }])
  })

  it('tamamen boş test 0/0; "hiç"siz yapılmayan ders ve başlık adları kayıt dışı kalır', () => {
    const c = denemeCoz('fenin hepsini boş bıraktım türkçe 28 doğru 9 yanlış')
    expect(c.deneme?.toplu).toEqual([{ grup: 'fen', dogru: 0, yanlis: 0 }])
    expect(c.anlasilmayan).toEqual([])
    expect(dersler('matematiği hiç yapmadım türkçe 31 doğru 5 yanlış')).toEqual([
      { dersId: 'turkce', dogru: 31, yanlis: 5 },
      { dersId: 'matematik', dogru: 0, yanlis: 0 },
    ])
    const yapmadim = denemeCoz('kimya yapmadim biyo 10 dogru 2 yanlis', 'ayt-say')
    expect(yapmadim.deneme?.dersler).toEqual([{ dersId: 'biyoloji', dogru: 10, yanlis: 2 }])
    expect(yapmadim.anlasilmayan).toEqual([])
    const baslik = denemeCoz('fenden fizik 4 doğru 2 yanlış kimya 5 doğru 1 yanlış')
    expect(baslik.anlasilmayan).toEqual([])
    expect(baslik.deneme?.toplu).toEqual([])
    // Mesajda hiç veri yoksa yalın ad kullanıcıya sorulur.
    expect(denemeCoz('kimya').anlasilmayan).toEqual(['kimya'])
  })

  it('ders neti toplam net değildir; toplam net her söyleyişte alınır', () => {
    const dersNeti = denemeCoz('türkçe 35 net')
    expect(dersNeti.deneme?.toplamNet).toBeNull()
    expect(dersNeti.anlasilmayan).toEqual(['türkçe 35 net'])
    const ikisi = denemeCoz('matematik 30 net türkçe 35 net toplam 80 net')
    expect(ikisi.deneme?.toplamNet).toBe(80)
    expect(ikisi.anlasilmayan.length).toBeGreaterThan(0)
    expect(denemeCoz('toplam netim 78,5').deneme?.toplamNet).toBe(78.5)
    expect(denemeCoz("ydt'den 60 net yaptım", 'ydt')).toMatchObject({ anlasilmayan: [], deneme: { toplamNet: 60 } })
  })

  it('dersi olmayan sonuç sessizce düşmez, öndeki dersi de düşürmez', () => {
    expect(denemeCoz('bugün deneme çözdüm 30 doğru 5 yanlış').anlasilmayan).toEqual(['30 doğru 5 yanlış'])
    const ikinci = denemeCoz('türkçe 33 doğru 5 yanlış bir de 20 doğru 6 yanlış')
    expect(ikinci.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 33, yanlis: 5 }])
    expect(ikinci.anlasilmayan).toEqual(['20 doğru 6 yanlış'])
    // Düzeltme sözü önişlemede çözülür (sesli-onisleme.ts): yalnız düzeltilmiş takım kalır.
    expect(dersler('türkçe 30 doğru 5 yanlış pardon 32 doğru 4 yanlış')).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 4 }])
  })

  it('alt bölümler (geometri, paragraf) aynı derse toplanır; aynı adın tekrarı çelişkidir', () => {
    expect(dersler('geometri 8 doğru 2 yanlış matematik 20 doğru 6 yanlış')).toEqual([{ dersId: 'matematik', dogru: 28, yanlis: 8 }])
    expect(dersler('paragraf 20 doğru 2 yanlış dil bilgisi 12 doğru 4 yanlış')).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 6 }])
    expect(denemeCoz('matematik 20 doğru matematik 22 doğru').anlasilmayan).toHaveLength(2)
  })

  it('çıplak sayılı ders zincirinin sonundaki ortak etiket hepsine aittir', () => {
    expect(dersler('sosyalden tarih 3 coğrafya 4 felsefe 5 din 4 doğru hiç yanlışım yok')).toEqual([
      { dersId: 'tarih', dogru: 3, yanlis: 0 },
      { dersId: 'cografya', dogru: 4, yanlis: 0 },
      { dersId: 'felsefe', dogru: 5, yanlis: 0 },
      { dersId: 'din', dogru: 4, yanlis: 0 },
    ])
  })

  it('süre ve günlük çalışma deneme sonucuna karışmaz', () => {
    const sure = denemeCoz('türkçe 34 3 mat 30 6 bir de 2 saat çalıştım')
    expect(sure.deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 34, yanlis: 3 },
      { dersId: 'matematik', dogru: 30, yanlis: 6 },
    ])
    expect(sure.anlasilmayan).toEqual(['2 saat çalıştım'])
    const gunluk = denemeCoz('edebiyat 20 doğru 3 yanlış ayrıca 100 soru çözdüm bugün paragraftan', 'ayt-ea')
    expect(gunluk).toMatchObject({ anlasilmayan: [], yanlisYer: 'soru' })
    expect(denemeCoz('kimyadan 30 soru çözdüm 25 doğru', 'ayt-say')).toMatchObject({ anlasilmayan: [], yanlisYer: 'soru' })
  })

  it('dersin soru sayısını aşan sonuç fazlaSoru olur (tek etiketli sonuçta da)', () => {
    expect(denemeCoz('matematik 30 doğru 6 yanlış edebiyat 50 doğru', 'ayt-ea').fazlaSoru).toEqual([
      { ad: 'Türk Dili ve Edebiyatı', soruSayisi: 24 },
    ])
  })

  it('boş kaydedilmez; d + y + b soru sayısına eşit olmak zorunda değildir', () => {
    // Eskiden d + y + b tam soru sayısı değilse ders tümüyle anlaşılmayana düşüyordu.
    expect(dersler('matematik 20 doğru 5 yanlış 2 boş')).toEqual([{ dersId: 'matematik', dogru: 20, yanlis: 5 }])
    expect(dersler('fizik 3 doğru 1 yanlış 2 boş')).toEqual([{ dersId: 'fizik', dogru: 3, yanlis: 1 }])
    expect(dersler('mat 20D5Y2B')).toEqual([{ dersId: 'matematik', dogru: 20, yanlis: 5 }])
    expect(dersler('2 boş 20 doğru 5 yanlış türkçe')).toEqual([{ dersId: 'turkce', dogru: 20, yanlis: 5 }])
    expect(dersler('türkçede 2 boşum var 30 doğru 5 yanlış')).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 5 }])
    expect(dersler('matematik 20 doğru 5 yanlış 5 tane boş bıraktım')).toEqual([{ dersId: 'matematik', dogru: 20, yanlis: 5 }])
    expect(dersler('matematik 20 doğru 5 yanlış hiç boş bırakmadım')).toEqual([{ dersId: 'matematik', dogru: 20, yanlis: 5 }])
    expect(denemeCoz('fen 10 doğru 4 yanlış 2 boş').deneme?.toplu).toEqual([{ grup: 'fen', dogru: 10, yanlis: 4 }])
    expect(dersler('matematik 30 doğru 5 yanlış 2 boş', 'ayt-say')).toEqual([{ dersId: 'matematik', dogru: 30, yanlis: 5 }])
  })

  it('boş eksik doğru/yanlışı tamamlamaz; tamamı boş 0/0, fazlası fazlaSoru', () => {
    // "20 doğru 2 boş": kalan 18 soru yanlış diye uydurulmaz.
    expect(dersler('matematik 20 doğru 2 boş')).toEqual([{ dersId: 'matematik', dogru: 20, yanlis: 0 }])
    expect(dersler('matematik 5 yanlış 2 boş')).toEqual([{ dersId: 'matematik', dogru: 0, yanlis: 5 }])
    expect(dersler('matematik 40 boş türkçe 30 doğru 5 yanlış')).toEqual([
      { dersId: 'turkce', dogru: 30, yanlis: 5 },
      { dersId: 'matematik', dogru: 0, yanlis: 0 },
    ])
    expect(denemeCoz('türkçe 2 boş').anlasilmayan).toEqual(['türkçe 2 boş'])
    const fazla = denemeCoz('fizik 3 doğru 1 yanlış 4 boş')
    expect(fazla.fazlaSoru).toEqual([{ ad: 'Fizik', soruSayisi: 7 }])
    expect(fazla.anlasilmayan).toEqual([])
    // Toplu grup için aşım eskisi gibi anlaşılmayandır.
    expect(denemeCoz('fen 10 doğru 4 yanlış 8 boş')).toMatchObject({ anlasilmayan: ['fen 10 doğru 4 yanlış 8 boş'], deneme: { toplu: [] } })
  })

  it('boşla ilgili kör noktalar: olumsuz "hepsini boş", boşlu ders neti, dersi söylenmemiş boş', () => {
    expect(dersler('matematiğin hepsini boş bırakmadım türkçe 30 doğru 5 yanlış')).toEqual([
      { dersId: 'turkce', dogru: 30, yanlis: 5 },
    ])
    // Ad + boş + net yine o dersin netidir: toplam net sayılmaz.
    const bosluNet = denemeCoz('türkçe 5 boş 30 net')
    expect(bosluNet.deneme?.toplamNet ?? null).toBeNull()
    expect(bosluNet.anlasilmayan).toEqual(['türkçe 5 boş'])
    // Dersi söylenmemiş yalnız boş kaydedilmez; başka veri varken sorulmaz.
    expect(denemeCoz('toplam 85 net 10 boş')).toMatchObject({ anlasilmayan: [], deneme: { toplamNet: 85 } })
    expect(denemeCoz('türkçe 30 doğru 5 yanlış 2 boş 1 boş').anlasilmayan).toEqual([])
    expect(denemeCoz('10 boşum var').anlasilmayan).toEqual(['10 boşum var'])
  })
})

describe('deneme kipi: 2. tur', () => {
  const denemeCoz = (metin: string, sablonId = 'tyt') =>
    sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: sablonId, kip: 'deneme' })

  it('a) ders sonucunun hemen ardındaki tutarlı ders netini sessizce yutar, tutarsızsa anlaşılmayana atar', () => {
    expect(denemeCoz('türkçe 36 doğru 4 yanlış 35 net')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 36, yanlis: 4 }], toplamNet: null },
      anlasilmayan: [],
    })
    expect(denemeCoz('türkçe 34 doğru 3 yanlış 3 boş 33,25 net')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 3 }], toplamNet: null },
      anlasilmayan: [],
    })
    expect(denemeCoz('mat 30 doğru 8 yanlış 28 net türkçe 33 doğru 4 yanlış 32 net')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'turkce', dogru: 33, yanlis: 4 },
          { dersId: 'matematik', dogru: 30, yanlis: 8 },
        ],
        toplamNet: null,
      },
      anlasilmayan: [],
    })
    const tutarsiz = denemeCoz('türkçe 36 doğru 4 yanlış 30 net')
    expect(tutarsiz.deneme?.dersler).toEqual([])
    expect(tutarsiz.deneme?.toplamNet).toBeNull()
    expect(tutarsiz.anlasilmayan.length).toBeGreaterThan(0)

    const ondenNet = denemeCoz('otuz üç buçuk net çıktı türkçeden')
    expect(ondenNet.deneme?.toplamNet).toBeNull()
    expect(ondenNet.anlasilmayan.length).toBeGreaterThan(0)

    const numaraliNet = denemeCoz('tarih ikide 8,75 net', 'ayt-soz')
    expect(numaraliNet.deneme?.toplamNet).toBeNull()
    expect(numaraliNet.anlasilmayan.length).toBeGreaterThan(0)

    expect(denemeCoz('ingilizce 65 doğru 10 yanlış 62,5 net', 'ydt')).toMatchObject({
      deneme: { dersler: [{ dersId: 'ydt', dogru: 65, yanlis: 10 }], toplamNet: 62.5 },
      anlasilmayan: [],
    })
  })

  it('b) kıyas, ortalama ve hedef netlerini sonuç saymaz; güncel neti alır', () => {
    expect(denemeCoz('geçen denemeden 5 net fazla yaptım türkçe 34 doğru 4 yanlış')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 34, yanlis: 4 }], toplamNet: null },
      anlasilmayan: [],
    })
    expect(denemeCoz('geçen denemeye göre 7 net arttım')).toMatchObject({
      deneme: { dersler: [], toplamNet: null },
      anlasilmayan: [],
    })
    expect(denemeCoz('ortalama 80 net yapıyorum bu deneme türkçe 31 doğru 7 yanlış')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 31, yanlis: 7 }], toplamNet: null },
      anlasilmayan: [],
    })
    expect(denemeCoz('denemelerde ortalamam 75 net')).toMatchObject({
      deneme: { dersler: [], toplamNet: null },
      anlasilmayan: [],
    })
    expect(denemeCoz('geçen hafta 72 netti bu denemede 81 net yaptım')).toMatchObject({
      deneme: { toplamNet: 81 },
      anlasilmayan: [],
    })
    expect(denemeCoz('önceki denemede 64.5 yapmıştım şimdi 70.75 net çıktı')).toMatchObject({
      deneme: { toplamNet: 70.75 },
      anlasilmayan: [],
    })
    expect(denemeCoz('hedefim 95 net ama bu tytden 84 net geldi')).toMatchObject({
      deneme: { toplamNet: 84 },
      anlasilmayan: [],
    })
    expect(denemeCoz('geçen hafta ingilizce 62 netti şimdi 69.5 net yaptım', 'ydt')).toMatchObject({
      deneme: { toplamNet: 69.5 },
      anlasilmayan: [],
    })
  })

  it('c) "N\'de N" / "N\'ta N" kalıbını doğru ve varsa yanlışa çevirir', () => {
    expect(denemeCoz('matematik 40ta 40')).toMatchObject({
      deneme: { dersler: [{ dersId: 'matematik', dogru: 40, yanlis: 0 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('türkçe 40ta 37 3 yanlış')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 37, yanlis: 3 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('sosyal 20 de 20 fen 15 doğru 3 yanlış')).toMatchObject({
      deneme: {
        toplu: [
          { grup: 'sosyal', dogru: 20, yanlis: 0 },
          { grup: 'fen', dogru: 15, yanlis: 3 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('coğrafya 1 6da 6 coğrafya 2 11de 9 2 yanlış', 'ayt-soz')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'cografya1', dogru: 6, yanlis: 0 },
          { dersId: 'cografya2', dogru: 9, yanlis: 2 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('tarih 12de 11 coğrafya 12de 10 2 yanlış din full', 'okul')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'tarih', dogru: 11, yanlis: 0 },
          { dersId: 'cografya', dogru: 10, yanlis: 2 },
          { dersId: 'din', dogru: 6, yanlis: 0 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('ingilizce 80de 74 4 yanlış 2 boş', 'ydt')).toMatchObject({
      deneme: { dersler: [{ dersId: 'ydt', dogru: 74, yanlis: 4 }] },
      anlasilmayan: [],
    })
  })

  it('d) "önce doğrular sonra yanlışlar" listesini ve sütunlu tabloları eşler', () => {
    expect(denemeCoz('doğrularım türkçe 30 mat 25 fen 10 yanlışlarım türkçe 5 mat 8 fen 3')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'turkce', dogru: 30, yanlis: 5 },
          { dersId: 'matematik', dogru: 25, yanlis: 8 },
        ],
        toplu: [{ grup: 'fen', dogru: 10, yanlis: 3 }],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('doğrular: tr 34, mat 26\nyanlışlar: tr 4, mat 7')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'turkce', dogru: 34, yanlis: 4 },
          { dersId: 'matematik', dogru: 26, yanlis: 7 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('doğrularım edebiyat 20 tarih 1 8 tarih 2 9 yanlışlarım edebiyat 4 tarih 1 2 tarih 2 2', 'ayt-soz')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'edebiyat', dogru: 20, yanlis: 4 },
          { dersId: 'tarih1', dogru: 8, yanlis: 2 },
          { dersId: 'tarih2', dogru: 9, yanlis: 2 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('türkçe matematik fen sosyal doğru 30 25 10 15 yanlış 6 8 4 3')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'turkce', dogru: 30, yanlis: 6 },
          { dersId: 'matematik', dogru: 25, yanlis: 8 },
        ],
        toplu: [
          { grup: 'fen', dogru: 10, yanlis: 4 },
          { grup: 'sosyal', dogru: 15, yanlis: 3 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('türkçe mat\ndoğru 32 24\nyanlış 5 9')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'turkce', dogru: 32, yanlis: 5 },
          { dersId: 'matematik', dogru: 24, yanlis: 9 },
        ],
      },
      anlasilmayan: [],
    })
  })

  it('e) boş + "gerisi doğru" kalıbında kalanı doğruya çevirir', () => {
    expect(denemeCoz('türkçede sadece 2 boş bıraktım gerisi doğru')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 38, yanlis: 0 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('fen 4 boş 2 yanlış gerisi doğru')).toMatchObject({
      deneme: { toplu: [{ grup: 'fen', dogru: 14, yanlis: 2 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('sosyal 4 yanlış başka yok gerisi doğru')).toMatchObject({
      deneme: { toplu: [{ grup: 'sosyal', dogru: 16, yanlis: 4 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('edebiyatta 3ünü boş bıraktım gerisi doğru', 'ayt-ea')).toMatchObject({
      deneme: { dersler: [{ dersId: 'edebiyat', dogru: 21, yanlis: 0 }] },
      anlasilmayan: [],
    })
  })

  it('f) noktalı tarih, ekli "tarih 2nin hepsi doğru", harf önde, "boş bıraktım", felsefe alt dalları ve sayısız yorumu çözer', () => {
    expect(denemeCoz('1. tarih 9 doğru 1 yanlış 2. tarih 10 doğru 1 yanlış', 'ayt-soz')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'tarih1', dogru: 9, yanlis: 1 },
          { dersId: 'tarih2', dogru: 10, yanlis: 1 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('tarih 2nin hepsi doğru', 'ayt-soz')).toMatchObject({
      deneme: { dersler: [{ dersId: 'tarih2', dogru: 11, yanlis: 0 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('türkçe d 33 y 5 b 2')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 33, yanlis: 5 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz("Fen'i boş bıraktım. Türkçe 35 doğru 3 yanlış.")).toMatchObject({
      deneme: {
        dersler: [{ dersId: 'turkce', dogru: 35, yanlis: 3 }],
        toplu: [{ grup: 'fen', dogru: 0, yanlis: 0 }],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('felsefe 5 din 5 full tarih 3 1 coğrafya 4 1')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'tarih', dogru: 3, yanlis: 1 },
          { dersId: 'cografya', dogru: 4, yanlis: 1 },
          { dersId: 'felsefe', dogru: 5, yanlis: 0 },
          { dersId: 'din', dogru: 5, yanlis: 0 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('türkçe:30 mat:25 sos:15 fen:10 hepsi doğru sayısı')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'turkce', dogru: 30, yanlis: 0 },
          { dersId: 'matematik', dogru: 25, yanlis: 0 },
        ],
        toplu: [
          { grup: 'sosyal', dogru: 15, yanlis: 0 },
          { grup: 'fen', dogru: 10, yanlis: 0 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('mantık 3 doğru 1 yanlış psikoloji 4 doğru sosyoloji 3 doğru 1 yanlış', 'ayt-soz')).toMatchObject({
      deneme: { dersler: [{ dersId: 'felsefe', dogru: 10, yanlis: 2 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('tarih 2 doğru 1 yanlış değil ya tarih ikiden 9 doğru 2 yanlış din 5 doğru', 'ayt-soz')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'tarih2', dogru: 9, yanlis: 2 },
          { dersId: 'din', dogru: 5, yanlis: 0 },
        ],
      },
      anlasilmayan: [],
    })
    const belirsizYorum = denemeCoz('kimya 5 doğru 2 yanlış coğrafya şöyle böyle geçti')
    expect(belirsizYorum.deneme?.dersler).toEqual([{ dersId: 'kimya', dogru: 5, yanlis: 2 }])
    expect(belirsizYorum.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('g) gerileme ve dikte düzeltmeleri: YDT neti, toplamda da, bölüm başlığı, tablo onlukları, sıralama ve dikte', () => {
    expect(denemeCoz('ydt den 71,25 net', 'ydt')).toMatchObject({
      deneme: { toplamNet: 71.25 },
      anlasilmayan: [],
    })
    expect(denemeCoz('ingilizce 66.25 net geldi', 'ydt')).toMatchObject({
      deneme: { toplamNet: 66.25 },
      anlasilmayan: [],
    })
    expect(denemeCoz('abi ydt çok iyi geçti ingilizce 74 doğru 3 yanlış', 'ydt')).toMatchObject({
      deneme: { dersler: [{ dersId: 'ydt', dogru: 74, yanlis: 3 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('Türkçe 32 doğru 4 yanlış toplamda da 80 net')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 32, yanlis: 4 }], toplamNet: 80 },
      anlasilmayan: [],
    })
    expect(
      denemeCoz(
        'sosyal bilimler 1 testinde edebiyat 20 doğru 4 yanlış tarih 1 7 doğru 3 yanlış coğrafya 1 4 doğru 2 yanlış',
        'ayt-soz',
      ),
    ).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'edebiyat', dogru: 20, yanlis: 4 },
          { dersId: 'tarih1', dogru: 7, yanlis: 3 },
          { dersId: 'cografya1', dogru: 4, yanlis: 2 },
        ],
      },
      anlasilmayan: [],
    })
    expect(
      denemeCoz('yalnız edebiyat ve tarih çözdüm edebiyat 20 doğru 4 yanlış tarih 6 doğru 4 yanlış', 'ayt-ea'),
    ).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'edebiyat', dogru: 20, yanlis: 4 },
          { dersId: 'tarih1', dogru: 6, yanlis: 4 },
        ],
      },
      anlasilmayan: [],
    })
    expect(
      denemeCoz('sonra sosyale baktım tarih 4 doğru 1 yanlış coğrafya 3 doğru 2 yanlış felsefe 5 doğru din 4 doğru 1 yanlış'),
    ).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'tarih', dogru: 4, yanlis: 1 },
          { dersId: 'cografya', dogru: 3, yanlis: 2 },
          { dersId: 'felsefe', dogru: 5, yanlis: 0 },
          { dersId: 'din', dogru: 4, yanlis: 1 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('türkçe mat fen doğru 20 20 12 yanlış 5 6 7')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'turkce', dogru: 20, yanlis: 5 },
          { dersId: 'matematik', dogru: 20, yanlis: 6 },
        ],
        toplu: [{ grup: 'fen', dogru: 12, yanlis: 7 }],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('mat 28 doğru 7 yanlış 5 boş fizik boş 3 9 doğru 2 yanlış', 'ayt-say')).toMatchObject({
      deneme: {
        dersler: [
          { dersId: 'matematik', dogru: 28, yanlis: 7 },
          { dersId: 'fizik', dogru: 9, yanlis: 2 },
        ],
      },
      anlasilmayan: [],
    })
    expect(denemeCoz('sıralamam 50 bin geliyo tahmini türkçe 30 doğru 5 yanlış')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz('kanka tyt 90 net 😍 sıralama 35 bin falan')).toMatchObject({
      deneme: { toplamNet: 90 },
      anlasilmayan: [],
    })
    expect(denemeCoz('Türkçe 30 doğru 5 yalnız')).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 5 }] },
      anlasilmayan: [],
    })
    expect(denemeCoz("TYT'ye girdim. Türkçe 29. Doğru. 6 yanlış.")).toMatchObject({
      deneme: { dersler: [{ dersId: 'turkce', dogru: 29, yanlis: 6 }] },
      anlasilmayan: [],
    })
  })
})

describe('soru kipinde tuzak sayılar ve hesaplı sayılar', () => {
  const soruCoz = (metin: string) => sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
  it.each([
    // Yayın adı, sıra numarası, saat, tarih, sıralama, hedef: soru adedi değildir.
    ['345 matematikten 40 soru çözdüm', [['Matematik', 40, 0, 0]]],
    ['3D matematik 40 soru 6 yanlış', [['Matematik', 40, 34, 6]]],
    ['7 iklim coğrafya 20 soru çözdüm', [['Coğrafya', 20, 0, 0]]],
    ['limit yayınlarından kimya 20 soru çözdüm', [['Kimya', 20, 0, 0]]],
    ['orijinal mat 12. föy 30 soru 5 yanlış', [['Matematik', 30, 25, 5]]],
    ['saat 9dan 11e kadar matematik 50 soru çözdüm', [['Matematik', 50, 0, 0]]],
    ['bugün 10 aralık matematik 40 soru', [['Matematik', 40, 0, 0]]],
    ['sıralamam 50 bin ama mat 45 soru 38 doğru 7 yanlış', [['Matematik', 45, 38, 7]]],
    ['hedefim 100 soruydu matematik 60 yapabildim', [['Matematik', 60, 0, 0]]],
    // Çarpım ve toplama.
    ['bilgi sarmal kimya 2 test 24\'er soruluk', [['Kimya', 48, 0, 0]]],
    ['kimyadan 3 test çözdüm her test 12 soru', [['Kimya', 36, 0, 0]]],
    ['biyoloji test 5 ve test 6 her biri 13 soru', [['Biyoloji', 26, 0, 0]]],
    ['matematik 2 test biri 12 biri 16 soru', [['Matematik', 28, 0, 0]]],
    ['fizik 2x15 soru', [['Fizik', 30, 0, 0]]],
    ['mat 20+20 paragraf 25', [['Türkçe', 25, 0, 0], ['Matematik', 40, 0, 0]]],
    ['fizik ve kimyadan onar soru 2şer yanlış', [['Fizik', 10, 8, 2], ['Kimya', 10, 8, 2]]],
    // Sıralı soru numarasının sonucu sayılan soru kadardır.
    ['matematik 40 soru 17. ve 23. sorular yanlış', [['Matematik', 40, 38, 2]]],
    ['biyoloji 24 soru 5. soru hariç hepsi doğru', [['Biyoloji', 24, 23, 0]]],
    // Genel toplam ve dağıtım.
    ['toplam 80 soru mat 50 gerisi fizik', [['Matematik', 50, 0, 0], ['Fizik', 30, 0, 0]]],
    ['60 soru yarısı kimya yarısı biyoloji', [['Kimya', 30, 0, 0], ['Biyoloji', 30, 0, 0]]],
    ['100 soru 3 ders mat 50 fiz 30 kim 20', [['Matematik', 50, 0, 0], ['Fizik', 30, 0, 0], ['Kimya', 20, 0, 0]]],
    // Önceki dersi kopyalama, ek çalışma, zaman.
    ['matematik 40 fizik de o kadar', [['Matematik', 40, 0, 0], ['Fizik', 40, 0, 0]]],
    ['fizik 20 soru 4 yanlış kimya da aynı', [['Fizik', 20, 16, 4], ['Kimya', 20, 16, 4]]],
    ['sabah 20 matematik çözdüm akşam 20 daha', [['Matematik', 40, 0, 0]]],
    ['dünkü 30\'a ek bugün 20 daha matematik', [['Matematik', 20, 0, 0]]],
    ['dün 40 bugün 60 matematik', [['Matematik', 60, 0, 0]]],
    ['yarın 50 fizik çözeceğim bugün kimya 30', [['Kimya', 30, 0, 0]]],
    ['yarın 50 fizik çözsem yeter mi', []],
    ['25 kimya yaptım ama 20 mi yapsaydım acaba', [['Kimya', 25, 0, 0]]],
    ['matematiiik 40 soruuu çözdüüüm', [['Matematik', 40, 0, 0]]],
    ['bir düzine fizik sorusu çözdüm', [['Fizik', 12, 0, 0]]],
    ['fizik 20den 18', [['Fizik', 20, 18, 0]]],
    ['biyoloji 30 üstünden 27', [['Biyoloji', 30, 27, 0]]],
    ['fizik 30 soru üçte biri yanlış', [['Fizik', 30, 20, 10]]],
    ['geometri 20 soru hepsini doğru yaptım sayılır 1 tane hariç', [['Matematik', 20, 19, 0]]],
    ['yanlış 4 tane var 30 soruda fizikte', [['Fizik', 30, 26, 4]]],
    ['mat 50 soru 12 yanlış çok mu sence', [['Matematik', 50, 38, 12]]],
    ['mat 30 soru çözdüm 5ini atladım', [['Matematik', 30, 0, 0]]],
    ['matematik 40 soru 8 tane hata yaptım', [['Matematik', 40, 32, 8]]],
    ['bugün: matematik 30 + 10 geometri, türkçe 40', [['Türkçe', 40, 0, 0], ['Matematik', 40, 0, 0]]],
    ['1) türkçe 30\n2) mat 25\n3) biyo 10', [['Türkçe', 30, 0, 0], ['Matematik', 25, 0, 0], ['Biyoloji', 10, 0, 0]]],
    ['1. paragraf 40 soru 3 yanlış\n2. geometri 20 soru 2 yanlış', [['Türkçe', 40, 37, 3], ['Matematik', 20, 18, 2]]],
    ['fiz: 25 soru (20d 5y)', [['Fizik', 25, 20, 5]]],
    ['✅ mat 40\n✅ türkçe 30\n❌ fizik', [['Türkçe', 30, 0, 0], ['Matematik', 40, 0, 0]]],
    ['kardeşim 5 yaşında ama türkçe 30 soru çözdüm', [['Türkçe', 30, 0, 0]]],
    ['arkadaşım 80 soru çözmüş ben ancak 40 matematik çözebildim', [['Matematik', 40, 0, 0]]],
    ['hocam 50 soru verdi ödev olarak 30unu çözdüm kimyadan', [['Kimya', 30, 0, 0]]],
    ['puanım 380 geliyo bugün mat 40 soru 4 yanlış', [['Matematik', 40, 36, 4]]],
    ['deneme sınavına 3 gün kaldı bugün mat 30', [['Matematik', 30, 0, 0]]],
  ] as const)('%s', (metin, beklenen) => {
    const c = soruCoz(metin)
    expect(c.sorular).toEqual(beklenen.map(([ders, toplam, dogru, yanlis]) => ({ ders, toplam, dogru, yanlis })))
    expect(c.anlasilmayan).toEqual([])
  })

  it.each([
    // Yalnız tuzak sayı, dünkü belirsiz sayı, ölçü/belirsiz toplam ya da sonuç sorulur.
    ['345\'i bitirdim bugün', []],
    ['fizik kitabında 80. sayfaya geldim', []],
    ['türkçe 3 sayfa paragraf çözdüm', []],
    ['bir deste matematik sorusu çözdüm', []],
    ['fizikten iki fasikül bitirdim', []],
    ['bir sürü biyoloji çözdüm 5 yanlışım var', []],
    ['yarım düzine test çözdüm', []],
    ['kimya biyoloji 20', []],
    ['fizikten 20 soru baktım 4ünü yapamadım', [['Fizik', 20, 0, 0]]],
    ['türkçe 40 soru 35 36 doğru tam hatırlamıyorum', [['Türkçe', 40, 0, 0]]],
    ['mat 40 soru 8 10 arası yanlış', [['Matematik', 40, 0, 0]]],
    ['toplam 80 soru mat 50 fizik 20', [['Matematik', 50, 0, 0], ['Fizik', 20, 0, 0]]],
    ['iki üç tane yanlışım var matematikte 20 soru çözdüm', [['Matematik', 20, 0, 0]]],
  ] as const)('%s → sorulur', (metin, beklenen) => {
    const c = soruCoz(metin)
    expect(c.sorular).toEqual(beklenen.map(([ders, toplam, dogru, yanlis]) => ({ ders, toplam, dogru, yanlis })))
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('deneme kipinde de yayın adı ve ondalık sayı sonuç sayılmaz', () => {
    const deneme = (metin: string) => sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: 'tyt', kip: 'deneme' })
    expect(deneme('3D türkiye geneli tyt: türkçe 36 3, mat 31 5').anlasilmayan).toEqual([])
    const ondalik = deneme('netlerim türkçe 31,25 mat 22,5')
    expect(ondalik.deneme?.dersler).toEqual([])
    expect(ondalik.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('akşam bir 20 daha matematik ve denemede günlük soru yönlendirmesi', () => {
    const soru = soruCoz('akşam bir 20 daha matematik çözdüm')
    expect(soru.sorular).toEqual([{ ders: 'Matematik', toplam: 20, dogru: 0, yanlis: 0 }])
    expect(soru.anlasilmayan).toEqual([])

    const deneme = sesliMetniCoz('bugün de 40 soru matematik çözdüm', {
      sablonlar: SECENEK_SABLONLAR,
      varsayilanSablonId: 'tyt',
      kip: 'deneme',
    })
    expect(deneme.yanlisYer).toBe('soru')
    expect(deneme.anlasilmayan).toEqual([])

    const toplu = sesliMetniCoz('fen 12 3 sos 15 2 boş 3 toplam 61,5 net', {
      sablonlar: SECENEK_SABLONLAR,
      varsayilanSablonId: 'tyt',
      kip: 'deneme',
    })
    expect(toplu.deneme).toEqual({
      sablonId: 'tyt',
      dersler: [],
      toplu: [
        { grup: 'fen', dogru: 12, yanlis: 3 },
        { grup: 'sosyal', dogru: 15, yanlis: 2 },
      ],
      toplamNet: 61.5,
    })
    expect(toplu.anlasilmayan).toEqual([])
  })
})

describe('kalan derlem kalıpları (genel kurallar)', () => {
  const kipli = (metin: string, kip: 'soru' | 'deneme', sablonId = 'tyt') =>
    sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: sablonId, kip })

  it('karne satırında numaralı ad ("Tarih-1 10 8 1 1 7,75") kendi sayılarıyla okunur', () => {
    const c = kipli('Tarih-1 10 8 1 1 7,75\nCoğrafya-2 11 7 3 1 6,25\nTarih 2 11 9 2 0 8,5', 'deneme', 'ayt-soz')
    expect([...(c.deneme?.dersler ?? [])].sort((a, b) => a.dersId.localeCompare(b.dersId))).toEqual([
      { dersId: 'cografya2', dogru: 7, yanlis: 3 },
      { dersId: 'tarih1', dogru: 8, yanlis: 1 },
      { dersId: 'tarih2', dogru: 9, yanlis: 2 },
    ])
    expect(c.anlasilmayan).toEqual([])
  })

  it('soru kipinde belirsiz "DERS N/M" tek parça sorulur, sonraki ders kaybolmaz', () => {
    const c = kipli('bugünkü: mat 40/32 fiz 20/15', 'soru')
    expect(c.sorular).toEqual([])
    expect(c.anlasilmayan).toEqual(['mat 40/32', 'fiz 20/15'])
    const d = kipli('mat 40/32 fizik 20', 'soru')
    expect(d.sorular).toEqual([{ ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 }])
    expect(d.anlasilmayan).toEqual(['mat 40/32'])
    expect(kipli('matematik 32/8', 'soru').sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 32, yanlis: 8 }])
  })

  it('TYT "ilk test 32 4" Türkçe 32/4; "ikinci test" sıra numarası 4\'ü yutmaz', () => {
    const c = kipli('ilk test 32 4 ikinci test 25 8', 'deneme')
    expect(c.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 4 }])
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('dizi düzeltmesi ve "diyeyim" yeniden söylemesi tek kayıt verir', () => {
    expect(kipli('kimyadan 30 34 doğru 6 yanlış değil 30 24 doğru 6 yanlış', 'soru').sorular).toEqual([
      { ders: 'Kimya', toplam: 30, dogru: 24, yanlis: 6 },
    ])
    expect(kipli('yani fizik 20 küsur soru çözdüm 20 soru diyeyim 15 doğru 5 yanlış', 'soru').sorular).toEqual([
      { ders: 'Fizik', toplam: 20, dogru: 15, yanlis: 5 },
    ])
  })
})

describe('soru kipi — 5. tur kalıpları (saat, kaynak, kıyas, iç konuşma, oran)', () => {
  const soruCoz = (metin: string) => sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: 'tyt', kip: 'soru' })
  const tablo = (c: SesliCozum) => c.sorular.map((s) => [s.ders, s.toplam, s.dogru, s.yanlis])
  it.each([
    // Saat ifadeleri parçayı yutmaz, sayı da olmaz.
    ['akşam 7.45 te başladım 9.15 e kadar fizik 30 soru 3 yanlış', [['Fizik', 30, 27, 3]]],
    ['13:30-15:00 kimya 25 soru 5 yanlış', [['Kimya', 25, 20, 5]]],
    ['öğlen 1 ile 3 arası tarih 40 soru', [['Tarih', 40, 0, 0]]],
    ['8-10 fizik 20 soru / 11-12 kimya 15 soru', [['Fizik', 20, 0, 0], ['Kimya', 15, 0, 0]]],
    ['saat 3te kimya 20 soru sonra 5te fiziğe geçtim 30 soru', [['Fizik', 30, 0, 0], ['Kimya', 20, 0, 0]]],
    ['9 buçukta oturdum matematik 40 soru', [['Matematik', 40, 0, 0]]],
    ['saat ikiden beşe kadar 50 matematik 5 yanlış', [['Matematik', 50, 45, 5]]],
    // Kaynak numarası ve yayın + sınıf.
    ['fizik föy 3 ten 20 soru 2 yanlış', [['Fizik', 20, 18, 2]]],
    ['palme 11 kimya 25 soru', [['Kimya', 25, 0, 0]]],
    ['biyoloji sayfa 10 ile 14 arası 24 soru', [['Biyoloji', 24, 0, 0]]],
    // Ortak etiketli ders-ekli sonuç listesi ve "toplam" sonucu.
    ['matematik 40 soru fizik 20 soru matematikte 5 fizikte 2 yanlış', [['Matematik', 40, 35, 5], ['Fizik', 20, 18, 2]]],
    ['geometri 20 problem 30 toplam 5 yanlış', [['Matematik', 50, 45, 5]]],
    ['matematik 30 soru 2 si boş kalan 28 in 4 ü yanlış', [['Matematik', 30, 24, 4]]],
    ['mat 30 soru, fizik 20 soru. yanlışlar sırasıyla 6 ve 2', [['Matematik', 30, 24, 6], ['Fizik', 20, 18, 2]]],
    // Yanlışsız söyleyiş.
    ['kimya 30 soru yanlışım da yok', [['Kimya', 30, 30, 0]]],
    ['tarih 25 soru boş ve yanlış yok', [['Tarih', 25, 25, 0]]],
    // Kıyas sayısı bugünkü sonucu düşürmez.
    ['dün 30 fizik çözmüştüm bugün dünden 5 az', [['Fizik', 25, 0, 0]]],
    ['bugün kimya 40 soru dünden 10 fazla', [['Kimya', 40, 0, 0]]],
    ['dünkünden 3 fazla doğrum var fizik 20 soru 18 doğru', [['Fizik', 20, 18, 0]]],
    ['matematik 30 soru 6 yanlış dün 9 yanlıştı', [['Matematik', 30, 24, 6]]],
    ['kimya dün 15 bugün iki katı 30 soru', [['Kimya', 30, 0, 0]]],
    ['geçen haftaki 200 soruluk rekoru geçtim bugün 210 soru biyoloji', [['Biyoloji', 210, 0, 0]]],
    ['sence 40 soru az mı bugün 30 matematik çözdüm', [['Matematik', 30, 0, 0]]],
    ['matematik 40 soru az mı', [['Matematik', 40, 0, 0]]],
    // Oran ve ek eylemli ders adı.
    ['kimya 20 soru dörtte biri yanlış gerisi doğru', [['Kimya', 20, 15, 5]]],
    ['fizik 40 soru 4te 1 i boş', [['Fizik', 40, 0, 0]]],
    ['mat 30 soru 3te 1 i yanlış', [['Matematik', 30, 20, 10]]],
    ['bugün 60 soru çözdüm hepsi fizikti', [['Fizik', 60, 0, 0]]],
  ] as const)('%s', (metin, beklenen) => {
    const c = soruCoz(metin)
    expect(tablo(c)).toEqual(beklenen)
  })

  it('farklı derslerin "toplam N yanlış" sonucu paylaştırılmaz, sorulur', () => {
    const c = soruCoz('mat 40 fizik 20 toplam 6 yanlış')
    expect(tablo(c)).toEqual([['Matematik', 40, 0, 0], ['Fizik', 20, 0, 0]])
    expect(c.anlasilmayan).toEqual(['6 yanlış'])
  })

  it('tutmayan "kalan N" silinmez, kayıt uydurulmaz', () => {
    const c = soruCoz('türkçe 40 soru 2 si boş kalan 30 un 5 i yanlış')
    expect(c.sorular).toEqual([])
    expect(c.anlasilmayan.length).toBe(1)
  })
})

describe('deneme kipi: 5. tur kuralları', () => {
  const deneme = (metin: string, sablonId = 'tyt') =>
    sesliMetniCoz(metin, { sablonlar: SECENEK_SABLONLAR, varsayilanSablonId: sablonId, kip: 'deneme' })
  const sirali = <T extends { dersId: string }>(d: T[] | undefined) => [...(d ?? [])].sort((a, b) => a.dersId.localeCompare(b.dersId))

  it.each([
    ['fizik 10 doğru kimya 8 doğru yanlışlar sırasıyla 2 3', 'ayt-say', [['fizik', 10, 2], ['kimya', 8, 3]]],
    ['doğrular 30 22 yanlışlar 6 9 türkçe matematik sırayla', 'tyt', [['matematik', 22, 9], ['turkce', 30, 6]]],
    ['doğrularım türkçe 31 mat 20 yanlışlarım da 4 7', 'tyt', [['matematik', 20, 7], ['turkce', 31, 4]]],
    ['kimya 13te 11 fizik 14te 9 yanlışlarım kimya 2 fizik 4', 'ayt-say', [['fizik', 9, 4], ['kimya', 11, 2]]],
  ] as const)('sırayla liste derslere söylenme sırasıyla dağıtılır: %s', (metin, sablonId, beklenen) => {
    const c = deneme(metin, sablonId)
    expect(sirali(c.deneme?.dersler)).toEqual(beklenen.map(([dersId, dogru, yanlis]) => ({ dersId, dogru, yanlis })))
    expect(c.anlasilmayan).toEqual([])
  })

  it.each([
    'türkçe 30 doğru matematik 20 doğru fen 10 doğru yanlışlar sırayla 4 6',
    'türkçe 30 5 yanlış matematik 20 doğru yanlışlar sırayla 4 6',
  ])('sırayla liste tutmazsa hiçbiri yazılmaz, sorulur: %s', (metin) => {
    const c = deneme(metin)
    expect(c.deneme?.dersler).toEqual([])
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each([
    'sabahki denemede 70 net akşamki denemede 76 net',
    'ilk denemede türkçe 30 doğru ikinci denemede türkçe 34 doğru',
    'iki deneme çözdüm birincisinde 68 net ikincisinde 72 net',
  ])('iki deneme tek mesajda: hiçbiri yazılmaz, sorulur: %s', (metin) => {
    const c = deneme(metin)
    expect(c.deneme).toMatchObject({ dersler: [], toplamNet: null })
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('tek ayırıcı söz iki deneme sayılmaz', () => {
    expect(deneme('sabahki denemede türkçe 30 doğru 5 yanlış').deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 5 }])
  })

  it.each([
    ['kankam 92 net yapmış ben 80', 80],
    ['okul birincisi 101 net yaptı ben 77,25', 77.25],
    ['hedefim 85 netti 79,5 yaptım', 79.5],
    ['geçen tyt 64 netti bu sefer 70', 70],
  ] as const)('kıyas netinin ardındaki çıplak sayı öğrencinin netidir: %s', (metin, net) => {
    const c = deneme(metin)
    expect(c.deneme?.toplamNet).toBe(net)
    expect(c.anlasilmayan).toEqual([])
  })

  it('"okul birincisi oldum" kişi kıyası değildir', () => {
    expect(deneme('okul birincisi oldum matematik 30 doğru 2 yanlış').deneme?.dersler).toEqual([{ dersId: 'matematik', dogru: 30, yanlis: 2 }])
  })

  it.each([
    ['Apotemi 5 76,75', 'tyt', 76.75],
    ['84,5 çıktı tyt', 'tyt', 84.5],
    ['eşit ağırlık toplam 55,25', 'ayt-ea', 55.25],
    ['ydt denemesi 66.25', 'ydt', 66.25],
  ] as const)('net sözsüz ondalık, ders adına bağlı değilse toplam nettir: %s', (metin, sablonId, net) => {
    const c = deneme(metin, sablonId)
    expect(c.deneme?.toplamNet).toBe(net)
    expect(c.anlasilmayan).toEqual([])
  })

  it.each(['türkçe 31,25', 'türkçe 30 doğru 5 yanlış 28,75'])('ders adına bağlı ondalık sorulur: %s', (metin) => {
    const c = deneme(metin)
    expect(c.deneme?.toplamNet).toBeNull()
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each(['ortalamam 72,25', 'puanım 412,5 geldi', 'önceki denemede 64.5 yapmıştım'])('kıyas/puan ondalığı toplam net olmaz: %s', (metin) => {
    expect(deneme(metin).deneme?.toplamNet).toBeNull()
  })

  it('"netlerim" başlığında ders sayıları ders netidir (sorulur), toplam toplam nettir', () => {
    const c = deneme('netlerim türkçe 30 mat 21 toplam 70')
    expect(c.deneme).toMatchObject({ dersler: [], toplamNet: 70 })
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each([
    ['türkçe 35 4 1 mat 25 9 6 toplam 60 13 7 net 56,75', 56.75],
    ['türkçe 35 doğru 4 yanlış mat 25 doğru 9 yanlış toplamda 60 doğru', null],
  ] as const)('toplam satırı ders toplamlarıyla tutarlıysa kayıt değildir: %s', (metin, net) => {
    const c = deneme(metin)
    expect(sirali(c.deneme?.dersler)).toEqual([
      { dersId: 'matematik', dogru: 25, yanlis: 9 },
      { dersId: 'turkce', dogru: 35, yanlis: 4 },
    ])
    expect(c.deneme?.toplamNet).toBe(net)
    expect(c.anlasilmayan).toEqual([])
  })

  it('tutmayan toplam satırı sorulur; ders kendi toplamı ise satır derse aittir', () => {
    expect(deneme('türkçe 35 doğru 4 yanlış mat 25 doğru 9 yanlış toplam 70 doğru').anlasilmayan).toEqual(['toplam 70 doğru'])
    expect(deneme('matematik toplam 30 doğru 5 yanlış').deneme?.dersler).toEqual([{ dersId: 'matematik', dogru: 30, yanlis: 5 }])
  })

  it('"ve" ile bağlı iki dersin ortak toplamı bölünmez, aşım uyarısı da verilmez', () => {
    const c = deneme('coğrafya 1 ve coğrafya 2 toplam 15 doğru 3 yanlış', 'ayt-soz')
    expect(c.deneme?.dersler).toEqual([])
    expect(c.fazlaSoru).toBeUndefined()
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it.each([
    ['matematik 30 doğru 5 yanlış bunun 8 doğrusu geometri', 'tyt', [{ dersId: 'matematik', dogru: 30, yanlis: 5 }], []],
    ['fen 15 doğru 3 yanlış bunun 5 doğrusu kimyadan', 'tyt', [], [{ grup: 'fen', dogru: 15, yanlis: 3 }]],
    ['matematik 30 doğru 6 yanlış (geometri 9 doğru 1 yanlış)', 'tyt', [{ dersId: 'matematik', dogru: 30, yanlis: 6 }], []],
  ] as const)('alt kırılım sonucun içindedir, eklenmez: %s', (metin, sablonId, dersler, toplu) => {
    const c = deneme(metin, sablonId)
    expect(c.deneme?.dersler).toEqual(dersler)
    expect(c.deneme?.toplu ?? []).toEqual(toplu)
    expect(c.anlasilmayan).toEqual([])
  })

  it.each([
    'toplam netim 70 bunun 25i matematikten',
    'türkçe 30 doğru 4 yanlış bunun 35 doğrusu paragraf',
    'matematik 22 doğru 6 yanlış bunun 5 doğrusu fizikten',
  ])('net ya da tutmayan kırılım ayrı ders olarak yazılmaz, sorulur: %s', (metin) => {
    const c = deneme(metin)
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
    expect(c.deneme?.dersler.some((d) => d.dersId !== 'turkce' && d.dersId !== 'matematik')).toBe(false)
  })

  it.each([
    ['vocabulary 15 2 reading 20 4', 35, 6],
    ['cümle tamamlama 7 doğru 1 yanlış diğer bölümler 48 doğru 9 yanlış', 55, 10],
    ['kelime bilgisinde 1 yanlış dil bilgisinde 2 yanlış okumada 4 yanlış gerisi doğru', 73, 7],
  ] as const)('YDT bölümleri toplanır: %s', (metin, dogru, yanlis) => {
    const c = deneme(metin, 'ydt')
    expect(c.deneme?.dersler).toEqual([{ dersId: 'ydt', dogru, yanlis }])
    expect(c.anlasilmayan).toEqual([])
  })

  it('sınav adından sonra "deneme"den önceki sayı deneme numarasıdır', () => {
    expect(deneme('palme ydt 4 deneme 61 9', 'ydt').deneme?.dersler).toEqual([{ dersId: 'ydt', dogru: 61, yanlis: 9 }])
  })

  it.each([
    ['Tarih-I 8D 1Y Coğrafya-I 4D 2Y', [['cografya1', 4, 2], ['tarih1', 8, 1]]],
    ['sosyal bilimler 2 testinde coğrafya 8 doğru 2 yanlış', [['cografya2', 8, 2]]],
    ['sosyal bilimler 1de tarihte 7 doğru coğrafya 4 doğru 1 yanlış', [['cografya1', 4, 1], ['tarih1', 7, 0]]],
  ] as const)('AYT numaralı test: %s', (metin, beklenen) => {
    const c = deneme(metin, 'ayt-soz')
    expect(sirali(c.deneme?.dersler)).toEqual(beklenen.map(([dersId, dogru, yanlis]) => ({ dersId, dogru, yanlis })))
    expect(c.anlasilmayan).toEqual([])
  })

  it.each([
    '150 dakikalık denemede türkçe 30 doğru 6 yanlış',
    'türkçeye 50 dakika kaldı 30 doğru 6 yanlış',
    'saat 10.15te başladım 12.40ta bitirdim türkçe 30 doğru 6 yanlış',
  ])('sınav süresi ve saat sorulmaz: %s', (metin) => {
    const c = deneme(metin)
    expect(c.deneme?.dersler).toContainEqual({ dersId: 'turkce', dogru: 30, yanlis: 6 })
    expect(c.anlasilmayan).toEqual([])
  })

  it('geçmiş kipli kıyas sayısı kıyası bitirir, ardındaki sonuç sessiz düşmez', () => {
    const c = deneme('hedefim kimyada 12 doğruydu 9 doğru 3 yanlışta kaldım', 'ayt-say')
    expect(c.deneme?.dersler).toEqual([{ dersId: 'kimya', dogru: 9, yanlis: 3 }])
    expect(c.anlasilmayan).toEqual([])
  })
})
