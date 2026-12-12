/**
 * Rabi'nin cevap havuzu (kullanıcı istedi, 2026-12-11): her sabit cevap ailesinde en
 * az 12 söyleyiş, yinelenen cümle yok, yer tutucu açıkta kalmaz, seçim deterministik
 * ve oturum hafızasıyla son cevaplardaki cümle yeniden seçilmez.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliKip } from './sesli-giris'
import {
  aileSoyleyisleri,
  CEVAP_HAVUZU,
  cevapSec,
  cevapUret,
  doldur,
  OTURUM_HAFIZASI,
  oturumdaKacinarak,
  type CevapAilesi,
} from './sesli-cevap-havuzu'
import { adaEkle, rabiCevabi } from './sesli-sohbet'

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
  ornekYanlis: 3,
  ornekDers: 'Fizik',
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

  it('her söyleyişte en çok bir soru var (bir balonda iki soru olmaz)', () => {
    for (const aile of AILELER) {
      expect(aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => (c.match(/\?/g) ?? []).length > 1), aile).toEqual([])
    }
  })

  it('her aile kodda kullanılır (öksüz aile yok)', () => {
    const kod = readFileSync(join(__dirname, 'sesli-sohbet.ts'), 'utf8')
    for (const aile of AILELER) expect(kod.includes(`'${aile}'`), aile).toBe(true)
  })

  it('bilgi taşıyan aileler bilgiyi her söyleyişte korur', () => {
    const hepsi = (aile: CevapAilesi, desen: RegExp) =>
      expect(aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => !desen.test(c)), aile).toEqual([])
    for (const aile of ['anlasilmayanOrnek', 'denemeAnlasilmayanOrnek', 'anlasilmayanKisa', 'anlasilmayanUzun'] as const) hepsi(aile, /anlayamadım/)
    hepsi('anlasilmayanKisa', /otuz beş sosyoloji/)
    hepsi('anlasilmayanUzun', /kimyadan çözdüğüm soruların…/)
    for (const aile of ['yardim', 'denemeYardim', 'anlasilmayanOrnek', 'denemeAnlasilmayanOrnek'] as const) hepsi(aile, /“[^”]*\d[^”]*”/)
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
    hepsi('dersTekSayiDogruMu', /“Matematik 25 doğru 3 yanlış”/)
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
    // İstek cevapları (12. tur): işin yapıldığı yer her söyleyişte anılır, Rabi yapamadığını uydurmaz.
    for (const aile of ['sil', 'denemeSil'] as const) hepsi(aile, /✕/)
    hepsi('sil', /Soru Takibi/)
    hepsi('kapatma', /‘Kaydet’/)
    hepsi('denemeKapatma', /Denemeye geç/)
    for (const aile of ['kapatma', 'denemeKapatma'] as const) hepsi(aile, /silinir|gider|kaybolur/)
    hepsi('ozet', /özet/i)
    for (const aile of ['sitem', 'denemeSitem'] as const) hepsi(aile, /“[^”]*\d[^”]*”/)
    hepsi('sitemSes', /telefon/i)
    for (const aile of ['duzelt', 'denemeDuzelt'] as const) hepsi(aile, /özet kartı/i)
    hepsi('gecmis', /Soru Takibi/)
    hepsi('denemeGecmis', /Denemeler/)
    hepsi('tur', /Denemeler'deki ‘Rabi'ye anlat’/)
    for (const aile of ['okut', 'denemeOkut'] as const) hepsi(aile, /‘Okut’/)
    hepsi('hedefKalan', /\b2 soru/)
    for (const aile of ['bos', 'denemeBos'] as const) hepsi(aile, /boş/i)
    // Veri "Kaydet"e basılmadan yazılmaz: özetler "kaydettim" demez.
    for (const aile of AILELER) expect(aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => /kaydett|kaydedildi|kayda geçti/i.test(c)), aile).toEqual([])
  })

  it('özetlerde veri başta kalır', () => {
    const veriBasta = (aile: CevapAilesi, bas: string) =>
      expect(aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => !c.startsWith(bas)), aile).toEqual([])
    veriBasta('soruTekDers', 'Matematik 40 soru. ')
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

  it('30 ardışık mesajda aynı aileden aynı cümle üst üste gelmez (mesaj metni değişse de, oturum hafızasıyla)', () => {
    const tohumlar = ['', 'teşekkürler', 'sağ ol', 'matematik 40', 'tamam', 'evet', 'görüşürüz', 'türkçe 30 5']
    for (const aile of AILELER) {
      for (const [i, tohum0] of tohumlar.entries()) {
        let gecmis: string[][] = []
        let onceki = ''
        for (let sira = 0; sira < 30; sira++) {
          const tohum = sira === 0 ? tohum0 : tohumlar[(i + sira) % tohumlar.length]!
          const c = oturumdaKacinarak(gecmis, () => cevapUret(aile, sira, tohum, ORNEK_DEGERLER))
          expect(c, `${aile} ${sira}`).not.toBe(onceki)
          onceki = c
          gecmis = [...gecmis, [c]].slice(-OTURUM_HAFIZASI)
        }
      }
    }
  })

  it('oturum hafızası: mesaj metni her seferinde değişse de son cevaplardaki cümle yeniden seçilmez', () => {
    // Eskiden yalnız bir önceki cevaba bakılıyordu; araya bir mesaj girince "Ne demek!" geri geliyordu.
    const metinler = ['teşekkürler', 'çok sağ ol', 'eyvallah', 'tşk', 'sağ ol', 'teşekkür ederim', 'saol', 'eyv', 'tşkler']
    for (const aile of ['tesekkur', 'kapanis', 'denemeKapanis', 'sitem', 'onay', 'bekle', 'denemeMoral', 'anlasilmayanOrnek'] as const) {
      let gecmis: string[][] = []
      const secilen: string[] = []
      for (const [sira, metin] of metinler.entries()) {
        const c = oturumdaKacinarak(gecmis, () => cevapUret(aile, sira, metin))
        secilen.push(c)
        gecmis = [...gecmis, [c]].slice(-OTURUM_HAFIZASI)
      }
      expect(new Set(secilen).size, `${aile}: ${secilen.join(' | ')}`).toBe(secilen.length)
    }
  })

  it('veriyle başlayan özet kalıplarında da kapanış sözü oturumda tekrarlanmaz', () => {
    let gecmis: string[][] = []
    const sonlar: string[] = []
    for (const [sira, ders] of ['Matematik', 'Türkçe', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe'].entries()) {
      const c = oturumdaKacinarak(gecmis, () => cevapUret('soruTekDers', sira, `${ders} 20`, { ders, toplam: 20 }))
      sonlar.push(c.slice(`${ders} 20 soru. `.length))
      gecmis = [...gecmis, [c]].slice(-OTURUM_HAFIZASI)
    }
    expect(new Set(sonlar).size, sonlar.join(' | ')).toBe(sonlar.length)
  })

  it('aynı cevapta övgü ve düğme sözü yığılmaz (eline sağlık … emeğine sağlık)', () => {
    for (const tohum of ['matematik 40', 'fizik 30', 'kimya 20', 'tarih 10', 'türkçe 25']) {
      oturumdaKacinarak([], () => {
        const ozet = cevapUret('soruTekDers', 0, tohum, { ders: 'Matematik', toplam: 40 })
        const hedef = cevapUret('hedefTamam', 0, tohum)
        if (/sağlık/.test(ozet)) expect(hedef, `${ozet} ${hedef}`).not.toMatch(/sağlık/)
      })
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

describe('cevap havuzu — doğallık', () => {
  const sablonlar = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)
  const ornekler = (aile: CevapAilesi) =>
    aileSoyleyisleri(aile, ORNEK_DEGERLER).flatMap((c) => [...c.matchAll(/“([^”]+)”/g)].map((e) => e[1]!))

  it('anlaşılmayan örnekleri kendi kipinde gerçekten çözülür (öteki ekrana yönlendirilmez)', () => {
    for (const ornek of ornekler('anlasilmayanOrnek')) {
      const c = sesliMetniCoz(ornek, { sablonlar, varsayilanSablonId: 'tyt', kip: 'soru' })
      expect(c.yanlisYer, ornek).toBeUndefined()
      expect(c.sorular.length, ornek).toBeGreaterThan(0)
    }
    for (const ornek of ornekler('denemeAnlasilmayanOrnek')) {
      const c = sesliMetniCoz(ornek, { sablonlar, varsayilanSablonId: 'tyt', kip: 'deneme' })
      expect(c.yanlisYer, ornek).toBeUndefined()
      expect((c.deneme?.dersler.length ?? 0) + (c.deneme?.toplu?.length ?? 0), ornek).toBeGreaterThan(0)
    }
  })

  it('denemede ders + tek sayı örneği dersin soru sayısını aşmaz (7 soruluk Fizik)', () => {
    const cevap = (metin: string) =>
      rabiCevabi(sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: 'tyt', kip: 'deneme' }), {
        sablonlar,
        mesajSirasi: 0,
        hedefeKalan: null,
        metin,
        kip: 'deneme',
      }).join(' ')
    const fizik = cevap('fizik 6')
    expect(fizik).toMatch(/Fizik 6 doğru 1 yanlış/)
    expect(cevap('türkçe 38')).toMatch(/Türkçe 38 doğru 2 yanlış/)
  })

  it('çoğul olabilen {liste} tekil zamirle anılmaz', () => {
    for (const aile of ['denemedeYok', 'denemedeDersYapilmadi', 'soruDersYapilmadi'] as const) {
      expect(CEVAP_HAVUZU[aile].filter((c) => /\bonu\b/.test(c)), aile).toEqual([])
    }
  })

  it('"evet" cevabı tuzağa düşürmez: teselli ve moral cümleleri evet/hayır sorusu sormaz', () => {
    for (const aile of ['cozmedim', 'moral', 'denemeMoral', 'hal'] as const) {
      expect(CEVAP_HAVUZU[aile].filter((c) => /\b(?:mı|mi|mu|mü|misin|mısın)\?|nasılsın/.test(c)), aile).toEqual([])
    }
  })

  it('eksik bilgi soran aileler her söyleyişte gerçekten soru sorar', () => {
    const soranlar = [
      'dersSoruSayisi', 'dersDogruYanlis', 'dersTekSayiDogruMu', 'duzeltmeHangiDersDeneme', 'duzeltmeHangiDersSoru',
      'derssizSayi', 'denemeDerssizSonuc', 'soruDerssizSonuc', 'sureYerineSoru', 'testYerineSoru', 'grupHangiDers',
      'grupNetYerineDogruYanlis', 'kayitDisiSayi', 'denemeKayitDisiSayi',
    ] as const
    for (const aile of soranlar) expect(CEVAP_HAVUZU[aile].filter((c) => !c.includes('?')), aile).toEqual([])
  })

  it('kayıt akışını yanlış anlatmaz', () => {
    for (const aile of AILELER) {
      expect(
        aileSoyleyisleri(aile, ORNEK_DEGERLER).filter((c) => /hemen denemeye|gerisini (?:ben )?hallederim|kayıt dışı|kaydetmiyorum/i.test(c)),
        aile,
      ).toEqual([])
    }
  })
})

describe('adaEkle — rakamla biten adlar', () => {
  it.each([
    ['Coğrafya-1', 'de', "Coğrafya-1'de"],
    ['Coğrafya-2', 'den', "Coğrafya-2'den"],
    ['Tarih-1', 'de', "Tarih-1'de"],
    ['Tarih-2', 'den', "Tarih-2'den"],
    ['Fizik 3', 'de', "Fizik 3'te"],
    ['Deneme 4', 'den', "Deneme 4'ten"],
    ['Test 6', 'de', "Test 6'da"],
    ['Test 9', 'den', "Test 9'dan"],
    ['Test 10', 'de', "Test 10'da"],
    ['Test 40', 'den', "Test 40'tan"],
    ['Test 100', 'de', "Test 100'de"],
    ['Kimya', 'de', "Kimya'da"],
    ['Fizik', 'den', "Fizik'ten"],
    ['Din Kültürü', 'de', "Din Kültürü'nde"],
    ['Sosyal', 'den', "Sosyal'den"],
  ] as const)('%s + -%s → %s', (ad, ek, beklenen) => {
    expect(adaEkle(ad, ek)).toBe(beklenen)
  })
})
