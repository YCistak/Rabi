import { beforeEach, describe, expect, it, vi } from 'vitest'
import { gorevBildirimleriniEsitle } from './bildirim'
import { gorevBildirimKimligi } from './gorev-bildirimi'
import type { Gorev } from './yapilacaklar'

const yerli = vi.hoisted(() => ({
  izin: vi.fn<() => Promise<{ display: string }>>(),
  bekleyen: vi.fn<() => Promise<{ notifications: { id: number }[] }>>(),
  iptal: vi.fn(),
  planla: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
}))
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: yerli.izin, getPending: yerli.bekleyen,
    cancel: yerli.iptal, schedule: yerli.planla,
  },
}))

const gorev: Gorev = {
  id: 'g1', metin: 'Kimya', gun: '2026-12-26', saat: '14:30',
  kategori: 'tekrar', renk: 'turuncu', sure: null, bitti: false, yildiz: false,
}
const an = (dakika: number, saniye = 0) => new Date(2026, 11, 26, 14, dakika, saniye)
const erken = () => an(20)

function izinBeklet() {
  let basla!: () => void
  let bitir!: (sonuc: { display: string }) => void
  const basladi = new Promise<void>((coz) => { basla = coz })
  yerli.izin.mockImplementationOnce(() => {
    basla()
    return new Promise((coz) => { bitir = coz })
  })
  return { basladi, bitir: () => bitir({ display: 'granted' }) }
}

beforeEach(() => {
  vi.resetAllMocks()
  yerli.izin.mockResolvedValue({ display: 'granted' })
  yerli.bekleyen.mockResolvedValue({ notifications: [] })
  yerli.iptal.mockResolvedValue(undefined)
  yerli.planla.mockResolvedValue(undefined)
})

describe('görev bildirimleri eşitlemesi', () => {
  it('izin beklerken vakti geçen bildirimi kurmaz', async () => {
    let simdi = an(24, 57)
    const izin = izinBeklet()
    const plan = gorevBildirimleriniEsitle([gorev], true, () => simdi)
    await izin.basladi
    simdi = an(25, 1)
    izin.bitir()
    await plan
    expect(yerli.planla).not.toHaveBeenCalled()
  })

  it('izin beklerken silinen görevi yeniden planlamaz', async () => {
    const izin = izinBeklet()
    const ilk = gorevBildirimleriniEsitle([gorev], true, erken)
    await izin.basladi
    const son = gorevBildirimleriniEsitle([], true, erken)
    izin.bitir()
    await Promise.all([ilk, son])
    expect(yerli.planla).not.toHaveBeenCalled()
  })

  it('peş peşe değişiklikte yalnızca son görevin saatini planlar', async () => {
    const ilk = gorevBildirimleriniEsitle([gorev], true, erken)
    const son = gorevBildirimleriniEsitle([{ ...gorev, saat: '15:30' }], true, erken)
    await Promise.all([ilk, son])
    expect(yerli.planla).toHaveBeenCalledOnce()
    expect(yerli.planla.mock.calls[0][0].notifications[0].schedule.at).toEqual(new Date(2026, 11, 26, 15, 25))
  })

  it('native plan kurulurken kapatılan bildirimleri sonra iptal eder, diğer kimliklere dokunmaz', async () => {
    const id = gorevBildirimKimligi(gorev.id)
    let basla!: () => void
    let bitir!: () => void
    const basladi = new Promise<void>((coz) => { basla = coz })
    yerli.planla.mockImplementationOnce(() => {
      basla()
      return new Promise<void>((coz) => { bitir = coz })
    })
    const ilk = gorevBildirimleriniEsitle([gorev], true, erken)
    await basladi
    const son = gorevBildirimleriniEsitle([gorev], false, erken)
    yerli.bekleyen.mockResolvedValue({ notifications: [{ id }, { id: 1 }, { id: 2 }, { id: 4211 }] })
    bitir()
    await Promise.all([ilk, son])
    expect(yerli.iptal).toHaveBeenCalledExactlyOnceWith({ notifications: [{ id }] })
    expect(yerli.planla).toHaveBeenCalledOnce()
  })
})
