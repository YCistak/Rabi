import { beforeEach, describe, expect, it } from 'vitest'
import type { OzetGirdisi } from '../arayuzler/arkadas'
import { haftalikOzetHesapla } from '../arkadas/ozet-hesap'
import { ARKADAS_EN_COK } from '../sozlesme/arkadas-yollar'
import { BellekDunya } from './arkadas'

const GUN = 86_400_000
let t = Date.UTC(2026, 11, 7, 12)
const saat = () => t

function ozetGirdisi(uid: string, soru = 10): OzetGirdisi {
  return haftalikOzetHesapla(
    { gunlukKayitlar: [], soruSayaci: { '2026-12-07': soru }, oyunGecmisi: [], pomodoroGecmis: [], oyunlar: {}, rozetSayisi: 2, gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false },
    '2026-12-09',
    uid,
  )
}

/** İki hesap, adlar konmuş. */
async function iki() {
  const dunya = new BellekDunya(saat)
  const a = dunya.servis('A')
  const b = dunya.servis('B')
  const pa = await a.kullaniciAdiKoy('Ayşe')
  const pb = await b.kullaniciAdiKoy('berk')
  if (!pa.tamam || !pb.tamam) throw new Error('kurulum')
  return { dunya, a, b, pa: pa.deger, pb: pb.deger }
}

async function arkadasOl(a: ReturnType<BellekDunya['servis']>, b: ReturnType<BellekDunya['servis']>, kodB: string) {
  expect((await a.kodlaIstekGonder(kodB)).tamam).toBe(true)
  expect((await b.istegiYanitla('A', true)).tamam).toBe(true)
}

beforeEach(() => {
  t = Date.UTC(2026, 11, 7, 12)
})

describe('kullanıcı adı seçme', () => {
  it('katlanmış adı ve arkadaş kodunu kurar', async () => {
    const { pa } = await iki()
    expect(pa.kullaniciAdi).toBe('ayse')
    expect(pa.kod).toHaveLength(8)
  })

  it('aynı adı iki kullanıcı alamaz (büyük/küçük ve Türkçe harf farkı sayılmaz)', async () => {
    const { dunya } = await iki()
    const c = dunya.servis('C')
    const r = await c.kullaniciAdiKoy('AYŞE')
    expect(!r.tamam && r.hata.kod).toBe('adAlinmis')
  })

  it('geçersiz ve filtreye takılan adı reddeder', async () => {
    const c = new BellekDunya(saat).servis('C')
    for (const ad of ['a', 'ali veli', 'ali@x', 'orospu']) {
      const r = await c.kullaniciAdiKoy(ad)
      expect(!r.tamam && r.hata.kod).toBe('gecersiz')
    }
  })

  it('zorunlu değişimde (moderasyon) bekleme aranmaz ama aynı ad kabul edilmez', async () => {
    const { a } = await iki()
    t += 1 * GUN
    const ayni = await a.kullaniciAdiKoy('ayse', true)
    expect(!ayni.tamam && ayni.hata.kod).toBe('gecersiz')
    const p = await a.kullaniciAdiKoy('yeni_ad', true)
    expect(p.tamam && p.deger.kullaniciAdi).toBe('yeni_ad')
  })

  it('değişiklik yedi gün dolmadan reddedilir, sonra eski ad serbest kalır', async () => {
    const { dunya, a } = await iki()
    t += 2 * GUN
    const erken = await a.kullaniciAdiKoy('yeni_ad')
    expect(!erken.tamam && erken.hata.kod).toBe('adBeklemede')
    t += 6 * GUN
    const p = await a.kullaniciAdiKoy('yeni_ad')
    expect(p.tamam && p.deger.kullaniciAdi).toBe('yeni_ad')
    // Kod değişmez, eski ad bırakılır, başkası alabilir.
    expect(p.tamam && p.deger.kod).toBe(dunya.profiller.get('A')?.kod)
    const c = await dunya.servis('C').kullaniciAdiKoy('ayse')
    expect(c.tamam).toBe(true)
  })

  it('aynı adı yeniden koymak işlem yapmaz', async () => {
    const { a, dunya } = await iki()
    const yaz = dunya.yazmaSayisi
    expect((await a.kullaniciAdiKoy('Ayse')).tamam).toBe(true)
    expect(dunya.yazmaSayisi).toBe(yaz)
  })

  it('doğrulanmamış hesap ad seçemez', async () => {
    const d = new BellekDunya(saat)
    const r = await d.servis('X', { dogrulanmis: () => false }).kullaniciAdiKoy('xavier')
    expect(!r.tamam && r.hata.kod).toBe('dogrulanmamis')
  })
})

