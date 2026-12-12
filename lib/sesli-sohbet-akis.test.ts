/**
 * Doğal akış (kullanıcı istedi, 2026-12-12): Rabi tek düze bir bot gibi konuşmasın.
 * Gemini'nin 15 senaryoluk denetiminde (`.ajan-gorev/sohbet-senaryo-rapor.md`)
 * doğrulanan bulgular burada sınanır: art arda aynı açılış/cümle, bir cevapta iki
 * soru, veda + veri, teşekkürün kapanışı yutması, boş özette ‘Kaydet’, biten
 * denemede kalan ders sorusu, düzeltmede "özete ekledim" ve bağlamı unutan
 * "hangi dersi düzelteyim?".
 */
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliKip } from './sesli-giris'
import { acilisSozcugu, aileSoyleyisleri, havuzdanKuruluMu, type AileParcasi, type CevapAilesi } from './sesli-cevap-havuzu'
import { BOS_SOHBET, denemeTuruSecildi, rabiCevabi, sohbetAdimi, sohbetNiyeti, type SohbetDurumu } from './sesli-sohbet'
import type { Sablon } from './types'

const sablonlar: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

/** Bileşendeki akışla mesajları sırayla işler; her adımın balonlarını ve son durumu döner. */
function sohbet(mesajlar: readonly string[], kip: SesliKip = 'soru', sablonId = 'tyt', baslangic: SohbetDurumu = BOS_SOHBET) {
  let durum = baslangic
  const cevaplar: string[][] = []
  mesajlar.forEach((metin, mesajSirasi) => {
    const adim = sohbetAdimi(durum, metin, { sablonlar, varsayilanSablonId: sablonId, kip, mesajSirasi })
    cevaplar.push(adim.cevap)
    durum = adim.durum
  })
  return { cevaplar, durum }
}

const soruSayisi = (metin: string) => (metin.match(/\?/g) ?? []).length
const ailedenMi = (metin: string, aile: CevapAilesi, degerler = {}) => aileSoyleyisleri(aile, degerler).includes(metin)
const kurulu = (metin: string, ...parcalar: AileParcasi[]) => expect(havuzdanKuruluMu(metin, parcalar), metin).toBe(true)

/** Raporun senaryolarından alınmış gerçekçi sohbetler (soru ve deneme kipi). */
const SOHBETLER: { kip: SesliKip; sablon?: string; mesajlar: string[] }[] = [
  { kip: 'soru', mesajlar: ['selam', 'matematik 40 soru', 'türkçe 30 soru 4 yanlış', 'fizik 20 soru', 'kimya 25 soru', 'kaydettin mi hepsini', 'tamam bu kadar'] },
  { kip: 'soru', mesajlar: ['matematik', '40', '5 yanlış', 'pardon 6 olacak', 'o matematik değil fizikti', 'hayır başka yok'] },
  { kip: 'soru', mesajlar: ['slm', 'bugün çok yoruldum', 'bugün test çözmedim konu çalıştım', 'fizik çözmedim', 'yok', 'görüşürüz'] },
  { kip: 'soru', mesajlar: ['orda mısın', 'bi dakika', 'tmm mat 40 tr 30', '🙏', 'yok teşekkürler'] },
  { kip: 'soru', mesajlar: ['tarih coğrafya yok', 'kimya', 'bilmiyorum tam saymadım', 'geç', 'tamam', 'hmm', 'tamam'] },
  { kip: 'deneme', mesajlar: ["tyt'ye girdim", 'türkçe 32 5', 'matematik 28 doğru 6 yanlış', 'pardon 7 yanlış', 'sosyal 15 doğru 3 yanlış', 'fen 12 doğru 4 yanlış', 'tamam bu kadar'] },
  { kip: 'deneme', mesajlar: ['türkçe 30', 'dört yanlış', 'matematik 25 doğru 6 yanlış, fizik 8 doğru 1 yanlış', 'kimya 6 doğru 1 yanlış, fen 14 net', 'tamam', 'peki'] },
  { kip: 'deneme', sablon: 'ayt-ea', mesajlar: ['moralim çok bozuk denemem kötü geçti', 'tarih coğrafya yok', 'edebiyat', 'boşver onu geçelim', 'matematik 15 doğru 12 yanlış', 'neyse ben kaçtım'] },
]

