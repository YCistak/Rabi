import { describe, expect, it } from 'vitest'
import { ROZETLER, geriDonusVarMi, hakEdilenler, hedefliHaftaSonlari, rozetDurumu, rozetListesi, KAYNAK_EN_AZ_KONU } from './rozetler'
import { DAVET_ODULU } from './davet-odulu'
import { konuKimligi, uniteler } from './kaynak-takibi/konular'
import type { Kaynak } from './kaynak-takibi/kaynak'
import type { GunlukKayit, PomodoroSeans, YanlisSoru } from './types'
import { gunKaydir } from './utils'

/** 2026-12-16 eklenen on başarım (Ai_Output/rabi/planlar/2026-12-16/basarim-onerisi.md). */

const BOS = { denemeler: [], gunlukKayitlar: [] as GunlukKayit[], diplomaNotu: null }
const gun = (tarih: string, n: number): GunlukKayit => ({ tarih, kayitlar: [{ ders: 'Matematik', toplam: n, dogru: n, yanlis: 0 }] })
const ardisik = (bas: string, adet: number, n = 100) => Array.from({ length: adet }, (_, i) => gun(gunKaydir(bas, i), n))
/** Yerel saatle zaman damgası (testin saat diliminden bağımsız). */
const yerel = (y: number, a: number, g: number, s: number) => new Date(y, a - 1, g, s, 0).toISOString()
const seans = (id: string, baslangic: string, dakika = 25, ek: Partial<PomodoroSeans> = {}): PomodoroSeans => ({ id, baslangic, dakika, ...ek })
const idler = (durum: ReturnType<typeof rozetDurumu>) => hakEdilenler(durum).map((r) => r.id)

