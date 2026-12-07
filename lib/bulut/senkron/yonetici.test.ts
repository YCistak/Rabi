import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { BellekDepo } from '../bellek/depo'
import { bellekDurumDeposu } from './durum'
import { SenkronMotoru } from './motor'
import { depoDegisti } from './olay'
import { ACILIS_GECIKMESI, DEGISIKLIK_GECIKMESI, SenkronYoneticisi, type Zamanlayici } from './yonetici'

afterEach(() => vi.unstubAllEnvs())

function sahteZaman() {
  let simdi = Date.parse('2026-06-10T09:00:00')
  const isler: Array<{ id: number; at: number; fn: () => void }> = []
  let sayac = 0
  const z: Zamanlayici & { ilerle: (ms: number) => Promise<void>; bekleyen: () => number[] } = {
    kur: (fn, ms) => {
      sayac += 1
      isler.push({ id: sayac, at: simdi + ms, fn })
      return sayac
    },
    iptal: (id) => {
      const i = isler.findIndex((x) => x.id === id)
      if (i >= 0) isler.splice(i, 1)
    },
    simdi: () => simdi,
    async ilerle(ms) {
      simdi += ms
      for (;;) {
        isler.sort((a, b) => a.at - b.at)
        const ilk = isler[0]
        if (!ilk || ilk.at > simdi) break
        isler.shift()
        ilk.fn()
        await new Promise((r) => setTimeout(r, 0))
      }
    },
    bekleyen: () => isler.map((x) => x.at - simdi),
  }
  return z
}

function kur() {
  const z = sahteZaman()
  const depo = new BellekDepo(() => z.simdi())
  const harita = new Map<string, string>([[ANAHTARLAR.ayarlar, '{"ad":"A"}']])
  const motor = new SenkronMotoru({
    uid: 'u1',
    depo,
    yerel: { oku: (k) => harita.get(k) ?? null, yaz: (k, v) => void harita.set(k, v) },
    durumDeposu: bellekDurumDeposu(),
    izinVar: () => true,
    saat: () => z.simdi(),
  })
  const y = new SenkronYoneticisi(z, false)
  return { z, depo, motor, y, harita }
}

describe('senkron yöneticisi (zamanlama)', () => {
  it('açılışta kısa gecikmeyle bir gönderim; değişiklikten en erken 60 sn sonra tek gönderim', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
    const { z, depo, motor, y, harita } = kur()
    y.baslat(motor, 'u1')
    await z.ilerle(ACILIS_GECIKMESI)
    expect(depo.yazmaSayisi).toBe(1)
    expect(y.durum().tur).toBe('acik')
    harita.set(ANAHTARLAR.ayarlar, '{"ad":"B"}')
    depoDegisti(ANAHTARLAR.ayarlar)
    await z.ilerle(30_000)
    harita.set(ANAHTARLAR.ayarlar, '{"ad":"C"}')
    depoDegisti(ANAHTARLAR.ayarlar)
    await z.ilerle(30_000)
    expect(depo.yazmaSayisi).toBe(2)
    expect(depo.belge('ayarlar')?.icerik).toBe('{"ad":"C"}')
    y.durdur()
  })

  it('çevrimdışında üstel geri çekilme, kotada saatlik yerel denetim', async () => {
    const { z, depo, motor, y } = kur()
    depo.cevrimdisi = true
    y.baslat(motor, 'u1')
    await z.ilerle(ACILIS_GECIKMESI)
    expect(y.durum().tur).toBe('cevrimdisi')
    expect(z.bekleyen()).toEqual([1000])
    await z.ilerle(1000)
    expect(z.bekleyen()).toEqual([2000])
    depo.cevrimdisi = false
    depo.kalanYazma = 0
    await z.ilerle(2000)
    expect(y.durum().tur).toBe('kota')
    expect(y.durum().mesaj).toContain('yarın')
    expect(z.bekleyen()).toEqual([3_600_000])
    y.durdur()
    expect(y.durum().tur).toBe('kapali')
    expect(z.bekleyen()).toEqual([])
  })

  it('durdurulmuş yönetici değişiklik olayını dinlemez', async () => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
    const { z, depo, motor, y } = kur()
    y.baslat(motor, 'u1')
    y.durdur()
    depoDegisti(ANAHTARLAR.ayarlar)
    await z.ilerle(DEGISIKLIK_GECIKMESI * 2)
    expect(depo.cagriSayisi).toBe(0)
  })
})