describe('akış — art arda tekrar yok', () => {
  it.each(SOHBETLER.map((s) => [s.mesajlar.join(' | '), s] as const))('%s', (_ad, s) => {
    const { cevaplar } = sohbet(s.mesajlar, s.kip, s.sablon)
    for (let i = 1; i < cevaplar.length; i++) {
      const onceki = cevaplar[i - 1]!
      const simdiki = cevaplar[i]!
      // Aynı balon bir sonraki cevapta yinelenmez.
      for (const balon of simdiki) expect(onceki, `${i}: ${balon}`).not.toContain(balon)
      // "Tamam/Peki/Oldu…" ve "Başka…" açılışı bir sonraki cevapta tekrar gelmez.
      const oncekiAcilislar = new Set(onceki.map(acilisSozcugu))
      for (const balon of simdiki) {
        const acilis = acilisSozcugu(balon)
        if (acilis === 'tamam' || acilis === 'başka') expect(oncekiAcilislar.has(acilis), `${i}: ${onceki.join(' / ')} → ${balon}`).toBe(false)
      }
    }
  })

  it('tür çipinin cümlesi "tyt\'ye girdim" cevabında birebir tekrarlanmaz', () => {
    for (let gun = 1; gun <= 31; gun++) {
      const cip = denemeTuruSecildi('TYT', gun)
      const { cevaplar } = sohbet(["tyt'ye girdim"], 'deneme', 'tyt', { ...BOS_SOHBET, oncekiCevap: [cip] })
      expect(cevaplar[0]![0], `${gun}`).not.toBe(cip)
      expect(cevaplar[0]![0]).toMatch(/TYT/)
    }
  })

  it('onaydan sonra gelen onay cevabı yine "Tamam/Peki" ile açılmaz', () => {
    for (let sira = 0; sira < 20; sira++) {
      const cevap = rabiCevabi(sesliMetniCoz('tamam', { sablonlar, varsayilanSablonId: 'tyt', kip: 'soru' }), {
        sablonlar,
        mesajSirasi: sira,
        metin: 'tamam',
        kip: 'soru',
        oncekiCevap: ['Tamam! Hangi dersten kaç soru çözdün?'],
      })
      expect(acilisSozcugu(cevap[0]!), cevap[0]).not.toBe('tamam')
    }
  })

  it('art arda veri mesajlarında "Başka …?" her tura eklenmez (2-1-2-1 balon)', () => {
    const { cevaplar } = sohbet(['matematik 40 soru', 'türkçe 30 soru', 'fizik 20 soru', 'kimya 25 soru'])
    expect(cevaplar.map((c) => c.length)).toEqual([2, 1, 2, 1])
    expect(ailedenMi(cevaplar[0]![1]!, 'kapanis')).toBe(true)
  })
})

