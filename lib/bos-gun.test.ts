import { describe, expect, it } from 'vitest'
import { BOS_GUN_CUMLELERI, bosGunCumlesi } from './bos-gun'

describe('bosGunCumlesi', () => {
  it('soru girildiyse cümle yok', () => {
    expect(bosGunCumlesi('2026-12-18', 5)).toBeNull()
  })

  it('aynı gün hep aynı cümle', () => {
    expect(bosGunCumlesi('2026-12-18', 0)).toBe(bosGunCumlesi('2026-12-18', 0))
  })

  it('sekiz ardışık günde sekiz farklı cümle', () => {
    const cumleler = new Set<string | null>()
    for (let g = 1; g <= 8; g++) {
      cumleler.add(bosGunCumlesi(`2026-12-${String(g).padStart(2, '0')}`, 0))
    }
    expect(cumleler.size).toBe(BOS_GUN_CUMLELERI.length)
  })
})
