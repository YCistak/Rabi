import { describe, expect, it } from 'vitest'
import { devamsizlikDonemOzetleri } from './devamsizlik'
import type { Devamsizlik } from './types'

function kayit(tarih: string, tur: Devamsizlik['tur'] = 'ozursuz', yarimGun = false): Devamsizlik {
  return { id: tarih, tarih, tur, yarimGun }
}

describe('devamsizlikDonemOzetleri', () => {
  it('geçmiş bir güne kayıt eklerken form eski, ana kart güncel ders yılını sayar', () => {
    const kayitlar = [
      kayit('2025-09-12', 'ozurlu'),
      kayit('2026-08-28', 'ozursuz', true),
      kayit('2026-09-01'),
    ]
    const once = devamsizlikDonemOzetleri(kayitlar, '2026-09-02', '2026-08-31')
    expect(once.guncel).toMatchObject({ ozursuzKalan: 9, ozurluKalan: 29 })
    expect(once.secilen).toMatchObject({ ozursuzKalan: 9.5, ozurluKalan: 28.5 })

    const sonra = devamsizlikDonemOzetleri(
      [...kayitlar, kayit('2026-08-31')], '2026-09-02', '2026-08-31',
    )
    expect(sonra.guncel).toEqual(once.guncel)
    expect(sonra.secilen).toMatchObject({ ozursuzKalan: 8.5, ozurluKalan: 27.5 })
  })

  it('seçilen gün bugünün ders yılındaysa iki alan aynı hakkı gösterir', () => {
    const ozet = devamsizlikDonemOzetleri(
      [kayit('2026-08-31'), kayit('2026-09-01', 'ozurlu', true)],
      '2026-09-03', '2026-09-02',
    )
    expect(ozet.guncel).toMatchObject({ ozursuzKalan: 10, ozurluKalan: 29.5 })
    expect(ozet.secilen).toEqual(ozet.guncel)
  })
})
