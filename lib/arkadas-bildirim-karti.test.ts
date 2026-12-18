import { describe, expect, it } from 'vitest'
import { ERTELEME_GUN, bildirimKartiGosterilsin, ertelemeKaydi } from './arkadas-bildirim-karti'

const simdi = 1_800_000_000_000
const temel = { cevrimici: true, izin: 'sorulabilir' as const, kayit: null, simdi }

describe('bildirimKartiGosterilsin', () => {
  it('çevrimiçi, izin sorulabilir ve kayıt yokken gösterir', () => {
    expect(bildirimKartiGosterilsin(temel)).toBe(true)
  })
  it('çevrimdışıyken, verilmiş izinde, kalıcı retde ve eklenti yokken göstermez', () => {
    expect(bildirimKartiGosterilsin({ ...temel, cevrimici: false })).toBe(false)
    expect(bildirimKartiGosterilsin({ ...temel, izin: 'verildi' })).toBe(false)
    expect(bildirimKartiGosterilsin({ ...temel, izin: 'reddedildi' })).toBe(false)
    expect(bildirimKartiGosterilsin({ ...temel, izin: 'yok' })).toBe(false)
  })
  it("'Şimdi değil'den sonra 7 gün göstermez, sonra yine gösterir", () => {
    const kayit = ertelemeKaydi(simdi)
    expect(bildirimKartiGosterilsin({ ...temel, kayit, simdi: simdi + (ERTELEME_GUN * 86_400_000 - 1) })).toBe(false)
    expect(bildirimKartiGosterilsin({ ...temel, kayit, simdi: simdi + ERTELEME_GUN * 86_400_000 })).toBe(true)
  })
  it('bozuk kayıt yok sayılır', () => {
    expect(bildirimKartiGosterilsin({ ...temel, kayit: '{' })).toBe(true)
    expect(bildirimKartiGosterilsin({ ...temel, kayit: '{"erteleMs":"x"}' })).toBe(true)
  })
})