describe('akış — bir cevapta tek soru', () => {
  it.each([
    ['kimya 6 doğru 1 yanlış, fen 14 net', 'deneme', 'grupNetYerineDogruYanlis'],
    ['matematik 25 doğru 6 yanlış, fizik 8 doğru 1 yanlış', 'deneme', 'fazlaSoru'],
    ['türkçe 30 fizik', 'soru', 'dersSoruSayisi'],
  ] as const)('"%s": soru ikinci balonda, kapanış sorusu yok', (metin, kip, aile) => {
    for (let sira = 0; sira < 12; sira++) {
      const adim = sohbetAdimi(BOS_SOHBET, metin, { sablonlar, varsayilanSablonId: 'tyt', kip, mesajSirasi: sira })
      expect(adim.cevap, adim.cevap.join(' / ')).toHaveLength(2)
      expect(soruSayisi(adim.cevap[0]!), adim.cevap[0]).toBe(0)
      expect(soruSayisi(adim.cevap.join(' ')), adim.cevap.join(' / ')).toBeLessThanOrEqual(1)
      expect(ailedenMi(adim.cevap[1]!, kip === 'deneme' ? 'denemeKapanis' : 'kapanis')).toBe(false)
      if (aile === 'grupNetYerineDogruYanlis') expect(ailedenMi(adim.cevap[1]!, aile, { grup: 'Fen' })).toBe(true)
    }
  })

  it('fazla soru ve anlaşılmayan parça birlikteyse yine tek soru kalır', () => {
    for (let sira = 0; sira < 12; sira++) {
      const cevap = rabiCevabi(
        {
          sorular: [],
          deneme: { sablonId: 'tyt', dersler: [{ dersId: 'turkce', dogru: 30, yanlis: 4 }], toplu: [], toplamNet: null },
          anlasilmayan: ['otuz beş müzik'],
          fazlaSoru: [{ ad: 'Fizik', soruSayisi: 7 }],
        } as Parameters<typeof rabiCevabi>[0],
        { sablonlar, mesajSirasi: sira, kip: 'deneme', metin: 'türkçe 30 4 fizik 8 1 otuz beş müzik' },
      )
      expect(soruSayisi(cevap.join(' ')), cevap.join(' / ')).toBeLessThanOrEqual(1)
      expect(cevap[1]).toMatch(/Fizik en fazla 7 soru/)
      expect(cevap[1]).toMatch(/otuz beş müzik/)
    }
  })

  it('veri yanındaki selam "dinliyorum / hazırım" demez, soru sormaz', () => {
    for (let sira = 0; sira < 20; sira++) {
      for (const metin of ['Merhaba, matematikten 35 soru çözdüm', 'selam fizik 20 soru', 'orda mısın kimya 10 soru']) {
        const ilk = sohbetAdimi(BOS_SOHBET, metin, { sablonlar, varsayilanSablonId: 'tyt', kip: 'soru', mesajSirasi: sira }).cevap[0]!
        expect(ilk, ilk).not.toMatch(/dinliyorum|kulağım sende|hazır|başla|bakalım|\?/i)
      }
    }
  })
})

