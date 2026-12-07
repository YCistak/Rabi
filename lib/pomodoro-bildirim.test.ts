import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pomodoroIptal, pomodoroPlanla } from './bildirim'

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

beforeEach(() => {
  vi.resetAllMocks()
  yerli.izin.mockResolvedValue({ display: 'granted' })
  yerli.iptal.mockResolvedValue(undefined)
  yerli.planla.mockResolvedValue(undefined)
})

describe('Pomodoro bitiş bildirimi', () => {
  it('izin bekleyen eski plan, duraklatma sonrası bildirim oluşturmaz', async () => {
    let izinVer!: () => void
    yerli.izin.mockImplementationOnce(() => new Promise((coz) => {
      izinVer = () => coz({ display: 'granted' })
    }))
    const plan = pomodoroPlanla(Date.now() + 60_000, false)
    await pomodoroIptal()
    izinVer()
    await plan
    expect(yerli.planla).not.toHaveBeenCalled()
    expect(yerli.iptal).toHaveBeenCalledOnce()
  })

  it('native yazım sürerken iptali yazımdan sonra uygular', async () => {
    let tamamla!: () => void
    yerli.planla.mockImplementationOnce(() => new Promise((coz) => { tamamla = coz }))
    const plan = pomodoroPlanla(Date.now() + 60_000, false)
    await vi.waitFor(() => expect(yerli.planla).toHaveBeenCalledOnce())
    const iptal = pomodoroIptal()
    expect(yerli.iptal).toHaveBeenCalledTimes(1)
    tamamla()
    await Promise.all([plan, iptal])
    expect(yerli.iptal).toHaveBeenCalledTimes(2)
    expect(yerli.iptal.mock.invocationCallOrder.at(-1)!).toBeGreaterThan(yerli.planla.mock.invocationCallOrder[0])
  })

  it('peş peşe başlatmada son bitiş zamanını kullanır', async () => {
    let izinVer!: () => void
    yerli.izin.mockImplementationOnce(() => new Promise((coz) => {
      izinVer = () => coz({ display: 'granted' })
    }))
    const ilkBitis = Date.now() + 60_000
    const sonBitis = ilkBitis + 90_000
    const ilk = pomodoroPlanla(ilkBitis, false)
    await pomodoroPlanla(sonBitis, true)
    izinVer()
    await ilk
    expect(yerli.planla).toHaveBeenCalledOnce()
    expect(yerli.planla.mock.calls[0][0].notifications[0].schedule.at.getTime()).toBe(sonBitis)
  })
})
