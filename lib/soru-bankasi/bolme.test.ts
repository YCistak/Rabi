import { describe, expect, it } from 'vitest'
import {
  otoPanelYuksekligi,
  PANEL_BASLIGI,
  PANEL_EN_AZ,
  PANEL_SIKI,
  panelYuksekligi,
  suruklenenYukseklik,
  surukleyinceKapanirMi,
} from './bolme'

describe('bölünmüş ekran paneli', () => {
  it('çözerken karalama en az %45, en çok %55', () => {
    expect(otoPanelYuksekligi('coz', 700, 200)).toBeCloseTo(385)
    expect(otoPanelYuksekligi('coz', 700, 900)).toBeCloseTo(315)
    expect(otoPanelYuksekligi('coz', 700, 380)).toBeCloseTo(700 - 380 * 0.85 - 8)
  })

  it('kısa ekranda da en az başlık + şerit + biraz karalama', () => {
    expect(otoPanelYuksekligi('coz', 400, 800)).toBe(PANEL_EN_AZ)
  })

  it('incelemede uzun soruya yer açılır', () => {
    const h = otoPanelYuksekligi('incele', 700, 900)
    expect(h).toBeGreaterThanOrEqual(PANEL_SIKI)
    expect(h).toBeLessThan(PANEL_EN_AZ)
    expect(otoPanelYuksekligi('incele', 700, 200)).toBeCloseTo(350)
  })

  it('oran px’e çevrilir ve sınırda kalır', () => {
    expect(panelYuksekligi(0.5, 600)).toBe(300)
    expect(panelYuksekligi(0.99, 600)).toBe(516)
    expect(panelYuksekligi(0.1, 600)).toBe(PANEL_SIKI)
  })

  it('sürükleme yukarı büyütür; kısa bırakılan kapanır', () => {
    expect(suruklenenYukseklik(300, -100, 700)).toBe(400)
    expect(suruklenenYukseklik(300, 500, 700)).toBe(PANEL_BASLIGI)
    expect(surukleyinceKapanirMi(100)).toBe(true)
    expect(surukleyinceKapanirMi(200)).toBe(false)
  })
})
