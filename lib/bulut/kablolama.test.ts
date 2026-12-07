import { afterEach, describe, expect, it, vi } from 'vitest'
import { kimlikSaglayiciAl } from './kablolama'

afterEach(() => vi.unstubAllEnvs())

describe('kablolama', () => {
  it('bayrak kapalıyken hiçbir adapter yüklenmez (Firebase import edilmez)', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '0')
    expect(await kimlikSaglayiciAl()).toBeNull()
  })

  it('bayrak tanımsızken de kapalı sayılır', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '')
    expect(await kimlikSaglayiciAl()).toBeNull()
  })
})
