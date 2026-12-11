/**
 * Rabi'nin cevap havuzu (kullanıcı istedi, 2026-12-11): her sabit cevap ailesinde en
 * az 12 söyleyiş, yinelenen cümle yok, yer tutucu açıkta kalmaz, seçim deterministik
 * ve art arda iki mesaj aynı cevabı almaz.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliKip } from './sesli-giris'
import { aileSoyleyisleri, CEVAP_HAVUZU, cevapSec, doldur, type CevapAilesi } from './sesli-cevap-havuzu'
import { rabiCevabi } from './sesli-sohbet'

const AILELER = Object.keys(CEVAP_HAVUZU) as CevapAilesi[]
const yerTutuculari = (kalip: string) => [...new Set([...kalip.matchAll(/\{(\w+)\}/g)].map((e) => e[1]!))].sort()

/** Her yer tutucu için örnek değer; havuzda bilinmeyen bir ad çıkarsa test düşer. */
const ORNEK_DEGERLER = {
  liste: 'Tarih ve Coğrafya',
  parca: 'otuz beş sosyoloji',
  bas: 'kimyadan çözdüğüm soruların…',
  ders: 'Matematik',
  toplam: 40,
  dogru: 32,
  yanlis: 8,
  dersler: 'Matematik 40, Kimya 30',
  kalan: 2,
  net: '85,5',
  baslik: 'TYT denemesi',
  ozet: 'Türkçe 30 doğru 5 yanlış.',
  grup: 'Fen',
  sablon: 'TYT',
  dersDen: "Matematik'ten",
  dersDe: "Kimya'da",
  sayi: 25,
}

describe('cevap havuzu — biçim', () => {
  it.each(AILELER)('%s: en az 12 söyleyiş, yinelenen yok', (aile) => {
    const havuz: readonly string[] = CEVAP_HAVUZU[aile]
    expect(havuz.length).toBeGreaterThanOrEqual(12)
    expect(new Set(havuz).size).toBe(havuz.length)
  })

  it.each(AILELER)('%s: yer tutucular tutarlı ve doldurunca açıkta kalmaz', (aile) => {
    const havuz: readonly string[] = CEVAP_HAVUZU[aile]
    // Ailenin her söyleyişi aynı yer tutucuları kullanır: çağıran hepsini verir.
    const ilk = yerTutuculari(havuz[0]!)
    for (const kalip of havuz) expect(yerTutuculari(kalip), kalip).toEqual(ilk)
    for (const ad of ilk) expect(Object.keys(ORNEK_DEGERLER), `${aile}: {${ad}}`).toContain(ad)
    for (const cumle of aileSoyleyisleri(aile, ORNEK_DEGERLER)) {
      expect(cumle, cumle).not.toMatch(/[{}]/)
      expect(cumle, cumle).toMatch(/[.!?…:]$/)
      expect(cumle, cumle).not.toMatch(/\s{2}|\s[.,!?]/)
      expect(cumle, cumle).not.toMatch(/\p{Extended_Pictographic}/u)
    }
  })

  it('her aile kodda kullanılır (öksüz aile yok)', () => {
    const kod = readFileSync(join(__dirname, 'sesli-sohbet.ts'), 'utf8')
    for (const aile of AILELER) expect(kod.includes(`'${aile}'`), aile).toBe(true)
  })

  it('bilgi taşıyan aileler bilgiyi her söyleyişte korur', () => {
    const hepsi = (aile: CevapAilesi, desen: RegExp) =>
      expect(aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => !desen.test(c)), aile).toEqual([])
    for (const aile of ['anlasilmayanOrnek', 'anlasilmayanKisa', 'anlasilmayanUzun'] as const) hepsi(aile, /anlayamadım/)
    hepsi('anlasilmayanKisa', /otuz beş sosyoloji/)
    hepsi('anlasilmayanUzun', /kimyadan çözdüğüm soruların…/)
    for (const aile of ['yardim', 'denemeYardim', 'anlasilmayanOrnek'] as const) hepsi(aile, /“[^”]*\d[^”]*”/)
    hepsi('denemeYardim', /doğru|yanlış/)
    hepsi('yanlisYerDeneme', /Denemeler'deki ‘Rabi'ye anlat’/)
    hepsi('denemePlaniSoruKipinde', /Denemeler'deki ‘Rabi'ye anlat’/)
    hepsi('yanlisYerSoru', /Soru Takibi'ndeki ‘Rabi'ye anlat’/)
    hepsi('bitti', /‘Kaydet’/)
    hepsi('denemeBitti', /Denemeye geç/)
    hepsi('denemedeYok', /Tarih ve Coğrafya.*yok|yok.*Tarih ve Coğrafya|Tarih ve Coğrafya yok/)
    hepsi('fazlaSoru', /Tarih ve Coğrafya/)
    hepsi('denemeTuruFarkli', /TYT/)
    hepsi('denemeTuruFarkli', /seçili/i)
    // "Evet" cevabı doğru sayılır (takip): soru hep "doğru mu" sorusudur.
    hepsi('dersTekSayiDogruMu', /^[^“]*(?:doğru mu\?|doğru sayısını mı|doğru sayısı mı|doğrusu mu\?|doğruysa)/)
    hepsi('dersTekSayiDogruMu', /^[^“]*Matematik/)
    hepsi('dersTekSayiDogruMu', /“Matematik 25 doğru 5 yanlış”/)
    hepsi('dersSoruSayisi', /Matematik'ten .*soru/)
    hepsi('dersDogruYanlis', /Kimya'da .*doğru.*yanlış/)
    hepsi('derssizSayi', /\b25 soru/)
    hepsi('hedefTamam', /hedef/i)
    hepsi('konuCalistim', /konu/i)
    hepsi('denemeMoral', /deneme/i)
    hepsi('grupNetYerineDogruYanlis', /Fen .*doğru.*yanlış/)
    hepsi('grupSoruSayisiniAsiyor', /Fen .*(aşıyor|fazla|geçiyor|sığmıyor)/)
    hepsi('kayitDisiSayi', /kaç soru|soru sayı|soruları/)
    hepsi('denemeKayitDisiSayi', /kaç doğru/)
    // Veri "Kaydet"e basılmadan yazılmaz: özetler "kaydettim" demez.
    for (const aile of AILELER) expect(aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => /kaydett|kaydedildi|kayda geçti/i.test(c)), aile).toEqual([])
  })

  it('özetlerde veri başta kalır', () => {
    const veriBasta = (aile: CevapAilesi, bas: string) =>
      expect(aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => !c.startsWith(bas)), aile).toEqual([])
    veriBasta('soruTekDers', 'Matematik 40 soru, ')
    veriBasta('soruTekDersSonuclu', 'Matematik 40 soru, 32 doğru 8 yanlış. ')
    veriBasta('soruCokDers', 'Matematik 40, Kimya 30 soru. ')
    veriBasta('soruCokDersFazla', 'Matematik 40, Kimya 30 soru ve 2 ders daha. ')
    veriBasta('denemeToplamNet', 'Toplam 85,5 net. ')
    veriBasta('denemeDersOzeti', 'Türkçe 30 doğru 5 yanlış. ')
    veriBasta('denemeDersOzetiBaslikli', 'TYT denemesi: Türkçe 30 doğru 5 yanlış. ')
  })

  it('doldur verilmeyen yer tutucuyu açıkta bırakır (eksik değer testte yakalansın)', () => {
    expect(doldur('{ders} {toplam} soru', { ders: 'Fizik' })).toBe('Fizik {toplam} soru')
  })
})

