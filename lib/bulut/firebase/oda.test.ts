import { describe, expect, it } from 'vitest'
import { BulutHatasi } from '../hata'
import { odaHatasiniEsle } from './oda'

describe('odaHatasiniEsle', () => {
  it('RTDB (alt çizgili) ve Firestore (tireli) izin hataları "yetki" olur', () => {
    expect(odaHatasiniEsle({ code: 'PERMISSION_DENIED', message: 'PERMISSION_DENIED: Permission denied' }).kod).toBe('yetki')
    expect(odaHatasiniEsle({ code: 'permission-denied' }).kod).toBe('yetki')
  })

  it('çevrimdışı ve zaman aşımı "cevrimdisi" olur', () => {
    expect(odaHatasiniEsle(new Error('Client is offline.')).kod).toBe('cevrimdisi')
    expect(odaHatasiniEsle(new BulutHatasi('cevrimdisi', 'x')).kod).toBe('cevrimdisi')
  })

  it('bilinmeyen hata ortak eşlemeye düşer; BulutHatasi olduğu gibi geçer', () => {
    expect(odaHatasiniEsle({ code: 'garip' }).kod).toBe('bilinmeyen')
    const h = new BulutHatasi('zatenVar', 'z')
    expect(odaHatasiniEsle(h)).toBe(h)
  })
})
