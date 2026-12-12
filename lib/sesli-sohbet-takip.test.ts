/**
 * Rabi'nin veri taşımayan mesajlara cevabı (niyet, eksik bilgi sorusu) ve çok
 * mesajlı sohbette kısa takip mesajının önceki mesaja bağlanması.
 */
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliKip } from './sesli-giris'
import {
  BOS_BIRIKIM,
  birikimeEkle,
  rabiCevabi,
  sohbetNiyeti,
  sonrakiBaglam,
  takipMesajiniBagla,
  type SohbetBaglami,
  type SohbetBirikimi,
} from './sesli-sohbet'
import { aileSoyleyisleri, type CevapAilesi, type YerTutucular } from './sesli-cevap-havuzu'
import type { Sablon } from './types'

const sablonlar: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

/**
 * Rabi'nin cümleleri havuzdan seçilir (lib/sesli-cevap-havuzu.ts, 2026-12-11): sabit
 * metin yerine cevabın doğru aileden ve doğru bilgiyle (ekli ders adı, sayı) geldiği sınanır.
 */
const havuzdan = (cevapMetni: string, aile: CevapAilesi, degerler?: YerTutucular) =>
  expect(aileSoyleyisleri(aile, degerler), cevapMetni).toContain(cevapMetni)

const cevap = (metin: string, kip: SesliKip = 'soru', sablonId = 'tyt') =>
  rabiCevabi(sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: sablonId, kip }), {
    sablonlar,
    mesajSirasi: 0,
    hedefeKalan: null,
    metin,
    kip,
  }).join(' ')

/** Bileşendeki `mesajGonder` akışının saf kopyası: mesajları sırayla işler. */
function sohbet(mesajlar: string[], kip: SesliKip = 'soru', sablonId = 'tyt') {
  let birikim: SohbetBirikimi = BOS_BIRIKIM
  let baglam: SohbetBaglami = null
  const cevaplar: string[] = []
  mesajlar.forEach((metin, sira) => {
    const ham = sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: sablonId, kip })
    const takip = takipMesajiniBagla({ metin, cozum: ham, birikim, baglam, kip, sablonlar })
    const cozum = takip?.cozum ?? ham
    baglam = sonrakiBaglam({ onceki: baglam, metin, cozum, kip, sablonlar })
    cevaplar.push(rabiCevabi(cozum, { sablonlar, mesajSirasi: sira, hedefeKalan: null, metin, kip }).join(' '))
    birikim = takip?.birikim ?? birikimeEkle(birikim, cozum)
  })
  return { birikim, cevaplar }
}