describe('cevap havuzu — seçim', () => {
  it('deterministik: aynı aile, sıra ve tohum aynı cümleyi verir', () => {
    for (const aile of AILELER) {
      for (let sira = 0; sira < 10; sira++) expect(cevapSec(aile, sira, 'teşekkürler')).toBe(cevapSec(aile, sira, 'teşekkürler'))
    }
  })

  it('30 ardışık mesajda aynı aileden aynı cümle üst üste gelmez (mesaj metni değişse de)', () => {
    const tohumlar = ['', 'teşekkürler', 'sağ ol', 'matematik 40', 'tamam', 'evet', 'görüşürüz', 'türkçe 30 5']
    for (const aile of AILELER) {
      for (const [i, tohum] of tohumlar.entries()) {
        for (let sira = 0; sira < 30; sira++) {
          const sonraki = tohumlar[(i + sira + 1) % tohumlar.length]!
          expect(cevapSec(aile, sira + 1, sonraki), `${aile} ${sira}`).not.toBe(cevapSec(aile, sira, tohum))
        }
      }
    }
  })

  it('30 mesajda ailenin çoğu söyleyişi kullanılır (tek düze değil)', () => {
    for (const aile of AILELER) {
      const kullanilan = new Set(Array.from({ length: 30 }, (_, sira) => cevapSec(aile, sira, 'tamam')))
      expect(kullanilan.size, aile).toBeGreaterThanOrEqual(Math.min(12, CEVAP_HAVUZU[aile].length))
    }
  })

  it('farklı mesaj metinleri sohbetin ilk cevabını çeşitlendirir', () => {
    const ilkler = new Set(['teşekkürler', 'sağ ol', 'tşk', 'eyvallah', 'teşekkür ederim', 'çok sağ ol'].map((t) => cevapSec('tesekkur', 0, t)))
    expect(ilkler.size).toBeGreaterThan(1)
  })
})

describe('cevap havuzu — sohbet içinde', () => {
  const sablonlar = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)
  const cevap = (metin: string, sira: number, kip: SesliKip = 'soru') =>
    rabiCevabi(sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: 'tyt', kip }), { sablonlar, mesajSirasi: sira, hedefeKalan: null, metin, kip }).join(' ')

  it.each([
    ['teşekkürler', 'soru'],
    ['tamam', 'soru'],
    ['görüşürüz', 'soru'],
    ['bugün hiç çözmedim', 'soru'],
    ['matematik', 'soru'],
    ['40', 'soru'],
    ['bilmem ki', 'soru'],
    ['matematik 40 soru', 'soru'],
    ['kimya', 'deneme'],
    ['türkçe 30 5', 'deneme'],
    ['tamam', 'deneme'],
  ] as const)('"%s" (%s) 30 kez art arda söylense de Rabi aynı cevabı üst üste vermez', (metin, kip) => {
    const cevaplar = Array.from({ length: 30 }, (_, sira) => cevap(metin, sira, kip))
    for (let sira = 1; sira < cevaplar.length; sira++) expect(cevaplar[sira], `${sira}`).not.toBe(cevaplar[sira - 1])
    for (const c of cevaplar) expect(c).not.toMatch(/[{}]/)
  })
})

describe('cevap havuzu — kullanıcı metni', () => {
  it('kullanıcının (küçük harfle başlayabilen) sözü cümle başına gelmez', () => {
    for (const aile of ['anlasilmayanKisa', 'anlasilmayanUzun'] as const) {
      expect(CEVAP_HAVUZU[aile].filter((kalip) => kalip.startsWith('{')), aile).toEqual([])
    }
  })
})
