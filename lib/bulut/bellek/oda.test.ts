import { describe, expect, it, vi } from 'vitest'
import { OdadanCikarilma, type OdaGorunumu } from '../arayuzler/oda'
import { sayacHesapla } from '../oda/mantik'
import { ODA_KAPASITESI, ODA_OMRU_MS } from '../sozlesme/oda-yollar'
import type { Sonuc } from '../hata'
import { BellekOdaMerkezi } from './oda'

/** Başarılı `Sonuc`un değerini açar; hata ise testi düşürür. */
async function dg<T>(p: Promise<Sonuc<T>>): Promise<T> {
  const r = await p
  if (!r.tamam) throw r.hata
  return r.deger
}

/** Sunucu saati elle ilerletilir. */
function dunya() {
  let t = 1_700_000_000_000
  const m = new BellekOdaMerkezi(() => t)
  const ilerle = (ms: number) => {
    t += ms
  }
  const kur = (uid: string, yerelSapma = 0) => {
    const s = m.servis(uid, `ad_${uid}`, () => t + yerelSapma)
    s.baglan()
    return s
  }
  return { m, ilerle, kur }
}

function son(s: ReturnType<ReturnType<typeof dunya>['kur']>, kod: string) {
  const kayit: { g: OdaGorunumu | null } = { g: null }
  const iptal = s.odayiDinle(kod, (g) => (kayit.g = g))
  return { kayit, iptal }
}

/** A odayı kurar, B ve C'yi (arkadaş) davet eder, hepsi katılır. */
async function ucluOda() {
  const d = dunya()
  d.m.arkadasYap('A', 'B')
  d.m.arkadasYap('A', 'C')
  const a = d.kur('A')
  const b = d.kur('B')
  const c = d.kur('C')
  const kod = await dg(a.odaOlustur())
  await a.davetEt(kod, 'B')
  await a.davetEt(kod, 'C')
  await a.katil(kod, 'calisiyor')
  d.ilerle(1000)
  await b.katil(kod, 'mola')
  d.ilerle(1000)
  await c.katil(kod, 'calisiyor')
  return { ...d, a, b, c, kod }
}

describe('süre önerileri', () => {
  it('sahip ve yeni sahip görür; bir katılımcının yenilemesi eski önerinin yerini alır', async () => {
    const { a, b, c, kod, ilerle } = await ucluOda()
    const sahipOnerileri = vi.fn()
    const katilimciOnerileri = vi.fn()
    a.sureOnerileriniDinle(kod, sahipOnerileri)
    c.sureOnerileriniDinle(kod, katilimciOnerileri)
    expect((await b.sureOner(kod, 0, 1800)).tamam).toBe(false)
    await dg(a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 }))
    const ilk = (await dg(a.odaOku(kod)))!.sayac!
    expect((await a.sureOner(kod, 1, 1800)).tamam).toBe(false)
    await dg(b.sureOner(kod, 1, 1800))
    const eski = sahipOnerileri.mock.lastCall![0][0]
    await dg(b.sureOner(kod, 1, 2700))
    expect(sahipOnerileri).toHaveBeenLastCalledWith([expect.objectContaining({ uid: 'B', toplamSn: 2700 })])
    expect(katilimciOnerileri).toHaveBeenLastCalledWith([])
    await dg(a.sureOnerisiniYanitla(kod, eski, false))
    expect((await a.sureOnerisiniYanitla(kod, eski, true)).tamam).toBe(false)
    await dg(a.sahipligiDevret(kod, 'C'))
    const oneri = katilimciOnerileri.mock.lastCall![0][0]
    expect(oneri.uid).toBe('B')
    expect(sahipOnerileri).toHaveBeenLastCalledWith([])
    expect((await a.sureOnerisiniYanitla(kod, oneri, true)).tamam).toBe(false)
    ilerle(60_000)
    await dg(c.sureOnerisiniYanitla(kod, oneri, true))
    const sayac = (await dg(b.odaOku(kod)))!.sayac!
    expect(sayac).toMatchObject({ toplamSn: 2700, kalanSn: 2640, surum: ilk.surum, turBaslangic: ilk.turBaslangic })
    expect(katilimciOnerileri).toHaveBeenLastCalledWith([])
  })

  it('iki dakika dolunca veya yeni tur başlayınca eski öneri kabul edilemez', async () => {
    const { a, b, kod, ilerle } = await ucluOda()
    const oneriler = vi.fn()
    a.sureOnerileriniDinle(kod, oneriler)
    await dg(a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 }))
    await dg(b.sureOner(kod, 1, 1800))
    ilerle(120_000)
    expect((await a.sureOnerisiniYanitla(kod, oneriler.mock.lastCall![0][0], true)).tamam).toBe(false)
    await dg(b.sureOner(kod, 1, 1800))
    const oneri = oneriler.mock.lastCall![0][0]
    await dg(a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'mola', toplamSn: 300 }))
    expect((await a.sureOnerisiniYanitla(kod, oneri, true)).tamam).toBe(false)
  })
})