describe('niyetler: anlayamadım denmez', () => {
  it.each([
    ['bugün hiç çözmedim', 'soru'],
    ['bugün çalışamadım', 'soru'],
    ['bugün hiç soru çözemedim ya', 'soru'],
    ['bugün test çözmedim konu çalıştım', 'soru'],
    ['denemeye girmedim', 'deneme'],
    ['kimyaya bakmadım', 'soru'],
    ['ne yazayım', 'soru'],
    ['bu nasıl kullanılıyor', 'soru'],
    ['ne söylemem lazım buraya', 'deneme'],
    ['nasıl yapıyoruz', 'soru'],
    ['ne diyim', 'soru'],
    ['moralim çok bozuk denemem kötü geçti', 'deneme'],
    ['kötü geçti ya', 'soru'],
    ['berbattı', 'soru'],
    ['🙏', 'soru'],
    ['👍', 'soru'],
    ['😢', 'soru'],
    ['?', 'soru'],
    ['yarın denemeye gireceğim', 'deneme'],
    ['evet', 'soru'],
    ['yok', 'soru'],
  ] as const)('%s (%s)', (metin, kip) => {
    expect(cevap(metin, kip)).not.toMatch(/anlayamadım/i)
  })

  it('soru yok + konu çalıştım takdir alır; varsayım plandır; tek "soru yok" niyet değildir', () => {
    expect(sohbetNiyeti('bugün soru yok konu çalıştım')).toBe('cozmedim')
    expect(cevap('bugün soru yok konu çalıştım')).toMatch(/konu/i)
    expect(sohbetNiyeti('başka soru yok')).toBe('bitti')
    expect(sohbetNiyeti('yarın 50 fizik çözsem yeter mi')).toBe('plan')
    expect(cevap('yarın 50 fizik çözsem yeter mi')).not.toMatch(/anlayamadım/i)
  })

  it('kayıt dışı bırakılan sayı (kıyas, ortalama, puan, yüzdelik) anlayamadım almaz; asıl sonuç sorulur', () => {
    for (const metin of ['geçen denemeye göre 7 net arttım', 'denemelerde ortalamam 75 net', 'tyt puanım 412,5 geldi', 'yüzde 1,2 dilimdeyim bu denemede']) {
      const c = sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: 'tyt', kip: 'deneme' })
      expect(c.anlasilmayan, metin).toEqual([])
      havuzdan(cevap(metin, 'deneme'), 'denemeKayitDisiSayi')
    }
    // Sayısız, verisiz mesaj eskisi gibi örnekli "anlayamadım" alır.
    expect(cevap('bilmem ki', 'deneme')).toMatch(/anlayamadım/)
  })

  it('niyetler doğru ayrılır', () => {
    expect(sohbetNiyeti('bugün çalışamadım')).toBe('cozmedim')
    expect(sohbetNiyeti('kimyaya bakmadım')).toBe('cozmedim')
    expect(sohbetNiyeti('berbattı')).toBe('moral')
    expect(sohbetNiyeti('ne diyim')).toBe('yardim')
    expect(sohbetNiyeti('?')).toBe('yardim')
    expect(sohbetNiyeti('🙏')).toBe('tesekkur')
    expect(sohbetNiyeti('😭')).toBe('moral')
    expect(sohbetNiyeti('👍')).toBe('onay')
    expect(sohbetNiyeti('yarın denemeye gireceğim')).toBe('plan')
    // "ne yazık ki" yardım isteği değil.
    expect(sohbetNiyeti('ne yazık ki')).toBeNull()
  })

  it('yardım cevabı örnek cümle gösterir, deneme kipinde deneme örneği', () => {
    expect(cevap('ne yazayım')).toMatch(/“.*\d.*”/)
    expect(cevap('ne söylemem lazım buraya', 'deneme')).toMatch(/doğru .*yanlış/)
  })

  it('çözmedim ailesi bağlama göre cevap verir', () => {
    havuzdan(cevap('bugün test çözmedim konu çalıştım'), 'konuCalistim')
    expect(aileSoyleyisleri('konuCalistim').every((c) => /konu/i.test(c))).toBe(true)
    havuzdan(cevap('denemeye girmedim', 'deneme'), 'denemeYok')
    expect(cevap('kimyaya bakmadım')).toMatch(/Kimya/)
  })

  it('kötü geçen deneme Pomodoro değil deneme teselli cevabı alır', () => {
    expect(cevap('moralim çok bozuk denemem kötü geçti', 'deneme')).toMatch(/deneme/i)
  })

  it('gelecek zamanlı deneme sözü yönlendirme değil, plan cevabı alır', () => {
    const r = cevap('teşekkürler rabi yarın denemeye gireceğim')
    expect(aileSoyleyisleri('tesekkur').some((c) => r.startsWith(`${c} `))).toBe(true)
    expect(aileSoyleyisleri('denemePlaniSoruKipinde').some((c) => r.endsWith(` ${c}`))).toBe(true)
    expect(r).not.toMatch(/buradan giremezsin/)
  })

  it('veri varken çalışmadım/moral cümlesi özetin başına eklenmez', () => {
    const r = cevap('matematik çözmedim sadece fizik 30')
    expect(r).toMatch(/^Fizik 30 soru/)
  })
})

