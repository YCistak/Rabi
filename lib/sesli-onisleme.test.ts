import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz } from './sesli-giris'
import { sesliOnisle } from './sesli-onisleme'

const sablonlar = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

describe('sesliOnisle — D/Y/B kısaltmaları', () => {
  it.each([
    ['mat 20d5y', 'mat 20 doğru 5 yanlış'],
    ['mat 20D5Y2B', 'mat 20 doğru 5 yanlış 2 boş'],
    ['türkçe 20 D', 'türkçe 20 doğru'],
    ['türkçe32d4y mat25d5y', 'türkçe 32 doğru 4 yanlış mat 25 doğru 5 yanlış'],
    ['fel 4d1y', 'felsefe 4 doğru 1 yanlış'],
    ['kimya 25 soru 20 dğ 3 yn', 'kimya 25 soru 20 doğru 3 yanlış'],
    ['türkçe 31 doğ 6 yan 3 boş', 'türkçe 31 doğru 6 yanlış 3 boş'],
    ['d: 30 y: 5', '30 doğru 5 yanlış'],
    ['tarih1 7d 3y', 'tarih 1 7 doğru 3 yanlış'],
  ])('%s', (girdi, beklenen) => {
    expect(sesliOnisle(girdi, 'deneme')).toBe(beklenen)
  })

  it('harf okunuşu yalnız sayıdan sonra ve ikili gelince', () => {
    expect(sesliOnisle('fizik 15 de 3 ye', 'soru')).toBe('fizik 15 doğru 3 yanlış')
    expect(sesliOnisle('matematik yirmi de beş ye', 'soru')).toBe('matematik yirmi doğru beş yanlış')
    expect(sesliOnisle('türkçe 32 doğru ve matematik de 22 doğru', 'deneme')).toBe('türkçe 32 doğru ve matematik de 22 doğru')
    expect(sesliOnisle('türkçe 30 da matematik 20 de', 'deneme')).toBe('türkçe 30 da matematik 20 de')
  })

  it('etiket sayıdan önce gelince yer değiştirir, sayının kendi etiketine dokunmaz', () => {
    expect(sesliOnisle('türkçede doğrum 30 yanlışım 6')).toBe('türkçede 30 doğru 6 yanlış')
    expect(sesliOnisle('türkçe doğru sayısı 31 yanlış sayısı 7')).toBe('türkçe 31 doğru 7 yanlış')
    expect(sesliOnisle('kimya 25 soru yanlışım 3')).toBe('kimya 25 soru 3 yanlış')
    expect(sesliOnisle('matematik 30 doğru 5 yanlış')).toBe('matematik 30 doğru 5 yanlış')
    expect(sesliOnisle('matematikten kırk soru çözdüm otuz beşi doğru beş yanlış')).toBe('matematikten kırk soru çözdüm otuz beşi doğru beş yanlış')
    expect(sesliOnisle('kimya hepsi doğru 20 soru')).toBe('kimya hepsi doğru 20 soru')
    expect(sesliOnisle('doğru bir şekilde 20 soru çözdüm')).toBe('doğru bir şekilde 20 soru çözdüm')
  })

  it('sıradan sözcüklere ve sayı birimlerine dokunmaz', () => {
    for (const metin of ['10 dk ara verdim', '2 test çözdüm', 'bugün 3 ders çalıştım', 'biyolojik saat', 'Tarih II 9 doğru']) {
      expect(sesliOnisle(metin, 'deneme')).toBe(metin)
    }
  })
})

describe('sesliOnisle — ayraçlı sonuç', () => {
  it('ders adından ya da soru sayısından sonra / ve - doğru/yanlıştır', () => {
    expect(sesliOnisle('tr 33/5 mat 22/7 fen 9/4 sos 15/2', 'deneme')).toBe(
      'türkçe 33 doğru 5 yanlış mat 22 doğru 7 yanlış fen 9 doğru 4 yanlış sosyal 15 doğru 2 yanlış',
    )
    expect(sesliOnisle('mat 40 soru 32/6', 'soru')).toBe('mat 40 soru 32 doğru 6 yanlış')
    expect(sesliOnisle('fizik 20-4', 'soru')).toBe('fizik 20 doğru 4 yanlış')
    expect(sesliOnisle('edebiyat: 18/6', 'deneme')).toBe('edebiyat: 18 doğru 6 yanlış')
  })

  it('aralık, kesir ve tarih ayraç sayılmaz', () => {
    expect(sesliOnisle('fizik 10-15 soru çözdüm', 'soru')).toBe('fizik 10-15 soru çözdüm')
    expect(sesliOnisle("matematik 3/4'ünü doğru yaptım", 'soru')).toBe("matematik 3/4'ünü doğru yaptım")
    expect(sesliOnisle('matematik 12/05/2026 denemesi', 'deneme')).toBe('matematik 12/05/2026 denemesi')
  })

  it('iki çıplak sayı yalnız deneme kipinde doğru/yanlıştır', () => {
    expect(sesliOnisle('turkce 37 3 mat 33 5 cog 4 1', 'deneme')).toBe('turkce 37 doğru 3 yanlış mat 33 doğru 5 yanlış cog 4 doğru 1 yanlış')
    expect(sesliOnisle('coğrafya 1 5 1', 'deneme')).toBe('coğrafya 1 5 doğru 1 yanlış')
    expect(sesliOnisle('matematik 40 32', 'soru')).toBe('matematik 40 32')
    expect(sesliOnisle('matematik 40 32')).toBe('matematik 40 32')
  })
})

