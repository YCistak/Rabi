import { describe, expect, it } from 'vitest'
import { haftalikOzetHesapla } from '../arkadas/ozet-hesap'
import { alanDurerekYaz, arkadasDto, arkadasHatasiniEsle, belgedenOzet, istekDto, ozetBelgesi, profilDto, type ReddedilenAlanlar } from './arkadas'
import type { OzetGirdisi } from '../arayuzler/arkadas'

const girdi = haftalikOzetHesapla(
  {
    gunlukKayitlar: [{ tarih: '2026-12-08', kayitlar: [{ ders: 'Mat', toplam: 12, dogru: 8, yanlis: 2 }] }],
    soruSayaci: { '2026-12-07': 7 },
    oyunGecmisi: [],
    pomodoroGecmis: [],
    oyunlar: { islem: { enIyiDogru: 20, enIyiSeri: 5, oynananTur: 1, toplamDogru: 20, toplamYanlis: 1, hatasizTur: 0, sonTarih: '2026-12-08' } },
    rozetSayisi: 4,
    gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: false,
  },
  '2026-12-09',
  'u1',
)

describe('arkadaş özet belgesi (DTO)', () => {
  it('günler tek dizge olarak yazılır; yalnız izinli alanlar çıkar', () => {
    const d = ozetBelgesi(girdi, 'ayse')
    expect(Object.keys(d).sort()).toEqual(['gunler', 'kullanici_adi', 'rekorlar', 'rozet_sayisi', 'seri'])
    const gunler = String(d.gunler).split(';')
    expect(gunler).toHaveLength(7)
    expect(gunler[0]).toBe('0,7,0,0,0,0,0') // st, sb, oy, pdk, pad, tur, osn
    expect(gunler[1]).toBe('12,0,0,0,0,0,0')
    expect(d.rekorlar).toEqual([{ o: 'islem', d: 20 }])
  })

  it('belgeden özete geri döner (gidiş-dönüş)', () => {
    const d = ozetBelgesi(girdi, 'ayse')
    const o = belgedenOzet('u1', girdi.haftaKodu, d, girdi.baslangic, 123)
    expect(o).toMatchObject({ uid: 'u1', kullaniciAdi: 'ayse', haftaKodu: girdi.haftaKodu, baslangic: girdi.baslangic, rozetSayisi: 4, guncelleme: 123 })
    expect(o?.gunler).toEqual(girdi.gunler)
    expect(o?.rekorlar).toEqual([{ oyun: 'islem', dogru: 20 }])
  })

  it('deneme netleri yalnız varsa yazılır ve geri okunur', () => {
    const denemeler = [{ tur: 'tyt' as const, noktalar: [{ iso: '2026-12-06', net: 56.5 }] }]
    const d = ozetBelgesi({ ...girdi, denemeler }, 'ayse')
    expect(d.denemeler).toBe('T,20261206:56.5')
    expect(belgedenOzet('u1', girdi.haftaKodu, d, 0, 0)?.denemeler).toEqual(denemeler)
    expect(belgedenOzet('u1', girdi.haftaKodu, ozetBelgesi(girdi, 'ayse'), 0, 0)).not.toHaveProperty('denemeler')
    expect(belgedenOzet('u1', girdi.haftaKodu, { ...d, denemeler: 'T,bozuk' }, 0, 0)).not.toHaveProperty('denemeler')
  })

  it('profil resmi yalnız biçimi doğruysa yazılır ve geri okunur', () => {
    const d = ozetBelgesi({ ...girdi, resim: 'rabi-07' }, 'ayse')
    expect(d.resim).toBe('rabi-07')
    expect(belgedenOzet('u1', girdi.haftaKodu, d, 0, 0)?.resim).toBe('rabi-07')
    expect(ozetBelgesi(girdi, 'ayse')).not.toHaveProperty('resim')
    expect(ozetBelgesi({ ...girdi, resim: 'https://x/y.png' }, 'ayse')).not.toHaveProperty('resim')
    expect(belgedenOzet('u1', girdi.haftaKodu, { ...d, resim: 'data:image/png' }, 0, 0)).not.toHaveProperty('resim')
    // Bu sürümün bilmediği ama biçimi doğru resim taşınır; gösterim harfe düşer.
    expect(belgedenOzet('u1', girdi.haftaKodu, { ...d, resim: 'rabi-42' }, 0, 0)?.resim).toBe('rabi-42')
  })

  it('bozuk belgede eksik alanları sıfırlar, adsız belgeyi atar', () => {
    expect(belgedenOzet('u1', '2026-12-07', { gunler: 'x' }, 0, 0)).toBeNull()
    const o = belgedenOzet('u1', '2026-12-07', { kullanici_adi: 'a', gunler: 'x,3' }, 0, 0)
    expect(o?.gunler[0]).toMatchObject({ st: 0, sb: 3 })
    expect(o?.gunler).toHaveLength(7)
  })
})

