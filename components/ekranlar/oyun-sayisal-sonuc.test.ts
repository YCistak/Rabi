import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SonucGorunumu as AciSonucu } from './oyun-aci'
import { SonucGorunumu as IslemSonucu } from './oyun-islem'
import { turOzeti } from '@/lib/oyunlar/tur'
import type { AciSorusu } from '@/lib/oyunlar/aci'
import type { IslemSorusu } from '@/lib/oyunlar/islem'
import type { BildirimKolu } from '@/components/hata-bildir'

const bosEylem = () => {}
const bildir: BildirimKolu = {
  bildirimler: [], sinirda: false, izin: 'sorulmadi',
  onBildir: bosEylem, onSebep: bosEylem, onIzin: bosEylem,
}
const ortak = {
  rekor: 0, bankaTuru: false, mod: 'ani-olum' as const,
  elendi: 'yanlis' as const, onTekrar: bosEylem, onCik: bosEylem, bildir,
}

function sonucKur<T>(soru: T) {
  const verilenler = [
    { soru, dogruMu: false, pas: true },
    { soru, dogruMu: true },
    { soru, dogruMu: false },
    { soru, dogruMu: false },
  ]
  return {
    ozet: turOzeti(verilenler), yeniRekor: false,
    paslar: verilenler.filter((c) => !c.dogruMu).map((c) => c.pas === true),
  }
}

describe('Sayısal oyunların tur sonu', () => {
  it('Açı Tamamlama süre dolmasını pas geçmekten ayırır', () => {
    const soru: AciSorusu = { kural: 'z', a: 40, b: null, cevap: 40 }
    const sonuc = sonucKur(soru)
    const html = renderToStaticMarkup(createElement(AciSonucu, {
      ...ortak, sonuc, girdiler: ['', '', '12'],
    }))
    expect(html.match(/Pas geçtin/g)).toHaveLength(1)
    expect(html.match(/Süre doldu/g)).toHaveLength(1)
    expect(html).toContain('12°')
  })

  it('Zihinden İşlem süre dolmasını pas geçmekten ayırır', () => {
    const soru: IslemSorusu = { tur: 'toplama', metin: '20 + 20', sonuc: 40 }
    const sonuc = sonucKur(soru)
    const html = renderToStaticMarkup(createElement(IslemSonucu, {
      ...ortak, sonuc, girdiler: ['', '', '12'], turler: ['toplama'],
    }))
    expect(html.match(/Pas geçtin/g)).toHaveLength(1)
    expect(html.match(/Süre doldu/g)).toHaveLength(1)
    expect(html).toContain('>12<')
  })
})