describe('akış — veda, teşekkür ve kapanış', () => {
  it.each([
    ['yok teşekkürler', 'bitti'],
    ['sağ ol tamam bu kadar', 'bitti'],
    ['teşekkürler başka yok', 'bitti'],
    ['teşekkürler görüşürüz', 'veda'],
    ['sağ ol iyi geceler', 'veda'],
    ['teşekkürler', 'tesekkur'],
    ['teşekkür ederim', 'tesekkur'],
    ['çok sağ ol', 'tesekkur'],
    ['teşekkürler rabi yarın denemeye gireceğim', 'tesekkur'],
  ] as const)('"%s" → %s', (metin, niyet) => {
    expect(sohbetNiyeti(metin)).toBe(niyet)
  })

  it('veri + veda: veri işlenir, veda veriden sonra gelir ve ‘Kaydet’ hatırlatılır, soru sorulmaz', () => {
    const { cevaplar, durum } = sohbet(['fizik 15 çözdüm iyi geceler'])
    expect(durum.birikim.sorular).toEqual([{ ders: 'Fizik', toplam: 15, dogru: 0, yanlis: 0 }])
    const [ilk, ikinci] = cevaplar[0]!
    kurulu(ilk!, ['soruTekDers', { ders: 'Fizik', toplam: 15 }])
    expect(ailedenMi(ikinci!, 'vedaVeriyle')).toBe(true)
    expect(soruSayisi(cevaplar[0]!.join(' '))).toBe(0)
  })

  it('kaydedilmemiş sayı varken veda ‘Kaydet’i, denemede ‘Denemeye geç’i hatırlatır; teşekkürle de karşılar', () => {
    const soru = sohbet(['matematik 40 soru', 'teşekkürler görüşürüz']).cevaplar[1]!
    expect(soru).toHaveLength(1)
    expect(aileSoyleyisleri('tesekkur').some((t) => soru[0]!.startsWith(`${t} `))).toBe(true)
    expect(soru[0]).toMatch(/‘Kaydet’/)
    const deneme = sohbet(['matematik 15 doğru 12 yanlış', 'neyse ben kaçtım'], 'deneme', 'ayt-ea').cevaplar[1]!
    expect(ailedenMi(deneme[0]!, 'denemeVedaVeriyle')).toBe(true)
  })

  it('özet boşken "bu kadar" ve "kaydettin mi" ‘Kaydet’ten söz etmez', () => {
    const { cevaplar } = sohbet(['fizik çözmedim', 'yok', 'kaydettin mi'])
    expect(ailedenMi(cevaplar[1]![0]!, 'bittiBos')).toBe(true)
    expect(ailedenMi(cevaplar[2]![0]!, 'kayitBos')).toBe(true)
    expect(cevaplar.flat().join(' ')).not.toMatch(/‘Kaydet’/)
    // Özet doluysa eski davranış: ‘Kaydet’e basması söylenir.
    const dolu = sohbet(['matematik 40 soru', 'yok teşekkürler']).cevaplar[1]![0]!
    expect(dolu).toMatch(/‘Kaydet’/)
    expect(aileSoyleyisleri('tesekkur').some((t) => dolu.startsWith(`${t} `))).toBe(true)
  })

  it('denemenin bütün dersleri söylenince kalan ders sorulmaz (YDT, AYT Sayısal, TYT grupları)', () => {
    const ydt = sohbet(['ingilizce 68 doğru 8 yanlış'], 'deneme', 'ydt').cevaplar[0]!
    expect(ailedenMi(ydt[1]!, 'denemeTamamKapanis')).toBe(true)
    const say = sohbet(['matematik 30 doğru 4 yanlış', 'fizik 10 2, kimya 9 3, biyoloji 11 1'], 'deneme', 'ayt-say').cevaplar[1]!
    expect(ailedenMi(say[1]!, 'denemeTamamKapanis')).toBe(true)
    const tyt = sohbet(['türkçe 32 5', 'matematik 28 doğru 6 yanlış', 'sosyal 15 doğru 3 yanlış', 'fen 12 doğru 4 yanlış'], 'deneme').cevaplar[3]!
    expect(ailedenMi(tyt[1]!, 'denemeTamamKapanis')).toBe(true)
    // Eksik ders varken eski kapanış sorusu.
    const eksik = sohbet(['türkçe 32 5'], 'deneme').cevaplar[0]!
    expect(ailedenMi(eksik[1]!, 'denemeKapanis')).toBe(true)
  })

  it('denemede "kaç net yaptım" söylenen derslerden hesaplanır', () => {
    // Türkçe 32 − 4/4 = 31, Temel Matematik 28 − 6/4 = 26,5 → 57,5.
    const { cevaplar } = sohbet(['türkçe 32 4', 'matematik 28 doğru 6 yanlış', 'kaç net yaptım sence'], 'deneme')
    expect(ailedenMi(cevaplar[2]![0]!, 'denemeNetHesap', { net: '57,5' })).toBe(true)
    // Sonuç yokken eski cevap: doğru ve yanlış istenir.
    const bos = sohbet(['kaç net yaptım sence'], 'deneme').cevaplar[0]![0]!
    expect(ailedenMi(bos, 'denemeNet')).toBe(true)
  })

  it('toplu + ayrı ders aynı balonda iki kez "özete ekledim" demez', () => {
    const ilk = sohbet(['sosyal 14 doğru 2 yanlış, tarih 4 doğru 1 yanlış'], 'deneme').cevaplar[0]![0]!
    const veri = 'Tarih 4 doğru 1 yanlış, Sosyal 14 doğru 2 yanlış (toplu).'
    expect(ilk.startsWith(`${veri} `), ilk).toBe(true)
    expect(ailedenMi(ilk.slice(veri.length + 1), 'topluVeAyriDers')).toBe(true)
  })
})