describe('eksik bilgi: yönlendirici soru', () => {
  it('yalnız ders adı → sayısını sorar', () => {
    havuzdan(cevap('matematik'), 'dersSoruSayisi', { dersDen: "Matematik'ten" })
    havuzdan(cevap('kimya', 'deneme'), 'dersDogruYanlis', { dersDe: "Kimya'da" })
  })

  it('yalnız sayı → dersini sorar', () => {
    havuzdan(cevap('40'), 'derssizSayi', { sayi: 40 })
  })

  it('dersi olmayan sonuç → dersini sorar', () => {
    havuzdan(cevap('5 yanlış'), 'soruDerssizSonuc')
    havuzdan(cevap('hepsi doğru'), 'soruDerssizSonuc')
    havuzdan(cevap('30 doğru 5 yanlış', 'deneme'), 'denemeDerssizSonuc')
  })

  it('denemede ders + tek sayı → doğru mu diye sorar', () => {
    havuzdan(cevap('türkçe 25', 'deneme'), 'dersTekSayiDogruMu', { ders: 'Türkçe', sayi: 25, ornekYanlis: 3 })
  })

  it('süre ve test adedi → soru sayısını sorar', () => {
    havuzdan(cevap('bugün 3 saat çalıştım'), 'sureYerineSoru')
    havuzdan(cevap('2 test çözdüm'), 'testYerineSoru')
  })

  it('ekli ders adları: Din Kültürü’nden, Fizik’ten', () => {
    havuzdan(cevap('din kültürü'), 'dersSoruSayisi', { dersDen: "Din Kültürü'nden" })
    havuzdan(cevap('fiziği'), 'dersSoruSayisi', { dersDen: "Fizik'ten" })
  })
})

