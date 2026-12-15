import { beforeEach, describe, expect, it } from 'vitest'
import { BellekDunya } from '../bellek/arkadas'
import type { YerelOzetVerisi } from './ozet-hesap'
import { EN_SIK, ozetiYayinla, yayinaKalan, yayinDurumunuSifirla } from './yayinci'

const veri = (sb = 0): YerelOzetVerisi => ({
  gunlukKayitlar: [],
  soruSayaci: sb ? { '2026-12-09': sb } : {},
  oyunGecmisi: [],
  pomodoroGecmis: [],
  oyunlar: {},
  rozetSayisi: 1,
  gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false,
})

let t = 0
let yerel = veri()
const dunya = new BellekDunya(() => t)

async function kur() {
  const servis = dunya.servis('A')
  await servis.kullaniciAdiKoy('ayse')
  return servis
}

beforeEach(() => {
  yayinDurumunuSifirla()
  dunya.profiller.clear()
  dunya.adlar.clear()
  dunya.kodlar.clear()
  dunya.ozetler.clear()
  t = 1_000_000
  yerel = veri()
})

const yayinla = (servis: Awaited<ReturnType<typeof kur>>, ek: { zorla?: boolean; acil?: boolean } = {}) =>
  ozetiYayinla({ servis, uid: 'A', veriOku: () => yerel, simdi: () => t, bugun: () => '2026-12-09', ...ek })

describe('özet yayıncısı', () => {
  it('ilk çağrıda yazar; içerik aynıysa ve süre dolduysa tekrar yazmaz', async () => {
    const s = await kur()
    const yaz = dunya.yazmaSayisi
    expect((await yayinla(s)).tamam && (await yayinla(s)).tamam).toBe(true)
    expect(dunya.yazmaSayisi - yaz).toBe(1)
    t += EN_SIK + 1
    const r = await yayinla(s)
    expect(r.tamam && r.deger).toBe('degismedi')
    expect(dunya.yazmaSayisi - yaz).toBe(1)
  })

  it('içerik değişse bile en sık EN_SIK aralıkla yazar; zorla bekletmeyi atlar', async () => {
    const s = await kur()
    await yayinla(s)
    yerel = veri(30)
    const bekle = await yayinla(s)
    expect(bekle.tamam && bekle.deger).toBe('bekliyor')
    t += EN_SIK + 1
    const yaz = await yayinla(s)
    expect(yaz.tamam && yaz.deger).toBe('yazildi')
    yerel = veri(40)
    const zorlu = await yayinla(s, { zorla: true })
    expect(zorlu.tamam && zorlu.deger).toBe('yazildi')
    expect(dunya.ozetler.get('A/2026-12-07')?.gunler[2].sb).toBe(40)
  })

  it('hata `Sonuc` olarak döner ve durumu kirletmez (sonraki deneme yazar)', async () => {
    const s = await kur()
    dunya.cevrimdisi = true
    const h = await yayinla(s)
    expect(!h.tamam && h.hata.kod).toBe('cevrimdisi')
    dunya.cevrimdisi = false
    const r = await yayinla(s)
    expect(r.tamam && r.deger).toBe('yazildi')
  })

  it('profili olmayan hesap yazamaz', async () => {
    const r = await yayinla(dunya.servis('A'))
    expect(!r.tamam && r.hata.kod).toBe('gecersiz')
  })

  it('EN_SIK en çok bir dakika: arkadaş sayıyı dakikalar içinde görür', () => {
    expect(EN_SIK).toBeLessThanOrEqual(60_000)
  })

  it('acil: bekleme süresini atlar ama aynı içeriği yeniden yazmaz', async () => {
    const s = await kur()
    await yayinla(s)
    const yaz = dunya.yazmaSayisi
    const ayni = await yayinla(s, { acil: true })
    expect(ayni.tamam && ayni.deger).toBe('degismedi')
    yerel = veri(12)
    const r = await yayinla(s, { acil: true })
    expect(r.tamam && r.deger).toBe('yazildi')
    expect(dunya.yazmaSayisi - yaz).toBe(1)
  })

  it('yayinaKalan: bekleyen yayının ne zaman yeniden deneneceğini söyler', async () => {
    const s = await kur()
    expect(yayinaKalan('A', t)).toBe(0)
    await yayinla(s)
    expect(yayinaKalan('A', t + 10_000)).toBe(EN_SIK - 10_000)
    expect(yayinaKalan('A', t + EN_SIK + 5)).toBe(0)
  })

  it('aynı anda iki yayın tek yazım yapar', async () => {
    const s = await kur()
    const yaz = dunya.yazmaSayisi
    const [a, b] = await Promise.all([yayinla(s), yayinla(s)])
    expect([a.tamam && a.deger, b.tamam && b.deger].sort()).toEqual(['bekliyor', 'yazildi'])
    expect(dunya.yazmaSayisi - yaz).toBe(1)
  })
})
