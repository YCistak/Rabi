/**
 * Telefon dikte bozulmaları (4. tur gerçek dikte hataları). Kurallar:
 * docs/kurallar/sesli-konusma-kaliplari.md → "DİKTE BOZULMALARI".
 * Önce sessiz yanlış kayıt riskleri (bölünmüş sayı, düşmüş sayı), sonra bozuk
 * sayı/ders adları ve yarım kalan söyleyişler.
 */
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliKip } from './sesli-giris'
import { sesliOnisle } from './sesli-onisleme'

const sablonlar = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)
const coz = (metin: string, kip: SesliKip, sablon = 'tyt') => sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: sablon, kip })

describe('yazı + rakam karışık sayı', () => {
  const ONLUKLAR = [
    ['on', 10], ['yirmi', 20], ['otuz', 30], ['kırk', 40], ['elli', 50],
    ['altmış', 60], ['yetmiş', 70], ['seksen', 80], ['doksan', 90],
  ] as const
  // Üreteç: her onluk × her tek basamak; iki kipte aynı sayı okunur.
  it.each(ONLUKLAR.flatMap(([soz, deger]) => [1, 2, 5, 9].map((birler) => [soz, deger, birler] as const)))(
    '%s %i → onluk + birler',
    (soz, deger, birler) => {
      expect(sesliOnisle(`fizik ${soz} ${birler} soru`, 'soru')).toBe(`fizik ${deger + birler} soru`)
    },
  )

  it('soru ve deneme kipinde tek sayı olarak kaydedilir', () => {
    expect(coz('Matematik otuz 2 doğru 4 yanlış', 'soru').sorular).toEqual([{ ders: 'Matematik', toplam: 36, dogru: 32, yanlis: 4 }])
    expect(coz('on 2 soru çözdüm tarihten hepsi doğru', 'soru').sorular).toEqual([{ ders: 'Tarih', toplam: 12, dogru: 12, yanlis: 0 }])
    expect(coz('Fizik on 2 doğru 1 yanlış', 'deneme', 'ayt-say').deneme?.dersler).toEqual([{ dersId: 'fizik', dogru: 12, yanlis: 1 }])
  })

  it('"ön", yüzlüklü sayı ve iki rakam birleşmez', () => {
    expect(sesliOnisle('ön 2 soru', 'soru')).toBe('ön 2 soru')
    expect(sesliOnisle('yüz otuz 2 soru', 'soru')).toBe('yüz otuz 2 soru')
    expect(sesliOnisle('matematik 30 2 doğru', 'soru')).toBe('matematik 30 2 doğru')
  })
})

describe('belirsiz sayı dizisi kaydedilmez, sorulur', () => {
  it.each([
    ['Matematik 20 5 doğru 3 yanlış', 'soru'],
    ['Matematik 30 soru 20 5 doğru', 'soru'],
    ['Matematik 20 5 doğru 7 yanlış', 'deneme'],
    ['Türkçe 30 ve 2 doğru 5 yanlış', 'deneme'],
    ['Türkçe 30. 2 doğru 5 yanlış', 'deneme'],
  ] as const)('%s (%s)', (metin, kip) => {
    const c = coz(metin, kip)
    expect(c.sorular).toEqual([])
    expect(c.deneme?.dersler ?? []).toEqual([])
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('yanlış/boşta toplam + sonuç okuması korunur', () => {
    expect(coz('fizik 20 2 yanlış', 'soru').sorular).toEqual([{ ders: 'Fizik', toplam: 20, dogru: 18, yanlis: 2 }])
  })

  it('doğru sayısı düşmüş etiket ("Türkçe doğru 4 yanlış") 4/0 ya da 0/4 yazılmaz', () => {
    expect(sesliOnisle('Türkçe doğru 4 yanlış', 'deneme')).toBe('Türkçe doğru 4 yanlış')
    for (const kip of ['soru', 'deneme'] as const) {
      const c = coz('Türkçe doğru 4 yanlış', kip)
      expect(c.sorular).toEqual([])
      expect(c.deneme?.dersler ?? []).toEqual([])
      expect(c.anlasilmayan).toEqual(['Türkçe doğru 4 yanlış'])
    }
    // Etiket önde ama sayısı yerinde: değişmez.
    expect(coz('türkçe doğru 30 yanlış 5', 'deneme').deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 5 }])
    expect(coz('türkçe doğru 30 yanlış yok', 'deneme').deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 30, yanlis: 0 }])
  })

  it('sayısı okunamayan sonuç sessizce düşmez', () => {
    const c = coz('matematik 20 soru xyz yanlış', 'soru')
    expect(c.sorular).toEqual([])
    expect(c.anlasilmayan).toEqual(['matematik 20 soru xyz yanlış'])
    expect(coz('matematik 20 soru yaptım yanlış yok', 'soru').sorular).toEqual([{ ders: 'Matematik', toplam: 20, dogru: 20, yanlis: 0 }])
  })
})

