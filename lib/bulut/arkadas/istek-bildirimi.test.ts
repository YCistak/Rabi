import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GelenIstek } from '../arayuzler/arkadas'
import {
  DINLENEN_ISTEK_SINIRI,
  canliIstekleriIzle,
  canliIstekleriYaz,
  gorulenIstekler,
  gosterilecekIstek,
  istekAnahtari,
  istekInebilirMi,
} from './istek-bildirimi'

const istek = (uid: string, zaman: number): GelenIstek => ({ uid, kullaniciAdi: uid.toLowerCase(), zaman })

beforeEach(() => {
  const depo = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => depo.get(k) ?? null,
    setItem: (k: string, v: string) => void depo.set(k, v),
  })
})

describe('gosterilecekIstek', () => {
  it('en yeni görülmemiş isteği seçer, hepsi görüldüyse susar', () => {
    const l = [istek('A', 1), istek('B', 3), istek('C', 2)]
    expect(gosterilecekIstek(l, new Set())?.uid).toBe('B')
    expect(gosterilecekIstek(l, new Set(['B:3']))?.uid).toBe('C')
    expect(gosterilecekIstek(l, new Set(l.map(istekAnahtari)))).toBeNull()
  })
  it('aynı kişinin yeniden gönderdiği istek yeni istektir', () => {
    expect(gosterilecekIstek([istek('A', 9)], new Set(['A:1']))?.uid).toBe('A')
  })
})

describe('istekInebilirMi', () => {
  const bos = { odaDaveti: false, turCanli: false, ortakTur: false, formAcik: false, testAcik: false, katmanAcik: false, arkadaslarda: false }
  it('boştayken iner; oda daveti, sayaç, form, test, oyun ve Arkadaşlar ekranı bekletir', () => {
    expect(istekInebilirMi(bos)).toBe(true)
    for (const k of Object.keys(bos)) expect(istekInebilirMi({ ...bos, [k]: true })).toBe(false)
  })
})

describe('görülenler', () => {
  it('cihazda kalır, sınırsız büyümez', () => {
    gorulenIstekler.ekle(['A:1'])
    expect(gorulenIstekler.oku().has('A:1')).toBe(true)
    const s = gorulenIstekler.ekle(Array.from({ length: 60 }, (_, i) => `B:${i}`))
    expect(s.size).toBe(50)
    expect(s.has('B:59')).toBe(true)
  })
  it('bozuk kayıt boş sayılır', () => {
    localStorage.setItem('rabi-cevrimici-gorulen-istekler', '{')
    expect(gorulenIstekler.oku().size).toBe(0)
  })
})

describe('canlı liste', () => {
  it('sonradan izleyen son listeyi alır; sınıra dayanan liste tam sayılmaz', () => {
    canliIstekleriYaz('ben', [istek('A', 1)])
    const gelen: boolean[] = []
    const birak = canliIstekleriIzle((c) => gelen.push(c.tam))
    canliIstekleriYaz('ben', Array.from({ length: DINLENEN_ISTEK_SINIRI }, (_, i) => istek(`K${i}`, i)))
    birak()
    canliIstekleriYaz('ben', [])
    expect(gelen).toEqual([true, false])
  })
})
