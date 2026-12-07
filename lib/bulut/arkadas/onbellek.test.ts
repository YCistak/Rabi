import { describe, expect, it } from 'vitest'
import { BellekDunya } from '../bellek/arkadas'
import { haftalikOzetHesapla } from './ozet-hesap'
import { ArkadasOnbellegi, ONBELLEK_SURESI } from './onbellek'

async function kur() {
  let t = 1_000_000
  const dunya = new BellekDunya(() => t)
  const a = dunya.servis('A')
  const b = dunya.servis('B')
  await a.kullaniciAdiKoy('ayse', '18+')
  const pb = await b.kullaniciAdiKoy('berk', '18+')
  await a.kodlaIstekGonder(pb.tamam ? pb.deger.kod : '')
  await b.istegiYanitla('A', true)
  await b.ozetYaz(haftalikOzetHesapla({ gunlukKayitlar: [], soruSayaci: {}, oyunGecmisi: [], pomodoroGecmis: [], oyunlar: {}, rozetSayisi: 0, gunlukHedef: 0 }, '2026-12-09', 'B'))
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
