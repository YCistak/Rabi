import { afterEach, describe, expect, it, vi } from 'vitest'
import { bulutAcikMi } from './bayrak'

afterEach(() => vi.unstubAllEnvs())

describe('çevrimiçi derleme bayrağı', () => {
  it('varsayılan kapalı', () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '')
    expect(bulutAcikMi()).toBe(false)
  })

  it('yalnız "1" açar', () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', 'true')
    expect(bulutAcikMi()).toBe(false)
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
    expect(bulutAcikMi()).toBe(true)
  })
})