describe('çok mesajlı takip', () => {
  it('ders → sayı: "matematik" sonra "40"', () => {
    const { birikim, cevaplar } = sohbet(['matematik', '40'])
    expect(birikim.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }])
    expect(cevaplar[1]).toMatch(/^Matematik 40 soru/)
  })

  it('sayı → ders: "40" sonra "matematik"', () => {
    const { birikim } = sohbet(['40', 'matematik'])
    expect(birikim.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }])
  })

  it('kayıt → yalnız sonuç: "matematik 40" sonra "5 yanlış" (kalan doğru)', () => {
    const { birikim, cevaplar } = sohbet(['matematik 40', '5 yanlış'])
    expect(birikim.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 }])
    expect(cevaplar[1]).toMatch(/35 doğru 5 yanlış/)
  })

  it('kayıt → hepsi doğru', () => {
    const { birikim } = sohbet(['kimya 25 soru', 'hepsi doğru'])
    expect(birikim.sorular).toEqual([{ ders: 'Kimya', toplam: 25, dogru: 25, yanlis: 0 }])
  })

  it('sonucu zaten olan derse ikinci sonuç bağlanmaz (düzeltme mi yeni mi belirsiz)', () => {
    const { birikim } = sohbet(['matematik 40 soru 5 yanlış', '3 yanlış'])
    expect(birikim.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 }])
  })

  it('iki ders söylendiyse dersi belirsiz sonuç bağlanmaz', () => {
    const { birikim } = sohbet(['matematik 40 fizik 20', '5 yanlış'])
    expect(birikim.sorular).toEqual([
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 20, dogru: 0, yanlis: 0 },
    ])
  })

  it('"fiziği 25 yap" eklemez, değiştirir', () => {
    const { birikim } = sohbet(['fizik 20', 'matematik 30', 'fiziği 25 yap'])
    expect(birikim.sorular).toEqual([
      { ders: 'Fizik', toplam: 25, dogru: 0, yanlis: 0 },
      { ders: 'Matematik', toplam: 30, dogru: 0, yanlis: 0 },
    ])
  })

  it('"yok 30 değil 35" son kaydın toplamını düzeltir', () => {
    const { birikim } = sohbet(['tarih 30', 'yok 30 değil 35'])
    expect(birikim.sorular).toEqual([{ ders: 'Tarih', toplam: 35, dogru: 0, yanlis: 0 }])
  })

  it('"yok 30 değil 35" eşleşen sayı yoksa bağlanmaz', () => {
    const { birikim } = sohbet(['tarih 40', 'yok 30 değil 35'])
    expect(birikim.sorular).toEqual([{ ders: 'Tarih', toplam: 40, dogru: 0, yanlis: 0 }])
  })

  it('"yok matematik değil fizikti" kaydı başka derse taşır', () => {
    const { birikim } = sohbet(['matematik 40 soru 5 yanlış', 'yok matematik değil fizikti'])
    expect(birikim.sorular).toEqual([{ ders: 'Fizik', toplam: 40, dogru: 35, yanlis: 5 }])
  })

  it('selam araya girse de bağlam kopmaz', () => {
    const { birikim } = sohbet(['matematik', 'teşekkürler', '40'])
    expect(birikim.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }])
  })

  it('ilgisiz mesaj bağlamı koparır', () => {
    const { birikim } = sohbet(['matematik', 'bugün hava güzel', '40'])
    expect(birikim.sorular).toEqual([])
  })

  it('deneme: ders → sonuç ("kimya" sonra "8 doğru 2 yanlış")', () => {
    const { birikim } = sohbet(['kimya', '8 doğru 2 yanlış'], 'deneme', 'ayt-say')
    expect(birikim.deneme?.dersler).toEqual([{ dersId: 'kimya', dogru: 8, yanlis: 2 }])
  })

  it('deneme: ders → iki çıplak sayı', () => {
    const { birikim } = sohbet(['türkçe', '32 4'], 'deneme', 'tyt')
    expect(birikim.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 4 }])
  })

  it('deneme: sonuç → ders ("30 doğru 5 yanlış" sonra "türkçe")', () => {
    const { birikim } = sohbet(['30 doğru 5 yanlış', 'türkçe'], 'deneme', 'tyt')
    expect(birikim.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 5 }])
  })

  it('deneme: soru sayısını aşan takip bağlanmaz', () => {
    const { birikim } = sohbet(['kimya', '20 doğru 5 yanlış'], 'deneme', 'tyt')
    expect(birikim.deneme?.dersler ?? []).toEqual([])
  })

  it('deneme: "yok 30 değil 32" son dersin tek eşleşen sayısını düzeltir', () => {
    const { birikim } = sohbet(['türkçe 30 doğru 4 yanlış', 'yok 30 değil 32'], 'deneme', 'tyt')
    expect(birikim.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 4 }])
  })

  it('deneme: dersi söylenmemiş sonuç son kayıtlı derse bağlanmaz (sıradaki ders olabilir)', () => {
    const { birikim } = sohbet(['türkçe 30 doğru 4 yanlış', '25 doğru 5 yanlış'], 'deneme', 'tyt')
    expect(birikim.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 4 }])
  })

  it('kısa kapanış kalıpları bitti niyetidir', () => {
    for (const metin of ['tamam bu kadar', 'hayır başka yok', 'yok o kadar', 'şimdilik bu kadar']) {
      expect(sohbetNiyeti(metin)).toBe('bitti')
      expect(cevap(metin)).not.toMatch(/anlayamadım/i)
    }
  })

  it('veri + sayısız ders durumunda eksik dersi sorar ve sonraki sayıyı ona bağlar', () => {
    const { birikim, cevaplar } = sohbet(['matematik 40 fizik', '25'])
    expect(cevaplar[0]).toMatch(/Fizik'ten .*kaç soru/)
    expect(cevaplar[0]).not.toMatch(/anlayamadım/i)
    expect(birikim.sorular).toEqual([
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 25, dogru: 0, yanlis: 0 },
    ])
  })

  it('bir de X → ders sorar ve sonraki sayıyı bağlar', () => {
    const { birikim, cevaplar } = sohbet(['mat 40', 'bir de kimya', '25'])
    havuzdan(cevaplar[1]!, 'dersSoruSayisi', { dersDen: "Kimya'dan" })
    expect(birikim.sorular).toEqual([
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 25, dogru: 0, yanlis: 0 },
    ])
  })

  it('denemede tür onayı: "tyt’ye girdim" anlayamadım demez', () => {
    havuzdan(cevap("tyt'ye girdim", 'deneme', 'tyt'), 'denemeTuruSecildi', { sablon: 'TYT' })
  })
})