describe('akış — düzeltme', () => {
  it('sayı düzeltmesi tek balon ve "düzelttim" alır; sonuç eklemek ise yeni kayıt gibi özetlenir', () => {
    const { cevaplar, durum } = sohbet(['matematik', '40', '5 yanlış', 'pardon 6 olacak'])
    kurulu(cevaplar[2]![0]!, ['soruTekDersSonuclu', { ders: 'Matematik', toplam: 40, dogru: 35, yanlis: 5 }])
    expect(cevaplar[3]).toHaveLength(1)
    kurulu(cevaplar[3]![0]!, ['soruTekDersSonucluDuzeltme', { ders: 'Matematik', toplam: 40, dogru: 34, yanlis: 6 }])
    expect(durum.birikim.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 34, yanlis: 6 }])
  })

  it('ders taşıma da düzeltmedir', () => {
    const { cevaplar } = sohbet(['matematik 25 doğru 5 yanlış', 'matematiği türkçe yap'], 'deneme')
    expect(cevaplar[1]).toHaveLength(1)
    kurulu(cevaplar[1]![0]!, ['denemeDersOzetiDuzeltme', { ozet: 'Türkçe 25 doğru 5 yanlış.' }])
  })

  it('"35 olacak" sığmayınca ders sorulmaz, alan sorulur; cevap aynı kayda bağlanır (deneme)', () => {
    const { cevaplar, durum } = sohbet(['matematik 25 doğru 5 yanlış', '35 olacak', 'doğru'], 'deneme')
    expect(ailedenMi(cevaplar[1]![0]!, 'duzeltmeHangiAlanDeneme', { dersDe: "Temel Matematik'te", sayi: 35 })).toBe(true)
    expect(durum.birikim.deneme?.dersler).toEqual([{ dersId: 'matematik', dogru: 35, yanlis: 5 }])
    kurulu(cevaplar[2]![0]!, ['denemeDersOzetiDuzeltme', { ozet: 'Temel Matematik 35 doğru 5 yanlış.' }])
  })

  it('"35 olacak" soru kipinde de alanı sorar; "toplam" cevabı toplamı düzeltir', () => {
    const { cevaplar, durum } = sohbet(['fizik 30 soru 5 yanlış', '35 olacak', 'toplam'])
    expect(ailedenMi(cevaplar[1]![0]!, 'duzeltmeHangiAlanSoru', { dersDe: "Fizik'te", sayi: 35 })).toBe(true)
    expect(durum.birikim.sorular).toEqual([{ ders: 'Fizik', toplam: 35, dogru: 25, yanlis: 5 }])
    // Başka bir sayıyla gelen cevap bağlanmaz (uydurma yok).
    expect(sohbet(['fizik 30 soru 5 yanlış', '35 olacak', '40 doğru']).durum.birikim.sorular).toEqual([
      { ders: 'Fizik', toplam: 30, dogru: 25, yanlis: 5 },
    ])
  })
})

describe('akış — istek cevapları (12. tur)', () => {
  it('"hedefime ne kadar kaldı": kalan bu sohbetteki sorular düşülerek söylenir, bilinmiyorsa uydurulmaz', () => {
    const secenek = { sablonlar, varsayilanSablonId: 'tyt', kip: 'soru' as const, gunlukHedefeKalan: 50 }
    const ilk = sohbetAdimi(BOS_SOHBET, 'matematik 30 soru', { ...secenek, mesajSirasi: 0 })
    const soru = sohbetAdimi(ilk.durum, 'bugünkü hedefime ne kadar kaldı', { ...secenek, mesajSirasi: 1 }).cevap
    expect(ailedenMi(soru[0]!, 'hedefKalan', { kalan: 20 }), soru[0]).toBe(true)
    const tamam = sohbetAdimi(ilk.durum, 'bugünkü hedefime ne kadar kaldı', { ...secenek, gunlukHedefeKalan: 30, mesajSirasi: 1 }).cevap
    expect(ailedenMi(tamam[0]!, 'hedefBitti'), tamam[0]).toBe(true)
    const bilinmiyor = sohbet(['bugünkü hedefime ne kadar kaldı']).cevaplar[0]!
    expect(ailedenMi(bilinmiyor[0]!, 'hedef'), bilinmiyor[0]).toBe(true)
  })

  it('istekler denemede deneme söyleyişini alır, sesle ilgili sitem telefonu anlatır', () => {
    expect(ailedenMi(sohbet(['son eklediğimi silebilir misin'], 'deneme').cevaplar[0]![0]!, 'denemeSil')).toBe(true)
    expect(ailedenMi(sohbet(['kaydetmeden kapatırsam hepsi gider mi']).cevaplar[0]![0]!, 'kapatma')).toBe(true)
    expect(ailedenMi(sohbet(['sesimi neden yarım kesiyorsun']).cevaplar[0]![0]!, 'sitemSes')).toBe(true)
  })
})
