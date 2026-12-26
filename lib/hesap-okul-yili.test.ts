import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OkulEkrani } from '@/components/ekranlar/okul'
import { VARSAYILAN_AYARLAR } from './depo'
import { defterKaydi } from './bulut/sozlesme/kayit-defteri'
import { elleObpKilitliMi, obpTahmini, okunanSiniflarinNotlari } from './hesap'
import type { OkulYili } from './types'

const yerel: OkulYili[] = [
  { id: 'y9', sinif: 9, ortalama: 90 },
  { id: 'y10', sinif: 10, ortalama: 80 },
]
const bulut: OkulYili[] = [
  { id: 'b9', sinif: 9, ortalama: 40 },
  { id: 'b10', sinif: 10, ortalama: 50 },
]
function birlestir(y: OkulYili[], b: OkulYili[]) {
  return defterKaydi('okulYillari')!.geriYuklemedeBirlestir(y, b) as OkulYili[]
}

describe('okul notlarında sınıf başına tek ortalama', () => {
  it('bulut birleşimi aynı sınıfı iki kez hesaplatmaz, kayıtlar yerinde kalır', () => {
    const birlesik = birlestir(yerel, bulut)
    const once = JSON.stringify(birlesik)
    expect(birlesik).toHaveLength(4)
    expect(okunanSiniflarinNotlari(birlesik, 12)).toEqual(yerel)
    expect(obpTahmini(birlesik)).toMatchObject({ diplomaNotu: 85, obp: 425, girilenYil: 2, tamMi: false })
    expect(JSON.stringify(birlesik)).toBe(once)
  })

  it('eksik sınıfların notunu korur, dört ayrı sınıf varsa tamam sayar', () => {
    const birlesik = birlestir(yerel, [...bulut,
      { id: 'b11', sinif: 11, ortalama: 70 },
      { id: 'b12', sinif: 12, ortalama: 60 },
    ])
    expect(obpTahmini(birlesik)).toMatchObject({ diplomaNotu: 75, obp: 375, girilenYil: 4, tamMi: true })
    expect(obpTahmini(okunanSiniflarinNotlari(birlesik, 10))).toMatchObject({ obp: 425, girilenYil: 2, tamMi: false })
    expect(birlesik).toHaveLength(6)
  })

  it('geçersiz sınıf ve notlar hesaplanmaz, geçerli sıfır puan kabul edilir', () => {
    const yillar = [
      { id: 'ilkokul', sinif: 8, ortalama: 100 },
      { id: 'mezun', sinif: 13, ortalama: 100 },
      { id: 'kesir', sinif: 10.5, ortalama: 100 },
      { id: 'bozuk', sinif: 9, ortalama: 110 },
      { id: 'negatif', sinif: 10, ortalama: -1 },
      { id: 'bos', sinif: 11, ortalama: NaN },
      { id: 'gecerli', sinif: 9, ortalama: 0 },
      { id: 'gecerli2', sinif: 10, ortalama: 100 },
    ]
    expect(okunanSiniflarinNotlari(yillar, 12).map((y) => y.id)).toEqual(['gecerli', 'gecerli2'])
    expect(obpTahmini(yillar)).toMatchObject({ diplomaNotu: 50, obp: 250, girilenYil: 2, tamMi: false })
    expect(elleObpKilitliMi(yillar.slice(0, 6), null)).toBe(false)
  })

  it('Okul Notları ekranı görünen iki sınıfla aynı OBP ve yıl sayısını gösterir', () => {
    const yillar = okunanSiniflarinNotlari(birlestir(yerel, bulut), 12)
    const html = renderToStaticMarkup(createElement(OkulEkrani, {
      yillar, setYillar: () => {}, setAyarlar: () => {}, hazir: true,
      ayarlar: { ...VARSAYILAN_AYARLAR, buYilSinif: 12, elleObp: null },
    }))
    expect(html).toContain('2 / 4')
    expect(html).toContain('425')
    expect(html).toContain('eksik yıllar tahmin edilir')
    expect(html).not.toContain('dört yıl tamam')
    expect(html).toContain('value="90"')
    expect(html).toContain('value="80"')
  })
})
