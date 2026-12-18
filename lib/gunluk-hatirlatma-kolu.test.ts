import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useGunlukHatirlatma } from './gunluk-hatirlatma-kolu'

const yerli = vi.hoisted(() => ({
  izin: vi.fn<() => Promise<{ display: string }>>(),
  izinIste: vi.fn(),
  iptal: vi.fn(),
  planla: vi.fn(),
}))
const react = vi.hoisted(() => ({ onceki: undefined as readonly unknown[] | undefined }))

// React'in etki bağımlılıklarını karşılaştırma davranışını cihaz olmadan izle.
vi.mock('react', () => ({
  useEffect: (etki: () => void, bagimliliklar: readonly unknown[]) => {
    const onceki = react.onceki
    react.onceki = bagimliliklar
    if (!onceki || bagimliliklar.some((deger, i) => !Object.is(deger, onceki[i]))) etki()
  },
}))
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, isPluginAvailable: () => true },
}))
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: yerli.izin,
    requestPermissions: yerli.izinIste,
    cancel: yerli.iptal,
    schedule: yerli.planla,
  },
}))

const secenekler = {
  hazir: true, acik: true, saat: 20, dakika: 30, bugunIso: '2026-12-07',
  gunlukKayitlar: [], yanlisSorular: [], denemeVar: false,
}

beforeEach(() => {
  react.onceki = undefined
  vi.resetAllMocks()
  yerli.izin.mockResolvedValue({ display: 'denied' })
})

describe('günlük hatırlatma öne gelince', () => {
  it('aynı gün telefon ayarlarından izin verildiyse yeniden planlar', async () => {
    useGunlukHatirlatma({ ...secenekler, gorunur: true })
    await vi.waitFor(() => expect(yerli.izin).toHaveBeenCalledOnce())
    expect(yerli.planla).not.toHaveBeenCalled()

    useGunlukHatirlatma({ ...secenekler, gorunur: false })
    yerli.izin.mockResolvedValue({ display: 'granted' })
    expect(yerli.izin).toHaveBeenCalledOnce()

    useGunlukHatirlatma({ ...secenekler, gorunur: true })
    await vi.waitFor(() => expect(yerli.planla).toHaveBeenCalledOnce())
    expect(yerli.izin).toHaveBeenCalledTimes(2)
    expect(yerli.izinIste).not.toHaveBeenCalled()
  })

  it('kapalı hatırlatmayı öne dönünce geri açmaz', async () => {
    useGunlukHatirlatma({ ...secenekler, acik: false, gorunur: false })
    useGunlukHatirlatma({ ...secenekler, acik: false, gorunur: true })
    await vi.waitFor(() => expect(yerli.iptal).toHaveBeenCalledTimes(2))
    expect(yerli.izin).not.toHaveBeenCalled()
    expect(yerli.planla).not.toHaveBeenCalled()
  })
})