describe('katılımcı çıkarma', () => {
  it('yalnız sahip çıkarabilir; çıkarılan diğer sahip tarafından da davet edilemez', async () => {
    const { a, b, c, kod, m } = await ucluOda()
    m.arkadasYap('B', 'C')
    const cikarildi = vi.fn()
    b.odayiDinle(kod, cikarildi)
    expect((await c.uyeCikar(kod, 'B')).tamam).toBe(false)
    expect((await a.uyeCikar(kod, 'A')).tamam).toBe(false)
    await dg(a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 }))
    await dg(b.sureOner(kod, 1, 1800))
    await dg(a.uyeCikar(kod, 'B'))
    expect(cikarildi).toHaveBeenLastCalledWith(null, expect.any(OdadanCikarilma))
    expect(await b.odaOku(kod)).toMatchObject({ tamam: false, hata: expect.any(OdadanCikarilma) })
    expect((await b.sureOner(kod, 1, 1800)).tamam).toBe(false)
    expect((await b.durumGuncelle('mola')).tamam).toBe(false)
    await dg(a.sahipligiDevret(kod, 'C'))
    expect((await c.davetEt(kod, 'B')).tamam).toBe(false)
    expect(await b.katil(kod, 'calisiyor')).toMatchObject({ tamam: false, hata: expect.any(OdadanCikarilma) })
    const oneriler = vi.fn()
    c.sureOnerileriniDinle(kod, oneriler)
    expect(oneriler).toHaveBeenLastCalledWith([])
  })
})

