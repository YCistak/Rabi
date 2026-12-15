import { describe, expect, it } from 'vitest'
import { jetonKaydiniCoz, jetonYazilmaliMi } from './istek-anlik'

describe('arkadaşlık isteği cihaz jetonu', () => {
  it('jeton ya da hesap değişince yazılır, aynıysa yazılmaz', () => {
    expect(jetonYazilmaliMi(null, 'A', 'f1')).toBe(true)
    expect(jetonYazilmaliMi({ uid: 'A', fcm: 'f1' }, 'A', 'f1')).toBe(false)
    expect(jetonYazilmaliMi({ uid: 'A', fcm: 'f1' }, 'A', 'f2')).toBe(true)
    expect(jetonYazilmaliMi({ uid: 'A', fcm: 'f1' }, 'B', 'f1')).toBe(true)
  })

  it('bozuk kayıt yok sayılır', () => {
    expect(jetonKaydiniCoz(null)).toBeNull()
    expect(jetonKaydiniCoz('{')).toBeNull()
    expect(jetonKaydiniCoz('{"uid":1}')).toBeNull()
    expect(jetonKaydiniCoz('{"uid":"A","fcm":"f"}')).toEqual({ uid: 'A', fcm: 'f' })
  })
})
