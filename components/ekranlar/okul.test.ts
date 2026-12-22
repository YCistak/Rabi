import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OkulEkrani } from './okul'
import { VARSAYILAN_AYARLAR } from '@/lib/depo'
import type { OkulYili } from '@/lib/types'

const bosEylem = () => {}
function ekran(yillar: OkulYili[], elleObp: number | null = null) {
  return renderToStaticMarkup(createElement(OkulEkrani, {
    yillar, setYillar: bosEylem, hazir: true,
    ayarlar: { ...VARSAYILAN_AYARLAR, buYilSinif: 13, elleObp },
    setAyarlar: bosEylem,
  }))
}
const notlar = [9, 10, 11, 12].map(sinif => ({ id: String(sinif), sinif, ortalama: 80 }))

describe('Okul Notları ekranındaki yıl sayısı', () => {
  it('hiç yıl notu yokken dört yılın tamamlandığını söylemez', () => {
    const html = ekran([])
    expect(html).toContain('0 / 4')
    expect(html).toContain('henüz not girilmedi')
    expect(html).not.toContain('dört yıl tamam')
  })
  it('doğrudan girilen OBP’yi dört yıl notu girilmiş gibi saymaz', () => {
    const html = ekran([], 400)
    expect(html).toContain('0 / 4')
    expect(html).toContain('OBP doğrudan girildi')
    expect(html).not.toContain('dört yıl tamam')
  })
  it('doğrudan OBP ve eski notlar varsa gerçek yıl sayısını gösterir', () => {
    const html = ekran(notlar.slice(0, 2), 400)
    expect(html).toContain('2 / 4')
    expect(html).toContain('OBP doğrudan girildi')
  })
  it('notlardan hesaplanırken eksik ve tam yıl durumunu ayırır', () => {
    expect(ekran(notlar.slice(0, 2))).toContain('eksik yıllar tahmin edilir')
    expect(ekran(notlar)).toContain('dört yıl tamam')
  })
})