describe('oda kurma ve davet', () => {
  it('oda kurulur; tekrar çağrı aynı kodu verir (tek oda)', async () => {
    const { kur } = dunya()
    const a = kur('A')
    const r1 = await a.odaOlustur()
    const r2 = await a.odaOlustur()
    expect(r1.tamam && r2.tamam && r1.deger === r2.deger).toBe(true)
  })

  it('arkadaş olmayan davet edilemez', async () => {
    const { kur } = dunya()
    const a = kur('A')
    const s = await a.davetEt(await dg(a.odaOlustur()), 'X')
    expect(!s.tamam && s.hata.kod).toBe('yetki')
  })

  it('yalnız sahip davet eder; davet alıcıya düşer, aynı kişi iki kez davet edilemez', async () => {
    const { m, kur } = dunya()
    m.arkadasYap('A', 'B')
    m.arkadasYap('B', 'C')
    const [a, b] = [kur('A'), kur('B')]
    const kod = await dg(a.odaOlustur())
    expect((await a.davetEt(kod, 'B')).tamam).toBe(true)
    const tekrar = await a.davetEt(kod, 'B')
    expect(!tekrar.tamam && tekrar.hata.kod).toBe('zatenVar')
    const sahipDegil = await b.davetEt(kod, 'C')
    expect(!sahipDegil.tamam && sahipDegil.hata.kod).toBe('yetki')
    const gelen = await b.gelenDavetler()
    expect(gelen.tamam && gelen.deger).toMatchObject([{ odaKodu: kod, gonderen: 'A', gonderenAd: 'ad_A' }])
  })

  it(`kapasite ${ODA_KAPASITESI} (sahip dahil); geri alınca yer açılır`, async () => {
    const { m, kur } = dunya()
    const a = kur('A')
    const kod = await dg(a.odaOlustur())
    for (let i = 1; i < ODA_KAPASITESI; i++) {
      m.arkadasYap('A', `U${i}`)
      expect((await a.davetEt(kod, `U${i}`)).tamam).toBe(true)
    }
    m.arkadasYap('A', 'FAZLA')
    const dolu = await a.davetEt(kod, 'FAZLA')
    expect(!dolu.tamam && dolu.hata.kod).toBe('kota')
    await a.davetiGeriAl(kod, 'U1')
    expect((await a.davetEt(kod, 'FAZLA')).tamam).toBe(true)
  })

  it('davetsiz katılamaz; reddedilen davet silinir ve izin gider', async () => {
    const { m, kur } = dunya()
    m.arkadasYap('A', 'B')
    const [a, b, x] = [kur('A'), kur('B'), kur('X')]
    const kod = await dg(a.odaOlustur())
    const izinsiz = await x.katil(kod, 'calisiyor')
    expect(!izinsiz.tamam && izinsiz.hata.kod).toBe('yetki')
    await a.davetEt(kod, 'B')
    await b.davetiReddet(kod)
    expect(await dg(b.gelenDavetler())).toEqual([])
    const sonra = await b.katil(kod, 'calisiyor')
    expect(!sonra.tamam && sonra.hata.kod).toBe('yetki')
  })

  it('katılınca davet silinir; çevrimdışıyken ve bağlanmadan işlem yapılamaz', async () => {
    const { m, kur } = dunya()
    m.arkadasYap('A', 'B')
    const [a, b] = [kur('A'), kur('B')]
    const kod = await dg(a.odaOlustur())
    await a.davetEt(kod, 'B')
    await b.katil(kod, 'calisiyor')
    expect(await dg(b.gelenDavetler())).toEqual([])
    m.cevrimdisi = true
    const r = await a.odaOlustur()
    expect(!r.tamam && r.hata.kod).toBe('cevrimdisi')
    m.cevrimdisi = false
    const baglanmamis = m.servis('Z', 'ad_Z')
    const z = await baglanmamis.odaOlustur()
    expect(!z.tamam && z.hata.kod).toBe('cevrimdisi')
  })
})

describe('presence ve onDisconnect', () => {
  it('üyeler katılma sırasıyla ve durumlarıyla görünür; durum güncellenir', async () => {
    const { a, b, kod } = await ucluOda()
    const { kayit } = son(a, kod)
    expect(kayit.g?.uyeler.map((u) => [u.uid, u.durum])).toEqual([['A', 'calisiyor'], ['B', 'mola'], ['C', 'calisiyor']])
    await b.durumGuncelle('calisiyor')
    expect(kayit.g?.uyeler.find((u) => u.uid === 'B')?.durum).toBe('calisiyor')
  })

  it('bağlantı kopunca presence düşer ama izin kalır (yeniden katılabilir)', async () => {
    const { m, b, c, kod, a } = await ucluOda()
    const { kayit } = son(a, kod)
    m.baglantiKopar('C')
    expect(kayit.g?.uyeler.map((u) => u.uid)).toEqual(['A', 'B'])
    expect(kayit.g?.izinli).toContain('C')
    expect((await c.katil(kod, 'calisiyor')).tamam).toBe(true)
    expect(kayit.g?.uyeler.map((u) => u.uid)).toEqual(['A', 'B', 'C'])
    void b
  })

  it('ayrılan izni de kaybeder; dönmek için yeni davet gerekir', async () => {
    const { b, kod, a } = await ucluOda()
    const { kayit } = son(a, kod)
    await b.ayril()
    expect(kayit.g?.izinli).not.toContain('B')
    const r = await b.katil(kod, 'calisiyor')
    expect(!r.tamam && r.hata.kod).toBe('yetki')
  })
})