describe('sesliOnisle — yazım', () => {
  it.each([
    ['kimyayı bitirdim 30 soru 25 doru 5 yanlış', 'kimyayı bitirdim 30 soru 25 doğru 5 yanlış'],
    ['fizikte 20 soru çözdüm 15 doğru 5 yanış', 'fizikte 20 soru çözdüm 15 doğru 5 yanlış'],
    ['türkçe 30 doğru 4 yalnış', 'türkçe 30 doğru 4 yanlış'],
    ['matematik 20 doğu 3 yanlış', 'matematik 20 doğru 3 yanlış'],
    ['türkçe 35 ned', 'türkçe 35 net'],
    ['biyolojik 11 doğru 2 yanlış', 'biyoloji 11 doğru 2 yanlış'],
    ['doğu anadolu', 'doğu anadolu'],
    ['zirvenin doruğu', 'zirvenin doruğu'],
  ])('%s', (girdi, beklenen) => {
    expect(sesliOnisle(girdi)).toBe(beklenen)
  })
})

describe('sesliOnisle — düzeltme, tekrar ve dolgu', () => {
  it.each([
    ['türkçe 30 doğru yok yok 32 doğru 4 yanlış', 'türkçe 32 doğru 4 yanlış'],
    ['matematikten 28 doğru 7 yanlış pardon 6 yanlış', 'matematikten 28 doğru 6 yanlış'],
    ['kimyadan 25 soru çözdüm 20 doğru 5 yanlış pardon 21 doğru 4 yanlış', 'kimyadan 25 soru çözdüm 21 doğru 4 yanlış'],
    ['matematikte 20 doğru 12 yanlış yok 11 yanlış', 'matematikte 20 doğru 11 yanlış'],
    ['matematikten 40 değil 45 soru çözdüm', 'matematikten 45 soru çözdüm'],
    ['fizik 30 yok 35', 'fizik 35'],
    ['matematik 30 değil 35 yanlış söyledim', 'matematik 35'],
    ['matematikten 30 soru çözdüm yok yok 40 soru 30 doğru', 'matematikten 40 soru 30 doğru'],
    ['tarihten otuz soru çözdüm yok yok 30 değil 35 soru 30 doğru 5 yanlış', 'tarihten 35 soru 30 doğru 5 yanlış'],
    ['türkçe 30 doğru 5 yanlış yok 30 değil 32 doğru 5 yanlış', 'türkçe 32 doğru 5 yanlış'],
    ['türkçe 31 doğru matematik yok yok önce fen 11 doğru', 'türkçe 31 doğru fen 11 doğru'],
    ['fizik fizik 20 soru', 'fizik 20 soru'],
    ['Matematik Matematik 30 soru çözdüm', 'Matematik 30 soru çözdüm'],
    ['ıı fizikte eee 20 soru', 'fizikte 20 soru'],
    ['matematik ıı otuz eee otuz iki doğru dört yanlış', 'matematik otuz iki doğru dört yanlış'],
    ['matematik 30 32 doğru', 'matematik 32 doğru'],
    ['paragraf, 30 tane, hepsi doğru değil 3 yanlış', 'paragraf, 30 tane, 3 yanlış'],
  ])('%s', (girdi, beklenen) => {
    expect(sesliOnisle(girdi)).toBe(beklenen)
  })

  it('düzeltme işareti olmayan "yok" ve eşi bulunmayan düzeltme dokunulmadan kalır', () => {
    for (const metin of [
      'türkçe 30 doğru yanlışım yok',
      'hiç yanlışım yok 30 doğru',
      'türkçe 30 doğru yanlış yok fizik 20',
      'matematik 20 doğru, türkçede yanlış yok 30 doğru',
      'matematik 30 doğru 5 yanlış yok',
      'yok matematik',
      'matematik 40 ıı 30 doğru',
    ]) {
      expect(sesliOnisle(metin)).toBe(metin.replace(/ ıı/, ''))
    }
  })
})

