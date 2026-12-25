import { describe, expect, it } from 'vitest'
import { ANAHTARLAR } from '../../depo'
import { BellekDepo } from '../bellek/depo'
import { bellekDurumDeposu } from './durum'
import { SenkronMotoru, type YerelErisim } from './motor'

/** Senkron senaryoları — bellek adapter'ıyla, ağ yok. */

function yerelOlustur(baslangic: Record<string, unknown> = {}) {
  const harita = new Map<string, string>(Object.entries(baslangic).map(([k, v]) => [k, JSON.stringify(v)]))
  const yerel: YerelErisim & { deger: (k: string) => unknown; ayarla: (k: string, v: unknown) => void } = {
    oku: (k) => harita.get(k) ?? null,
    yaz: (k, ham) => void harita.set(k, ham),
    deger: (k) => (harita.has(k) ? JSON.parse(harita.get(k) as string) : undefined),
    ayarla: (k, v) => void harita.set(k, JSON.stringify(v)),
  }
  return yerel
}

function kurulum(o: { yerel?: Record<string, unknown>; depo?: BellekDepo; izin?: () => boolean; tavan?: number; ilkTavan?: number } = {}) {
  const saat = { simdi: Date.parse('2026-06-10T09:00:00') }
  const depo = o.depo ?? new BellekDepo(() => saat.simdi)
  const yerel = yerelOlustur(o.yerel)
  const durumDeposu = bellekDurumDeposu()
  const uyarilar: string[] = []
  const motor = new SenkronMotoru({
    uid: 'u1',
    depo,
    yerel,
    durumDeposu,
    izinVar: o.izin ?? (() => true),
    saat: () => saat.simdi,
    gunlukTavan: o.tavan,
    ilkYedekTavani: o.ilkTavan,
    uyar: (m) => uyarilar.push(m),
  })
  return { motor, depo, yerel, durumDeposu, saat, uyarilar }
}

const seans = (id: string, baslangic: string) => ({ id, baslangic, dakika: 25 })
const icerik = (depo: BellekDepo, anahtar: string, yil?: number) => JSON.parse(depo.belge(anahtar, yil)?.icerik ?? 'null')

