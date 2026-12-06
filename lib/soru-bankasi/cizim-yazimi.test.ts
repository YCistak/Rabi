import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cizimYazimiKur } from './cizim-yazimi'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('bekleyen çizim kaydı', () => {
  it('hızla çıkarken son çizimi beklemeden, yalnız bir kez yazar', () => {
    const kuyruk = cizimYazimiKur(() => true)
    const eski = vi.fn()
    const son = vi.fn()
    kuyruk.planla(eski)
    kuyruk.planla(son)
    vi.advanceTimersByTime(100)
    expect(son).not.toHaveBeenCalled()
    kuyruk.yaz()
    vi.runAllTimers()
    expect(eski).not.toHaveBeenCalled()
    expect(son).toHaveBeenCalledOnce()
  })

  it('test kapandıysa bekleyen çizim geri yazılmaz', () => {
    let acik = true
    const kuyruk = cizimYazimiKur(() => acik)
    const islem = vi.fn()
    kuyruk.planla(islem)
    acik = false
    kuyruk.yaz()
    expect(islem).not.toHaveBeenCalled()
  })

  it('baştan başlatılan testin bekleyen kaydı iptal edilir', () => {
    const kuyruk = cizimYazimiKur(() => true)
    const islem = vi.fn()
    kuyruk.planla(islem)
    kuyruk.iptal()
    kuyruk.yaz()
    vi.runAllTimers()
    expect(islem).not.toHaveBeenCalled()
  })
})
