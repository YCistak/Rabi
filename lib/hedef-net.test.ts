import { describe, expect, it } from 'vitest'
import { hedefNeti, kapsamYaz, oturumCubuguDegerleri, tahminiSira, type NetDurumu } from './hedef-net'
import { eksikOturumuTamamla, sinavPuani, turTestleri, type Netler } from './puan'
import { OSYM_TEST_SORU } from './sablonlar'

const TYT: Netler = { 'tyt-turkce': 30.75, 'tyt-sosyal': 13.5, 'tyt-mat': 26, 'tyt-fen': 12.25 }
const AYT: Netler = { 'ayt-mat': 23, 'ayt-fizik': 7.5, 'ayt-kimya': 7.75, 'ayt-biyoloji': 6.5 }

const OGRENCI: NetDurumu = {
  tur: 'say',
  obp: 450,
  netler: { ...TYT, ...AYT },
  kapsam: 'ikisi',
}
const YALNIZ_TYT: NetDurumu = { ...OGRENCI, netler: TYT, kapsam: 'tyt' }
const YALNIZ_AYT: NetDurumu = { ...OGRENCI, netler: AYT, kapsam: 'ayt' }

describe('hedefNeti', () => {
  it('iki oturum ayrı ayrı yazılır, uzak hedef ikisinde de daha çok net ister', () => {
    const yakin = hedefNeti(OGRENCI, 74_285)
    const uzak = hedefNeti(OGRENCI, 34_690)
    expect(uzak.oturumlar.map((o) => o.ad)).toEqual(['TYT', 'AYT'])
    expect(uzak.oturumlar[0].simdi).toBeCloseTo(82.5)
    expect(uzak.oturumlar[1].simdi).toBeCloseTo(44.75)
    for (const i of [0, 1]) {
      expect(yakin.oturumlar[i].eksik).toBeGreaterThan(0)
      expect(uzak.oturumlar[i].eksik).toBeGreaterThan(yakin.oturumlar[i].eksik)
    }
    // Toplamı ~35 net: tasarımda elle doğrulanan örnek.
    expect(Math.round(uzak.oturumlar[0].eksik + uzak.oturumlar[1].eksik)).toBe(35)
  })

  it('yazılan netler yapılınca sıra gerçekten hedefe varır', () => {
    for (const durum of [OGRENCI, YALNIZ_TYT, YALNIZ_AYT]) {
      const { oturumlar, ulasilir } = hedefNeti(durum, 34_690)
      expect(ulasilir).toBe(true)
      const netler = { ...durum.netler }
      for (const o of oturumlar) {
        const testler = turTestleri('say').filter((t) => t.startsWith('tyt-') === (o.ad === 'TYT'))
        const bosluk = testler.reduce((t, x) => t + OSYM_TEST_SORU[x] - (netler[x] ?? 0), 0)
        for (const x of testler) {
          const n = netler[x] ?? 0
          netler[x] = n + (o.eksik / bosluk) * (OSYM_TEST_SORU[x] - n)
        }
      }
      expect(Math.abs(tahminiSira({ ...durum, netler }) - 34_690)).toBeLessThan(400)
    }
  })

  it('tek oturum girilmişse yalnız onun neti yazılır', () => {
    expect(hedefNeti(YALNIZ_TYT, 34_690).oturumlar.map((o) => o.ad)).toEqual(['TYT'])
    expect(hedefNeti(YALNIZ_AYT, 34_690).oturumlar.map((o) => o.ad)).toEqual(['AYT'])
    const dil: NetDurumu = { tur: 'dil', obp: 450, netler: { ydt: 40 }, kapsam: 'ydt' }
    expect(hedefNeti(dil, 5_000).oturumlar.map((o) => o.ad)).toEqual(['YDT'])
  })

  it('sıra zaten yetiyorsa eksik yok', () => {
    const { oturumlar } = hedefNeti(OGRENCI, tahminiSira(OGRENCI))
    expect(oturumlar.every((o) => o.eksik === 0)).toBe(true)
  })

  it('diploma notu yokken en üst hedef tam netle bile tutmaz', () => {
    const { oturumlar, ulasilir } = hedefNeti({ ...OGRENCI, obp: null }, 1_000)
    expect(ulasilir).toBe(false)
    expect(oturumlar[0].simdi + oturumlar[0].eksik).toBeCloseTo(120)
    expect(oturumlar[1].simdi + oturumlar[1].eksik).toBeCloseTo(80)
  })

  it('tür dışındaki testin neti toplama girmez', () => {
    const fazla = { ...OGRENCI, netler: { ...OGRENCI.netler, 'ayt-edebiyat': 20 } }
    expect(hedefNeti(fazla, 34_690).oturumlar[1].simdi).toBeCloseTo(44.75)
  })
})

describe('eksik oturum', () => {
  it('boş oturum sıfır sayılmaz: tek denemeyle sıra iki denemedekine yakın', () => {
    const tam = tahminiSira(OGRENCI)
    for (const durum of [YALNIZ_TYT, YALNIZ_AYT]) {
      expect(tahminiSira(durum)).toBeLessThan(tam * 1.5)
      expect(tahminiSira(durum)).toBeGreaterThan(tam / 1.5)
    }
  })

  it('tam net öteki oturumda da tam net, deneme yoksa null', () => {
    for (const tur of ['say', 'ea', 'soz', 'dil'] as const) {
      const tyt = Object.fromEntries(
        turTestleri('tyt').map((t) => [t, OSYM_TEST_SORU[t]]),
      ) as Netler
      const { netler, kapsam } = eksikOturumuTamamla(tur, tyt)!
      expect(kapsam).toBe('tyt')
      for (const t of turTestleri(tur)) expect(netler[t]).toBeCloseTo(OSYM_TEST_SORU[t])
      expect(sinavPuani(tur, netler)).toBe(500)
    }
    expect(eksikOturumuTamamla('say', {})).toBeNull()
    expect(eksikOturumuTamamla('say', { ydt: 60 })).toBeNull()
  })

  it('kapsam yazısı', () => {
    expect(kapsamYaz('ikisi', 'say')).toBe("TYT ve AYT'ye göre")
    expect(kapsamYaz('ikisi', 'dil')).toBe("TYT ve YDT'ye göre")
    expect(kapsamYaz('tyt', 'say')).toBe("TYT'ye göre")
  })
})

describe('oturumCubuguDegerleri', () => {
  it('TYT tam netken, AYT eksiği olsa da 121 net istemez', () => {
    const durum: NetDurumu = {
      ...OGRENCI,
      netler: { ...AYT, 'tyt-turkce': 40, 'tyt-sosyal': 20, 'tyt-mat': 40, 'tyt-fen': 20 },
    }
    expect(tahminiSira(durum)).toBeGreaterThan(1000)
    const [tyt, ayt] = hedefNeti(durum, 1000).oturumlar
    expect(oturumCubuguDegerleri(tyt, false)).toEqual({
      simdi: 120, gereken: 120, eksik: 0, yeterli: true, yuzde: 100,
    })
    expect(oturumCubuguDegerleri(ayt, false).eksik).toBeGreaterThan(0)
  })

  it('aynı tam sayıya yuvarlanan kesirli farkı bir nete yükseltmez', () => {
    expect(oturumCubuguDegerleri({ ad: 'TYT', simdi: 119.75, eksik: 0.25 }, false))
      .toMatchObject({ simdi: 120, gereken: 120, eksik: 0, yeterli: false })
  })
})