describe('yeni başarımlar', () => {
  it('on yeni başarım türü listede, kimlikler benzersiz', () => {
    const turler = new Set(ROZETLER.map((r) => r.tur))
    for (const t of ['davet', 'birlikte-odak', 'arkadas', 'hafta-sonu', 'geri-donus', 'sabah', 'kaynak-bitti', 'aylik-gun', 'odak-koruma', 'aylik-yanlis-cozme'] as const) {
      expect(turler.has(t), t).toBe(true)
    }
    expect(new Set(ROZETLER.map((r) => r.id)).size).toBe(ROZETLER.length)
  })

  it('davet kademeleri 5, 10, 15 kişi; tek yapılandırmadan gelir', () => {
    const davet = ROZETLER.filter((r) => r.tur === 'davet' && !r.gizli)
    expect(davet.map((r) => [r.id, r.esik])).toEqual([['davet-linki-5', 5], ['davet-linki-10', 10], ['davet-linki-15', 15]])
    const kazanilan = (davetSayisi: number) => idler(rozetDurumu({ ...BOS, sosyal: { arkadas: 0, davet: davetSayisi } })).filter((id) => id.startsWith('davet'))
    expect(kazanilan(4)).toEqual([])
    expect(kazanilan(10)).toEqual(['davet-linki-5', 'davet-linki-10'])
    expect(kazanilan(100)).toEqual(['davet-linki-5', 'davet-linki-10', 'davet-linki-15'])
    expect(idler(rozetDurumu({ ...BOS, sosyal: { arkadas: 5, davet: 0 } }))).toEqual(expect.arrayContaining(['arkadas-1', 'arkadas-5']))
  })

  it('arkadaş koduyla kazanılmış eski davet rozetleri yeniden verilmez ama kazananda görünür', () => {
    const durum = rozetDurumu({ ...BOS, sosyal: { arkadas: 0, davet: 0 } })
    const eski = ['davetci-1', 'davetci-3', 'davetci-5']
    expect(DAVET_ODULU.eskiKademeler.map((k) => k.id)).toEqual(eski)
    expect(rozetListesi(durum, []).filter((r) => eski.includes(r.rozet.id))).toEqual([])
    const satir = rozetListesi(durum, [{ rozetId: 'davetci-1', tarih: '2026-12-01' }]).find((r) => r.rozet.id === 'davetci-1')
    expect(satir?.kazanildi).toBe(true)
  })

  it('birlikte odak: yalnız en az iki kişili oda turu', () => {
    const d = rozetDurumu({
      ...BOS,
      pomodoroGecmis: [
        seans('oda-ABC-1', yerel(2026, 12, 1, 10), 25, { kisi: 2 }),
        seans('oda-ABC-2', yerel(2026, 12, 1, 11), 25, { kisi: 1 }),
        seans('oda-ABC-3', yerel(2026, 12, 1, 12), 25),
        seans('x', yerel(2026, 12, 1, 13), 25, { kisi: 3 }),
      ],
    })
    expect(d.birlikteTur).toBe(1)
    expect(idler(d)).toContain('birlikte-1')
  })

  it('hafta sonu: Cumartesi ve Pazar ikisi de hedefte', () => {
    // 2026-12-05 Cumartesi, 12-06 Pazar; 12-12 Cumartesi tek başına sayılmaz.
    const k = [gun('2026-12-05', 100), gun('2026-12-06', 120), gun('2026-12-12', 100), gun('2026-12-13', 10)]
    expect(hedefliHaftaSonlari(k, 100)).toBe(1)
    expect(hedefliHaftaSonlari(k, 0)).toBe(0)
    expect(idler(rozetDurumu({ ...BOS, gunlukKayitlar: k, gunlukHedef: 100 }))).toContain('hafta-sonu-1')
  })

  it('geri dönüş: en az 3 günlük seri, en az 3 gün ara, sonra 7 gün', () => {
    const once = ardisik('2026-11-01', 3)
    expect(geriDonusVarMi([...once, ...ardisik('2026-11-07', 7)], 100)).toBe(true) // ara 11-04..06 = 3 gün
    expect(geriDonusVarMi([...once, ...ardisik('2026-11-06', 7)], 100)).toBe(false) // ara 2 gün
    expect(geriDonusVarMi([...once, ...ardisik('2026-11-07', 6)], 100)).toBe(false) // yeni seri kısa
    expect(geriDonusVarMi(ardisik('2026-11-07', 30), 100)).toBe(false) // önce kırılan seri yok
    expect(geriDonusVarMi([...ardisik('2026-11-01', 2), ...ardisik('2026-11-07', 7)], 100)).toBe(false) // önceki seri 2 gün
  })

  it('gün doğmadan: 05-08 arası başlayan, en az 25 dk, ayrı günler', () => {
    const d = rozetDurumu({
      ...BOS,
      pomodoroGecmis: [
        seans('a', yerel(2026, 12, 1, 5)),
        seans('b', yerel(2026, 12, 1, 7)), // aynı gün
        seans('c', yerel(2026, 12, 2, 8)), // 08.00 dahil değil
        seans('d', yerel(2026, 12, 3, 6), 20), // kısa
        seans('e', yerel(2026, 12, 4, 4)), // çok erken
        ...[5, 6, 7, 8].map((g) => seans(`s${g}`, yerel(2026, 12, g, 6))),
      ],
    })
    expect(d.sabahGunu).toBe(5)
    expect(idler(d)).toContain('sabah-5')
  })

  it('kaynak bitirici: bütün konular bitmiş ve en az 10 konulu kitap', () => {
    const konular = uniteler(12, 'matematik').flatMap((u) => u.konular)
    expect(konular.length).toBeGreaterThanOrEqual(KAYNAK_EN_AZ_KONU)
    const kitap = (id: string, bitenler: string[]): Kaynak => ({ id, ad: id, sinif: 12, ders: 'matematik', eklenme: '2026-12-01', bitenler })
    const tam = kitap('k1', konular.map(konuKimligi))
    const yarim = kitap('k2', konular.slice(1).map(konuKimligi))
    expect(rozetDurumu({ ...BOS, kaynaklar: [tam, yarim] }).kaynakBitti).toBe(1)
  })

  it('dönemin çalışkanı: bir takvim ayında 20 ayrı gün (soru ya da pomodoro)', () => {
    const sorular = ardisik('2026-11-01', 15)
    const pomodorolar = [16, 17, 18, 19, 20].map((g) => seans(`p${g}`, yerel(2026, 11, g, 15)))
    const d = rozetDurumu({ ...BOS, gunlukKayitlar: [...sorular, gun('2026-11-02', 50)], pomodoroGecmis: pomodorolar })
    expect(d.enIyiAyGunu).toBe(20)
    expect(idler(d)).toContain('aylik-20-gun')
    // Ay sınırını aşan seri tek aya sayılmaz.
    expect(rozetDurumu({ ...BOS, gunlukKayitlar: ardisik('2026-11-20', 20) }).enIyiAyGunu).toBe(11)
  })

  it('odak koruması: kilitli biten turlar', () => {
    const p = Array.from({ length: 10 }, (_, i) => seans(`k${i}`, yerel(2026, 12, 1, 9), 25, { kilitli: true }))
    expect(idler(rozetDurumu({ ...BOS, pomodoroGecmis: p }))).toContain('odak-koruma-10')
    expect(rozetDurumu({ ...BOS, pomodoroGecmis: p.slice(1) }).odakKorumaTuru).toBe(9)
  })

  it('yanlışla yüzleşen: bir ayda 15 çözüm; tarihsiz çözüm sayılmaz', () => {
    const y = (i: number, cozulmeTarihi?: string): YanlisSoru => ({ id: `y${i}`, ders: 'M', tarih: '2026-11-01', resimId: 'r', cozuldu: true, cozulmeTarihi })
    const liste = [...Array.from({ length: 14 }, (_, i) => y(i, '2026-11-10')), y(20, '2026-12-01'), y(21)]
    expect(rozetDurumu({ ...BOS, yanlisSorular: liste }).enIyiAyCozum).toBe(14)
    expect(idler(rozetDurumu({ ...BOS, yanlisSorular: [...liste, y(22, '2026-11-30')] }))).toContain('aylik-yanlis-15')
  })
})
