import { describe, expect, it } from 'vitest'
import { BellekRizaDeposu } from './bellek/riza'
import { RIZA_SURUMU, rizaGecerliMi, rizaKarari, rizaVer } from './riza'

const SIMDI = new Date('2026-12-07T10:00:00.000Z')

describe('rıza akışı', () => {
  it('yaş seçilmeden ya da KVKK kutusu işaretlenmeden eksik kalır', () => {
    expect(rizaKarari({ yas: null, veliOnayi: true, kvkkOnayi: true }).sonuc).toBe('eksik')
    expect(rizaKarari({ yas: '18+', veliOnayi: false, kvkkOnayi: false }).sonuc).toBe('eksik')
  })

  it('13 yaş altı reddedilir; kutular işaretli olsa da kayıt yazılmaz', () => {
    const depo = new BellekRizaDeposu()
    const karar = rizaVer(depo, 'u1', { yas: '13-alti', veliOnayi: true, kvkkOnayi: true }, SIMDI)
    expect(karar.sonuc).toBe('ret')
    expect(depo.oku('u1')).toBeNull()
  })

  it('13–17 veli onayı olmadan tamamlanmaz, onayla tamamlanır', () => {
    const depo = new BellekRizaDeposu()
    expect(rizaVer(depo, 'u1', { yas: '13-17', veliOnayi: false, kvkkOnayi: true }, SIMDI).sonuc).toBe('eksik')
    expect(depo.oku('u1')).toBeNull()
    const karar = rizaVer(depo, 'u1', { yas: '13-17', veliOnayi: true, kvkkOnayi: true }, SIMDI)
    expect(karar.sonuc).toBe('tamam')
    expect(depo.oku('u1')).toEqual({ surum: RIZA_SURUMU, tarih: SIMDI.toISOString(), yasGrubu: '13-17', veliOnayi: true })
  })

  it('18+ veli onayı istemez; kayıtta veli onayı false', () => {
    const depo = new BellekRizaDeposu()
    rizaVer(depo, 'u1', { yas: '18+', veliOnayi: false, kvkkOnayi: true }, SIMDI)
    expect(depo.oku('u1')).toMatchObject({ yasGrubu: '18+', veliOnayi: false, surum: RIZA_SURUMU })
  })

  it('rıza hesaba bağlıdır: başka hesap rıza vermemiş sayılır', () => {
    const depo = new BellekRizaDeposu()
    rizaVer(depo, 'u1', { yas: '18+', veliOnayi: false, kvkkOnayi: true }, SIMDI)
    expect(rizaGecerliMi(depo.oku('u1'))).toBe(true)
    expect(rizaGecerliMi(depo.oku('u2'))).toBe(false)
  })

  it('eski sürüm ya da veli onayı eksik 13–17 kaydı geçersizdir', () => {
    const iyi = { surum: RIZA_SURUMU, tarih: SIMDI.toISOString(), yasGrubu: '18+' as const, veliOnayi: false }
    expect(rizaGecerliMi({ ...iyi, surum: RIZA_SURUMU - 1 })).toBe(false)
    expect(rizaGecerliMi({ ...iyi, yasGrubu: '13-17' })).toBe(false)
    expect(rizaGecerliMi(null)).toBe(false)
  })
})