describe('sesliOnisle — çözücüye bağlantı', () => {
  const coz = (metin: string, kip: 'soru' | 'deneme') => sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: 'tyt', kip })

  it('soru kipinde bitişik kısaltma toplamı doğru + yanlıştır', () => {
    expect(coz('mat 20d5y', 'soru').sorular).toEqual([{ ders: 'Matematik', toplam: 25, dogru: 20, yanlis: 5 }])
  })

  it('deneme kipinde ayraçlı ve çıplak sonuçlar derslere yazılır', () => {
    const c = coz('tr 33/5 mat 22 7', 'deneme')
    expect(c.deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 33, yanlis: 5 },
      { dersId: 'matematik', dogru: 22, yanlis: 7 },
    ])
    expect(c.anlasilmayan).toEqual([])
  })

  it('anlaşılmayan parça önişlenmiş, okunaklı metinden gelir', () => {
    expect(coz('30D 5Y', 'soru').anlasilmayan.join(' ')).not.toMatch(/\d[DY]/)
  })
})

describe('sesliOnisle — tuzak sayılar ve dikte biçimleri', () => {
  it.each([
    // Yayın adındaki "3D" sonuç kısaltması değildir; ders adından sonraki "3d 5y" ise sonuçtur.
    ['3D matematik 40 soru 6 yanlış', 'soru', '3D matematik 40 soru 6 yanlış'],
    ['ydt 3D deneme 72 doğru 6 yanlış', 'deneme', 'ydt 3D deneme 72 doğru 6 yanlış'],
    ['türkçe 3d 5y', 'deneme', 'türkçe 3 doğru 5 yanlış'],
    // Sıra numarası çıplak ikinci sayı değildir.
    ['1. deneme mat 15 2. deneme mat 22', 'deneme', '1. deneme mat 15 2. deneme mat 22'],
    ['matematikte 5 yalnız 25 doğru', 'soru', 'matematikte 5 yanlış 25 doğru'],
    ['biyoloji 12 doğrul', 'deneme', 'biyoloji 12 doğru'],
    ['Türkçe 29. Doğru. 6 yanlış.', 'deneme', 'Türkçe 29 doğru. 6 yanlış.'],
    ['matematik yirmi soru ondokuz doğru', 'soru', 'matematik yirmi soru on dokuz doğru'],
    ['Fizik 20 soru. Yok, 25 soru. 20 doğru.', 'soru', 'Fizik 25 soru. 20 doğru.'],
    ['fel 15/12 değil fel 12/3', 'soru', 'felsefe 12 doğru 3 yanlış'],
    ['Matematik 40\'ta 35', 'soru', 'Matematik 40 soru 35 doğru'],
    ['türkçe 40ta 37 3 yanlış', 'deneme', 'türkçe 37 doğru 3 yanlış'],
    ['biyo full 20/20', 'soru', 'biyo full 20 soru'],
    ['mat 40 soru: 32✔️ 8❌', 'soru', 'mat 40 soru: 32 doğru 8 yanlış'],
    ['geo 25 soru dğ 20 yn 5', 'soru', 'geo 25 soru 20 doğru 5 yanlış'],
    ['matematikten 30 soru çözdüm matematikten 30 soru çözdüm 25 doğru', 'soru', 'matematikten 30 soru çözdüm 25 doğru'],
    ['matematiiik 40 soruuu çözdüüüm', 'soru', 'matematik 40 soru çözdüm'],
    ['paragraf 30 cozdm hepsi dgr', 'soru', 'paragraf 30 cozdum hepsi doğru'],
    ['fizik 20den 18', 'soru', 'fizik 20 soru 18 doğru'],
    ['biyoloji 30 üstünden 27', 'soru', 'biyoloji 30 soru 27 doğru'],
    ['mat 40 dedim ama 45miş aslında', 'soru', 'mat 45miş aslında'],
    ['fizik 20 soru, yok yanlış söyledim 25 soru 4 yanlış', 'soru', 'fizik 25 soru 4 yanlış'],
    ['✅ mat 40\n✅ türkçe 30\n❌ fizik', 'soru', 'mat 40\ntürkçe 30\nhiç fizik'],
    ['a) mat 30 b) fiz 20', 'soru', 'mat 30 fiz 20'],
    ['1. paragraf 40 soru 3 yanlış\n2. geometri 20 soru 2 yanlış', 'soru', 'paragraf 40 soru 3 yanlış\ngeometri 20 soru 2 yanlış'],
    ['fiz: 25 soru (20d 5y)', 'soru', 'fiz: 25 soru (20 doğru 5 yanlış)'],
    ['fiz: 25 soru (20 d 5 y) mat: 30', 'soru', 'fiz: 25 soru (20 doğru 5 yanlış) mat: 30'],
    ['fen 12 3 sos 15 2 boş 3 toplam 61,5 net', 'deneme', 'fen 12 doğru 3 yanlış sosyal 15 doğru 2 yanlış 3 boş toplam 61,5 net'],
    // Dizi düzeltmesi: değil'in iki yanında aynı etiket dizilişi varsa bütün dizi düzelir.
    ['kimyadan 30 34 doğru 6 yanlış değil 30 24 doğru 6 yanlış', 'soru', 'kimyadan 30 24 doğru 6 yanlış'],
    // "N diyeyim" yaklaşık önceki sayıyı yeniden söyler.
    ['yani fizik 20 küsur soru çözdüm 20 soru diyeyim 15 doğru 5 yanlış', 'soru', 'yani fizik 20 soru 15 doğru 5 yanlış'],
    ['matematik 40 soru diyelim', 'soru', 'matematik 40 soru'],
    // Sıra sözünün önündeki tek basamaklı sayı sıra numarası değil, önceki sonuçtur.
    ['türkçe 32 4 ikinci test 25 8', 'deneme', 'türkçe 32 doğru 4 yanlış ikinci test 25 8'],
    ['on birinci sınıf 30 soru', 'soru', 'on birinci sınıf 30 soru'],
    // Soru kipinde toplamsız "mat 40/32" belirsizdir (ikinci sayı yarıdan büyük); küçük ikinci sayı d/y.
    ['mat 40/32', 'soru', 'mat 40/32'],
    ['matematik 32/8', 'soru', 'matematik 32 doğru 8 yanlış'],
    ['mat 40/32', 'deneme', 'mat 40 doğru 32 yanlış'],
  ] as const)('%s', (girdi, kip, beklenen) => {
    expect(sesliOnisle(girdi, kip)).toBe(beklenen)
  })
})

