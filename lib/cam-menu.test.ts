import { describe, expect, it } from 'vitest'
import {
  BUYUTEC_EN_COK,
  ESNEME_BOY_EN_COK,
  ESNEME_EN_EN_COK,
  FIRLATMA_ESIGI,
  KALKMA_YAYI,
  KOYU_ESIGI,
  SEKME_YAYI,
  SURUKLEME_OLCEGI,
  SURUKLEME_YAYI,
  birakisHedefi,
  buyutecOlcegi,
  enineOlcek,
  hizdanEsneme,
  mercekCizimi,
  mercekKenari,
  mercekKonumu,
  parlaklik,
  parmakHizi,
  parmaktanSira,
  rengiCoz,
  yayAdimi,
  yayDinlendi,
  yayYorungesi,
  yorungedeDurum,
  type YayAyari,
} from './cam-menu'

/** Yayı 60 Hz karelerle `sure` saniye sürüyor; yol boyunca en uç konum ve en büyük hız. */
function surdur(baslangic: number, hedef: number, ayar: YayAyari, sure: number, hiz = 0) {
  let durum = { konum: baslangic, hiz }
  let enUc = baslangic
  let enHizli = 0
  const kare = 1 / 60
  for (let t = 0; t < sure; t += kare) {
    durum = yayAdimi(durum.konum, durum.hiz, hedef, ayar.sertlik, ayar.sonumleme, kare)
    enUc = hedef >= baslangic ? Math.max(enUc, durum.konum) : Math.min(enUc, durum.konum)
    enHizli = Math.max(enHizli, Math.abs(durum.hiz))
  }
  return { ...durum, enUc, enHizli }
}

describe('parmaktanSira', () => {
  it('şeridi eşit beşe bölüyor', () => {
    expect(parmaktanSira(10, 500, 5)).toBe(0)
    expect(parmaktanSira(250, 500, 5)).toBe(2)
    expect(parmaktanSira(499, 500, 5)).toBe(4)
  })
  it('şeridin dışına taşan parmak uçtaki sekmede kalıyor', () => {
    expect(parmaktanSira(-40, 500, 5)).toBe(0)
    expect(parmaktanSira(900, 500, 5)).toBe(4)
  })
  it('ölçü yoksa ilk sekme', () => {
    expect(parmaktanSira(10, 0, 5)).toBe(0)
  })
})

describe('mercekKonumu', () => {
  it('mercek parmağı ortasından izliyor', () => {
    expect(mercekKonumu(250, 500, 5)).toBe(200)
  })
  it('mercek şeridin dışına çıkmıyor', () => {
    expect(mercekKonumu(5, 500, 5)).toBe(0)
    expect(mercekKonumu(495, 500, 5)).toBe(400)
  })
  it('büyümüş mercek de kapsülün içinde kalıyor', () => {
    // Mercek 100, ölçek 1,3: her yana 15 taşar.
    expect(mercekKonumu(495, 500, 5, 1.3)).toBeCloseTo(385)
    expect(mercekKonumu(5, 500, 5, 1.3)).toBeCloseTo(15)
    const sag = mercekKonumu(10_000, 500, 5, 1.3)
    expect(sag + 100 + 15).toBeLessThanOrEqual(500)
  })
})

describe('mercekKenari', () => {
  it('dinlenen mercek uçlarda kenara dayanıyor', () => {
    expect(mercekKenari(-30, 500, 5)).toBe(0)
    expect(mercekKenari(480, 500, 5)).toBe(400)
    expect(mercekKenari(200, 500, 5)).toBe(200)
  })
  it('esneyen mercek de kapsülden taşmıyor', () => {
    // Mercek 100; kalkmış (1,4) ve hızdan en çok esnemiş hâli.
    const olcek = SURUKLEME_OLCEGI * (1 + ESNEME_BOY_EN_COK)
    const pay = (100 * (olcek - 1)) / 2
    const sag = mercekKenari(10_000, 500, 5, olcek)
    expect(sag + 100 + pay).toBeCloseTo(500)
    expect(mercekKenari(-10_000, 500, 5, olcek) - pay).toBeCloseTo(0)
  })
})

