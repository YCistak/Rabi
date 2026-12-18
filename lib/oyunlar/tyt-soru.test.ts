import { describe, expect, it } from 'vitest'
import { bankaKimligi, bankayiGuncelle, eskiNoktalamayiTasi, tytdenBanka } from './banka'
import { TYT_YAZIM_VERI } from './tyt-yazim-veri'
import { TYT_NOKTALAMA_VERI } from './tyt-noktalama-veri'
import { satirdanTyt, tytIlerle, tytKimligi, tytSirasi, tytSorusuMu, tytUstalik, type TytIlerleme } from './tyt-soru'
import { tytdenSoru } from './yazim-oyunu'

const yazim = TYT_YAZIM_VERI.map(satirdanTyt)
const noktalama = TYT_NOKTALAMA_VERI.map(satirdanTyt)
const tumu = [...yazim, ...noktalama]

describe('Özgün TYT havuzları', () => {
  it('benzersiz soru, beş farklı şık, tek cevap ve gerekçe içerir', () => {
    expect(yazim.length).toBeGreaterThanOrEqual(70)
    expect(noktalama.length).toBeGreaterThanOrEqual(60)
    expect(new Set(tumu.map((s) => s.id)).size).toBe(tumu.length)
    expect(new Set(tumu.map((s) => s.metin.normalize('NFC'))).size).toBe(tumu.length)
    for (const [oyun, havuz] of [['yazim', yazim], ['noktalama', noktalama]] as const) {
      for (const soru of havuz) {
        expect(tytSorusuMu(soru), soru.id).toBe(true)
        expect(soru.id[0]).toBe(oyun[0])
        const gorunum = tytdenSoru(oyun, soru)
        expect(gorunum.siklar).toHaveLength(5)
        expect(gorunum.siklar.filter((s) => s.dogruMu).map((s) => s.metin)).toEqual([soru.dogru])
      }
    }
  })

  it('yanlış kaydı kimliğe göre sayılır ve bankada asıl şıklarıyla kalır', () => {
    const soru = yazim[0]
    const kayit = tytdenBanka('yazim', soru)
    const banka = bankayiGuncelle([], [{ soru: kayit, dogruMu: false }], '2026-12-17')
    expect(banka[0]).toMatchObject({ id: tytKimligi('yazim', soru.id), soru: kayit })
    expect(bankaKimligi(kayit)).not.toEqual(bankaKimligi(tytdenBanka('yazim', { ...soru, id: 'y-baska' })))
    expect(JSON.parse(JSON.stringify(banka))[0].soru.tyt.yanlislar).toEqual(soru.yanlislar)
    expect(tytSorusuMu({ ...soru, yanlislar: [soru.dogru, ...soru.yanlislar.slice(1)] })).toBe(false)
    expect(eskiNoktalamayiTasi(banka)).toBe(banka)
  })

  it('geçersiz noktalı virgül sorusu eski bankadan çıkarılır', () => {
    const banka = bankayiGuncelle([], [{
      soru: {
        oyun: 'noktalama', dogru: 'Döndüm; fakat geç kaldım.', yanlis: 'Döndüm, fakat geç kaldım.',
        kural: 'noktali-virgul-cumle', isaretler: { yanlis: 'virgul', dogru: 'nokta' },
      },
      dogruMu: false,
    }], '2026-12-17')
    expect(eskiNoktalamayiTasi(banka)).toEqual([])
  })

  it('ilk cevap saklanır; iki farklı günde dört yeni soruda en az %75 gerekir', () => {
    const sorular = yazim.filter((s) => s.kural === yazim[0].kural).slice(0, 8)
    expect(sorular).toHaveLength(8)
    const ilkGun = sorular.slice(0, 4).reduce((a, s, i) => tytIlerle(a, s, '2026-12-17', i < 3), {})
    expect(tytUstalik(sorular, ilkGun)[0]).toMatchObject({ tamam: false, basariliGun: 1 })
    expect(tytIlerle(ilkGun, sorular[3], '2026-12-18', true)).toBe(ilkGun)
    const ikiGun = sorular.slice(4).reduce((a, s) => tytIlerle(a, s, '2026-12-18', true), ilkGun)
    expect(tytUstalik(sorular, ikiGun)[0]).toMatchObject({ tamam: true, basariliGun: 2 })
  })

  it('yeni sorular tükenince gecikmeli telafi ustalığı mümkün kılar', () => {
    const sorular = yazim.filter((s) => s.kural === yazim[0].kural).slice(0, 8)
    const ilk = sorular.slice(0, 4).reduce((a, s) => tytIlerle(a, s, '2026-12-10', false, sorular), {})
    const ikinci = sorular.slice(4).reduce((a, s) => tytIlerle(a, s, '2026-12-11', true, sorular), ilk)
    expect(tytIlerle(ikinci, sorular[0], '2026-12-16', true, sorular)).toBe(ikinci)
    const telafi = sorular.slice(0, 4).reduce<TytIlerleme>((a, s) => tytIlerle(a, s, '2026-12-17', true, sorular), ikinci)
    expect(telafi[sorular[0].id]).toMatchObject({ dogru: false, telafi: { '2026-12-17': true } })
    expect(tytUstalik(sorular, telafi)[0]).toMatchObject({ tamam: true, basariliGun: 2 })
  })

  it('ilk tur kuralları dengeler, kalan yeni soruları sonraki güne ayırır', () => {
    const tarih = '2026-12-17'
    const tur = tytSirasi('yazim', yazim, [], {}, () => 0.4, tarih)
    const konuSayisi = new Set(yazim.map((s) => s.kural)).size
    expect(new Set(tur.slice(0, konuSayisi).map((s) => s.kural)).size).toBe(konuSayisi)
    expect(tur.length).toBe(konuSayisi * 4)
    const cevaplar = tur.reduce((a, s) => tytIlerle(a, s, tarih, true), {})
    const ertesi = tytSirasi('yazim', yazim, [], cevaplar, () => 0.4, '2026-12-18')
    expect(ertesi.slice(0, konuSayisi).every((s) => !Object.hasOwn(cevaplar, s.id))).toBe(true)
    expect(new Set(ertesi.map((s) => s.id)).size).toBe(ertesi.length)
  })
})
