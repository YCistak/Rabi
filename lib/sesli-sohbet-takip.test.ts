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
import type { Sablon } from './types'

const sablonlar: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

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
      expect(cevap(metin, 'deneme'), metin).toMatch(/kayda geçirmiyorum.*kaç doğru, kaç yanlış/)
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
    expect(cevap('bugün test çözmedim konu çalıştım')).toMatch(/Konu/)
    expect(cevap('denemeye girmedim', 'deneme')).toMatch(/Denemeye girince|Girdiğin gün/)
    expect(cevap('kimyaya bakmadım')).toMatch(/Kimya/)
  })

  it('kötü geçen deneme Pomodoro değil deneme teselli cevabı alır', () => {
    expect(cevap('moralim çok bozuk denemem kötü geçti', 'deneme')).toMatch(/deneme/i)
  })

  it('gelecek zamanlı deneme sözü yönlendirme değil, plan cevabı alır', () => {
    const r = cevap('teşekkürler rabi yarın denemeye gireceğim')
    expect(r).toMatch(/^Rica ederim/)
    expect(r).toMatch(/Kolay gelsin/)
    expect(r).not.toMatch(/buradan giremezsin/)
  })

  it('veri varken çalışmadım/moral cümlesi özetin başına eklenmez', () => {
    const r = cevap('matematik çözmedim sadece fizik 30')
    expect(r).toMatch(/^Fizik 30 soru/)
  })
})

describe('eksik bilgi: yönlendirici soru', () => {
  it('yalnız ders adı → sayısını sorar', () => {
    expect(cevap('matematik')).toBe("Matematik'ten kaç soru çözdün?")
    expect(cevap('kimya', 'deneme')).toBe("Kimya'da kaç doğru, kaç yanlış yaptın?")
  })

  it('yalnız sayı → dersini sorar', () => {
    expect(cevap('40')).toBe('40 soru hangi dersten?')
  })

  it('dersi olmayan sonuç → dersini sorar', () => {
    expect(cevap('5 yanlış')).toMatch(/^Hangi derste\?/)
    expect(cevap('hepsi doğru')).toMatch(/^Hangi derste\?/)
    expect(cevap('30 doğru 5 yanlış', 'deneme')).toMatch(/^Hangi dersin sonucu/)
  })

  it('denemede ders + tek sayı → doğru mu diye sorar', () => {
    expect(cevap('türkçe 25', 'deneme')).toMatch(/^Türkçe 25 doğru mu\?/)
  })

  it('süre ve test adedi → soru sayısını sorar', () => {
    expect(cevap('bugün 3 saat çalıştım')).toMatch(/soru sayısını/)
    expect(cevap('2 test çözdüm')).toMatch(/soru sayısını/)
  })

  it('ekli ders adları: Din Kültürü’nden, Fizik’ten', () => {
    expect(cevap('din kültürü')).toBe("Din Kültürü'nden kaç soru çözdün?")
    expect(cevap('fiziği')).toBe("Fizik'ten kaç soru çözdün?")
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
    expect(cevaplar[0]).toMatch(/Fizik'ten kaç soru/)
    expect(cevaplar[0]).not.toMatch(/anlayamadım/i)
    expect(birikim.sorular).toEqual([
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Fizik', toplam: 25, dogru: 0, yanlis: 0 },
    ])
  })

  it('bir de X → ders sorar ve sonraki sayıyı bağlar', () => {
    const { birikim, cevaplar } = sohbet(['mat 40', 'bir de kimya', '25'])
    expect(cevaplar[1]).toBe("Kimya'dan kaç soru çözdün?")
    expect(birikim.sorular).toEqual([
      { ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 },
      { ders: 'Kimya', toplam: 25, dogru: 0, yanlis: 0 },
    ])
  })

  it('denemede tür onayı: "tyt’ye girdim" anlayamadım demez', () => {
    expect(cevap("tyt'ye girdim", 'deneme', 'tyt')).toBe('TYT, tamam. Ders ders doğru ve yanlışlarını anlat.')
  })
})