describe('yayAdimi', () => {
  it('sekme yayı hedefe bir tık aşıp oturuyor', () => {
    const s = surdur(0, 70, SEKME_YAYI, 1.2)
    const asma = (s.enUc - 70) / 70
    expect(asma).toBeGreaterThan(0.01)
    expect(asma).toBeLessThan(0.15)
    expect(yayDinlendi(s.konum, s.hiz, 70)).toBe(true)
  })
  it('uzak sekmeye giderken daha hızlı (esneme daha belirgin)', () => {
    const yakin = surdur(0, 70, SEKME_YAYI, 0.6)
    const uzak = surdur(0, 280, SEKME_YAYI, 0.6)
    expect(uzak.enHizli).toBeGreaterThan(yakin.enHizli * 3)
    expect(hizdanEsneme(uzak.enHizli).boy).toBeGreaterThan(hizdanEsneme(yakin.enHizli).boy)
  })
  it('sürükleme yayı parmağa çok çabuk ve aşmadan yetişiyor', () => {
    const s = surdur(0, 100, SURUKLEME_YAYI, 0.15)
    expect(s.konum).toBeGreaterThan(95)
    expect(s.enUc).toBeLessThan(100.5)
  })
  it('kalkma yayı yaylanıyor ama taşkın değil', () => {
    const s = surdur(0, 1, KALKMA_YAYI, 1)
    expect(s.enUc).toBeGreaterThan(1)
    expect(s.enUc).toBeLessThan(1.15)
    expect(yayDinlendi(s.konum, s.hiz, 1, 0.001, 0.01)).toBe(true)
  })
  it('kare hızından bağımsız: 60 ve 120 Hz aynı yere varıyor', () => {
    let a = { konum: 0, hiz: 0 }
    let b = { konum: 0, hiz: 0 }
    for (let i = 0; i < 15; i++) a = yayAdimi(a.konum, a.hiz, 200, 380, 26, 1 / 60)
    for (let i = 0; i < 30; i++) b = yayAdimi(b.konum, b.hiz, 200, 380, 26, 1 / 120)
    expect(Math.abs(a.konum - b.konum)).toBeLessThan(0.5)
  })
  it('çok uzun kare (arka plandan dönüş) patlamıyor', () => {
    const s = yayAdimi(0, 0, 100, SURUKLEME_YAYI.sertlik, SURUKLEME_YAYI.sonumleme, 30)
    expect(Number.isFinite(s.konum)).toBe(true)
    expect(Number.isFinite(s.hiz)).toBe(true)
    // Yalnızca en uzun kare kadar ilerliyor, ışınlanmıyor.
    expect(s.konum).toBeLessThan(100)
    expect(s.konum).toBeGreaterThan(0)
  })
  it('sıfır ya da bozuk süre durumu değiştirmiyor', () => {
    expect(yayAdimi(5, 2, 100, 380, 26, 0)).toEqual({ konum: 5, hiz: 2 })
    expect(yayAdimi(5, 2, 100, 380, 26, NaN)).toEqual({ konum: 5, hiz: 2 })
    expect(yayAdimi(NaN, NaN, 100, 380, 26, 1 / 60)).toEqual({ konum: 100, hiz: 0 })
  })
})

describe('hizdanEsneme', () => {
  it('durgun mercek esnemiyor', () => {
    expect(hizdanEsneme(0)).toEqual({ boy: 1, en: 1 })
  })
  it('hızlandıkça boyuna uzuyor, enine inceliyor; yön fark etmiyor', () => {
    const yavas = hizdanEsneme(400)
    const hizli = hizdanEsneme(2500)
    expect(hizli.boy).toBeGreaterThan(yavas.boy)
    expect(hizli.en).toBeLessThan(yavas.en)
    expect(hizdanEsneme(-2500)).toEqual(hizli)
  })
  it('hiçbir hızda sınırı geçmiyor', () => {
    const uc = hizdanEsneme(1e9)
    expect(uc.boy).toBeLessThanOrEqual(1 + ESNEME_BOY_EN_COK)
    expect(uc.en).toBeGreaterThanOrEqual(1 - ESNEME_EN_EN_COK)
    expect(hizdanEsneme(Infinity)).toEqual({ boy: 1, en: 1 })
  })
})

describe('parmakHizi', () => {
  it('son 80 ms içindeki eğim, piksel/sn', () => {
    const o = [
      { t: 0, x: 0 },
      { t: 100, x: 10 },
      { t: 140, x: 30 },
      { t: 180, x: 50 },
    ]
    // 100 ms'deki örnek 80 ms'den eski: 100 → 180 değil, 140 → 180 sayılıyor.
    expect(parmakHizi(o)).toBeCloseTo(500)
  })
  it('kalkmadan önce duran parmağın hızı yok', () => {
    expect(parmakHizi([{ t: 0, x: 0 }, { t: 20, x: 40 }, { t: 300, x: 40 }])).toBe(0)
    expect(parmakHizi([{ t: 5, x: 3 }])).toBe(0)
    expect(parmakHizi([])).toBe(0)
  })
})

