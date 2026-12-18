import { describe, expect, it } from 'vitest'
import { BellekRizaDeposu } from './bellek/riza'
import { RIZA_SURUMU, kabulKaydet, rizaGecerliMi } from './riza'

const SIMDI = new Date('2026-12-07T10:00:00.000Z')

describe('yasal kabul kaydı', () => {
  it('girişte sürüm ve tarihle yazılır', () => {
    const depo = new BellekRizaDeposu()
    kabulKaydet(depo, 'u1', SIMDI)
    expect(depo.oku('u1')).toEqual({ surum: RIZA_SURUMU, tarih: SIMDI.toISOString() })
    expect(rizaGecerliMi(depo.oku('u1'))).toBe(true)
  })

  it('geçerli kayıt varsa üzerine yazılmaz (ilk kabul tarihi kalır)', () => {
    const depo = new BellekRizaDeposu()
    kabulKaydet(depo, 'u1', SIMDI)
    kabulKaydet(depo, 'u1', new Date('2027-01-01T00:00:00.000Z'))
    expect(depo.oku('u1')?.tarih).toBe(SIMDI.toISOString())
  })

  it('kabul hesaba bağlıdır: başka hesap kabul etmemiş sayılır', () => {
    const depo = new BellekRizaDeposu()
    kabulKaydet(depo, 'u1', SIMDI)
    expect(rizaGecerliMi(depo.oku('u2'))).toBe(false)
  })

  it('eski sürüm ya da boş kayıt geçersizdir; yeni sürümde yeniden yazılır', () => {
    const depo = new BellekRizaDeposu()
    depo.yaz('u1', { surum: RIZA_SURUMU - 1, tarih: SIMDI.toISOString() })
    expect(rizaGecerliMi(depo.oku('u1'))).toBe(false)
    expect(rizaGecerliMi(null)).toBe(false)
    kabulKaydet(depo, 'u1', SIMDI)
    expect(rizaGecerliMi(depo.oku('u1'))).toBe(true)
  })
})
