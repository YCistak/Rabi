import { describe, expect, it } from 'vitest'
import { OYUNLAR } from '../../oyunlar/tanim'
import { OYUN_KIMLIKLERI_KURAL } from '../sozlesme/arkadas-yollar'
import { adliRekorlar } from './rekor-adi'

describe('arkadaş kartı rekor adları', () => {
  it('özete giren her oyunun adı var, her oyun özete girebiliyor', () => {
    const oyunlar = OYUNLAR.map((o) => o.id).sort()
    expect([...OYUN_KIMLIKLERI_KURAL].sort()).toEqual(oyunlar)
    for (const id of OYUN_KIMLIKLERI_KURAL) {
      expect(adliRekorlar([{ oyun: id, dogru: 1 }]), id).toEqual([{ oyun: id, ad: OYUNLAR.find((o) => o.id === id)!.ad, dogru: 1 }])
    }
  })

  it('ders kimliği ya da bilinmeyen oyun ham kimlik olarak yazılmaz, satır düşer', () => {
    expect(adliRekorlar([
      { oyun: 'tarih', dogru: 12 },
      { oyun: 'antlasma', dogru: 9 },
      { oyun: 'yenioyun', dogru: 3 },
    ])).toEqual([{ oyun: 'antlasma', ad: 'Tarihî Antlaşmalar', dogru: 9 }])
  })
})
