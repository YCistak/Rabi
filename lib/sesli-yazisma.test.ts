/**
 * Yazışma üslubu kuralları (4. tur öğrenci derlemi): sesli harfi düşmüş ve
 * İngilizce ders adları, sessiz kayıp güvencesi, önde numaralı soru listesi,
 * ekli saat / kalan süre / "dün" kıyası, iki noktalı etiket, önde işaret,
 * paylaştırılan sonuç, plan + bugün, bölüm yanlışları ve "1 tane bile … -medim".
 * Katalog: docs/kurallar/sesli-konusma-kaliplari.md.
 */
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { type SesliKip, sesliMetniCoz } from './sesli-giris'
import { sesliOnisle } from './sesli-onisleme'
import { rabiCevabi } from './sesli-sohbet'

const sablonlar = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)
const coz = (metin: string, kip: SesliKip, sablon = 'tyt') => sesliMetniCoz(metin, { sablonlar, varsayilanSablonId: sablon, kip })
const sorular = (metin: string) => coz(metin, 'soru').sorular.map((s) => `${s.ders} ${s.toplam}/${s.dogru}/${s.yanlis}`)
const dersler = (metin: string, sablon = 'tyt') =>
  (coz(metin, 'deneme', sablon).deneme?.dersler ?? []).map((d) => `${d.dersId} ${d.dogru}/${d.yanlis}`)

describe('sesli harfi düşmüş ders adları', () => {
  it.each([
    ['trkce 30 soru', 'turkce 30 soru'],
    ['mtmtk 25', 'matematik 25'],
    ['tarh 15 soru', 'tarih 15 soru'],
    ['felsfe 10 soru', 'felsefe 10 soru'],
    ['cgrf 20 soru', 'cografya 20 soru'],
    ['mtmtk 25 sru 5 ynls', 'matematik 25 soru 5 yanlış'],
  ])('%s', (girdi, beklenen) => {
    expect(sesliOnisle(girdi, 'soru')).toBe(beklenen)
  })

  it('ünsüzü değişmiş gerçek sözcüğe ve kısa iskelete dokunmaz', () => {
    for (const metin of ['dersi terk ettim', 'annem cagir dedi', 'tarak aldim', 'sor bakalim', 'kim geldi']) {
      expect(sesliOnisle(metin, 'soru')).toBe(metin)
    }
  })

  it('numaralı AYT adında da çalışır ("cgrf1")', () => {
    expect(dersler('edb 20/4 trh1 8/2 cgrf1 5/1', 'ayt-soz')).toEqual(['edebiyat 20/4', 'tarih1 8/2', 'cografya1 5/1'])
  })
})

describe('İngilizce ders adları', () => {
  it('soru ve deneme kipinde tanınır', () => {
    expect(sorular('math 40 soru 6 yanlis')).toEqual(['Matematik 40/34/6'])
    expect(dersler('math 30 d 6 y physics 10 d 3 y', 'ayt-say')).toEqual(['matematik 30/6', 'fizik 10/3'])
  })
})

describe('sessiz kayıp güvencesi (deneme)', () => {
  it('ders sonucundan sonra kalan çıplak sayılar sorulur, ders sonucu korunur', () => {
    const c = coz('edb 18 dogru 5 yanlis xyz 7 2 qwe 5 1', 'deneme', 'ayt-ea')
    expect(c.deneme?.dersler).toEqual([{ dersId: 'edebiyat', dogru: 18, yanlis: 5 }])
    expect(c.anlasilmayan).toEqual(['xyz 7 2 qwe 5 1'])
    expect(coz('sosyal 15 dogru 2 yanlis xyz 3 4', 'deneme').anlasilmayan).toEqual(['xyz 3 4'])
  })

  it('soru adedi, sıra sayısı, "hepsi doğru" yanındaki sayı ve "bir" kuyruk sayılmaz', () => {
    for (const metin of [
      'turkce 30 dogru 5 yanlis 40 soruda',
      'türkçe 32 doğru 4 yanlış 1. sıradayım sınıfta',
      'sosyal full 20 0',
      'fen 10 doğru 5 yanlış. Neyse bir dahakine.',
    ]) {
      expect(coz(metin, 'deneme').anlasilmayan, metin).toEqual([])
    }
  })
})