describe('sunucu saati ofseti ve ortak sayaç', () => {
  it('telefon saati kaymış istemciler aynı kalan süreyi görür', async () => {
    const d = dunya()
    d.m.arkadasYap('A', 'B')
    const a = d.kur('A', 0)
    const b = d.kur('B', 10 * 60_000) // B'nin saati 10 dk ileri
    const kod = await dg(a.odaOlustur())
    await a.davetEt(kod, 'B')
    await a.katil(kod, 'calisiyor')
    await b.katil(kod, 'calisiyor')
    expect((await a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })).tamam).toBe(true)
    d.ilerle(300_000)
    const ga = son(a, kod).kayit.g!
    const gb = son(b, kod).kayit.g!
    const ka = sayacHesapla(ga.sayac, a.sunucuSimdi()).kalanSn
    const kb = sayacHesapla(gb.sayac, b.sunucuSimdi()).kalanSn
    expect(ka).toBe(1200)
    expect(kb).toBe(1200)
    // Ofset olmasaydı B 10 dk "geride" görünürdü: yerel saate güvenmenin ne yaptığı:
    expect(sayacHesapla(gb.sayac, Date.now() * 0 + 1_700_000_000_000 + 300_000 + 10 * 60_000).kalanSn).toBe(600)
  })

  it('yalnız sahip sayacı değiştirir; sahip değilse yetki hatası', async () => {
    const { a, b, kod } = await ucluOda()
    const r = await b.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    expect(!r.tamam && r.hata.kod).toBe('yetki')
    expect((await a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })).tamam).toBe(true)
  })

  it('duraklat/devam: kalan donar, tur numarası ve tur başlangıcı korunur', async () => {
    const { a, kod, ilerle } = await ucluOda()
    await a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    const ilk = son(a, kod).kayit.g!.sayac!
    ilerle(100_000)
    await a.sayacIstegiYap(kod, { tur: 'duraklat' })
    ilerle(3_600_000)
    const dur = son(a, kod).kayit.g!.sayac!
    expect(sayacHesapla(dur, a.sunucuSimdi())).toMatchObject({ durum: 'duraklatildi', kalanSn: 1400 })
    await a.sayacIstegiYap(kod, { tur: 'devam' })
    const dv = son(a, kod).kayit.g!.sayac!
    expect(dv.surum).toBe(ilk.surum)
    expect(dv.turBaslangic).toBe(ilk.turBaslangic)
    ilerle(400_000)
    expect(sayacHesapla(dv, a.sunucuSimdi()).kalanSn).toBe(1000)
  })
})