describe('veri taşımayan kısa cevaplar (2. tur)', () => {
  it.each([
    ['bilmiyorum tam saymadım', 'bilmiyorum'],
    ['kaç yanlış hatırlamıyorum', 'bilmiyorum'],
    ['yanlışları sonra söylerim', 'bilmiyorum'],
    ['geç', 'gec'],
    ['onu geç', 'gec'],
    ['hmm', 'bekle'],
    ['bi dakika', 'bekle'],
    ['tamam buldum karneyi', 'bekle'],
    ['slm', 'selam'],
    ['tşk', 'tesekkur'],
    ['eyv', 'tesekkur'],
    ['tmm', 'onay'],
    ['neyse ben kaçtım', 'veda'],
    ['tarih coğrafya yok', 'cozmedim'],
    ['fen yok', 'cozmedim'],
    ['diğerlerini boş bıraktım', 'bitti'],
  ] as const)('%s → %s', (metin, niyet) => {
    expect(sohbetNiyeti(metin)).toBe(niyet)
  })

  it('benzer ama niyet olmayan sözler', () => {
    expect(sohbetNiyeti('geçen hafta 300 soru')).not.toBe('gec')
    expect(sohbetNiyeti('matematik 40')).toBeNull()
    expect(sohbetNiyeti('tarih 3 yok')).not.toBe('cozmedim')
  })

  it('araya giren kısa cevap bağlamı korur, "geç" koparır', () => {
    expect(sohbet(['fizik', 'hatırlamıyorum', '15']).birikim.sorular).toEqual([{ ders: 'Fizik', toplam: 15, dogru: 0, yanlis: 0 }])
    expect(sohbet(['din kültürü 20 soru', 'bilmiyorum', 'ha 3 yanlıştı']).birikim.sorular).toEqual([
      { ders: 'Din Kültürü', toplam: 20, dogru: 17, yanlis: 3 },
    ])
    expect(sohbet(['kimya', 'geç', '20']).birikim.sorular).toEqual([])
  })

  it('denemede yapılmayan dersler adlarıyla anılır', () => {
    havuzdan(cevap('tarih coğrafya yok', 'deneme', 'ayt-ea'), 'denemedeDersYapilmadi', { liste: 'Tarih ve Coğrafya' })
    havuzdan(cevap('tarih coğrafya yok'), 'soruDersYapilmadi', { liste: 'Tarih ve Coğrafya' })
  })

  it('denemede günlük soru isteği Soru Takibi’ne yönlendirilir', () => {
    expect(cevap('bugün çözdüğüm soruları da gireyim', 'deneme')).toMatch(/Soru Takibi'ndeki/)
  })
})

describe('Rabi’nin “N doğru mu?” sorusuna cevap (askıdaki sayı)', () => {
  const dersler = (mesajlar: string[]) => sohbet(mesajlar, 'deneme', 'tyt').birikim.deneme?.dersler ?? []

  it('onay sorulan sayıyı doğru yazar', () => {
    expect(dersler(['türkçe 30', 'evet'])).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 0 }])
    expect(dersler(['türkçe 30', 'aynen doğru'])).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 0 }])
  })

  it('yalnız yanlış söylenirse sorulan sayı doğrudur; baştaki "doğru" onu etiketler', () => {
    expect(dersler(['türkçe otuz iki', 'dört yanlış'])).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 4 }])
    expect(dersler(['türkçe 32', 'doğru 4 yanlış'])).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 4 }])
  })

  it('tam sonuç sorulan sayının yerine geçer; tek "yanlış" belirsizdir', () => {
    expect(dersler(['türkçe 30', '28 doğru 4 yanlış'])).toEqual([{ dersId: 'turkce', dogru: 28, yanlis: 4 }])
    expect(dersler(['türkçe 32', 'yanlış'])).toEqual([])
  })

  it('sorulan derse "hepsi doğru" şablondaki soru sayısıdır', () => {
    expect(dersler(['fizik', 'hepsi doğru'])).toEqual([{ dersId: 'fizik', dogru: 7, yanlis: 0 }])
  })
})

