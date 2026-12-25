import { describe, expect, it } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { BellekDepo } from '../bellek/depo'
import { bellekDurumDeposu } from './durum'
import { SenkronMotoru } from './motor'
import { BELGE_EN_COK } from '../sozlesme/yollar'

function kur(veri: Record<string, unknown>, yazilan: number) {
  const zaman = { simdi: Date.parse('2026-06-10T09:00:00') }
  const depo = new BellekDepo(() => zaman.simdi)
  const harita = new Map(Object.entries(veri).map(([k, v]) => [k, JSON.stringify(v)]))
  const durumDeposu = bellekDurumDeposu()
  const motor = new SenkronMotoru({
    uid: 'u1', depo, durumDeposu,
    yerel: { oku: (k) => harita.get(k) ?? null, yaz: (k, v) => void harita.set(k, v) },
    izinVar: () => true, saat: () => zaman.simdi,
  })
  durumDeposu.yaz({ ...motor.durum(), ilkEslesme: true, yazilan })
  return { zaman, depo, harita, durumDeposu, motor }
}

const buyukDeneme = { id: 'd1', tarih: '2025-06-01', ad: 'x'.repeat(BELGE_EN_COK) }

describe('günlük bulut yazma sınırı', () => {
  it('sınırı aşan belge son boş yazma hakkını tüketmez', async () => {
    const { motor, depo, harita } = kur({
      [ANAHTARLAR.denemeler]: [buyukDeneme],
      [ANAHTARLAR.ayarlar]: { ad: 'Cihaz' },
    }, 29)
    expect(await motor.gonder()).toMatchObject({ tur: 'tamam', yazilan: 1, bekleyen: 0 })
    expect(motor.durum().yazilan).toBe(30)
    expect(motor.durum().buyukBelgeler).toEqual(['denemeler-2025'])
    expect(depo.belge('denemeler', 2025)).toBeUndefined()
    expect(JSON.parse(harita.get(ANAHTARLAR.denemeler)!)).toEqual([buyukDeneme])
    expect(JSON.parse(depo.belge('ayarlar')!.icerik)).toEqual({ ad: 'Cihaz' })
  })

  it('gerçek yazma sayısı tavanı aşmaz, kalan küçük belgeler ertesi gün gider', async () => {
    const { motor, depo, zaman } = kur({
      [ANAHTARLAR.denemeler]: [buyukDeneme],
      [ANAHTARLAR.sablonlar]: [],
      [ANAHTARLAR.hedef]: null,
      [ANAHTARLAR.ayarlar]: { ad: 'Cihaz' },
    }, 28)
    expect(await motor.gonder()).toMatchObject({ tur: 'tavan', yazilan: 2, bekleyen: 1 })
    expect(motor.durum().yazilan).toBe(30)
    expect(depo.yazmaSayisi).toBe(2)
    expect(depo.belge('ayarlar')).toBeUndefined()
    const cagri = depo.cagriSayisi
    expect((await motor.gonder()).tur).toBe('tavan')
    expect(depo.cagriSayisi).toBe(cagri)
    zaman.simdi += 24 * 3600 * 1000
    expect(await motor.gonder()).toMatchObject({ tur: 'tamam', yazilan: 1, bekleyen: 0 })
    expect(depo.belge('ayarlar')).toBeDefined()
    expect(depo.belge('denemeler', 2025)).toBeUndefined()
  })

  it('buluttakiyle aynı olduğu için atlanan belge bir yazma hakkı harcamaz', async () => {
    const rozetler = [{ rozetId: 'r1', tarih: '2026-06-01' }]
    const { motor, depo } = kur({
      [ANAHTARLAR.rozetler]: rozetler,
      [ANAHTARLAR.ayarlar]: { ad: 'Cihaz' },
    }, 29)
    depo.disaridanYaz('rozetler', JSON.stringify(rozetler))
    expect(await motor.gonder()).toMatchObject({ tur: 'tamam', yazilan: 1, bekleyen: 0 })
    expect(depo.belge('rozetler')?.surum).toBe(1)
    expect(depo.belge('ayarlar')).toBeDefined()
    expect(motor.durum().yazilan).toBe(30)
  })
})