describe('arkadaş isteği', () => {
  it('kodla istek gönderilir, kabulle iki yönlü arkadaşlık kurulur', async () => {
    const { a, b, pb } = await iki()
    await arkadasOl(a, b, pb.kod.toLowerCase())
    const la = await a.arkadaslar()
    const lb = await b.arkadaslar()
    expect(la.tamam && la.deger.map((x) => x.kullaniciAdi)).toEqual(['berk'])
    expect(lb.tamam && lb.deger.map((x) => x.kullaniciAdi)).toEqual(['ayse'])
    const gelen = await b.gelenIstekler()
    expect(gelen.tamam && gelen.deger).toEqual([])
  })

  it('tire ve küçük harfle yazılan kod çalışır; hatalı kod bulunamaz', async () => {
    const { a, pb } = await iki()
    const yaz = `${pb.kod.slice(0, 4)}-${pb.kod.slice(4)}`.toLowerCase()
    expect((await a.kodlaIstekGonder(yaz)).tamam).toBe(true)
    const yok = await a.kodlaIstekGonder('ZZZZ-ZZZZ')
    expect(!yok.tamam && yok.hata.kod).toBe('bulunamadi')
    const kisa = await a.kodlaIstekGonder('ABC')
    expect(!kisa.tamam && kisa.hata.kod).toBe('gecersiz')
  })

  it('kendine, ikinci kez ve zaten arkadaşa istek gönderilemez', async () => {
    const { a, b, pa, pb } = await iki()
    const kendi = await a.kodlaIstekGonder(pa.kod)
    expect(!kendi.tamam && kendi.hata.kod).toBe('gecersiz')
    await a.kodlaIstekGonder(pb.kod)
    const iki_ = await a.kodlaIstekGonder(pb.kod)
    expect(!iki_.tamam && iki_.hata.kod).toBe('zatenVar')
    await b.istegiYanitla('A', true)
    const zaten = await a.kodlaIstekGonder(pb.kod)
    expect(!zaten.tamam && zaten.hata.kod).toBe('zatenVar')
  })

  it('ret isteği siler, arkadaşlık kurulmaz', async () => {
    const { a, b, pb } = await iki()
    await a.kodlaIstekGonder(pb.kod)
    expect((await b.istegiYanitla('A', false)).tamam).toBe(true)
    const l = await a.arkadaslar()
    expect(l.tamam && l.deger).toEqual([])
    const tekrar = await b.istegiYanitla('A', true)
    expect(!tekrar.tamam && tekrar.hata.kod).toBe('bulunamadi')
  })

  it('doğrulanmamış hesap istek gönderemez ve kabul edemez', async () => {
    const dunya = new BellekDunya(saat)
    const a = dunya.servis('A')
    const x = dunya.servis('X', { dogrulanmis: () => false })
    const pa = await a.kullaniciAdiKoy('ayse')
    const r = await x.kodlaIstekGonder(pa.tamam ? pa.deger.kod : '')
    expect(!r.tamam && r.hata.kod).toBe('dogrulanmamis')
    const s = await x.siralamaOku('2026-12-07', ['A'])
    expect(!s.tamam && s.hata.kod).toBe('dogrulanmamis')
  })

  it('arkadaş sayısı sınırına ulaşınca yeni istek/kabul reddedilir', async () => {
    const { dunya, a } = await iki()
    const m = dunya.alt(dunya.arkadaslar, 'A')
    for (let i = 0; i < ARKADAS_EN_COK; i++) m.set(`u${i}`, { kullaniciAdi: `u${i}`, zaman: 1 })
    const pb = dunya.profiller.get('B')!
    const r = await a.kodlaIstekGonder(pb.kod)
    expect(!r.tamam && r.hata.kod).toBe('gecersiz')
  })
})

