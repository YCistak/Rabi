import { describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { BellekDepo } from '../bellek/depo'
import { basarisiz } from '../hata'
import { bellekDurumDeposu } from './durum'
import { SenkronMotoru } from './motor'

function kurulum() {
  const saat = { simdi: Date.parse('2026-06-10T09:00:00Z') }
  const depo = new BellekDepo(() => saat.simdi)
  const durumDeposu = bellekDurumDeposu()
  const yerel = new Map<string, string>()
  const motor = new SenkronMotoru({
    uid: 'deneme', depo, durumDeposu, izinVar: () => true, saat: () => saat.simdi,
    yerel: { oku: (k) => yerel.get(k) ?? null, yaz: (k, ham) => void yerel.set(k, ham) },
  })
  const degistir = (bolum: string) => {
    saat.simdi += 1000
    yerel.set(ANAHTARLAR.hedef, JSON.stringify({ bolum }))
    motor.degisti(ANAHTARLAR.hedef)
    return saat.simdi
  }
  const oburCihaz = (bolum: string) => {
    saat.simdi += 1000
    depo.disaridanYaz('hedef', JSON.stringify({ bolum }))
  }
  const bulutHedefi = () => JSON.parse(depo.belge('hedef')?.icerik ?? 'null')
  return { motor, depo, durumDeposu, degistir, oburCihaz, bulutHedefi, saat, yerel }
}

describe('ağ işlemi sürerken değişim damgaları', () => {
  it('başarılı eski yükleme, bu sırada kaydedilen daha yeni hedefi eski saymaz', async () => {
    const { motor, depo, degistir, oburCihaz, bulutHedefi } = kurulum()
    degistir('İlk hedef')
    await motor.gonder()
    degistir('Önceki hedef')
    let sonDegisim = 0
    const yaz = depo.yazToplu.bind(depo)
    vi.spyOn(depo, 'yazToplu').mockImplementationOnce(async (belgeler) => {
      const sonuc = await yaz(belgeler)
      oburCihaz('Diğer cihazdaki hedef')
      sonDegisim = degistir('En yeni hedef')
      return sonuc
    })
    expect((await motor.gonder()).tur).toBe('tamam')
    const damga = motor.durum().degisim.hedef
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(bulutHedefi()).toEqual({ bolum: 'En yeni hedef' })
    expect(damga).toBe(sonDegisim)
    expect(motor.durum().bulutYeni).toEqual({})
  })

  it('ağ hatası da bekleme sırasında yapılan değişimin damgasını silmez', async () => {
    const { motor, depo, degistir, oburCihaz, bulutHedefi } = kurulum()
    degistir('İlk hedef')
    await motor.gonder()
    degistir('Önceki hedef')
    let sonDegisim = 0
    vi.spyOn(depo, 'yazToplu').mockImplementationOnce(async () => {
      oburCihaz('Diğer cihazdaki hedef')
      sonDegisim = degistir('En yeni hedef')
      return basarisiz('cevrimdisi', 'Bağlantı kesildi.')
    })
    expect((await motor.gonder()).tur).toBe('cevrimdisi')
    const damga = motor.durum().degisim.hedef
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(bulutHedefi()).toEqual({ bolum: 'En yeni hedef' })
    expect(damga).toBe(sonDegisim)
  })

  it('eski aday yeni değişimin damgasıyla bulutun üzerine yazılmaz; yeni aday sonraki turda gider', async () => {
    const { motor, depo, degistir, oburCihaz, bulutHedefi } = kurulum()
    degistir('İlk hedef')
    await motor.gonder()
    degistir('Önceki hedef')
    oburCihaz('Diğer cihazdaki hedef')
    const oku = depo.oku.bind(depo)
    vi.spyOn(depo, 'oku').mockImplementationOnce(async (a, y) => {
      const sonuc = await oku(a, y)
      degistir('En yeni hedef')
      return sonuc
    })
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(bulutHedefi()).toEqual({ bolum: 'Diğer cihazdaki hedef' })
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(bulutHedefi()).toEqual({ bolum: 'En yeni hedef' })
  })

  it('yükleme sırasında başka bir anahtara eklenen ilk değişim damgası kalır', async () => {
    const { motor, depo, degistir, saat, yerel } = kurulum()
    degistir('İlk hedef')
    let sonDegisim = 0
    const yaz = depo.yazToplu.bind(depo)
    vi.spyOn(depo, 'yazToplu').mockImplementationOnce(async (belgeler) => {
      sonDegisim = ++saat.simdi
      yerel.set(ANAHTARLAR.denemeler, JSON.stringify([{ id: 'd1', tarih: '2026-06-11' }]))
      motor.degisti(ANAHTARLAR.denemeler)
      return yaz(belgeler)
    })
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(motor.durum().degisim.denemeler).toBe(sonDegisim)
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(JSON.parse(depo.belge('denemeler', 2026)?.icerik ?? 'null')).toEqual([{ id: 'd1', tarih: '2026-06-11' }])
  })
})