describe('sesliOnisle — 5. tur: bitişik ön harf, karışık sayı, iç konuşma', () => {
  it.each([
    // Harf önde, sayıya bitişik: farklı harfler yan yana ya da önde toplam varsa sonuçtur.
    ['kimya 30 d24 y5 b1', 'soru', 'kimya 30 24 doğru 5 yanlış 1 boş'],
    ['tarih 20 d18', 'deneme', 'tarih 20 18 doğru'],
    ['kod d36', 'soru', 'kod d36'],
    // Rakamla onluk + yazıyla birlik, ardından soru/tane: tek sayı.
    ['kimya 30 dört soru 5 yanlış', 'soru', 'kimya 34 soru 5 yanlış'],
    ['fizik 20 iki yanlış', 'soru', 'fizik 20 iki yanlış'],
    // Öğrencinin kendine sorup cevapladığı söyleyiş.
    ['fizik 30 soru kaç yanlış yaptım 4', 'soru', 'fizik 30 soru 4 yanlış'],
    ['fizik 30 soru kaç yanlış vardı 4 sanırım', 'soru', 'fizik 30 soru 4 yanlış sanırım'],
    ['biyoloji kaç tane 20 kaçı doğru 15', 'soru', 'biyoloji 20 soru 15 doğru'],
    ['tarih kaç soru 30 doğru kaç 25', 'soru', 'tarih 30 soru 25 doğru'],
    ['fizik 40 mı 45 mi 45 tamam 45 soru', 'soru', 'fizik 45 soru'],
    ['fizik 40 mı 45 mi 45 2 yanlış', 'soru', 'fizik 45 2 yanlış'],
    ['yanlış var mı yok', 'soru', 'yanlış yok'],
    ['hepsi doğru muydu evet kimya 20 soru', 'soru', 'hepsi doğru kimya 20 soru'],
    ['matematik mi geometri mi bilmem mat 30 soru', 'soru', 'bilmem mat 30 soru'],
  ] as const)('%s', (girdi, kip, beklenen) => {
    expect(sesliOnisle(girdi, kip)).toBe(beklenen)
  })
})
