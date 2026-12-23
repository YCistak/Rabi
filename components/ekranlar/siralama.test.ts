import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SiralamaEkrani } from './siralama'
import { VARSAYILAN_AYARLAR } from '@/lib/depo'
import { HAZIR_SABLONLAR } from '@/lib/sablonlar'
import type { PuanTuru } from '@/lib/types'

function bosEkran(tur: PuanTuru) {
  return renderToStaticMarkup(createElement(SiralamaEkrani, {
    denemeler: [], sablonlar: HAZIR_SABLONLAR, okulYillari: [],
    ayarlar: { ...VARSAYILAN_AYARLAR, puanTuru: tur },
  }))
}

describe('Sıralama Hesapla boş ekranı', () => {
  it.each(['say', 'ea', 'soz'] as const)('%s alanında tek denemenin yeterli olduğunu söyler', (tur) => {
    const html = bosEkran(tur)
    expect(html).toContain('bir TYT veya AYT denemesi yeterli')
    expect(html).not.toContain('bir TYT ve bir AYT')
  })
  it('dil alanında ikinci oturumu YDT olarak gösterir', () => {
    const html = bosEkran('dil')
    expect(html).toContain('bir TYT veya YDT denemesi yeterli')
    expect(html).not.toContain('AYT denemesi')
  })
})
