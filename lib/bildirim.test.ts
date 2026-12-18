import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hatirlatmaIptal, hatirlatmaPlanla, izinDurumu } from './bildirim'

const yerli = vi.hoisted(() => ({
  izin: vi.fn<() => Promise<{ display: string }>>(),
  iptal: vi.fn(),
  planla: vi.fn<(secenek: { notifications: { schedule: { at: Date } }[] }) => Promise<void>>(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
}))
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: { checkPermissions: yerli.izin, cancel: yerli.iptal, schedule: yerli.planla },
}))

const simdi = new Date(2026, 11, 6, 12, 0)

beforeEach(() => {
  vi.resetAllMocks()
  yerli.izin.mockResolvedValue({ display: 'granted' })
  yerli.iptal.mockResolvedValue(undefined)
  yerli.planla.mockResolvedValue(undefined)
})

describe('günlük hatırlatma sırası', () => {
  it('izin beklenirken kapatıldıysa eski hatırlatmayı kurmaz', async () => {
    let izinVer!: () => void
    yerli.izin.mockImplementationOnce(() => new Promise((coz) => {
      izinVer = () => coz({ display: 'granted' })
    }))
    const sira: string[] = []
    yerli.iptal.mockImplementation(async () => { sira.push('iptal') })
    yerli.planla.mockImplementation(async () => { sira.push('planla') })

    const plan = hatirlatmaPlanla({ saat: 17, dakika: 30, bugunGirdiVar: false, simdi })
    await Promise.resolve()
    expect(yerli.izin).toHaveBeenCalledOnce()
    const kapat = hatirlatmaIptal()
    expect(sira).toEqual([])
    izinVer()
    await Promise.all([plan, kapat])
    expect(sira).toEqual(['iptal'])
  })

  it('art arda saat değişiminde son seçilen saati bırakır', async () => {
    const ilk = hatirlatmaPlanla({ saat: 16, dakika: 0, bugunGirdiVar: false, simdi })
    const son = hatirlatmaPlanla({ saat: 20, dakika: 35, bugunGirdiVar: false, simdi })
    await Promise.all([ilk, son])
    expect(yerli.planla).toHaveBeenCalledOnce()
    const sonPlan = yerli.planla.mock.calls.at(-1)?.[0].notifications[0].schedule.at
    expect(sonPlan?.getHours()).toBe(20)
    expect(sonPlan?.getMinutes()).toBe(35)
  })

  it('eklentiye ulaşmış bir planlamayı kapatma isteğiyle sonradan iptal eder', async () => {
    const sira: string[] = []
    let basladi!: () => void
    let bitir!: () => void
    const baslama = new Promise<void>((coz) => { basladi = coz })
    const bitis = new Promise<void>((coz) => { bitir = coz })
    yerli.iptal.mockImplementation(async () => { sira.push('iptal') })
    yerli.planla.mockImplementation(async () => {
      sira.push('planla')
      basladi()
      await bitis
    })
    const plan = hatirlatmaPlanla({ saat: 17, dakika: 30, bugunGirdiVar: false, simdi })
    await baslama
    const kapat = hatirlatmaIptal()
    bitir()
    await Promise.all([plan, kapat])
    expect(sira).toEqual(['iptal', 'planla', 'iptal'])
  })
})

describe('izinDurumu', () => {
  it('işletim sistemi durumunu sadelestirir', async () => {
    yerli.izin.mockResolvedValue({ display: 'granted' })
    expect(await izinDurumu()).toBe('verildi')
    yerli.izin.mockResolvedValue({ display: 'denied' })
    expect(await izinDurumu()).toBe('reddedildi')
    yerli.izin.mockResolvedValue({ display: 'prompt' })
    expect(await izinDurumu()).toBe('sorulabilir')
    yerli.izin.mockResolvedValue({ display: 'prompt-with-rationale' })
    expect(await izinDurumu()).toBe('sorulabilir')
    yerli.izin.mockRejectedValue(new Error('x'))
    expect(await izinDurumu()).toBe('yok')
  })
})
