/**
 * Doğal akış, 2. tur (kullanıcı istedi, 2026-12-12): uzun sohbette Rabi tekrar etmesin,
 * arayüzde olmayan bir şeyi tarif etmesin. Gemini'nin ikinci senaryo denetiminde
 * (`.ajan-gorev/sohbet-senaryo-rapor-2.md`) doğrulanan bulgular burada sınanır:
 * oturum boyu tekrar (parite kilidi, yalnız bir önceki cevaba bakan hafıza), istek
 * çakışmaları ("kaç net oldu", "vazgeçtim ben kaçtım", "ne oldu"), boş özette özet
 * kartı, takiple dolan hedef, sığmayan "15 olacak", denemede yeniden söylenen ders.
 */
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { type SesliKip } from './sesli-giris'
import { aileSoyleyisleri, CEVAP_HAVUZU, OTURUM_HAFIZASI, type CevapAilesi } from './sesli-cevap-havuzu'
import { BOS_SOHBET, denemeTuruDegisti, sohbetAdimi, sohbetNiyeti, type SohbetDurumu } from './sesli-sohbet'
import type { Sablon } from './types'

const sablonlar: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)

function sohbet(mesajlar: readonly string[], kip: SesliKip = 'soru', sablonId = 'tyt', gunlukHedefeKalan: number | null = null) {
  let durum: SohbetDurumu = BOS_SOHBET
  const cevaplar: string[][] = []
  mesajlar.forEach((metin, mesajSirasi) => {
    const adim = sohbetAdimi(durum, metin, { sablonlar, varsayilanSablonId: sablonId, kip, mesajSirasi, gunlukHedefeKalan })
    cevaplar.push(adim.cevap)
    durum = adim.durum
  })
  return { cevaplar, durum }
}

const ailedenMi = (metin: string, aile: CevapAilesi, degerler = {}) => aileSoyleyisleri(aile, degerler).includes(metin)
const aileden = (metin: string, aile: CevapAilesi, degerler = {}) => aileSoyleyisleri(aile, degerler).some((s) => metin.includes(s))

const SORU_MARATONU = [
  'matematik 40 soru', 'türkçe 30 soru', 'fizik 20 soru', 'kimya 25 soru',
  'biyoloji 20 soru', 'tarih 15 soru', 'coğrafya 15 soru', 'felsefe 10 soru',
]
const DENEME_MARATONU = [
  'türkçe 32 5', 'matematik 28 doğru 6 yanlış', 'fizik 5 doğru 1 yanlış', 'kimya 4 doğru 2 yanlış',
  'biyoloji 4 doğru 1 yanlış', 'tarih 3 doğru 1 yanlış', 'coğrafya 4 doğru 0 yanlış', 'felsefe 3 doğru 1 yanlış',
]

describe('oturum boyu tekrar', () => {
  it.each([
    ['soru', SORU_MARATONU, 'kapanis'],
    ['deneme', DENEME_MARATONU, 'denemeKapanis'],
  ] as const)('%s: 8 art arda veri mesajında aynı kapanış en çok bir kez, özet sonu hiç tekrarlanmaz', (kip, mesajlar, kapanisAilesi) => {
    for (let kaydir = 0; kaydir < 6; kaydir++) {
      // Aynı sohbet farklı sıra numaralarıyla da tekrarsız olmalı (kaydırma tohum gibi davranır).
      let durum: SohbetDurumu = BOS_SOHBET
      const kapanislar: string[] = []
      const sonlar: string[] = []
      mesajlar.forEach((metin, i) => {
        const { cevap, durum: yeni } = sohbetAdimi(durum, metin, { sablonlar, varsayilanSablonId: 'tyt', kip, mesajSirasi: i + kaydir })
        durum = yeni
        sonlar.push(cevap[0]!.replace(/^.*?\d+ (?:soru|yanlış)\. /, ''))
        if (cevap[1] && ailedenMi(cevap[1], kapanisAilesi)) kapanislar.push(cevap[1])
      })
      expect(new Set(kapanislar).size, kapanislar.join(' | ')).toBe(kapanislar.length)
      expect(new Set(sonlar).size, sonlar.join(' | ')).toBe(sonlar.length)
      expect(durum.gecmis?.length).toBeLessThanOrEqual(OTURUM_HAFIZASI)
    }
  })

  it('kapanış artık havuzun iki yarısından da gelir (parite kilidi yok)', () => {
    const kullanilan = new Set<number>()
    for (let kaydir = 0; kaydir < 20; kaydir++) {
      const { cevaplar } = sohbet(SORU_MARATONU.map((m) => `${m}`).slice(0, 8).map((m, i) => (i === 0 ? `${m} ${kaydir}` : m)))
      for (const c of cevaplar) if (c[1]) kullanilan.add(CEVAP_HAVUZU.kapanis.indexOf(c[1] as never))
    }
    expect([...kullanilan].some((i) => i % 2 === 1)).toBe(true)
    expect([...kullanilan].some((i) => i % 2 === 0 && i >= 0)).toBe(true)
  })

  it('derslerle dönüşümlü dört teşekkür birbirini tekrarlamaz', () => {
    const { cevaplar } = sohbet(['matematik 30 soru', 'teşekkürler', 'fizik 20 soru', 'çok sağ ol', 'kimya 15 soru', 'eyvallah', 'biyoloji 10 soru', 'tşk'])
    const tesekkurler = [1, 3, 5, 7].map((i) => cevaplar[i]![0]!)
    for (const t of tesekkurler) expect(ailedenMi(t, 'tesekkur'), t).toBe(true)
    expect(new Set(tesekkurler).size, tesekkurler.join(' | ')).toBe(4)
  })

  it('üç sitem art arda gelince özür cümlesi ve açılışı dönmez', () => {
    const { cevaplar } = sohbet(['fizik otuz soru', 'neden anlamadın', 'yine yanlış anladın', 'beni hep yanlış anlıyorsun'])
    const sitemler = cevaplar.slice(1).map((c) => c[0]!)
    expect(new Set(sitemler).size).toBe(3)
    expect(new Set(sitemler.map((s) => s.split(/[\s,!.]+/)[0])).size, sitemler.join(' | ')).toBe(3)
  })
})