describe('sahip devri ve temizlik', () => {
  it('sahip bağlantısı kopunca en eski üye devralır; sayaç sürer', async () => {
    const { m, a, b, c, kod, ilerle } = await ucluOda()
    await a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    const ub = son(b, kod)
    const uc = son(c, kod)
    m.baglantiKopar('A')
    expect(ub.kayit.g?.sahip).toBe('B')
    expect(uc.kayit.g?.sahip).toBe('B')
    ilerle(60_000)
    expect(sayacHesapla(ub.kayit.g!.sayac, b.sunucuSimdi()).durum).toBe('calisiyor')
    // Yeni sahip sayacı yönetebilir, eski sahip (yeniden katılsa da) yönetemez.
    expect((await b.sayacIstegiYap(kod, { tur: 'duraklat' })).tamam).toBe(true)
    await a.katil(kod, 'calisiyor')
    const r = await a.sayacIstegiYap(kod, { tur: 'devam' })
    expect(!r.tamam && r.hata.kod).toBe('yetki')
  })

  it('sahip ayrılınca da devir olur; son çıkan odayı ve davetleri siler', async () => {
    const { m, a, b, c, kod } = await ucluOda()
    const ub = son(b, kod)
    await a.ayril()
    expect(ub.kayit.g?.sahip).toBe('B')
    expect(m.sahipOda.get('B')).toBe(kod)
    expect(m.sahipOda.has('A')).toBe(false)
    await b.ayril()
    expect(m.odalar.has(kod)).toBe(true)
    await c.ayril()
    expect(m.odalar.has(kod)).toBe(false)
    expect(m.sahipOda.size).toBe(0)
  })

  it('son çıkan oda silinince bekleyen davetler de gider', async () => {
    const { m, kur } = dunya()
    m.arkadasYap('A', 'B')
    const [a, b] = [kur('A'), kur('B')]
    const kod = await dg(a.odaOlustur())
    await a.davetEt(kod, 'B')
    await a.katil(kod, 'calisiyor')
    await a.ayril()
    expect(m.odalar.has(kod)).toBe(false)
    expect(await dg(b.gelenDavetler())).toEqual([])
  })

  it('bayat oda: süre dolunca katılım kapanır ve sahibi temizler', async () => {
    const { m, kur, ilerle } = dunya()
    m.arkadasYap('A', 'B')
    const [a, b] = [kur('A'), kur('B')]
    const kod = await dg(a.odaOlustur())
    await a.davetEt(kod, 'B')
    ilerle(ODA_OMRU_MS + 1)
    const r = await b.katil(kod, 'calisiyor')
    expect(!r.tamam && r.hata.kod).toBe('bulunamadi')
    expect(await dg(b.gelenDavetler())).toEqual([])
    await a.bayatTemizle()
    expect(m.odalar.has(kod)).toBe(false)
    // Bayat oda yerine yenisi kurulur.
    expect((await a.odaOlustur()).tamam).toBe(true)
  })

  it('hesap silme: sahip olunan oda, davetler ve presence temizlenir', async () => {
    const { m, a, b, kod } = await ucluOda()
    await b.hesapVerisiniSil()
    expect(m.davetler.get('B')).toBeUndefined()
    expect(m.odalar.get(kod)?.uyeler.has('B')).toBe(false)
    // Sahip silinirken odada C hâlâ varsa oda C'yle sürer (devir C/B'ye); A'dan iz kalmaz.
    await a.hesapVerisiniSil()
    expect(m.sahipOda.has('A')).toBe(false)
    expect(m.odalar.get(kod)?.izinli.has('A')).toBe(false)
  })

  it('hesap silme: tek başına olan sahibin odası ve davetleri silinir', async () => {
    const { m, kur } = dunya()
    m.arkadasYap('A', 'B')
    const [a, b] = [kur('A'), kur('B')]
    const kod = await dg(a.odaOlustur())
    await a.davetEt(kod, 'B')
    await a.hesapVerisiniSil()
    expect(m.odalar.has(kod)).toBe(false)
    expect(await dg(b.gelenDavetler())).toEqual([])
  })

  it('hesap silme: gönderdiği davetler alıcıların kutusundan da silinir', async () => {
    const { m, kur } = dunya()
    m.arkadasYap('A', 'B')
    const [a, b] = [kur('A'), kur('B')]
    const kod = await dg(a.odaOlustur())
    await a.davetEt(kod, 'B')
    // Oda silinmeden (başkası katılmış gibi) yalnız davet kalıntısını sına.
    m.odalar.delete(kod)
    expect((await dg(b.gelenDavetler())).length).toBe(1)
    await a.hesapVerisiniSil()
    expect(await dg(b.gelenDavetler())).toEqual([])
  })
})

