import { describe, expect, it, vi } from 'vitest'
import { YenilemeKapisi } from './yenileme-kapisi'

describe('YenilemeKapisi', () => {
  it('uygulama boşken yenileme hemen çalışır', () => {
    const k = new YenilemeKapisi()
    const yenile = vi.fn()
    k.iste(yenile)
    expect(yenile).toHaveBeenCalledTimes(1)
  })

  it('kurulum/tanıtım sürerken bekler, bitince bir kez çalışır', () => {
    const k = new YenilemeKapisi()
    const yenile = vi.fn()
    k.mesguliyet(true)
    k.iste(yenile)
    expect(yenile).not.toHaveBeenCalled()
    expect(k.bekliyorMu()).toBe(true)
    k.mesguliyet(true)
    expect(yenile).not.toHaveBeenCalled()
    k.mesguliyet(false)
    expect(yenile).toHaveBeenCalledTimes(1)
    k.mesguliyet(false)
    expect(yenile).toHaveBeenCalledTimes(1)
    expect(k.bekliyorMu()).toBe(false)
  })

  it('art arda gelen istekler tek yenilemeye iner', () => {
    const k = new YenilemeKapisi()
    const a = vi.fn()
    const b = vi.fn()
    k.mesguliyet(true)
    k.iste(a)
    k.iste(b)
    k.mesguliyet(false)
    expect(a).not.toHaveBeenCalled()
    expect(b).toHaveBeenCalledTimes(1)
  })
})
