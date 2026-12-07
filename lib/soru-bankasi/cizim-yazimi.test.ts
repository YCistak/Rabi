import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cizimOturumunuHazirla, cizimYazimiKur } from './cizim-yazimi'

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

describe('çizim açılışı', () => {
  it('başarısız okumadan sonra hazır saymaz ve yeniden denemeyi kabul eder', async () => {
    const hazir = vi.fn()
    const hata = vi.fn()
    cizimOturumunuHazirla(async () => { throw new Error('IndexedDB') }, hazir, hata)
    await Promise.resolve()
    expect(hata).toHaveBeenCalledOnce()
    expect(hazir).not.toHaveBeenCalled()

    cizimOturumunuHazirla(async () => ({ 0: ['eski'] }), hazir, hata)
    await Promise.resolve()
    expect(hazir).toHaveBeenCalledExactlyOnceWith({ 0: ['eski'] })
  })

  it('hızlı çıkıştan sonra geç açılan çizimleri uygulamaz', async () => {
    const hazir = vi.fn()
    const hata = vi.fn()
    const iptal = cizimOturumunuHazirla(async () => ({ 0: ['eski'] }), hazir, hata)
    iptal()
    await Promise.resolve()
    expect(hazir).not.toHaveBeenCalled()
    expect(hata).not.toHaveBeenCalled()
  })
})
