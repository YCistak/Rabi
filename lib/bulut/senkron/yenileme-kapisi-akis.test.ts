import { describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { BellekDepo } from '../bellek/depo'
import { bellekDurumDeposu } from './durum'
import { SenkronMotoru } from './motor'
import { yerelUygulayiciOlustur } from './yerel-uygula'
import { YenilemeKapisi } from './yenileme-kapisi'
import { DEGISIKLIK_GECIKMESI, SenkronYoneticisi } from './yonetici'

describe('otomatik birleşim çalışma oturumunu kesmez', () => {
  it('ekranın meşguliyetini son anda tekrar sorgular', () => {
    const k = new YenilemeKapisi()
    expect(k.uygunMu()).toBe(true)
    k.mesguliyet(true)
    expect(k.uygunMu()).toBe(false)
    k.mesguliyet(false)
    expect(k.uygunMu()).toBe(true)
  })

  it.each([[false, false], [true, false], [false, true], [true, true]])(
    'ilk eşleşme=%s, hazırlık sırasında meşgul=%s: uygulamadan bekler ve yeniden dener',
    async (ilkEslesme, hazirlikta) => {
    const simdi = Date.parse('2026-06-10T09:00:00')
    const depo = new BellekDepo(() => simdi)
    const harita = new Map<string, string>([[ANAHTARLAR.ayarlar, JSON.stringify({ ad: 'Cihaz' })]])
    const durumDeposu = bellekDurumDeposu()
    const motor = new SenkronMotoru({
      uid: 'u1', depo, durumDeposu,
      yerel: { oku: (k) => harita.get(k) ?? null, yaz: (k, v) => void harita.set(k, v) },
      izinVar: () => true, saat: () => simdi,
    })
    depo.disaridanYaz('ayarlar', JSON.stringify({ ad: 'Bulut' }))
    if (ilkEslesme) durumDeposu.yaz({ ...motor.durum(), ilkEslesme: true, degisim: { ayarlar: simdi - 60_000 } })
    const kur = vi.fn((_fn: () => void, _ms: number) => 1)
    const y = new SenkronYoneticisi({ kur, iptal: () => {}, simdi: () => simdi }, false)
    let mesgul = !hazirlikta
    let ilkHazirlik = true
    const birlesti = vi.fn()
    const uygulayici = vi.fn(async () => yerelUygulayiciOlustur({
      saklama: { getItem: (k) => harita.get(k) ?? null, setItem: (k, v) => void harita.set(k, v), removeItem: (k) => void harita.delete(k) },
      oncekiniSakla: async () => {
        if (ilkHazirlik && hazirlikta) mesgul = true
        ilkHazirlik = false
      },
      resimVarMi: async () => true,
      uygunMu: () => !mesgul,
    }))
    y.baslat(motor, 'u1', { uygunMu: () => !mesgul, uygulayici, birlesti })
    try {
      await y.calistir()
      expect(uygulayici).toHaveBeenCalledTimes(hazirlikta ? 1 : 0)
      expect(birlesti).not.toHaveBeenCalled()
      expect(y.durum().tur).toBe('geriYuklemeBekliyor')
      expect(motor.durum().ilkEslesme).toBe(ilkEslesme)
      expect(harita.get(ANAHTARLAR.ayarlar)).toBe('{"ad":"Cihaz"}')
      expect(kur).toHaveBeenLastCalledWith(expect.any(Function), DEGISIKLIK_GECIKMESI)
      mesgul = false
      await y.calistir()
      expect(birlesti).toHaveBeenCalledOnce()
      expect(JSON.parse(harita.get(ANAHTARLAR.ayarlar)!).ad).toBe('Bulut')
    } finally { y.durdur() }
  })

  it('eski yedek hazırlanırken kullanıcı forma girerse yerel veri yazılmaz', async () => {
    const harita = new Map<string, string>([[ANAHTARLAR.ayarlar, JSON.stringify({ ad: 'Cihaz' })]])
    let mesgul = false
    const uygula = yerelUygulayiciOlustur({
      saklama: { getItem: (k) => harita.get(k) ?? null, setItem: (k, v) => void harita.set(k, v), removeItem: (k) => void harita.delete(k) },
      oncekiniSakla: async () => { mesgul = true },
      resimVarMi: async () => true,
      uygunMu: () => !mesgul,
    })
    await expect(uygula({ ayarlar: { ad: 'Bulut' } })).rejects.toMatchObject({ name: 'GeriYuklemeErtelendi' })
    expect(harita.get(ANAHTARLAR.ayarlar)).toBe('{"ad":"Cihaz"}')
  })
})