describe('senkron motoru', () => {
  it('izin (giriş + rıza) yoksa buluta tek çağrı bile yapılmaz', async () => {
    const { motor, depo } = kurulum({ yerel: { [ANAHTARLAR.ayarlar]: { ad: 'A' } }, izin: () => false })
    expect((await motor.gonder()).tur).toBe('izinYok')
    expect((await motor.geriYukle(async () => ({ elenenYanlisSoru: 0 }))).tur).toBe('izinYok')
    expect(depo.cagriSayisi).toBe(0)
  })

  it('boş bulutta ilk yedek her yazılmış anahtarı gönderir; değişmeyen ikinci kez gitmez', async () => {
    const { motor, depo } = kurulum({
      yerel: {
        [ANAHTARLAR.ayarlar]: { ad: 'A', gunlukHedef: 200 },
        [ANAHTARLAR.rozetler]: [{ rozetId: 'r', tarih: '2026-06-01' }],
        [ANAHTARLAR.cihazKimligi]: 'mavi-tavsan-1',
      },
    })
    const s = await motor.gonder()
    expect(s.tur).toBe('tamam')
    expect(depo.belgeSayisi).toBe(2)
    expect(icerik(depo, 'ayarlar')).toEqual({ ad: 'A', gunlukHedef: 200 })
    // Cihaza özgü anahtar gitmedi.
    expect(depo.belge('cihazKimligi')).toBeUndefined()
    const once = depo.yazmaSayisi
    expect((await motor.gonder()).tur).toBe('degisiklikYok')
    expect(depo.yazmaSayisi).toBe(once)
  })

  it('cihaza özgü tercihler buluta yazılmaz ve yerel ayarlar değişmez', async () => {
    const ortak = { ad: 'Öğrenci', gunlukHedef: 120, davetKodu: 'ABCDEFGH23' }
    const ayarlar = { ...ortak, tema: 'koyu', bildirimAcik: false, oyunSesi: false, oyunMuzigi: true, oyunMuzikTuru: 'mod' }
    const { motor, depo, yerel } = kurulum({ yerel: { [ANAHTARLAR.ayarlar]: ayarlar } })
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(icerik(depo, 'ayarlar')).toEqual(ortak)
    expect(yerel.deger(ANAHTARLAR.ayarlar)).toEqual(ayarlar)

    const once = depo.yazmaSayisi
    yerel.ayarla(ANAHTARLAR.ayarlar, { ...ayarlar, tema: 'acik', bildirimAcik: true, oyunSesi: true })
    motor.degisti(ANAHTARLAR.ayarlar)
    expect((await motor.gonder()).tur).toBe('degisiklikYok')
    expect(depo.yazmaSayisi).toBe(once)

    yerel.ayarla(ANAHTARLAR.ayarlar, { ...ayarlar, gunlukHedef: 250 })
    motor.degisti(ANAHTARLAR.ayarlar)
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(icerik(depo, 'ayarlar')).toEqual({ ...ortak, gunlukHedef: 250 })
  })

  it('eski bulut ayarları geri yüklenince cihazın tercihleri kalır ve sonraki yedekten çıkar', async () => {
    const depo = new BellekDepo(() => Date.parse('2026-06-01T00:00:00'))
    const ortak = { ad: 'Öğrenci', gunlukHedef: 120, davetKodu: 'ABCDEFGH23' }
    depo.disaridanYaz('ayarlar', JSON.stringify({ ...ortak, tema: 'acik', bildirimAcik: true, oyunSesi: true, oyunMuzigi: false, oyunMuzikTuru: 'lofi' }))
    const cihaz = { tema: 'koyu', bildirimAcik: false, oyunSesi: false, oyunMuzigi: true, oyunMuzikTuru: 'mod' }
    const { motor, yerel } = kurulum({ depo, yerel: { [ANAHTARLAR.ayarlar]: { ad: 'Yerel', ...cihaz } } })
    expect((await motor.gonder()).tur).toBe('geriYuklemeBekliyor')
    expect((await motor.geriYukle(async (degerler) => {
      yerel.ayarla(ANAHTARLAR.ayarlar, degerler.ayarlar)
      return { elenenYanlisSoru: 0 }
    })).tur).toBe('tamam')
    expect(yerel.deger(ANAHTARLAR.ayarlar)).toEqual({ ...ortak, ...cihaz })
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(icerik(depo, 'ayarlar')).toEqual(ortak)
    expect(yerel.deger(ANAHTARLAR.ayarlar)).toEqual({ ...ortak, ...cihaz })
  })

  it('bulutta silinmiş belgeyi yeniden oluşturur (hesap silmede `silme-kapisi.ts` bu yüzden var)', async () => {
    const { motor, depo, yerel } = kurulum({ yerel: { [ANAHTARLAR.ayarlar]: { ad: 'A' } } })
    await motor.gonder()
    await depo.tumunuSil()
    yerel.ayarla(ANAHTARLAR.ayarlar, { ad: 'B' })
    motor.degisti(ANAHTARLAR.ayarlar)
    await motor.gonder()
    expect(icerik(depo, 'ayarlar')).toEqual({ ad: 'B' })
  })

  it('büyüyen listeler yıla bölünür; yalnız değişen yılın belgesi yazılır', async () => {
    const { motor, depo, yerel } = kurulum({
      yerel: { [ANAHTARLAR.pomodoroGecmis]: [seans('a', '2025-12-31T20:00:00Z'), seans('b', '2026-01-02T08:00:00Z')] },
    })
    await motor.gonder()
    expect(icerik(depo, 'pomodoroGecmis', 2025)).toEqual([seans('a', '2025-12-31T20:00:00Z')])
    expect(icerik(depo, 'pomodoroGecmis', 2026)).toEqual([seans('b', '2026-01-02T08:00:00Z')])
    const once = depo.yazmaSayisi
    yerel.ayarla(ANAHTARLAR.pomodoroGecmis, [seans('a', '2025-12-31T20:00:00Z'), seans('b', '2026-01-02T08:00:00Z'), seans('c', '2026-03-01T08:00:00Z')])
    await motor.gonder()
    expect(depo.yazmaSayisi - once).toBe(1)
    expect(depo.belge('pomodoroGecmis', 2025)?.surum).toBe(1)
    expect(depo.belge('pomodoroGecmis', 2026)?.surum).toBe(2)
  })

  it('bir yılın bütün kayıtları silinince o yıl bulutta boş listeye döner', async () => {
    const { motor, depo, yerel } = kurulum({
      yerel: { [ANAHTARLAR.denemeler]: [{ id: 'd1', tarih: '2025-05-01' }, { id: 'd2', tarih: '2026-05-01' }] },
    })
    await motor.gonder()
    yerel.ayarla(ANAHTARLAR.denemeler, [{ id: 'd2', tarih: '2026-05-01' }])
    await motor.gonder()
    expect(icerik(depo, 'denemeler', 2025)).toEqual([])
  })

  it('silinen deneme başka cihazın eski yedeğiyle geri gelmez (birleşmeyen anahtar)', async () => {
    const { motor, depo, yerel, saat } = kurulum({ yerel: { [ANAHTARLAR.denemeler]: [{ id: 'd1', tarih: '2026-05-01' }, { id: 'd2', tarih: '2026-05-02' }] } })
    await motor.gonder()
    saat.simdi += 1000
    motor.degisti(ANAHTARLAR.denemeler)
    yerel.ayarla(ANAHTARLAR.denemeler, [{ id: 'd2', tarih: '2026-05-02' }])
    await motor.gonder()
    expect(icerik(depo, 'denemeler', 2026)).toEqual([{ id: 'd2', tarih: '2026-05-02' }])
  })

  it('çakışma: pomodoro iki cihazda id ile birleşir, bu cihaza da yazılır', async () => {
    const { motor, depo, yerel } = kurulum({ yerel: { [ANAHTARLAR.pomodoroGecmis]: [seans('a', '2026-06-01T08:00:00Z')] } })
    await motor.gonder()
    // Öbür telefon kendi seansını ekledi.
    depo.disaridanYaz('pomodoroGecmis', JSON.stringify([seans('a', '2026-06-01T08:00:00Z'), seans('x', '2026-06-02T08:00:00Z')]), 2026)
    yerel.ayarla(ANAHTARLAR.pomodoroGecmis, [seans('a', '2026-06-01T08:00:00Z'), seans('b', '2026-06-03T08:00:00Z')])
    const s = await motor.gonder()
    expect(s.tur).toBe('tamam')
    const ids = (icerik(depo, 'pomodoroGecmis', 2026) as Array<{ id: string }>).map((k) => k.id).sort()
    expect(ids).toEqual(['a', 'b', 'x'])
    expect((yerel.deger(ANAHTARLAR.pomodoroGecmis) as Array<{ id: string }>).map((k) => k.id).sort()).toEqual(['a', 'b', 'x'])
  })

  it('çakışma: rozetler rozetId ile, oyun turları tarih+oyun+saniye ile birleşir', async () => {
    const { motor, depo, yerel, durumDeposu } = kurulum({ yerel: { [ANAHTARLAR.rozetler]: [{ rozetId: 'r1', tarih: '2026-06-01' }] } })
    depo.disaridanYaz('rozetler', JSON.stringify([{ rozetId: 'r2', tarih: '2026-05-01' }]))
    depo.disaridanYaz('oyunGecmisi', JSON.stringify([{ tarih: '2026-06-01', oyun: 'ses', saniye: 30, dogru: 3 }]))
    yerel.ayarla(ANAHTARLAR.oyunGecmisi, [{ tarih: '2026-06-02', oyun: 'ses', saniye: 40, dogru: 4 }])
    // İlk eşleşme önceden yapılmış (bu bulutu tanıyan cihaz): gönderimde birleşir.
    durumDeposu.yaz({ ...motor.durum(), ilkEslesme: true })
    await motor.gonder()
    expect((icerik(depo, 'rozetler') as Array<{ rozetId: string }>).map((r) => r.rozetId).sort()).toEqual(['r1', 'r2'])
    expect(icerik(depo, 'oyunGecmisi')).toHaveLength(2)
  })

  it('çakışma: birleşmeyen anahtarda bulut daha yeniyse üzerine yazılmaz; sonra yapılan değişiklik kazanır', async () => {
    const { motor, depo, yerel, saat, durumDeposu } = kurulum({ yerel: { [ANAHTARLAR.hedef]: { bolum: 'A' } } })
    motor.degisti(ANAHTARLAR.hedef)
    await motor.gonder()
    // Bu cihazda eski bir değişiklik (09:00:01), bulutta daha yeni (09:00:05).
    saat.simdi += 1000
    motor.degisti(ANAHTARLAR.hedef)
    yerel.ayarla(ANAHTARLAR.hedef, { bolum: 'B-eski' })
    saat.simdi += 4000
    depo.disaridanYaz('hedef', JSON.stringify({ bolum: 'C-yeni' }))
    await motor.gonder()
    expect(icerik(depo, 'hedef')).toEqual({ bolum: 'C-yeni' })
    expect(Object.keys(durumDeposu.deger?.bulutYeni ?? {})).toEqual(['hedef'])
    // Kullanıcı bu cihazda yeniden değiştirdi: artık bu cihazdaki daha yeni.
    saat.simdi += 1000
    motor.degisti(ANAHTARLAR.hedef)
    yerel.ayarla(ANAHTARLAR.hedef, { bolum: 'D' })
    await motor.gonder()
    expect(icerik(depo, 'hedef')).toEqual({ bolum: 'D' })
    expect(durumDeposu.deger?.bulutYeni).toEqual({})
  })

  it('kota (resource-exhausted): o gün otomatik gönderim durur, ertesi gün kaldığı yerden sürer', async () => {
    const { motor, depo, saat } = kurulum({ yerel: { [ANAHTARLAR.ayarlar]: { ad: 'A' } } })
    depo.kalanYazma = 0
    expect((await motor.gonder()).tur).toBe('kota')
    const cagri = depo.cagriSayisi
    expect((await motor.gonder()).tur).toBe('kota')
    expect(depo.cagriSayisi).toBe(cagri) // aynı gün ağa çıkmadı
    depo.kalanYazma = null
    saat.simdi += 24 * 3600 * 1000
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(icerik(depo, 'ayarlar')).toEqual({ ad: 'A' })
  })


  it('çevrimdışı: hiçbir şey kaybolmaz, bağlantı gelince gönderilir', async () => {
    const { motor, depo } = kurulum({ yerel: { [ANAHTARLAR.ayarlar]: { ad: 'A' } } })
    depo.cevrimdisi = true
    expect((await motor.gonder()).tur).toBe('cevrimdisi')
    depo.cevrimdisi = false
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(icerik(depo, 'ayarlar')).toEqual({ ad: 'A' })
  })

  it('günlük yazma tavanı: fazlası yerelde bekler, ertesi gün gider', async () => {
    const { motor, depo, saat } = kurulum({
      yerel: { [ANAHTARLAR.ayarlar]: {}, [ANAHTARLAR.hedef]: null, [ANAHTARLAR.rozetler]: [] },
      tavan: 2,
      ilkTavan: 2,
    })
    const s = await motor.gonder()
    expect(s).toMatchObject({ tur: 'tavan', yazilan: 2, bekleyen: 1 })
    expect((await motor.gonder()).tur).toBe('tavan')
    expect(depo.belgeSayisi).toBe(2)
    saat.simdi += 24 * 3600 * 1000
    expect((await motor.gonder()).tur).toBe('tamam')
    expect(depo.belgeSayisi).toBe(3)
  })

  it('sınırı aşan belge gönderilmez, anlamlı uyarı bırakılır', async () => {
    const { motor, depo, durumDeposu, uyarilar } = kurulum({ yerel: { [ANAHTARLAR.okumaGecmisi]: ['x'.repeat(950_000)] } })
    await motor.gonder()
    expect(depo.belge('okumaGecmisi')).toBeUndefined()
    expect(durumDeposu.deger?.buyukBelgeler).toEqual(['okumaGecmisi'])
    expect(uyarilar[0]).toContain('okumaGecmisi')
    expect(uyarilar[0]).not.toContain('xxx') // içerik günlüğe yazılmaz
  })

  it('yeni cihaz: bulutta yedek varken otomatik gönderim durur, geri yükleme birleştirir, sonra birleşik hâl buluta çıkar', async () => {
    const depo = new BellekDepo(() => Date.parse('2026-06-01T00:00:00'))
    depo.disaridanYaz('denemeler', JSON.stringify([{ id: 'eski', tarih: '2025-04-01' }]), 2025)
    depo.disaridanYaz('ayarlar', JSON.stringify({ ad: 'Bulut', buYilSinif: 11 }))
    depo.disaridanYaz('pomodoroGecmis', JSON.stringify([seans('p1', '2026-02-01T08:00:00Z')]), 2026)
    const { motor, yerel } = kurulum({
      depo,
      yerel: {
        [ANAHTARLAR.denemeler]: [{ id: 'yeni', tarih: '2026-06-01' }],
        [ANAHTARLAR.ayarlar]: { ad: '', buYilSinif: 12 },
      },
    })
    expect((await motor.gonder()).tur).toBe('geriYuklemeBekliyor')
    expect(depo.yazmaSayisi).toBe(0)

    let uygulanan: Record<string, unknown> = {}
    const s = await motor.geriYukle(async (d) => {
      uygulanan = d
      for (const [k, v] of Object.entries(d)) yerel.ayarla(ANAHTARLAR[k as keyof typeof ANAHTARLAR], v)
      return { elenenYanlisSoru: 0 }
    })
    expect(s).toMatchObject({ tur: 'tamam', anahtarSayisi: 3 })
    // Liste: kayıp yok (iki cihazın denemeleri), ayarlar buluttan.
    expect((uygulanan.denemeler as Array<{ id: string }>).map((d) => d.id).sort()).toEqual(['eski', 'yeni'])
    expect(uygulanan.ayarlar).toEqual({ ad: 'Bulut', buYilSinif: 11 })
    expect(uygulanan.pomodoroGecmis).toEqual([seans('p1', '2026-02-01T08:00:00Z')])

    expect((await motor.gonder()).tur).toBe('tamam')
    expect(icerik(depo, 'denemeler', 2026)).toEqual([{ id: 'yeni', tarih: '2026-06-01' }])
    expect(icerik(depo, 'denemeler', 2025)).toEqual([{ id: 'eski', tarih: '2025-04-01' }])
  })


  it('daha yeni şemayla yazılmış bulut yedeği geri yüklenmez (uygulamayı güncelle)', async () => {
    const depo = new BellekDepo()
    depo.disaridanYaz('ayarlar', '{}', undefined, 99)
    const { motor } = kurulum({ depo })
    let cagrildi = false
    const s = await motor.geriYukle(async () => {
      cagrildi = true
      return { elenenYanlisSoru: 0 }
    })
    expect(s).toMatchObject({ tur: 'hata', kod: 'sema' })
    expect(cagrildi).toBe(false)
  })

  it('başka hesapla girilince durum sıfırlanır (önceki hesabın sürümleri kullanılmaz)', async () => {
    const { motor, durumDeposu } = kurulum({ yerel: { [ANAHTARLAR.ayarlar]: {} } })
    durumDeposu.yaz({ ...(motor.durum()), uid: 'baska', ilkEslesme: true, belgeler: { ayarlar: { surum: 7, karma: 'x' } } })
    expect(motor.durum().belgeler).toEqual({})
    expect(motor.durum().uid).toBe('u1')
  })

  it('yerel anahtar değişimi yalnız gidecek anahtarlarda kaydedilir', () => {
    const { motor, durumDeposu } = kurulum()
    expect(motor.degisti(ANAHTARLAR.cihazKimligi)).toBe(false)
    expect(motor.degisti(ANAHTARLAR.denemeler)).toBe(true)
    expect(Object.keys(durumDeposu.deger?.degisim ?? {})).toEqual(['denemeler'])
  })
})
