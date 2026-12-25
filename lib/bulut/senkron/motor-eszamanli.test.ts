import { describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { BellekDepo } from '../bellek/depo'
import { bellekDurumDeposu } from './durum'
import { SenkronMotoru } from './motor'

const seans = (id: string, baslangic: string) => ({ id, baslangic, dakika: 25 })
const tur = (tarih: string) => ({ tarih, oyun: 'ses', saniye: 30, dogru: 3 })
const rozet = (rozetId: string) => ({ rozetId, tarih: '2026-06-01' })

function kurulum(anahtar: keyof typeof ANAHTARLAR, veri: unknown) {
  const saat = { simdi: Date.parse('2026-06-10T09:00:00Z') }
  const depo = new BellekDepo(() => saat.simdi)
  const yerelAnahtar = ANAHTARLAR[anahtar]
  const harita = new Map([[yerelAnahtar, JSON.stringify(veri)]])
  const durumDeposu = bellekDurumDeposu()
  const motor = new SenkronMotoru({
    uid: 'deneme', depo, durumDeposu, izinVar: () => true, saat: () => saat.simdi,
    yerel: {
      oku: (k) => harita.get(k as typeof yerelAnahtar) ?? null,
      yaz: (k, ham) => void harita.set(k as typeof yerelAnahtar, ham),
    },
  })
  durumDeposu.yaz({ ...motor.durum(), ilkEslesme: true })
  return {
    motor, depo,
    yerelDegistir: (yeni: unknown) => {
      harita.set(yerelAnahtar, JSON.stringify(yeni))
      saat.simdi += 1000
      motor.degisti(yerelAnahtar)
    },
    yerelDeger: () => JSON.parse(harita.get(yerelAnahtar)!),
    bulutDeger: (yil?: number) => JSON.parse(depo.belge(anahtar, yil)?.icerik ?? 'null'),
  }
}

describe('bulut okunurken yeni yerel kayıt', () => {
  it.each([
    { anahtar: 'pomodoroGecmis', yil: 2026, ilk: [seans('a', '2026-06-01T08:00:00Z')], yeni: [seans('b', '2026-06-02T08:00:00Z')], bulut: [seans('c', '2026-06-03T08:00:00Z')] },
    { anahtar: 'oyunGecmisi', yil: undefined, ilk: [tur('2026-06-01T09:00:00Z')], yeni: [tur('2026-06-02T09:00:00Z')], bulut: [tur('2026-06-03T09:00:00Z')] },
    { anahtar: 'rozetler', yil: undefined, ilk: [rozet('a')], yeni: [rozet('b')], bulut: [rozet('c')] },
  ] as const)('$anahtar: ağ beklerken eklenen kayıt korunur', async ({ anahtar, yil, ilk, yeni, bulut }) => {
    const { motor, depo, yerelDegistir, yerelDeger, bulutDeger } = kurulum(anahtar, ilk)
    depo.disaridanYaz(anahtar, JSON.stringify(bulut), yil)
    const oku = depo.oku.bind(depo)
    vi.spyOn(depo, 'oku').mockImplementationOnce(async (a, y) => {
      const sonuc = await oku(a, y)
      yerelDegistir([...ilk, ...yeni])
      return sonuc
    })
    expect((await motor.gonder()).tur).toBe('tamam')
    const beklenen = [...ilk, ...yeni, ...bulut]
    expect(yerelDeger()).toEqual(beklenen)
    expect(bulutDeger(yil)).toEqual(beklenen)
    expect((await motor.gonder()).tur).toBe('degisiklikYok')
  })

  it('yeni arşiv ayını korur', async () => {
    const ilk = { '2026-01': { ay: '2026-01' } }
    const yeni = { ...ilk, '2026-02': { ay: '2026-02' } }
    const bulut = { '2025-12': { ay: '2025-12' } }
    const { motor, depo, yerelDegistir, yerelDeger, bulutDeger } = kurulum('aylikOzetler', ilk)
    depo.disaridanYaz('aylikOzetler', JSON.stringify(bulut))
    const oku = depo.oku.bind(depo)
    vi.spyOn(depo, 'oku').mockImplementationOnce(async (a, y) => {
      const sonuc = await oku(a, y)
      yerelDegistir(yeni)
      return sonuc
    })
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(yerelDeger()).toEqual({ ...bulut, ...yeni })
    expect(bulutDeger()).toEqual({ ...bulut, ...yeni })
  })

  it('sürüm çakışmasından yeniden denenirken hem yeni yerel hem yeni bulut kaydı kalır', async () => {
    const a = seans('a', '2026-06-01T08:00:00Z')
    const b = seans('b', '2026-06-02T08:00:00Z')
    const c = seans('c', '2026-06-03T08:00:00Z')
    const d = seans('d', '2026-06-04T08:00:00Z')
    const eski = seans('eski', '2025-12-31T08:00:00Z')
    const { motor, depo, yerelDegistir, yerelDeger, bulutDeger } = kurulum('pomodoroGecmis', [a])
    depo.disaridanYaz('pomodoroGecmis', JSON.stringify([b]), 2026)
    const yaz = depo.yazToplu.bind(depo)
    vi.spyOn(depo, 'yazToplu').mockImplementationOnce(async (belgeler) => {
      depo.disaridanYaz('pomodoroGecmis', JSON.stringify([b, d]), 2026)
      yerelDegistir([eski, ...yerelDeger(), c])
      return yaz(belgeler)
    })
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(yerelDeger()).toEqual([eski, a, b, c, d])
    expect(bulutDeger(2026)).toEqual([a, b, c, d])
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(bulutDeger(2025)).toEqual([eski])
  })
})
