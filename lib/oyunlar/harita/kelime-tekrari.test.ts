import { describe, expect, it } from 'vitest'
import { kelimeAkisCevapla, kelimeCevapla, kelimeOturumu, kelimeSiradaki, kelimeTekrariOku, kelimeTekrariYaz } from './kelime-tekrari'
import type { HaritaTur } from './tip'

const rnd = () => 0.5
const ids = (turlar: readonly HaritaTur[]) => turlar.map((t) => t.kimlik!)
const havuz: HaritaTur[] = Array.from({ length: 150 }, (_, n) => ({
  tur: 'sec',
  kimlik: 'kelime' + String.fromCharCode(97 + Math.floor(n / 26), 97 + n % 26),
  soru: 'Test', aciklama: 'Test', parcalar: [], dogru: [],
}))

describe('İngilizce kelime tekrar planı', () => {
  it('ilk turda yeni ve sık görülen 10 farklı kelime seçer', () => {
    const tur = kelimeOturumu(havuz, kelimeTekrariOku(null), rnd)
    expect(tur).toHaveLength(10)
    expect(new Set(ids(tur)).size).toBe(10)
    expect(tur.every((k) => havuz.indexOf(k) < 100)).toBe(true)
  })

  it('yanlışlar gelecek tura girer, doğru erken gelmez, tekrar sayısı üçü aşmaz', () => {
    const veri = kelimeTekrariOku(null)
    const ilk = ids(kelimeOturumu(havuz, veri, rnd))
    ilk.forEach((id, i) => kelimeCevapla(veri, id, 1, i >= 7))
    const ikinci = ids(kelimeOturumu(havuz, veri, rnd))
    const tekrar = ikinci.filter((id) => ilk.includes(id))
    expect(ikinci).toHaveLength(10)
    expect(tekrar).toHaveLength(3)
    expect(tekrar.every((id) => ilk.slice(0, 7).includes(id))).toBe(true)
    ikinci.forEach((id) => kelimeCevapla(veri, id, 2, true))
    const ucuncu = ids(kelimeOturumu(havuz, veri, rnd))
    expect(ucuncu.filter((id) => ilk.includes(id) || ikinci.includes(id))).toHaveLength(3)
    // En erken vadeli yedi yanlış bitince doğru bilinenler de tekrar edilir.
    ucuncu.forEach((id) => kelimeCevapla(veri, id, 3, true))
    const dorduncu = ids(kelimeOturumu(havuz, veri, rnd))
    expect(dorduncu.some((id) => ilk.slice(7).includes(id))).toBe(true)
  })

  it('başarı aralığı büyütür, yanlış sıfırlar, cihaz kaydı sonucu korur', () => {
    const veri = kelimeTekrariOku(null)
    const id = havuz[0].kimlik!
    kelimeCevapla(veri, id, 1, true)
    expect(veri.kartlar.get(id)).toEqual([1, 3])
    kelimeCevapla(veri, id, 3, true)
    expect(veri.kartlar.get(id)).toEqual([2, 8])
    kelimeCevapla(veri, id, 8, false)
    expect(veri.kartlar.get(id)).toEqual([0, 9])
    const geri = kelimeTekrariOku(kelimeTekrariYaz(veri))
    expect(geri).toEqual(veri)
    expect(ids(kelimeOturumu(havuz, geri, rnd))).toContain(id)
    expect(kelimeTekrariOku('bozuk').kartlar.size).toBe(0)
  })

  it('bekleyen tekrarlar çoksa 5 tekrar + 5 yeni kart seçer', () => {
    const veri = kelimeTekrariOku(null)
    const bilinen = new Set(ids(havuz.slice(0, 40)))
    for (const id of bilinen) kelimeCevapla(veri, id, 1, false)
    const secilen = ids(kelimeOturumu(havuz, veri, rnd))
    expect(secilen).toHaveLength(10)
    expect(secilen.filter((id) => bilinen.has(id))).toHaveLength(5)
  })

  it('yeni kart yoksa vadesi gelmeyenleri öne çekmez', () => {
    const veri = kelimeTekrariOku(null)
    for (const id of ids(havuz)) kelimeCevapla(veri, id, 3, true)
    const [ilk] = ids(havuz)
    kelimeCevapla(veri, ilk, 3, false)
    expect(ids(kelimeOturumu(havuz, veri, rnd))).toEqual([ilk])
  })
})

