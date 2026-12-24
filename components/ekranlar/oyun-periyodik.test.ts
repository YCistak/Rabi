import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CevapAlani } from './oyun-periyodik'
import { elementBul, tipteSoruKur } from '@/lib/oyunlar/periyodik'
import { ELEMENTLER, hucreVarMi } from '@/lib/oyunlar/periyodik-havuzu'

describe('Periyodik Tablo Avı yönlendirmesi', () => {
  it('havuzda olmayan gerçek elementleri yok saymak yerine seçilemeyen kutuları açıklar', () => {
    // 3. grup 4. periyot gerçek bir hücre; ancak Skandiyum soru havuzunda yok.
    expect(hucreVarMi(3, 4)).toBe(true)
    expect(ELEMENTLER.some((e) => e.grup === 3 && e.periyot === 4)).toBe(false)
    const html = renderToStaticMarkup(createElement(CevapAlani, {
      soru: tipteSoruKur(elementBul('Ca')!, 'bul'),
      geriBildirim: null,
      onSec: () => {},
    }))
    expect(html).toContain('Sembolsüz kutular bu oyunda seçilmez.')
    expect(html).not.toContain('Boş kutularda element yok.')
  })
})