describe('birakisHedefi', () => {
  it('yavaş bırakışta parmağın altındaki sekme', () => {
    expect(birakisHedefi(250, 0, 500, 5)).toBe(2)
    expect(birakisHedefi(290, FIRLATMA_ESIGI - 1, 500, 5)).toBe(2)
  })
  it('hızlı fırlatışta hız yönündeki komşu', () => {
    expect(birakisHedefi(290, 1200, 500, 5)).toBe(3)
    expect(birakisHedefi(210, -1200, 500, 5)).toBe(1)
  })
  it('fırlatma en çok bir sekme öteye, uçta dışarı çıkmıyor', () => {
    expect(birakisHedefi(250, 50_000, 500, 5)).toBe(3)
    expect(birakisHedefi(480, 5000, 500, 5)).toBe(4)
    expect(birakisHedefi(10, -5000, 500, 5)).toBe(0)
  })
})

describe('yayYorungesi', () => {
  const bas = { x: { konum: 0, hiz: 0 }, kalk: { konum: 1, hiz: 0 } }
  it('başlangıçtan başlayıp tam hedefte, durgun bitiyor', () => {
    const k = yayYorungesi(bas, { x: 140, kalk: 0 })
    expect(k[0]).toMatchObject({ t: 0, x: 0, kalk: 1 })
    expect(k[k.length - 1]).toMatchObject({ x: 140, xHiz: 0, kalk: 0, kalkHiz: 0 })
    // Zaman artan; sekme yayı bir saniyenin altında oturuyor.
    for (let i = 1; i < k.length; i++) expect(k[i].t).toBeGreaterThan(k[i - 1].t)
    expect(k[k.length - 1].t).toBeLessThan(1)
  })
  it('aşma yörüngede var (bir tık ileri gidip dönüyor)', () => {
    const k = yayYorungesi({ x: { konum: 0, hiz: 0 }, kalk: { konum: 0, hiz: 0 } }, { x: 140, kalk: 0 })
    expect(Math.max(...k.map((a) => a.x))).toBeGreaterThan(140)
  })
  it('devralınan hız yörüngenin başında', () => {
    const k = yayYorungesi({ x: { konum: 100, hiz: 1500 }, kalk: { konum: 1, hiz: 0 } }, { x: 140, kalk: 0 })
    expect(k[0].xHiz).toBe(1500)
    expect(k[1].x).toBeGreaterThan(100)
  })
  it('zaten dinlenen durum tek kare', () => {
    const k = yayYorungesi({ x: { konum: 70, hiz: 0 }, kalk: { konum: 0, hiz: 0 } }, { x: 70, kalk: 0 })
    expect(k).toHaveLength(1)
  })
  it('dinlenmeyen yay en uzun süreyle sınırlı', () => {
    const k = yayYorungesi(bas, { x: 140, kalk: 0 }, { sertlik: 380, sonumleme: 0 }, undefined, 1 / 60, 0.5)
    expect(k[k.length - 1].t).toBeLessThanOrEqual(0.5 + 1e-9)
    expect(k[k.length - 1]).toMatchObject({ x: 140, kalk: 0 })
  })
})

describe('yorungedeDurum', () => {
  const k = yayYorungesi({ x: { konum: 0, hiz: 0 }, kalk: { konum: 1, hiz: 0 } }, { x: 140, kalk: 0 })
  it('kare anında karenin kendisi, arada doğrusal', () => {
    expect(yorungedeDurum(k, k[3].t)?.x).toBeCloseTo(k[3].x)
    const orta = yorungedeDurum(k, (k[3].t + k[4].t) / 2)!
    expect(orta.x).toBeCloseTo((k[3].x + k[4].x) / 2)
    expect(orta.kalk).toBeCloseTo((k[3].kalk + k[4].kalk) / 2)
  })
  it('başlamadan önce ilk, bittikten sonra son kare', () => {
    expect(yorungedeDurum(k, -1)?.x).toBe(0)
    expect(yorungedeDurum(k, NaN)?.x).toBe(0)
    expect(yorungedeDurum(k, 99)).toMatchObject({ x: 140, kalk: 0 })
    expect(yorungedeDurum([], 0.1)).toBeNull()
  })
})