describe('istek çakışmaları', () => {
  it.each(['kaç net oldu', 'toplam kaç net oldu', 'netim kaç oldu'])('"%s" net sorusudur, özet sorusu değil', (metin) => {
    expect(sohbetNiyeti(metin)).toBe('net')
    const { cevaplar } = sohbet(['türkçe 30 doğru 4 yanlış', metin], 'deneme')
    expect(aileden(cevaplar[1]!.join(' '), 'denemeNetHesap', { net: '29' }), cevaplar[1]!.join(' ')).toBe(true)
  })

  it('"vazgeçtim" silme isteğidir ama vedayla ya da atlamayla gelince değildir', () => {
    expect(sohbetNiyeti('vazgeçtim')).toBe('sil')
    expect(sohbetNiyeti('vazgeçtim ben kaçtım')).toBe('veda')
    expect(sohbetNiyeti('vazgeçtim boşver')).not.toBe('sil')
  })

  it('tek başına "ne oldu" özet sorusu değildir; "toplam kaç soru oldu" öyledir', () => {
    expect(sohbetNiyeti('ne oldu')).toBe('yardim')
    expect(sohbetNiyeti('toplam kaç soru oldu')).toBe('ozet')
    expect(sohbetNiyeti('hangi dersleri ekledin')).toBe('ozet')
  })
})

describe('özet sorusu birikimi bilir', () => {
  it('özet boşken özet kartından söz edilmez', () => {
    const { cevaplar } = sohbet(['az önce ne kaydettin'])
    expect(ailedenMi(cevaplar[0]![0]!, 'kayitBos'), cevaplar[0]![0]).toBe(true)
  })

  it('soru kipinde toplam soru söylenir (kart toplamı göstermez)', () => {
    const { cevaplar } = sohbet(['matematik 40 soru', 'fizik 25 soru', 'toplam kaç soru oldu'])
    expect(ailedenMi(cevaplar[2]![0]!, 'ozetToplam', { toplam: 65 }), cevaplar[2]![0]).toBe(true)
  })

  it('denemede karttan düzeltme vaat edilmez', () => {
    const { cevaplar } = sohbet(['türkçe 30 5', 'hangi dersleri yazdın'], 'deneme')
    expect(ailedenMi(cevaplar[1]![0]!, 'denemeOzet'), cevaplar[1]![0]).toBe(true)
  })
})