describe('deneme tuzakları', () => {
  it('numaralı soru listesi ders adından önce gelebilir', () => {
    expect(dersler('13. ve 27. sorular yanlis turkcede gerisi dogru')).toEqual(['turkce 38/2'])
    expect(dersler('2 yanlis turkcede gerisi dogru')).toEqual(['turkce 38/2'])
  })

  it('"dün" geçmiş kipte ya da bugünle karşılaştırılınca kıyastır', () => {
    expect(coz('turkce 32 dogru 4 yanlis dun de 30 dogru yapmistim', 'deneme').anlasilmayan).toEqual([])
    expect(dersler('turkce 32 dogru 4 yanlis dun de 30 dogru yapmistim')).toEqual(['turkce 32/4'])
    expect(dersler('dun turkce 28 bugun 33 dogru 5 yanlis')).toEqual(['turkce 33/5'])
    // "dün girdiğim deneme" bugünkü denemeyi anlatır.
    expect(dersler('dun girdigim deneme: tr 30/6 mat 21/9')).toEqual(['turkce 30/6', 'matematik 21/9'])
  })

  it('ekli saat ve kalan süre sonuç değildir, sorulmaz', () => {
    expect(coz('saat 10da basladi 12:45te bitti turkce 30 6', 'deneme').anlasilmayan).toEqual([])
    expect(coz("türkçe 32 doğru 4 yanlış saat 10:15'te başladı 12:50de bitti", 'deneme').anlasilmayan).toEqual([])
    expect(coz('mat 25 dogru 8 yanlis sinavda 15 dk kala bitti', 'deneme').anlasilmayan).toEqual([])
  })

  it('önde işaret sayıya bitişikse o sayının etiketidir', () => {
    expect(sesliOnisle('turkce ✅34 ❌4', 'deneme')).toBe('turkce 34 doğru 4 yanlış')
    expect(sesliOnisle('mat 22 ✔️ 9 ❌', 'deneme')).toBe('mat 22 doğru 9 yanlış')
  })
})

describe('soru kipi yazışma kalıpları', () => {
  it('iki noktalı etiket ardındaki sayınındır', () => {
    expect(sorular('mat:40 d:33 y:7')).toEqual(['Matematik 40/33/7'])
  })

  it('"ikisinde de / hepsinde Ner" sonucu derslere paylaştırılır', () => {
    expect(sorular('fzk 20 kmy 20 ikisinde de 3er yanlis')).toEqual(['Fizik 20/17/3', 'Kimya 20/17/3'])
    expect(sorular('mat 30 fiz 20 kim 10 hepsinde 2ser yanlis')).toEqual(['Matematik 30/28/2', 'Fizik 20/18/2', 'Kimya 10/8/2'])
  })

  it('sayılı plan + dersi söylenmemiş bugünkü sayı aynı derstir', () => {
    expect(sorular('yarin 60 mat cozecem bugun 35 cozdum')).toEqual(['Matematik 35/0/0'])
    // Planda sayı yoksa karşılaştırma değildir; ders sorulur.
    const c = coz('yarın kimyaya bakacağım bugün 20 soru çözdüm', 'soru')
    expect(c.sorular).toEqual([])
    expect(c.anlasilmayan.length).toBeGreaterThan(0)
  })

  it('bölüm yanlışları toplanır, başka dersin bölümü ayrı kalır', () => {
    expect(sorular('ingilizce 40 soru kelime 3 yanlis gramer 2 yanlis')).toEqual(['Yabancı Dil 40/35/5'])
    expect(sorular('matematik 30 soru geometri 3 yanlis problem 2 yanlis')).toEqual(['Matematik 30/25/5'])
    expect(sorular('turkce 40 soru paragraf 3 yanlis geometri 2 yanlis')).toEqual(['Türkçe 40/37/3', 'Matematik 2/0/2'])
  })

  it('"mat 40 soru 32": toplam yazılır, belirsiz 32 sorulur', () => {
    const c = coz('mat 40 soru 32', 'soru')
    expect(c.sorular).toEqual([{ ders: 'Matematik', toplam: 40, dogru: 0, yanlis: 0 }])
    expect(c.anlasilmayan).toEqual(['mat 40 soru 32'])
  })

  it('"1 tane bile soru çözmedim" veri değildir, çalışmadım olarak karşılanır', () => {
    const metin = 'kanka bugun 1 tane bile soru cozmedim'
    const c = coz(metin, 'soru')
    expect(c.sorular).toEqual([])
    expect(c.anlasilmayan).toEqual([])
    expect(rabiCevabi(c, { sablonlar, mesajSirasi: 0, hedefeKalan: null, metin, kip: 'soru' }).join(' ')).not.toMatch(/anlayamadım/i)
  })
})

describe('YDT bölümleri (deneme)', () => {
  it('kelime / gramer / paragraf yanlışları toplanır', () => {
    expect(dersler('kelime 3 yanlis gramer 2 yanlis paragraf 4 yanlis toplam 69 dogru', 'ydt')).toEqual(['ydt 69/9'])
  })
})
