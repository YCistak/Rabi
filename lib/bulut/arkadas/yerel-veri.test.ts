import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import type { Deneme } from '../../types'
import { haftalikOzetHesapla } from './ozet-hesap'
import { yerelOzetVerisiniOku } from './yerel-veri'

/**
 * 2026-12-16 hatası: "Deneme netlerim" açık olduğu hâlde arkadaş kartında
 * denemeler hiç görünmüyordu. Depoda (`rabi-sablonlar`) yalnız kullanıcının
 * kendi şablonları durur; hazır TYT/AYT şablonları koddan gelir. Özet verisi
 * depoyu ham okuyunca hazır şablonla girilen denemenin türü bulunamıyor,
 * `denemeler` alanı hiç yazılmıyordu.
 */
function sahteDepo(veri: Record<string, unknown>) {
  const depo = new Map(Object.entries(veri).map(([k, v]) => [k, JSON.stringify(v)]))
  vi.stubGlobal('window', {})
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => depo.get(k) ?? null,
    setItem: (k: string, v: string) => void depo.set(k, v),
    removeItem: (k: string) => void depo.delete(k),
  })
}

afterEach(() => vi.unstubAllGlobals())

const deneme = (id: string, tarih: string, sablonId: string): Deneme => ({
  id,
  sablonId,
  ad: 'Deneme',
  tarih,
  sonuclar: [{ dersId: sablonId === 'tyt' ? 'turkce' : 'matematik', dogru: 30, yanlis: 0 }],
})

describe('yerel özet verisi', () => {
  it('hazır şablonla girilen denemeler (kayıtlı şablon yokken) özete girer', () => {
    sahteDepo({
      [ANAHTARLAR.denemeler]: [deneme('t1', '2026-12-06', 'tyt'), deneme('a1', '2026-12-07', 'ayt-say')],
      [ANAHTARLAR.ayarlar]: { denemePaylas: true },
    })
    const veri = yerelOzetVerisiniOku()
    expect(veri.sablonlar.some((s) => s.id === 'tyt')).toBe(true)
    const ozet = haftalikOzetHesapla(veri, '2026-12-09', 'u')
    expect(ozet.denemeler?.map((d) => d.tur)).toEqual(['tyt', 'ayt'])
  })

  it('kullanıcının kendi şablonu da korunur', () => {
    const benim = { id: 'benim', ad: 'Benim TYT', tur: 'tyt', dersler: [{ id: 'turkce', ad: 'Türkçe', soru: 40 }], yanlisKatsayi: 4, hazir: false }
    sahteDepo({ [ANAHTARLAR.sablonlar]: [benim] })
    const ids = yerelOzetVerisiniOku().sablonlar.map((s) => s.id)
    expect(ids).toContain('benim')
    expect(ids).toContain('tyt')
  })
})