describe('işaretli tek sayı son kaydı düzeltir', () => {
  it.each([
    [['matematik 40 soru', '45 olacak'], { ders: 'Matematik', toplam: 45, dogru: 0, yanlis: 0 }],
    [['türkçe 40 soru', 'pardon 45'], { ders: 'Türkçe', toplam: 45, dogru: 0, yanlis: 0 }],
    [['geometri 40 tane', "yanlış söyledim 45'ti"], { ders: 'Matematik', toplam: 45, dogru: 0, yanlis: 0 }],
    [['kimya otuz soru', 'yok otuz beş'], { ders: 'Kimya', toplam: 35, dogru: 0, yanlis: 0 }],
    [['fizik 30 soru 5 yanlış', 'yanlış 6 olacak'], { ders: 'Fizik', toplam: 30, dogru: 24, yanlis: 6 }],
    [['biyoloji 35 soru 25 doğru', '28 doğruydu aslında'], { ders: 'Biyoloji', toplam: 35, dogru: 28, yanlis: 0 }],
    [['tarih 20 soru', 'yanlış sayısı 4 olacak'], { ders: 'Tarih', toplam: 20, dogru: 16, yanlis: 4 }],
  ] as const)('%j', (mesajlar, beklenen) => {
    expect(sohbet([...mesajlar]).birikim.sorular).toEqual([beklenen])
  })

  it('denemede doğru ya da yanlış düzelir', () => {
    expect(sohbet(['türkçe 30 doğru 4 yanlış', 'doğru 33 olacak'], 'deneme').birikim.deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 33, yanlis: 4 },
    ])
    expect(sohbet(['matematik 22 doğru 4 yanlış', 'pardon 5 yanlış'], 'deneme').birikim.deneme?.dersler).toEqual([
      { dersId: 'matematik', dogru: 22, yanlis: 5 },
    ])
    expect(sohbet(['türkçe 34 5', "yanlışlar 6'ydı"], 'deneme').birikim.deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 34, yanlis: 6 },
    ])
  })

  it('emin olunamayan düzeltme yazılmaz, sorulur', () => {
    // Son söylenen alan yanlış; 35 yanlış 30 soruya sığmaz.
    const sigmayan = sohbet(['fizik 30 soru 5 yanlış', '35 olacak'])
    expect(sigmayan.birikim.sorular).toEqual([{ ders: 'Fizik', toplam: 30, dogru: 25, yanlis: 5 }])
    // Örnek ders mesajdan mesaja değişir (hep "matematik" tek düzeydi); örnekteki ders alınıp aileye bakılır.
    const ornekDers = sigmayan.cevaplar[1]!.match(/“(\S+) 35”/)?.[1] ?? ''
    havuzdan(sigmayan.cevaplar[1]!, 'duzeltmeHangiDersSoru', { sayi: 35, ornekDers })
    // Son söylenen boş: hangi alanın düzeltildiği bilinmez.
    const bosSonra = sohbet(['matematik 30 doğru 5 yanlış 2 boş', 'pardon 6'], 'deneme')
    expect(bosSonra.birikim.deneme?.dersler).toEqual([{ dersId: 'matematik', dogru: 30, yanlis: 5 }])
    // İşaretsiz tek sayı yeni bilgi olabilir, düzeltme sayılmaz.
    expect(sohbet(['türkçe 40 soru', '45']).birikim.sorular).toEqual([{ ders: 'Türkçe', toplam: 40, dogru: 0, yanlis: 0 }])
  })
})

describe('ders düzeltme kalıpları', () => {
  it.each([
    [['fizik 25 soru 5 yanlış', 'o fizik değil kimyaydı'], { ders: 'Kimya', toplam: 25, dogru: 20, yanlis: 5 }],
    [['fizik 25 soru 5 yanlış', 'kimyaydı fizik değil'], { ders: 'Kimya', toplam: 25, dogru: 20, yanlis: 5 }],
    [['matematik 30 soru', 'matematiği türkçe yap'], { ders: 'Türkçe', toplam: 30, dogru: 0, yanlis: 0 }],
    [['kimya 20 soru 2 yanlış', 'kimya yazmışsın biyoloji olacak'], { ders: 'Biyoloji', toplam: 20, dogru: 18, yanlis: 2 }],
    [['tarih 15', 'tarih yerine coğrafya'], { ders: 'Coğrafya', toplam: 15, dogru: 0, yanlis: 0 }],
  ] as const)('%j', (mesajlar, beklenen) => {
    expect(sohbet([...mesajlar]).birikim.sorular).toEqual([beklenen])
  })

  it('denemede de kayıt yeni derse taşınır', () => {
    expect(sohbet(['matematik 30 5', 'matematiği türkçe yap'], 'deneme').birikim.deneme?.dersler).toEqual([
      { dersId: 'turkce', dogru: 30, yanlis: 5 },
    ])
  })
})

