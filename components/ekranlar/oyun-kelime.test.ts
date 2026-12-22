import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { KelimeOyunuEkrani } from './oyun-kelime'
import { dersinOyunlari } from '@/lib/oyunlar/tanim'
import { bankayiGuncelle } from '@/lib/oyunlar/banka'

const bosEylem = () => {}
describe('İngilizce oyun ekranı', () => {
  it('Oyunlar > İngilizce altında yalnız Kelime Testi listelenir', () => {
    expect(dersinOyunlari('ingilizce').map(o => o.id)).toEqual(['kelime'])
    const html = renderToStaticMarkup(createElement(KelimeOyunuEkrani, {
      sesAcik: false, bankaSorulari: [], onCevap: bosEylem, onBankaBitti: bosEylem, onCik: bosEylem,
    }))
    expect(html).toContain('10.000 kelime')
    expect(html).toContain('Başla')
    expect(html).toContain('Kelime ve çeviri kaynakları')
  })
  it('bankadaki kelimeyi İngilizce sorup dört Türkçe şık gösterir', () => {
    const banka = bankayiGuncelle([], [{ dogruMu: false, soru: { oyun: 'kelime', kelime: {
      kimlik: 'apple', anlam: 'elma', secenekler: ['elma', 'armut', 'kiraz', 'üzüm'],
    } } }], '2026-12-22')
    const html = renderToStaticMarkup(createElement(KelimeOyunuEkrani, {
      sesAcik: false, bankaSorulari: banka, onCevap: bosEylem, onBankaBitti: bosEylem, onCik: bosEylem,
    }))
    expect(html).toContain('lang="en"')
    expect(html).toContain('apple')
    for (const secenek of ['elma', 'armut', 'kiraz', 'üzüm']) expect(html).toContain(secenek)
    expect(html).toContain('Türkçe karşılığını seç')
    expect(html).not.toContain('Sonraki soru')
  })
})