describe('Soru bazlı sonsuz kelime akışı', () => {
  it('yanlış kart 3 ara soru bekler; ilk doğru kart daha geç döner', () => {
    const veri = kelimeTekrariOku(null)
    const ilk = kelimeSiradaki(havuz, veri, rnd)!
    expect(ilk).toBe(kelimeSiradaki(havuz, veri, rnd))
    expect(veri.sonTur).toBe(0)
    kelimeAkisCevapla(veri, ilk.kimlik!, false)
    const ara = Array.from({ length: 3 }, () => {
      const s = kelimeSiradaki(havuz, veri, rnd)!
      kelimeAkisCevapla(veri, s.kimlik!, true)
      return s
    })
    expect(new Set(ara).size).toBe(3)
    expect(ara).not.toContain(ilk)
    expect(kelimeSiradaki(havuz, veri, rnd)).toBe(ilk)
    kelimeAkisCevapla(veri, ilk.kimlik!, true)
    expect(veri.kartlar.get(ilk.kimlik!)).toEqual([1, 19])
    for (let i = 0; i < 13; i++) {
      const s = kelimeSiradaki(havuz, veri, rnd)!
      expect(s).not.toBe(ilk)
      kelimeAkisCevapla(veri, s.kimlik!, true)
    }
    expect(veri.sonTur).toBe(18)
    for (let i = 0; i < 12; i++) {
      const s = kelimeSiradaki(havuz, veri, rnd)!
      kelimeAkisCevapla(veri, s.kimlik!, true)
      if (s === ilk) break
    }
    expect(veri.kartlar.get(ilk.kimlik!)?.[0]).toBe(2)
    expect(veri.kartlar.get(ilk.kimlik!)?.[1]).toBe(veri.sonTur + 34)
  })

  it('yarışan yanlış tekrarları yeni sözcüklerle karıştırır', () => {
    const veri = kelimeTekrariOku(null)
    let artArdaTekrar = 0
    let tekrarlar = 0
    const goruldu = new Map<string, number>()
    for (let i = 0; i < 100; i++) {
      const s = kelimeSiradaki(havuz, veri, rnd)!
      const konum = goruldu.get(s.kimlik!)
      if (konum !== undefined) {
        expect(i - konum).toBeGreaterThanOrEqual(4)
        expect(artArdaTekrar++).toBe(0)
        tekrarlar++
      } else {
        artArdaTekrar = 0
      }
      goruldu.set(s.kimlik!, i)
      kelimeAkisCevapla(veri, s.kimlik!, false)
    }
    expect(tekrarlar).toBeGreaterThan(30)
    expect(veri.sonTur).toBe(100)
  })

  it('yeni kartlar bitince akış durmaz, elde yeterli kart varsa yakın üç kart yine bekler', () => {
    const veri = kelimeTekrariOku(null)
    const kucukHavuz = havuz.slice(0, 4)
    const sorulan: string[] = []
    for (let i = 0; i < 43; i++) {
      const secilen = kelimeSiradaki(kucukHavuz, veri, rnd)!
      expect(sorulan).not.toContain(secilen.kimlik)
      sorulan.push(secilen.kimlik!)
      if (sorulan.length > 3) sorulan.shift()
      kelimeAkisCevapla(veri, secilen.kimlik!, true)
    }
    expect(veri.sonTur).toBe(43)
    expect(kelimeSiradaki(kucukHavuz.slice(0, 2), veri, rnd)?.kimlik).not.toBe(sorulan[sorulan.length - 1])
    expect(kelimeSiradaki([], veri, rnd)).toBeUndefined()
  })

  it('eski kayıtları kaybetmeden bir kere taşır ve v2 yeniden açılsa da saat ilerlemez', () => {
    const onceki = kelimeTekrariOku(JSON.stringify({ sonTur: 3, kartlar: [[havuz[0].kimlik, 0, 4], [havuz[1].kimlik, 2, 8]] }))
    kelimeSiradaki(havuz, onceki, rnd)
    expect(onceki.sonTur).toBe(30)
    expect(onceki.kartlar.get(havuz[0].kimlik!)).toEqual([0, 31])
    expect(onceki.kartlar.get(havuz[1].kimlik!)).toEqual([2, 71])
    const s = kelimeSiradaki(havuz, onceki, rnd)!
    kelimeAkisCevapla(onceki, s.kimlik!, false)
    const geri = kelimeTekrariOku(kelimeTekrariYaz(onceki))
    expect(geri).toEqual(onceki)
    expect(kelimeSiradaki(havuz, geri, rnd)?.kimlik).not.toBe(s.kimlik)
    expect(geri.sonTur).toBe(31)
  })

  it('10 bin kart ve yakın 3 yanıt sınırını hem bellekte hem kayıtta korur', () => {
    const veri = kelimeTekrariOku(null)
    const id = (n: number) => 'kelime' + String.fromCharCode(97 + Math.floor(n / 676), 97 + Math.floor(n / 26) % 26, 97 + n % 26)
    for (let i = 0; i <= 10_000; i++) kelimeAkisCevapla(veri, id(i), true)
    expect(veri.kartlar.size).toBe(10_000)
    expect(veri.kartlar.has(id(0))).toBe(false)
    expect(veri.kartlar.has(id(10_000))).toBe(true)
    expect(veri.akis?.yakin).toEqual([id(9998), id(9999), id(10_000)])
    expect(kelimeTekrariOku(kelimeTekrariYaz(veri))).toEqual(veri)
  })
})