describe('engelle, çıkar, şikâyet', () => {
  it('arkadaşı çıkarmak iki yönlü bağı keser ve özet okumayı kapatır', async () => {
    const { a, b, pb } = await iki()
    await arkadasOl(a, b, pb.kod)
    await b.ozetYaz(ozetGirdisi('B'))
    expect((await a.siralamaOku('2026-12-07', ['B'])).tamam).toBe(true)
    await a.arkadasiCikar('B')
    const lb = await b.arkadaslar()
    expect(lb.tamam && lb.deger).toEqual([])
    const s = await a.siralamaOku('2026-12-07', ['B'])
    expect(s.tamam && s.deger).toEqual([])
  })

  it('engel bağı keser, bekleyen istekleri siler ve yeni istek gelmez', async () => {
    const { a, b, pa, pb } = await iki()
    await arkadasOl(a, b, pb.kod)
    await b.kodlaIstekGonder(pa.kod).catch(() => undefined)
    expect((await a.engelle('B', 'berk')).tamam).toBe(true)
    const lb = await b.arkadaslar()
    expect(lb.tamam && lb.deger).toEqual([])
    // Engellenen, engelleyene istek gönderemez; mesaj engeli belli etmez.
    const r = await b.kodlaIstekGonder(pa.kod)
    expect(!r.tamam && r.hata.kod).toBe('bulunamadi')
    // Engelleyen de gönderemez (önce engeli kaldırmalı).
    const r2 = await a.kodlaIstekGonder(pb.kod)
    expect(!r2.tamam && r2.hata.kod).toBe('bulunamadi')
    const liste = await a.engellenenler()
    expect(liste.tamam && liste.deger.map((x) => x.kullaniciAdi)).toEqual(['berk'])
    await a.engeliKaldir('B')
    expect((await a.kodlaIstekGonder(pb.kod)).tamam).toBe(true)
  })

  it('engelle, bekleyen gelen isteği de temizler', async () => {
    const { a, b, pa } = await iki()
    await b.kodlaIstekGonder(pa.kod)
    await a.engelle('B', 'berk')
    const g = await a.gelenIstekler()
    expect(g.tamam && g.deger).toEqual([])
  })

  it('şikâyet yalnız sabit sebeple kaydedilir', async () => {
    const { dunya, a } = await iki()
    expect((await a.sikayetEt('B', 'uygunsuz_ad')).tamam).toBe(true)
    expect(dunya.sikayetler).toHaveLength(1)
    expect(dunya.sikayetler[0]).toMatchObject({ kimden: 'A', hedef: 'B', sebep: 'uygunsuz_ad' })
    const kotu = await a.sikayetEt('B', 'serbest metin' as never)
    expect(!kotu.tamam && kotu.hata.kod).toBe('gecersiz')
    const kendi = await a.sikayetEt('A', 'diger')
    expect(!kendi.tamam).toBe(true)
  })
})

describe('haftalık özet', () => {
  it('yalnız sahibi yazar; arkadaş okur; yabancı okuyamaz', async () => {
    const { dunya, a, b, pb } = await iki()
    const c = dunya.servis('C')
    await c.kullaniciAdiKoy('cem')
    await arkadasOl(a, b, pb.kod)
    expect((await b.ozetYaz(ozetGirdisi('B', 40))).tamam).toBe(true)
    const baskasi = await a.ozetYaz(ozetGirdisi('B'))
    expect(!baskasi.tamam && baskasi.hata.kod).toBe('gecersiz')

    const arkadasOkur = await a.siralamaOku('2026-12-07', ['A', 'B'])
    expect(arkadasOkur.tamam && arkadasOkur.deger.map((o) => o.kullaniciAdi)).toEqual(['berk'])
    const yabanci = await c.siralamaOku('2026-12-07', ['B'])
    expect(yabanci.tamam && yabanci.deger).toEqual([])
  })

  it('tavanı aşan özet reddedilir', async () => {
    const { a } = await iki()
    const o = ozetGirdisi('A')
    const kotu = { ...o, gunler: o.gunler.map((g, i) => (i === 0 ? { ...g, pdk: 721 } : g)) }
    const r = await a.ozetYaz(kotu)
    expect(!r.tamam && r.hata.kod).toBe('gecersiz')
  })

  it('aynı haftaya düşük sayıyla yeniden yazmak yüksek sayıyı ezmez', async () => {
    const { dunya, a } = await iki()
    await a.ozetYaz(ozetGirdisi('A', 50))
    await a.ozetYaz(ozetGirdisi('A', 20))
    expect(dunya.ozetler.get('A/2026-12-07')?.gunler[0].sb).toBe(50)
  })

  it('okuma sayısı düşük: arkadaş başına iki okuma, kendi özeti bir', async () => {
    const { dunya, a, b, pb } = await iki()
    await arkadasOl(a, b, pb.kod)
    await b.ozetYaz(ozetGirdisi('B'))
    await a.ozetYaz(ozetGirdisi('A'))
    const once = dunya.okumaSayisi
    await a.siralamaOku('2026-12-07', ['A', 'B'])
    expect(dunya.okumaSayisi - once).toBe(3)
  })
})

