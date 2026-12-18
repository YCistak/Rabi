import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGuncelleme } from './guncelleme-kolu'

const { tamamla, halYaz } = vi.hoisted(() => ({ tamamla: vi.fn(), halYaz: vi.fn() }))

vi.mock('@capacitor/core', () => ({
  registerPlugin: () => ({ tamamla }),
}))
vi.mock('./platform', () => ({ androidMu: () => true, iosMu: () => false }))
vi.mock('react', () => ({
  useState: () => ['indirildi', halYaz],
  useEffect: () => {},
  useCallback: (islem: () => void) => islem,
}))

describe('indirilen güncellemeyi kurma', () => {
  beforeEach(() => vi.resetAllMocks())

  it('Play kurulum isteğini kabul edince bekler', async () => {
    tamamla.mockResolvedValue({ baslatildi: true })
    useGuncelleme().onYenidenBaslat()
    expect(halYaz).toHaveBeenCalledWith('kuruluyor')
    await vi.waitFor(() => expect(tamamla).toHaveBeenCalledOnce())
    await Promise.resolve()
    expect(halYaz).toHaveBeenCalledTimes(1)
  })

  it.each(['Play reddetti', 'köprü hatası'])('%s: tekrar denemeye izin verir', async (hata) => {
    if (hata === 'Play reddetti') tamamla.mockResolvedValue({ baslatildi: false })
    else tamamla.mockRejectedValue(new Error(hata))
    useGuncelleme().onYenidenBaslat()
    expect(halYaz).toHaveBeenCalledWith('kuruluyor')
    await vi.waitFor(() => expect(halYaz).toHaveBeenCalledTimes(2))
    const kurtar = halYaz.mock.calls[1][0]
    expect(kurtar('kuruluyor')).toBe('indirildi')
    expect(kurtar('kapali')).toBe('kapali')
    expect(kurtar('hazir')).toBe('hazir')
  })
})
