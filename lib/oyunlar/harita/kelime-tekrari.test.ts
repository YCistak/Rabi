import { describe, expect, it } from 'vitest'
import { kelimeCevapla, kelimeOturumu, kelimeTekrariOku, kelimeTekrariYaz } from './kelime-tekrari'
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