describe('hedef, düzeltme ve deneme kartı', () => {
  it('takiple ("fizik" → "25") dolan günlük hedef kutlanır', () => {
    const { cevaplar } = sohbet(['matematik', '35', 'fizik', '25'], 'soru', 'tyt', 60)
    expect(aileden(cevaplar[3]!.join(' '), 'hedefTamam'), cevaplar[3]!.join(' / ')).toBe(true)
    expect(aileden(cevaplar[1]!.join(' '), 'hedefTamam')).toBe(false)
  })

  it('hedef kutlaması ile özet sonu aynı cevapta "sağlık" sözünü yinelemez', () => {
    for (let sira = 0; sira < 24; sira++) {
      const adim = sohbetAdimi(BOS_SOHBET, 'matematik 60 soru', { sablonlar, varsayilanSablonId: 'tyt', kip: 'soru', mesajSirasi: sira, gunlukHedefeKalan: 50 })
      expect((adim.cevap.join(' ').match(/sağlık/g) ?? []).length, adim.cevap.join(' / ')).toBeLessThanOrEqual(1)
      expect((adim.cevap.join(' ').match(/‘Kaydet’/g) ?? []).length, adim.cevap.join(' / ')).toBeLessThanOrEqual(1)
    }
  })

  it('denemede dersin soru sayısını aşan "15 olacak" alan sormaz, sığmadığını söyler ve yazmaz', () => {
    const { cevaplar, durum } = sohbet(['tarih-1 6 doğru 2 yanlış', '15 olacak', 'doğru'], 'deneme', 'ayt-soz')
    expect(aileden(cevaplar[1]![0]!, 'fazlaSoru', { liste: 'Tarih-1 en fazla 10 soru' }), cevaplar[1]![0]).toBe(true)
    expect(durum.birikim.deneme?.dersler).toEqual([{ dersId: 'tarih1', dogru: 6, yanlis: 2 }])
  })

  it('denemede özetteki dersi yeniden söylemek düzeltmedir: tek balon, "özete ekledim" yok', () => {
    const { cevaplar, durum } = sohbet(['türkçe 30 5', 'türkçe 32 doğru 4 yanlış'], 'deneme')
    expect(cevaplar[1]).toHaveLength(1)
    expect(aileden(cevaplar[1]![0]!, 'denemeDersOzetiDuzeltme', { ozet: 'Türkçe 32 doğru 4 yanlış.' }), cevaplar[1]![0]).toBe(true)
    expect(durum.birikim.deneme?.dersler).toEqual([{ dersId: 'turkce', dogru: 32, yanlis: 4 }])
  })

  it('düzeltme örneği hep "matematik" değil; denemede örnek ders seçili şablonda sayıyı alır', () => {
    const soru = new Set(Array.from({ length: 8 }, (_, i) => sohbet([`pardon ${30 + i} olacak`]).cevaplar[0]![0]!.match(/“(\S+) \d+”/)?.[1]))
    expect(soru.size).toBeGreaterThan(2)
    for (let i = 0; i < 8; i++) {
      const c = sohbet([`pardon ${20 + i} doğru olacak`], 'deneme', 'tyt').cevaplar[0]!.join(' ')
      const es = c.match(/“(.+?) (\d+) doğru (\d+) yanlış”/)
      if (!es) continue
      const ders = sablonlar.find((s) => s.id === 'tyt')!.dersler.find((d) => d.ad === es[1])
      expect(ders, c).toBeDefined()
      expect(Number(es[2]) + Number(es[3]), c).toBeLessThanOrEqual(ders!.soruSayisi)
    }
  })

  it('tür değiştirme cümlesi havuzdan gelir ve sıfırlama söylenir', () => {
    const sifir = denemeTuruDegisti('AYT Sayısal', true, 3)
    expect(ailedenMi(sifir, 'denemeTuruDegistiSifirlandi', { sablon: 'AYT Sayısal' })).toBe(true)
    expect(sifir).toMatch(/sıfırla|sil|temizlen|gitti/)
    expect(ailedenMi(denemeTuruDegisti('AYT Sayısal', false, 3), 'denemeTuruDegisti', { sablon: 'AYT Sayısal' })).toBe(true)
  })
})

describe('arayüzle çelişmeyen söyleyişler', () => {
  // Deneme kartı salt okunurdur, tek ✕ bütün denemeyi kaldırır; tür başlıktaki düğmeyle değişir.
  const denemeAileleri = ['denemeSil', 'denemeDuzelt', 'denemeOzet', 'denemeBitti', 'denemeTamamKapanis', 'denemeKapanis'] as const
  it.each(denemeAileleri)('%s: deneme kartında satıra dokunma ya da ders başına ✕ tarif etmez', (aile) => {
    expect(CEVAP_HAVUZU[aile].filter((c) => /satır|dokunup düzelt|dokunarak düzelt|dersin ✕|satıra dokun/.test(c))).toEqual([])
  })
  it('denemeSil her söyleyişte ✕ işaretinin bütün denemeyi kaldırdığını söyler', () => {
    expect(CEVAP_HAVUZU.denemeSil.filter((c) => !/bütün|tüm|tamam[ıi]n[ıi]|hepsini/i.test(c))).toEqual([])
  })
  it('denemeTur türün yukarıdan değiştiğini söyler, pencereyi kapatıp açmayı önermez', () => {
    expect(CEVAP_HAVUZU.denemeTur.filter((c) => /kapatıp|pencereyi .*yeniden aç/.test(c) || !/(yukarı|üst|başlık)/i.test(c))).toEqual([])
  })
  it('Rabi yapay zekâ gibi konuşmaz ve bürokratik söz kullanmaz', () => {
    for (const aile of Object.keys(CEVAP_HAVUZU) as CevapAilesi[]) {
      expect(CEVAP_HAVUZU[aile].filter((c) => /öğreniyorum|yetkim|bilgisi bana|uzaktasın|Hesabıma göre|güncel\b/.test(c)), aile).toEqual([])
    }
  })
  it('sitem ailelerinde özür açılışı en çok iki kez geçer', () => {
    for (const aile of ['sitem', 'denemeSitem', 'sitemSes'] as const) {
      const ilkler = CEVAP_HAVUZU[aile].map((c) => c.split(/[\s,!.;]+/).slice(0, 2).join(' ').toLocaleLowerCase('tr-TR'))
      const sayac = new Map<string, number>()
      for (const i of ilkler) sayac.set(i, (sayac.get(i) ?? 0) + 1)
      expect([...sayac.entries()].filter(([, n]) => n > 2), aile).toEqual([])
    }
  })
})