describe('bozuk duyulan sayı ve etiketler', () => {
  it.each([
    ['fizik 20 soru dürt yanlış', 'fizik 20 soru dört yanlış'],
    ['Matematik 30 soru meş yanlış', 'Matematik 30 soru beş yanlış'],
    ['Tarihten 20 soru çözdüm onu doğru onu yanlış', "Tarihten 20 soru çözdüm 10'u doğru 10'u yanlış"],
    ['Matematik on soru çözdüm onu da doğru', "Matematik on soru çözdüm 10'u da doğru"],
    ['Matematik 40 soru 38 doğru bi yanlış bi boş', 'Matematik 40 soru 38 doğru 1 yanlış 1 boş'],
    ['fizikten 20 soru çözdüm 16 doğum 4 yanlış', 'fizikten 20 soru çözdüm 16 doğru 4 yanlış'],
    ['Kimya 20 soru 15 dolu 5 yanlış', 'Kimya 20 soru 15 doğru 5 yanlış'],
    ['Türkçe 40 soru otuz yedi doğru. Üç. Yanlış.', 'Türkçe 40 soru otuz yedi doğru. Üç Yanlış.'],
  ])('%s', (girdi, beklenen) => {
    expect(sesliOnisle(girdi, 'soru')).toBe(beklenen)
  })

  it('"onu" zamir, "bi" belirteç, "doğum" gerçek sözcük olabilir: bağlam yoksa dokunulmaz', () => {
    expect(sesliOnisle('onu doğru yaptım', 'soru')).toBe('onu doğru yaptım')
    expect(sesliOnisle('bi doğru dürüst çalışamadım matematik 20', 'soru')).toBe('bi doğru dürüst çalışamadım matematik 20')
    expect(sesliOnisle('akşam bi 20 daha', 'soru')).toBe('akşam bi 20 daha')
    expect(sesliOnisle('doğum günüm 5 yanlış', 'soru')).toBe('doğum günüm 5 yanlış')
    expect(sesliOnisle('3 doğum 2 gün', 'soru')).toBe('3 doğum 2 gün')
  })

  it('"neet" sayıdan sonra nettir', () => {
    expect(coz('Toplam 75 neet', 'deneme').deneme?.toplamNet).toBe(75)
  })
})

describe('bozuk ders adları', () => {
  it.each([
    ['Vizikten 15 soru çözdüm 3 yanlış', 'Fizik', 15, 12, 3],
    ['bugün bi oloji çalıştım 30 soru hepsi doğru', 'Biyoloji', 30, 30, 0],
    ['Coğrafi 15 soru çözdüm hepsi doğru', 'Coğrafya', 15, 15, 0],
    ['ede biyattan 20 soru çözdüm 18 doğru', 'Türkçe', 20, 18, 0],
  ] as const)('%s', (metin, ders, toplam, dogru, yanlis) => {
    expect(coz(metin, 'soru').sorular).toEqual([{ ders, toplam, dogru, yanlis }])
  })

  it('"coğrafi" yalnız ardından sayı gelirse derstir', () => {
    expect(sesliOnisle('coğrafi keşifler 20 soru', 'soru')).toBe('coğrafi keşifler 20 soru')
    expect(coz('Coğrafi 5 doğru felsefe 4 doğru 1 yanlış', 'deneme').deneme?.dersler).toEqual([
      { dersId: 'cografya', dogru: 5, yanlis: 0 },
      { dersId: 'felsefe', dogru: 4, yanlis: 1 },
    ])
  })

  it('YDT bölümü olarak gramer toplanır', () => {
    expect(coz('Gramer 15 doğru 2 yanlış kelime 18 doğru 2 yanlış paragraf 30 doğru 5 yanlış', 'deneme', 'ydt').deneme?.dersler).toEqual([
      { dersId: 'ydt', dogru: 63, yanlis: 9 },
    ])
  })
})

describe('yarım kalan söyleyiş ve kekeleme', () => {
  it.each([
    ['fizik 20 fizik 20 soru 4 yanlış', 'soru', 'fizik 20 soru 4 yanlış'],
    ['Matematik 20. Tamam. Matematik 24 doğru 8 yanlış.', 'deneme', 'Matematik 24 doğru 8 yanlış.'],
    ['Türkçe Türkçe 32 Türkçe 32 doğru Türkçe 32 doğru 4 yanlış', 'deneme', 'Türkçe 32 doğru 4 yanlış'],
    ['Matematik 30 soru çözdüm 20. 24 doğru 6 yanlış', 'soru', 'Matematik 30 soru çözdüm 24 doğru 6 yanlış'],
  ] as const)('%s', (girdi, kip, beklenen) => {
    expect(sesliOnisle(girdi, kip)).toBe(beklenen)
  })

  it('araya söz giren ya da "daha" ile süren ikinci söyleyiş ayrı çalışmadır', () => {
    expect(sesliOnisle('fizik 20 sonra fizik 20 soru daha', 'soru')).toBe('fizik 20 sonra fizik 20 soru daha')
    expect(sesliOnisle('fizik 20 fizik 20 daha', 'soru')).toBe('fizik 20 fizik 20 daha')
    expect(sesliOnisle('matematik 20 fizik 20 matematik 20 soru 3 yanlış', 'soru')).toBe('matematik 20 fizik 20 matematik 20 soru 3 yanlış')
  })

  it('önce sayı sonra dersle aynı soru adedi yeniden söylenir', () => {
    expect(coz('kırk soru çözdüm Türkçe’den kırk soru 2 yanlış', 'soru').sorular).toEqual([{ ders: 'Türkçe', toplam: 40, dogru: 38, yanlis: 2 }])
    // Sayılar tutmuyorsa hangisinin doğru olduğu sorulur.
    expect(coz('40 soru çözdüm matematikten 30 soru', 'soru').anlasilmayan.length).toBeGreaterThan(0)
  })
})