describe('mercekCizimi', () => {
  const olcu = { genislik: 500, adet: 5, enine: 1.6, dikey: false }
  it('dinlenen mercek: yalnız konum, ölçek 1, büyüteç yok', () => {
    const c = mercekCizimi({ x: 200, xHiz: 0, kalk: 0 }, olcu)
    expect(c.transform).toBe('translate3d(200px, 0px, 0px) scale(1, 1)')
    expect(c.buyutecler).toEqual([1, 1, 1, 1, 1])
  })
  it('kalkmış mercek altındaki simgeyi büyütüyor', () => {
    const c = mercekCizimi({ x: 200, xHiz: 0, kalk: 1 }, olcu)
    expect(c.transform).toContain(`scale(${SURUKLEME_OLCEGI}, 1.6)`)
    expect(c.buyutecler[2]).toBeCloseTo(1 + BUYUTEC_EN_COK)
    expect(c.buyutecler[0]).toBe(1)
  })
  it('hızlı mercek boyuna uzuyor, esneme kapalıyken uzamıyor', () => {
    expect(mercekCizimi({ x: 200, xHiz: 3000, kalk: 0 }, olcu).transform).not.toContain('scale(1, 1)')
    expect(mercekCizimi({ x: 200, xHiz: 3000, kalk: 0 }, olcu, false).transform).toContain('scale(1, 1)')
  })
  it('rayda eksenler yer değiştiriyor', () => {
    const c = mercekCizimi({ x: 100, xHiz: 0, kalk: 1 }, { ...olcu, dikey: true })
    expect(c.transform).toBe(`translate3d(0px, 100px, 0px) scale(1.6, ${SURUKLEME_OLCEGI})`)
  })
})

describe('enineOlcek', () => {
  it('büyümüş mercek kapsülün dışına iki yandan da tasma kadar çıkıyor', () => {
    // Kapsül 72, mercek 58: (72 + 14) / 58.
    const o = enineOlcek(72, 58, 7)
    expect((58 * o - 72) / 2).toBeCloseTo(7)
  })
  it('boyuna ölçekten küçük olmuyor, bozuk ölçüde de güvenli', () => {
    expect(enineOlcek(40, 60, 0)).toBe(SURUKLEME_OLCEGI)
    expect(enineOlcek(0, 0)).toBe(SURUKLEME_OLCEGI)
  })
})

describe('buyutecOlcegi', () => {
  it('tam altındaki sekme en çok büyüyor', () => {
    expect(buyutecOlcegi(0, 80)).toBeCloseTo(1 + BUYUTEC_EN_COK)
  })
  it('uzaklaştıkça azalıyor, bir sütun ötede etkisiz', () => {
    expect(buyutecOlcegi(40, 80)).toBeLessThan(buyutecOlcegi(10, 80))
    expect(buyutecOlcegi(80, 80)).toBe(1)
    expect(buyutecOlcegi(-200, 80)).toBe(1)
  })
})

describe('rengiCoz', () => {
  it('rgb ve rgba okunuyor', () => {
    expect(rengiCoz('rgb(248, 248, 247)')).toEqual({ r: 248, g: 248, b: 247 })
    expect(rengiCoz('rgba(217, 98, 47, 0.9)')).toEqual({ r: 217, g: 98, b: 47 })
  })
  it('boşluklu yeni yazım da okunuyor', () => {
    expect(rengiCoz('rgb(10 20 30 / 50%)')).toEqual({ r: 10, g: 20, b: 30 })
  })
  it('saydam zemin ton vermiyor', () => {
    expect(rengiCoz('rgba(0, 0, 0, 0)')).toBeNull()
    expect(rengiCoz('rgba(255, 255, 255, 0.1)')).toBeNull()
    expect(rengiCoz('transparent')).toBeNull()
  })
})

describe('parlaklik', () => {
  it('uygulamanın zemini açık, koyu kahve koyu', () => {
    expect(parlaklik({ r: 248, g: 248, b: 247 })).toBeGreaterThan(KOYU_ESIGI)
    expect(parlaklik({ r: 42, g: 33, b: 28 })).toBeLessThan(KOYU_ESIGI)
  })
  it('amber dolgu açık sayılıyor', () => {
    expect(parlaklik({ r: 217, g: 98, b: 47 })).toBeGreaterThan(KOYU_ESIGI)
  })
})
