import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { BellekDepo } from '../bellek/depo'
import { bellekDurumDeposu } from './durum'
import { SenkronMotoru } from './motor'
import { depoDegisti } from './olay'
import { yerelUygulayiciOlustur } from './yerel-uygula'
import type { GeriYuklemeUygulayici } from './motor'
import { ACILIS_GECIKMESI, DEGISIKLIK_GECIKMESI, SenkronYoneticisi, type OtomatikBirlestirme, type Zamanlayici } from './yonetici'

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

function kur(durumDeposu = bellekDurumDeposu()) {
  const z = sahteZaman()
  const depo = new BellekDepo(() => z.simdi())
  const harita = new Map<string, string>([[ANAHTARLAR.ayarlar, '{"ad":"A"}']])
  const motor = new SenkronMotoru({
    uid: 'u1',
    depo,
    yerel: { oku: (k) => harita.get(k) ?? null, yaz: (k, v) => void harita.set(k, v) },
    durumDeposu,
    izinVar: () => true,
    saat: () => z.simdi(),
  })
  const y = new SenkronYoneticisi(z, false)
  return { z, depo, motor, y, harita, durumDeposu }
}

/** Birleşen değerleri haritaya yazan uygulayıcı + çağrı sayacı. */
function otomatik(harita: Map<string, string>) {
  const birlesenler: number[] = []
  const uygula: GeriYuklemeUygulayici = async (d) => {
    for (const [k, v] of Object.entries(d)) harita.set(ANAHTARLAR[k as keyof typeof ANAHTARLAR], JSON.stringify(v))
    return { elenenYanlisSoru: 0 }
  }
  const oto: OtomatikBirlestirme = { uygulayici: async () => uygula, birlesti: (r) => void birlesenler.push(r.anahtarSayisi) }
  return { oto, birlesenler }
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

  it('yeni cihaz: buluttaki yedek kendiliğinden birleştirilir, sonra birleşik hâl gönderilir', async () => {
    const { z, depo, motor, y, harita } = kur()
    depo.disaridanYaz('ayarlar', JSON.stringify({ ad: 'Bulut' }))
    const { oto, birlesenler } = otomatik(harita)
    y.baslat(motor, 'u1', oto)
    await z.ilerle(ACILIS_GECIKMESI)
    expect(birlesenler).toEqual([1])
    expect(harita.get(ANAHTARLAR.ayarlar)).toBe('{"ad":"Bulut"}')
    expect(y.durum().tur).toBe('acik')
    expect(motor.durum().ilkEslesme).toBe(true)
    y.durdur()
  })

  it('otomatik birleştirme verilmezse yeni cihazda bekler (buluta yazmaz)', async () => {
    const { z, depo, motor, y } = kur()
    depo.disaridanYaz('ayarlar', JSON.stringify({ ad: 'Bulut' }))
    y.baslat(motor, 'u1')
    await z.ilerle(ACILIS_GECIKMESI)
    expect(y.durum().tur).toBe('geriYuklemeBekliyor')
    expect(depo.yazmaSayisi).toBe(0)
    y.durdur()
  })

  it('bulut daha yeniyse yalnız oturumun ilk gönderiminde birleştirilir', async () => {
    const durumDeposu = bellekDurumDeposu()
    const ilk = kur(durumDeposu)
    ilk.y.baslat(ilk.motor, 'u1')
    await ilk.z.ilerle(ACILIS_GECIKMESI)
    ilk.y.durdur()
    // Başka telefon ayarları daha sonra değiştirdi.
    const { z, depo, motor, y, harita } = kur(durumDeposu)
    depo.disaridanYaz('ayarlar', JSON.stringify({ ad: 'Öbür telefon' }))
    // Bulut belgesini bu motorun deposuna da taşı (aynı durum, yeni bellek depo).
    const { oto, birlesenler } = otomatik(harita)
    durumDeposu.yaz({ ...motor.durum(), ilkEslesme: true, belgeler: {}, degisim: { ayarlar: z.simdi() - 60_000 } })
    y.baslat(motor, 'u1', oto)
    await z.ilerle(ACILIS_GECIKMESI)
    expect(birlesenler).toEqual([1])
    expect(harita.get(ANAHTARLAR.ayarlar)).toBe('{"ad":"Öbür telefon"}')
    // Oturum ortasında yeni "bulut daha yeni" birleştirmez (sayfa yenilenmesin).
    depo.disaridanYaz('ayarlar', JSON.stringify({ ad: 'Üçüncü' }))
    await y.calistir()
    expect(birlesenler).toEqual([1])
    y.durdur()
  })
})


describe('otomatik geri yükleme sırasında yerel değişim', () => {
  it.each([false, true])('ilk eşleşme yapılmış=%s: eski görüntü uygulanmaz, yeni kaydı içeren birleşim denenir', async (ilkEslesme) => {
    vi.stubEnv('NEXT_PUBLIC_BULUT_ACIK', '1')
    const { z, depo, motor, y, harita, durumDeposu } = kur()
    const eski = { id: 'eski', sablonId: 'tyt', ad: 'Eski', tarih: '2026-01-01', sonuclar: [] }
    const yeni = { id: 'yeni', sablonId: 'tyt', ad: 'Yeni', tarih: '2026-01-02', sonuclar: [] }
    harita.set(ANAHTARLAR.denemeler, JSON.stringify([eski]))
    depo.disaridanYaz('ayarlar', JSON.stringify({ ad: 'Bulut' }))
    if (ilkEslesme) durumDeposu.yaz({ ...motor.durum(), ilkEslesme: true, degisim: { ayarlar: z.simdi() - 60_000 } })
    let yedekSayisi = 0
    let birlesmeSayisi = 0
    const uygula = yerelUygulayiciOlustur({
      saklama: { getItem: (k) => harita.get(k) ?? null, setItem: (k, v) => void harita.set(k, v), removeItem: (k) => void harita.delete(k) },
      oncekiniSakla: async () => {
        if (++yedekSayisi !== 1) return
        harita.set(ANAHTARLAR.denemeler, JSON.stringify([eski, yeni]))
        depoDegisti(ANAHTARLAR.denemeler)
      },
      resimVarMi: async () => true,
    })
    y.baslat(motor, 'u1', { uygulayici: async () => uygula, birlesti: () => { birlesmeSayisi++ } })
    try {
      await z.ilerle(ACILIS_GECIKMESI)
      expect(birlesmeSayisi).toBe(0)
      expect(JSON.parse(harita.get(ANAHTARLAR.denemeler)!)).toEqual([eski, yeni])
      expect(JSON.parse(harita.get(ANAHTARLAR.ayarlar)!)).toEqual({ ad: 'A' })
      expect(motor.durum().ilkEslesme).toBe(ilkEslesme)
      expect(z.bekleyen()).toEqual([DEGISIKLIK_GECIKMESI])
      await z.ilerle(DEGISIKLIK_GECIKMESI)
      expect(yedekSayisi).toBe(2)
      expect(birlesmeSayisi).toBe(1)
      expect(JSON.parse(harita.get(ANAHTARLAR.denemeler)!).map((d: { id: string }) => d.id)).toEqual(['eski', 'yeni'])
      expect(JSON.parse(harita.get(ANAHTARLAR.ayarlar)!).ad).toBe('Bulut')
    } finally {
      y.durdur()
    }
  })
})
