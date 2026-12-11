import { describe, expect, it } from 'vitest'
import { panoDenemeSerileri, panoKaynagi } from './calisma-panosu'
import { HAZIR_SABLONLAR } from './sablonlar'
import { konuKimligi, uniteler } from './kaynak-takibi/konular'
import type { Deneme } from './types'
import type { Kaynak } from './kaynak-takibi/kaynak'

function deneme(id: string, sablonId: string, tarih: string, dogru: number, yanlis = 0): Deneme {
  return { id, ad: id, sablonId, tarih, sonuclar: [{ dersId: 'matematik', dogru, yanlis }] }
}

describe('Çalışma Panosu', () => {
  it('AYT alanlarını karıştırmaz, eşit tarihte kayıt sırasını ve eksi neti korur', () => {
    const seriler = panoDenemeSerileri([
      deneme('say-1', 'ayt-say', '2026-11-30', 0, 4),
      deneme('ea-1', 'ayt-ea', '2026-12-01', 18),
      deneme('say-2', 'ayt-say', '2026-12-01', 20),
      deneme('silinmis', 'silinmis-sablon', '2026-12-02', 30),
    ], HAZIR_SABLONLAR)
    expect(seriler.map((seri) => seri.sablon.id)).toEqual(['ayt-say', 'ayt-ea'])
    expect(seriler[0].kayitlar.map(({ id, net, fark }) => [id, net, fark])).toEqual([
      ['say-1', -1, null], ['say-2', 20, 21],
    ])
    expect(seriler[1].kayitlar[0].fark).toBeNull()
  })

  it('son dört kaydı gösterir ama ilk görünür kaydın gerçek farkını korur', () => {
    const kayitlar = panoDenemeSerileri(Array.from({ length: 5 }, (_, i) =>
      deneme(String(i), 'tyt', '2026-12-01', i)), HAZIR_SABLONLAR)[0].kayitlar
    expect(kayitlar.map(({ id, fark }) => [id, fark])).toEqual([
      ['1', 1], ['2', 1], ['3', 1], ['4', 1],
    ])
    expect(panoDenemeSerileri([], HAZIR_SABLONLAR)).toEqual([])
  })

  it('sadece gerçekten ilerleme olan yarım kaynakları gün bazında döndürür', () => {
    const konular = uniteler(9, 'matematik').flatMap((unite) => unite.konular.map(konuKimligi))
    const kitap: Kaynak = { id: 'a', ad: 'Birinci kitap', sinif: 9, ders: 'matematik', eklenme: '2026-11-30', bitenler: [konular[0]] }
    const liste = [kitap, { ...kitap, id: 'b' }, { ...kitap, id: 'c', bitenler: konular }, { ...kitap, id: 'd', bitenler: ['tanimsiz'] }]
    const ilk = panoKaynagi(liste, '2026-12-07')
    expect(ilk?.biten).toBe(1)
    expect(panoKaynagi(liste, '2026-12-07')).toEqual(ilk)
    expect(panoKaynagi(liste, '2026-12-08')?.kaynak.id).not.toBe(ilk?.kaynak.id)
    expect(panoKaynagi([liste[2], liste[3]], '2026-12-07')).toBeNull()
  })
})