describe('hesap silme', () => {
  it('profil, ad, kod, özet ve karşı taraftaki arkadaş kaydı silinir; ad serbest kalır', async () => {
    const { dunya, a, b, pb } = await iki()
    await arkadasOl(a, b, pb.kod)
    await a.ozetYaz(ozetGirdisi('A'))
    expect((await a.hesapVerisiniSil()).tamam).toBe(true)
    expect(dunya.profiller.has('A')).toBe(false)
    expect(dunya.adlar.has('ayse')).toBe(false)
    expect([...dunya.ozetler.keys()].some((k) => k.startsWith('A/'))).toBe(false)
    const lb = await b.arkadaslar()
    expect(lb.tamam && lb.deger).toEqual([])
    expect((await dunya.servis('C').kullaniciAdiKoy('ayse')).tamam).toBe(true)
  })
})

describe('hesap silme: giden istekler', () => {
  it('başkalarına gönderilmiş bekleyen istek de silinir', async () => {
    const { dunya, a, pb } = await iki()
    expect((await a.kodlaIstekGonder(pb.kod)).tamam).toBe(true)
    expect(dunya.istekler.get('B')?.has('A')).toBe(true)
    expect((await a.hesapVerisiniSil()).tamam).toBe(true)
    expect(dunya.istekler.get('B')?.has('A') ?? false).toBe(false)
  })
})

describe('arıza', () => {
  it('çevrimdışı ve enjekte hata `Sonuc` olarak döner, fırlatmaz', async () => {
    const { dunya, a } = await iki()
    dunya.cevrimdisi = true
    const r = await a.arkadaslar()
    expect(!r.tamam && r.hata.kod).toBe('cevrimdisi')
    dunya.cevrimdisi = false
    dunya.siradakiHata = 'kota'
    const k = await a.arkadaslar()
    expect(!k.tamam && k.hata.kod).toBe('kota')
    expect((await a.arkadaslar()).tamam).toBe(true)
  })
})

describe('davet (lib/davet-odulu.ts)', () => {
  async function ucHesap() {
    const dunya = new BellekDunya(saat)
    const [x, n, m] = ['X', 'N', 'M'].map((u) => dunya.servis(u))
    const px = await x.kullaniciAdiKoy('xavi')
    await n.kullaniciAdiKoy('nur')
    await m.kullaniciAdiKoy('mert')
    if (!px.tamam) throw new Error('kurulum')
    return { dunya, x, n, m, kodX: px.deger.kod }
  }

  it('yeni hesap ilk kullandığı kodun sahibini yazar; kabul edilince davet edenin bağı işaretli', async () => {
    const { dunya, x, n, kodX } = await ucHesap()
    expect((await n.kodlaIstekGonder(kodX)).tamam).toBe(true)
    expect(dunya.profiller.get('N')?.davetEden).toBe('X')
    const gelen = await x.gelenIstekler()
    expect(gelen.tamam && gelen.deger[0]?.davet).toBe(true)
    expect((await x.istegiYanitla('N', true)).tamam).toBe(true)
    const l = await x.arkadaslar()
    expect(l.tamam && l.deger.map((a) => [a.uid, a.davet])).toEqual([['N', true]])
    // Davet edilenin tarafında işaret yok: kendi sayısını şişirmez.
    const ln = await n.arkadaslar()
    expect(ln.tamam && ln.deger[0]?.davet).toBeUndefined()
  })

  it('7 gün geçtiyse davet yazılmaz; yazıldıysa ikinci kod değiştirmez', async () => {
    const { dunya, n, m, x, kodX } = await ucHesap()
    t += 8 * GUN
    expect((await n.kodlaIstekGonder(kodX)).tamam).toBe(true)
    expect(dunya.profiller.get('N')?.davetEden).toBeUndefined()
    t = Date.UTC(2026, 11, 7, 12)
    const kodN = dunya.profiller.get('N')!.kod
    // M önce X'e, sonra N'ye istek gönderir: yalnız ilki (X) yazılır.
    expect((await m.kodlaIstekGonder(kodX)).tamam).toBe(true)
    expect((await m.kodlaIstekGonder(kodN)).tamam).toBe(true)
    expect(dunya.profiller.get('M')?.davetEden).toBe('X')
    const gelenN = await n.gelenIstekler()
    expect(gelenN.tamam && gelenN.deger[0]?.davet).toBeUndefined()
    expect((await x.istegiYanitla('M', true)).tamam).toBe(true)
  })

  it('ad değişince olusturma ve davet eden korunur', async () => {
    const { dunya, n, kodX } = await ucHesap()
    await n.kodlaIstekGonder(kodX)
    t += 8 * GUN
    expect((await n.kullaniciAdiKoy('nur2')).tamam).toBe(true)
    expect(dunya.profiller.get('N')).toMatchObject({ kullaniciAdi: 'nur2', davetEden: 'X', olusturma: Date.UTC(2026, 11, 7, 12) })
  })
})
