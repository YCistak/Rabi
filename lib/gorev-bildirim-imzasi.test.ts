import { describe, expect, it } from 'vitest'
import { gorevBildirimImzasi, gorevBildirimMetni } from './gorev-bildirimi'
import type { Gorev } from './yapilacaklar'

const gorev: Gorev = {
  id: 'g1', gun: '2026-12-27', saat: '12:00', metin: 'Hazırlık',
  kategori: 'tekrar', renk: 'turuncu', bitti: false, yildiz: false, sure: null,
}

describe('görev hatırlatması imzası', () => {
  it('diğer türüne geçildiğinde eski çalışma metnini yeniler', () => {
    // Kimliği değişince değil, metin havuzu değişince de bildirim güncellenmeli.
    const gorevler = Array.from({ length: 20 }, (_, i) => ({ ...gorev, id: 'g' + i }))
    const eski = gorevler.find((g) => gorevBildirimMetni(g).metin !== gorevBildirimMetni({ ...g, kategori: 'diger' }).metin)!
    expect(eski).toBeDefined()
    const yeni = { ...eski, kategori: 'diger' as const }
    expect(gorevBildirimImzasi([eski])).not.toBe(gorevBildirimImzasi([yeni]))
  })

  it('saati, günü, bitişi, adı ve Pomodoro işareti değişince yeniler', () => {
    const imza = gorevBildirimImzasi([gorev])
    for (const degisiklik of [
      { saat: '13:00' }, { gun: '2026-12-28' }, { bitti: true },
      { metin: 'Tekrar' }, { pomodoro: true },
    ]) expect(gorevBildirimImzasi([{ ...gorev, ...degisiklik }])).not.toBe(imza)
  })

  it('süre, yıldız ve renk değişince gereksiz eşitlemez', () => {
    expect(gorevBildirimImzasi([{ ...gorev, sure: 30, yildiz: true, renk: 'mavi', pomodoro: false }]))
      .toBe(gorevBildirimImzasi([gorev]))
  })
})
