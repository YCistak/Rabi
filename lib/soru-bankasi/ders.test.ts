import { describe, expect, it } from 'vitest'
import { BANKA_DERSLERI, bankaDersiCoz, dersAdi, konuDersi, programDersi } from './ders'
import { BANKA_DIZINLERI, bankaKonusuBul } from './dizin'

describe('Soru Bankası dersleri', () => {
  it('yedi ders tanınır ve sıraları bellidir', () => {
    expect(BANKA_DERSLERI.map((d) => d.id)).toEqual(['matematik', 'fizik', 'kimya', 'biyoloji', 'tarih', 'cografya', 'edebiyat'])
    expect(BANKA_DERSLERI.map((d) => d.onek)).toEqual(['mat', 'fzk', 'kim', 'byl', 'trh', 'cog', 'trk'])
  })

  it('Edebiyat konu programında Türkçe dersine karşılık gelir', () => {
    expect(programDersi('edebiyat')).toBe('turkce')
    expect(programDersi('biyoloji')).toBe('biyoloji')
  })

  it('konu kimliğinden dersi önekle çözer', () => {
    expect(konuDersi('mat9-mantik')).toBe('matematik')
    expect(konuDersi('fzk10-akim')).toBe('fizik')
    expect(konuDersi('kim9-adlandirma')).toBe('kimya')
    expect(konuDersi('byl9-onem')).toBe('biyoloji')
    expect(konuDersi('byl10-hucre')).toBe('biyoloji')
    expect(konuDersi('byl11-sinir')).toBe('biyoloji')
    expect(konuDersi('trh9-fayda')).toBe('tarih')
    expect(konuDersi('trh10-siyasi')).toBe('tarih')
    expect(konuDersi('trh11-lale')).toBe('tarih')
    expect(konuDersi('cog10-tektonik')).toBe('cografya')
    expect(konuDersi('cog11-iklim')).toBe('cografya')
    expect(konuDersi('trk9-ses')).toBe('edebiyat')
    expect(konuDersi('trk10-destan')).toBe('edebiyat')
    expect(konuDersi('trk11-roman')).toBe('edebiyat')
    expect(konuDersi('bilinmeyen')).toBe('matematik')
    expect(konuDersi(undefined)).toBe('matematik')
  })

  it('ders adını döndürür', () => {
    expect(dersAdi('matematik')).toBe('Matematik')
    expect(dersAdi('fizik')).toBe('Fizik')
    expect(dersAdi('kimya')).toBe('Kimya')
    expect(dersAdi('biyoloji')).toBe('Biyoloji')
    expect(dersAdi('tarih')).toBe('Tarih')
    expect(dersAdi('cografya')).toBe('Coğrafya')
    expect(dersAdi('edebiyat')).toBe('Edebiyat')
  })

  it('kayıttan ders tercihini çözer', () => {
    expect(bankaDersiCoz('tarih')).toBe('tarih')
    expect(bankaDersiCoz('cografya')).toBe('cografya')
    expect(bankaDersiCoz('edebiyat')).toBe('edebiyat')
    expect(bankaDersiCoz('biyoloji')).toBe('biyoloji')
    expect(bankaDersiCoz('kimya')).toBe('kimya')
    expect(bankaDersiCoz('fizik')).toBe('fizik')
    expect(bankaDersiCoz('matematik')).toBe('matematik')
    expect(bankaDersiCoz('gecersiz')).toBe('matematik')
    expect(bankaDersiCoz(null)).toBe('matematik')
  })
})

describe('Soru Bankası dizinleri', () => {
  it.each([['tarih', 'trh'], ['cografya', 'cog'], ['edebiyat', 'trk']] as const)('%s konuları veriliyse yüklenir, verisizse yakında görünür', (ders, onek) => {
    const siniflar = BANKA_DIZINLERI[ders]
    expect(siniflar.map((s) => s.sinif)).toEqual([9, 10, 11])
    for (const sinif of siniflar) {
      const konular = sinif.temalar.flatMap((tema) => tema.konular)
      expect(konular.some((konu) => konu.sayi > 0)).toBe(true)
      for (const konu of konular) {
        expect(konu.id).toMatch(new RegExp(`^${onek}${sinif.sinif}-`))
        expect(bankaKonusuBul(konu.id)).toBe(konu)
        // sayı ile yükleyici birlikte gelir: verisiz konu "yakında" kalır
        expect(konu.yukle === undefined).toBe(konu.sayi === 0)
      }
    }
  })

  it('biyoloji 9, 10, 11 sınıfları dizinde yer alır', () => {
    const siniflar = BANKA_DIZINLERI.biyoloji
    expect(siniflar.map((s) => s.sinif)).toEqual([9, 10, 11])
    for (const sinif of siniflar) {
      expect(sinif.temalar.length).toBeGreaterThan(0)
    }
  })

  // Zaman aşımı geniş: tüm veri dosyalarını tarıyor, dört derste veri büyüdü.
  it('biyoloji konularının soru sayısı veri dosyasıyla aynıdır; verisi olmayan sıfırdır', async () => {
    const tumu = BANKA_DIZINLERI.biyoloji.flatMap((s) => s.temalar).flatMap((t) => t.konular)
    expect(tumu.length).toBeGreaterThan(0)
    let verili = 0
    for (const konu of tumu) {
      if (konu.yukle) {
        verili++
        const { default: sorular } = await konu.yukle()
        expect(sorular.length, konu.id).toBeGreaterThan(0)
        expect(konu.sayi, konu.id).toBe(sorular.length)
        for (const soru of sorular) expect(soru.konu, konu.id).toBe(konu.id)
      } else {
        expect(konu.sayi, konu.id).toBe(0)
      }
    }
    expect(verili).toBeGreaterThan(0)
  }, 120_000)

  it('biyoloji konusu kimlikle bulunabilir', async () => {
    const konu = bankaKonusuBul('byl9-onem')
    expect(konu).toBeDefined()
    expect(konu?.ad).toBe('Biyolojinin Önemi')
    expect(konu?.yukle).toBeDefined()
    const { default: sorular } = await konu!.yukle!()
    expect(sorular.length).toBeGreaterThan(0)
    expect(konu?.sayi).toBe(sorular.length)
  })
})
