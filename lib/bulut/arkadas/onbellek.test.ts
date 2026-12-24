import { describe, expect, it } from 'vitest'
import { BellekDunya } from '../bellek/arkadas'
import { ARKADAS_EN_COK } from '../sozlesme/arkadas-yollar'
import { haftalikOzetHesapla } from './ozet-hesap'
import { ArkadasOnbellegi, ONBELLEK_SURESI } from './onbellek'

async function kur() {
  let t = 1_000_000
  const dunya = new BellekDunya(() => t)
  const a = dunya.servis('A')
  const b = dunya.servis('B')
  await a.kullaniciAdiKoy('ayse')
  const pb = await b.kullaniciAdiKoy('berk')
  await a.kodlaIstekGonder(pb.tamam ? pb.deger.kod : '')
  await b.istegiYanitla('A', true)
  await b.ozetYaz(haftalikOzetHesapla({ gunlukKayitlar: [], soruSayaci: {}, oyunGecmisi: [], pomodoroGecmis: [], oyunlar: {}, rozetSayisi: 0, gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false }, '2026-12-09', 'B'))
  const onbellek = new ArkadasOnbellegi(a, () => t)
  return { dunya, onbellek, ilerle: (ms: number) => (t += ms) }
}

describe('arkadaş okuma önbelleği', () => {
  it('süre dolmadan ikinci okuma ağa çıkmaz', async () => {
    const { dunya, onbellek, ilerle } = await kur()
    await onbellek.arkadaslar()
    await onbellek.siralamaOku('2026-12-07', ['A', 'B'])
    const okuma = dunya.okumaSayisi
    await onbellek.arkadaslar()
    await onbellek.siralamaOku('2026-12-07', ['B', 'A'])
    expect(dunya.okumaSayisi).toBe(okuma)
    ilerle(ONBELLEK_SURESI + 1)
    await onbellek.arkadaslar()
    expect(dunya.okumaSayisi).toBeGreaterThan(okuma)
  })

  it('zorla yenileme önbelleği atlar', async () => {
    const { dunya, onbellek } = await kur()
    await onbellek.arkadaslar()
    const okuma = dunya.okumaSayisi
    await onbellek.arkadaslar(true)
    expect(dunya.okumaSayisi).toBeGreaterThan(okuma)
  })

  it('arkadaşlığı değiştiren işlem önbelleği boşaltır', async () => {
    const { onbellek } = await kur()
    const once = await onbellek.arkadaslar()
    expect(once.tamam && once.deger).toHaveLength(1)
    await onbellek.arkadasiCikar('B')
    const sonra = await onbellek.arkadaslar()
    expect(sonra.tamam && sonra.deger).toHaveLength(0)
  })

  it('hata önbelleğe girmez', async () => {
    const { dunya, onbellek } = await kur()
    dunya.cevrimdisi = true
    expect((await onbellek.arkadaslar()).tamam).toBe(false)
    dunya.cevrimdisi = false
    expect((await onbellek.arkadaslar()).tamam).toBe(true)
  })
})

describe('arkadaş sınırı', () => {
  it('sınıra ulaşınca istek ve kabul reddedilir', async () => {
    const { dunya, onbellek } = await kur()
    const m = dunya.alt(dunya.arkadaslar, 'A')
    for (let i = 0; i < ARKADAS_EN_COK; i++) m.set(`u${i}`, { kullaniciAdi: `u${i}`, zaman: 1 })
    onbellek.temizle()
    const k = await onbellek.kodlaIstekGonder('ABCD-2345')
    expect(!k.tamam && k.hata.kod).toBe('gecersiz')
    const y = await onbellek.istegiYanitla('B', true)
    expect(!y.tamam && y.hata.kod).toBe('gecersiz')
    // Reddetmek sınırdan etkilenmez (istek yok → bulunamadı, sınır hatası değil).
    const ret = await onbellek.istegiYanitla('B', false)
    expect(!ret.tamam && ret.hata.kod).toBe('bulunamadi')
  })
})

describe('profil kartı ve gizleme', () => {
  it('kart önbellekten gelir; gizlenen arkadaş özeti göremez, vitrini görür', async () => {
    const d = new BellekDunya()
    const a = d.servis('A')
    const b = new ArkadasOnbellegi(d.servis('B'))
    await a.kullaniciAdiKoy('ayse')
    await b.kullaniciAdiKoy('berk')
    const kod = await a.kodum()
    if (!kod.tamam) throw new Error('kod yok')
    await b.kodlaIstekGonder(kod.deger)
    await a.istegiYanitla('B', true)
    const ozet = haftalikOzetHesapla(
      { gunlukKayitlar: [], soruSayaci: {}, oyunGecmisi: [], pomodoroGecmis: [], oyunlar: {}, rozetSayisi: 1, gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false, profilResmi: 'rabi-07', vitrin: ['seri-3'] },
      '2026-12-09',
      'A',
    )
    await a.ozetYaz(ozet)
    expect(await b.kartlariOku(['A'])).toEqual({ tamam: true, deger: new Map([['A', { resim: 'rabi-07', rozetler: ['seri-3'] }]]) })
    const okuma = d.okumaSayisi
    await b.kartlariOku(['A'])
    expect(d.okumaSayisi).toBe(okuma)

    await a.calismamiGizle('B', true)
    expect(await b.siralamaOku(ozet.haftaKodu, ['A'], true)).toEqual({ tamam: true, deger: [] })
    expect((await b.kartlariOku(['A'], true)).tamam).toBe(true)
    await a.calismamiGizle('B', false)
    const s = await b.siralamaOku(ozet.haftaKodu, ['A'], true)
    expect(s.tamam && s.deger).toHaveLength(1)
  })
})
