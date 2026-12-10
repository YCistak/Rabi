import { describe, expect, it, vi } from 'vitest'
import { TurBildirimi, arkaPlanKarari, zilCalsinMi } from './tur-bildirimi'

const tur = (o = {}) => ({ anahtar: 'K:1', bitis: 100_000, mola: false, ...o })

function kur() {
  let t = 0
  const planla = vi.fn()
  const iptal = vi.fn()
  return { planla, iptal, saat: (ms: number) => (t = ms), b: new TurBildirimi({ planla, iptal, simdi: () => t }) }
}

describe('ortak turun bildirimi', () => {
  it('tur başlarken bir kez kurulur; küçük saat sapmasında yeniden kurulmaz', () => {
    const { b, planla, iptal } = kur()
    b.guncelle(null, true)
    expect(iptal).not.toHaveBeenCalled()
    b.guncelle(tur(), true)
    b.guncelle(tur({ bitis: 100_900 }), true)
    expect(planla.mock.calls).toEqual([[100_000, false, true]])
  })

  it('duraklatınca, ayrılınca ve oda kapanınca iptal edilir; sürdürünce yeni bitişle kurulur', () => {
    const { b, planla, iptal, saat } = kur()
    b.guncelle(tur(), true)
    saat(50_000)
    b.guncelle(null, false)
    b.guncelle(null, false)
    expect(iptal).toHaveBeenCalledTimes(1)
    b.guncelle(tur({ bitis: 150_000 }), false)
    expect(planla).toHaveBeenLastCalledWith(150_000, false, false)
  })

  it('yeni tur eskisinin yerine kurulur', () => {
    const { b, planla } = kur()
    b.guncelle(tur(), true)
    b.guncelle(tur({ anahtar: 'K:2', mola: true, bitis: 101_000 }), true)
    expect(planla).toHaveBeenLastCalledWith(101_000, true, true)
  })

  it('arka planda dolan turun bildirimi silinmez, uygulamaya dönünce kalkar', () => {
    const { b, iptal, saat } = kur()
    b.guncelle(tur(), true)
    saat(100_000)
    b.guncelle(null, false)
    expect(iptal).not.toHaveBeenCalled()
    b.guncelle(null, true)
    expect(iptal).toHaveBeenCalledTimes(1)
  })
})

describe('zil ve arka plan', () => {
  it('öndeyken çalar, arkadayken çalmaz; bildirim haber verdiyse dönüşte tekrar çalmaz', () => {
    const d = { bitis: 100, gorunur: true, sonGorunme: 50, izinVar: true }
    expect(zilCalsinMi(d)).toBe(true)
    expect(zilCalsinMi({ ...d, gorunur: false })).toBe(false)
    expect(zilCalsinMi({ ...d, sonGorunme: 200 })).toBe(false)
    expect(zilCalsinMi({ ...d, sonGorunme: 200, izinVar: false })).toBe(true)
  })

  it('işleyen turda oda sürer, duraklatılmışta bağlantı kapanır, tur yoksa çıkılır', () => {
    expect(arkaPlanKarari('calisiyor')).toBe('surdur')
    expect(arkaPlanKarari('duraklatildi')).toBe('askiyaAl')
    expect(arkaPlanKarari('bekliyor')).toBe('kapat')
    expect(arkaPlanKarari('bitti')).toBe('kapat')
  })
})
