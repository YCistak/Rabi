import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { KullaniciAdiAdimi } from './kullanici-adi-adimi'

function ciz(kayitliAd: string) {
  return renderToStaticMarkup(
    createElement(KullaniciAdiAdimi, { kayitliAd, mesgul: false, adKoy: async () => null }),
  )
}

describe('kullanıcı adı adımı', () => {
  it('atlama düğmesi yok: ad seçilmeden ilerlenemez', () => {
    const html = ciz('Ayşe')
    expect(html).not.toContain('Sonra seçerim')
    expect(html.match(/<button/g)?.length).toBe(1)
  })

  it('alan boşken Devam kapalı', () => {
    const html = ciz('')
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled/)
  })
})