describe('yarım cümle: dikte bölünmesi ve grup adı', () => {
  it('etiketsiz kalan sayı sonraki mesajdaki etiketle birleşir', () => {
    expect(sohbet(['matematik kırk soru beşi', 'yanlış']).birikim.sorular).toEqual([
      { ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 },
    ])
    expect(sohbet(['matematik yirmi beş doğru altı', 'yanlış'], 'deneme').birikim.deneme?.dersler).toEqual([
      { dersId: 'matematik', dogru: 25, yanlis: 6 },
    ])
  })

  it('denemede yalın grup adı sonraki sonuca bağlanır', () => {
    havuzdan(cevap('sosyal', 'deneme'), 'dersDogruYanlis', { dersDe: "Sosyal'de" })
    expect(sohbet(['Fen.', '11 doğru 6 yanlış.'], 'deneme').birikim.deneme?.toplu).toEqual([{ grup: 'fen', dogru: 11, yanlis: 6 }])
  })

  it('birleşik cümle tam anlaşılmazsa bağlanmaz', () => {
    expect(sohbet(['fen 20', '5 yanlış']).birikim.sorular).toEqual([])
  })
})

describe('veri taşımayan kısa cevaplar (10. tur)', () => {
  it.each([
    ['rabi beni duyuyor musun', 'orada'],
    ['beni dinliyor musun', 'orada'],
    ['orda mısın', 'orada'],
    ['moralim yerlerde ya hiç çalışasım gelmiyor', 'moral'],
    ['aynen öyle tamam', 'onay'],
    ['anlaştık tamam', 'onay'],
    ['başka bir şey yok bugünlük bu kadar', 'bitti'],
    ['başka ders yok bu kadar yeter', 'bitti'],
    ['boşver onu geçelim', 'gec'],
    ['onu boşver geçelim', 'gec'],
    ['kaydettin mi rabi', 'kayit'],
    ['yazdın mı hepsini', 'kayit'],
    ['sonuçları yazdın mı hepsini', 'kayit'],
    ['ekledin mi', 'kayit'],
    ['kaç net yaptım sence', 'net'],
    ['netim kaç', 'net'],
  ] as const)('%s → %s', (metin, niyet) => {
    expect(sohbetNiyeti(metin)).toBe(niyet)
  })

  it('kayıt ve net sorusu "anlayamadım" almaz; veri varsa özetin önüne geçmez', () => {
    expect(cevap('kaydettin mi rabi')).toMatch(/Kaydet/)
    expect(cevap('kaydettin mi rabi', 'deneme')).toMatch(/Denemeye geç/)
    expect(cevap('kaç net yaptım sence', 'deneme')).toMatch(/doğru/)
    expect(cevap('kaç net yaptım sence', 'soru')).not.toMatch(/anlayamadım/i)
    expect(cevap('matematikten 38 soru çözdüm 4 yanlış kaydettin mi')).toMatch(/^Matematik/)
  })

  it('kayıt dışı sayı taşıyan mesaj "anlayamadım" almaz', () => {
    // Söyleyiş havuzdan gelir (kayitDisiSayi ailesi); sabit cümleye değil anlama bakılır.
    for (const metin of ['dün 50 soru çözmüştüm hedefim 80 soruydu', 'son 10 soruya yetişemedim']) {
      expect(cevap(metin)).not.toMatch(/anlayamadım/i)
      expect(cevap(metin)).toMatch(/kaç soru|soru sayı|soruları|kaç tane/)
    }
  })
})