describe('arkadaş hata eşleme', () => {
  it('izin hatası yetki, ağ hatası çevrimdışı olur', () => {
    expect(arkadasHatasiniEsle({ code: 'permission-denied' }).kod).toBe('yetki')
    expect(arkadasHatasiniEsle({ code: 'unavailable' }).kod).toBe('cevrimdisi')
    expect(arkadasHatasiniEsle({ code: 'resource-exhausted' }).kod).toBe('kota')
  })
})

describe('eski kural yayındayken özet yazımı', () => {
  const yetkiYok = Object.assign(new Error('izin yok'), { code: 'permission-denied' })
  /** 2026-12-10'da yayımlanan kural (fedfdcd): `denemeler` var, `resim` yok. */
  const eskiKural = (x: OzetGirdisi) => {
    yazilan.push(x)
    return x.resim !== undefined ? Promise.reject(yetkiYok) : Promise.resolve()
  }
  let yazilan: OzetGirdisi[] = []
  const tam: OzetGirdisi = { ...girdi, denemeler: [{ tur: 'tyt', noktalar: [{ iso: '2026-12-06', net: 56.5 }] }], resim: 'rabi-07' }

  it('resim reddedilince resimsiz yeniden yazılır, netler gider; sonraki yazımlar resmi hiç denemez', async () => {
    yazilan = []
    const r: ReddedilenAlanlar = { denemeler: false, resim: false }
    await alanDurerekYaz(tam, eskiKural, r)
    expect(yazilan).toHaveLength(2)
    expect(yazilan[1]).not.toHaveProperty('resim')
    expect(yazilan[1].denemeler).toEqual(tam.denemeler)
    expect(r).toEqual({ denemeler: false, resim: true })
    yazilan = []
    await alanDurerekYaz(tam, eskiKural, r)
    expect(yazilan).toHaveLength(1)
    expect(yazilan[0]).not.toHaveProperty('resim')
  })

  it('yeni kuralda resim gider; yetki dışı hata ve alansız ret olduğu gibi döner', async () => {
    const yeni: OzetGirdisi[] = []
    await alanDurerekYaz(tam, async (x) => void yeni.push(x), { denemeler: false, resim: false })
    expect(yeni).toEqual([tam])
    const ag = Object.assign(new Error('ağ'), { code: 'unavailable' })
    await expect(alanDurerekYaz(tam, () => Promise.reject(ag), { denemeler: false, resim: false })).rejects.toBe(ag)
    await expect(alanDurerekYaz(girdi, () => Promise.reject(yetkiYok), { denemeler: false, resim: false })).rejects.toBe(yetkiYok)
  })
})

describe('geçici ret netleri oturum boyunca düşürmez', () => {
  const yetkiYok = Object.assign(new Error('izin yok'), { code: 'permission-denied' })
  const tam: OzetGirdisi = { ...girdi, denemeler: [{ tur: 'tyt', noktalar: [{ iso: '2026-12-06', net: 56.5 }] }], resim: 'rabi-07' }

  it('alanlar düştüğü hâlde yine reddedilirse hiçbir alan işaretlenmez; sonraki yazım netleri gönderir', async () => {
    const r: ReddedilenAlanlar = { denemeler: false, resim: false }
    await expect(alanDurerekYaz(tam, () => Promise.reject(yetkiYok), r)).rejects.toBe(yetkiYok)
    expect(r).toEqual({ denemeler: false, resim: false })
    const yazilan: OzetGirdisi[] = []
    await alanDurerekYaz(tam, async (x) => void yazilan.push(x), r)
    expect(yazilan).toEqual([tam])
  })

  it('yalnız netsiz yazım geçerse netler işaretlenir', async () => {
    const r: ReddedilenAlanlar = { denemeler: false, resim: false }
    const kural = (x: OzetGirdisi) => (x.denemeler !== undefined ? Promise.reject(yetkiYok) : Promise.resolve())
    await alanDurerekYaz(tam, kural, r)
    expect(r).toEqual({ denemeler: true, resim: true })
  })
})

describe('davet alanlarının DTO\'su', () => {
  const zaman = (ms: number) => ({ toMillis: () => ms })
  it('profil: olusturma ve davet eden varsa okunur, eski profilde yok', () => {
    expect(profilDto('u', { kullanici_adi: 'a', kod: 'K', ad_degisim: zaman(5) })).toEqual({ uid: 'u', kullaniciAdi: 'a', kod: 'K', adDegisim: 5 })
    expect(profilDto('u', { kullanici_adi: 'a', kod: 'K', ad_degisim: zaman(5), olusturma: zaman(3), davet_eden: 'X' })).toMatchObject({ olusturma: 3, davetEden: 'X' })
  })
  it('bağ ve istek: yalnız davet === true işaret sayılır', () => {
    expect(arkadasDto('n', { ad: 'nur', olusturma: zaman(1), davet: true }).davet).toBe(true)
    expect(arkadasDto('n', { ad: 'nur', olusturma: zaman(1), davet: 'evet' })).not.toHaveProperty('davet')
    expect(istekDto('n', { gonderen_adi: 'nur', olusturma: zaman(1), davet: true }).davet).toBe(true)
    expect(istekDto('n', { gonderen_adi: 'nur', olusturma: zaman(1) })).not.toHaveProperty('davet')
  })
})
