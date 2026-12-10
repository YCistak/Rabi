import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OdaSayaci } from '../arayuzler/oda'
import { BellekOdaMerkezi } from '../bellek/oda'
import { TAZELEME_BEKLEME_MS, TurTakibi, type BitenTur } from './tur-takibi'

const T0 = 1_700_000_000_000
const DK = 60_000
const sayac = (o: Partial<OdaSayaci> = {}): OdaSayaci => ({
  durum: 'calisiyor',
  asama: 'calisma',
  toplamSn: 1500,
  kalanSn: 1500,
  baslangic: T0,
  turBaslangic: T0,
  surum: 1,
  ...o,
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(T0)
})
afterEach(() => vi.useRealTimers())

function kur(tazele: () => Promise<unknown> = async () => undefined) {
  const bitenler: BitenTur[] = []
  const takip = new TurTakibi({ simdi: () => Date.now(), tazele, bitti: (t) => bitenler.push(t) })
  /** Saat `ms`ye gider, uygulama bir kez tikler ve bekleyen sözler çözülür. */
  const git = async (ms: number) => {
    vi.setSystemTime(T0 + ms)
    takip.tik()
    await vi.advanceTimersByTimeAsync(0)
  }
  return { takip, bitenler, git }
}

describe('ortak turun bitişi', () => {
  it('baştan izleyene tam süre yazılır; ikinci kez yazılmaz', async () => {
    const { takip, bitenler, git } = kur()
    takip.gorunum('K', sayac())
    await git(24 * DK)
    expect(bitenler).toEqual([])
    await git(25 * DK)
    await git(26 * DK)
    takip.gorunum('K', sayac())
    takip.kapat()
    expect(bitenler).toEqual([
      { mola: false, bitis: T0 + 25 * DK, seans: { baslangic: new Date(T0).toISOString(), dakika: 25 } },
    ])
  })

  it('bitmiş tura sonradan katılan sayılmaz; geç katılana kalan süre yazılır', async () => {
    const gec = kur()
    vi.setSystemTime(T0 + 30 * DK)
    gec.takip.gorunum('K', sayac())
    await gec.git(31 * DK)
    expect(gec.bitenler).toEqual([])

    const orta = kur()
    vi.setSystemTime(T0 + 15 * DK)
    orta.takip.gorunum('K', sayac())
    await orta.git(25 * DK)
    expect(orta.bitenler[0]!.seans?.dakika).toBe(10)
  })

  it('mola biter ama yazılmaz; bir dakikadan kısa katkı yazılmaz', async () => {
    const m = kur()
    m.takip.gorunum('K', sayac({ asama: 'mola', toplamSn: 300, kalanSn: 300 }))
    await m.git(5 * DK)
    expect(m.bitenler).toEqual([{ mola: true, bitis: T0 + 5 * DK, seans: null }])

    const k = kur()
    vi.setSystemTime(T0 + 25 * DK - 20_000)
    k.takip.gorunum('K', sayac())
    await k.git(25 * DK)
    expect(k.bitenler[0]!.seans).toBeNull()
  })

  it('tazeleyince duraklatılmış çıkan tur yazılmaz; sürdürülüp bitince bir kez yazılır', async () => {
    const s = kur(async () => s.takip.gorunum('K', sayac({ durum: 'duraklatildi', kalanSn: 600, baslangic: T0 + 15 * DK })))
    s.takip.gorunum('K', sayac())
    await s.git(40 * DK)
    await s.git(90 * DK)
    expect(s.bitenler).toEqual([])
    const devam = sayac({ kalanSn: 600, baslangic: T0 + 90 * DK })
    s.takip.gorunum('K', devam)
    // Bu kez tazeleme aynı (işlemiş) sayacı getirir.
    const t = kur(async () => t.takip.gorunum('K', devam))
    vi.setSystemTime(T0)
    t.takip.gorunum('K', sayac())
    vi.setSystemTime(T0 + 91 * DK)
    t.takip.gorunum('K', devam)
    await t.git(100 * DK)
    expect(t.bitenler.map((b) => b.seans?.dakika)).toEqual([25])
  })

  it('bağlantı gelmezse bekler, sonra bilinen bitişe göre bir kez yazar', async () => {
    const { takip, bitenler, git } = kur(() => new Promise(() => undefined))
    takip.gorunum('K', sayac())
    await git(30 * DK)
    await vi.advanceTimersByTimeAsync(TAZELEME_BEKLEME_MS - 1000)
    expect(bitenler).toEqual([])
    await vi.advanceTimersByTimeAsync(1000)
    takip.tik()
    expect(bitenler).toHaveLength(1)
  })

  it('uzaktayken başlayan yeni tur öncekini kaybettirmez; yarıda bırakılanı saymaz', () => {
    const bitmis = kur()
    bitmis.takip.gorunum('K', sayac())
    vi.setSystemTime(T0 + 32 * DK)
    bitmis.takip.gorunum('K', sayac({ surum: 2, baslangic: T0 + 30 * DK, turBaslangic: T0 + 30 * DK }))
    expect(bitmis.bitenler.map((b) => b.bitis)).toEqual([T0 + 25 * DK])

    vi.setSystemTime(T0)
    const yarim = kur()
    yarim.takip.gorunum('K', sayac())
    vi.setSystemTime(T0 + 32 * DK)
    yarim.takip.gorunum('K', sayac({ surum: 2, baslangic: T0 + 12 * DK, turBaslangic: T0 + 12 * DK }))
    expect(yarim.bitenler).toEqual([])
  })

  it('süre dolmadan kapanan oda ve duraklatılmış tur yazılmaz', () => {
    for (const s of [sayac(), sayac({ durum: 'duraklatildi', kalanSn: 900 })]) {
      const { takip, bitenler } = kur()
      vi.setSystemTime(T0)
      takip.gorunum('K', s)
      vi.setSystemTime(T0 + (s.durum === 'calisiyor' ? 10 : 60) * DK)
      takip.kapat()
      expect(bitenler).toEqual([])
    }
  })
})

describe('iki istemci, biri kilitli telefonda', () => {
  async function ikili() {
    const m = new BellekOdaMerkezi(() => Date.now())
    m.arkadasYap('A', 'B')
    const a = m.servis('A', 'ayse')
    const b = m.servis('B', 'burak')
    a.baglan()
    b.baglan()
    const k = await a.odaOlustur()
    if (!k.tamam) throw k.hata
    const kod = k.deger
    await a.davetEt(kod, 'B')
    await a.katil(kod, 'calisiyor')
    await b.katil(kod, 'calisiyor')
    const t = kur(() => b.tazele())
    a.odayiDinle(kod, () => undefined)
    b.odayiDinle(kod, (g) => (g ? t.takip.gorunum(kod, g.sayac) : t.takip.kapat()))
    await a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    vi.setSystemTime(T0 + 5 * DK)
    m.uyut('B')
    return { m, a, kod, ...t }
  }

  it('tur kilitliyken bitti: dönünce odaya yeniden girilir ve tur bir kez yazılır', async () => {
    const { m, kod, bitenler, git } = await ikili()
    expect(m.gorunum(kod)!.uyeler.map((u) => u.uid)).toEqual(['A'])
    await git(40 * DK)
    await git(41 * DK)
    expect(bitenler.map((b) => b.seans?.dakika)).toEqual([25])
    expect(m.gorunum(kod)!.uyeler.map((u) => u.uid)).toEqual(['A', 'B'])
  })

  it('kilitliyken duraklatıldı: dönünce yazılmaz', async () => {
    const { a, kod, bitenler, git } = await ikili()
    vi.setSystemTime(T0 + 10 * DK)
    await a.sayacIstegiYap(kod, { tur: 'duraklat' })
    await git(40 * DK)
    expect(bitenler).toEqual([])
  })

  it('arkadaş turu bitirip odayı kapattı: kilitli üyenin turu kaybolmaz', async () => {
    const { m, a, kod, bitenler, git } = await ikili()
    vi.setSystemTime(T0 + 26 * DK)
    await a.ayril()
    expect(m.gorunum(kod)).toBeNull()
    await git(40 * DK)
    expect(bitenler.map((b) => b.seans?.dakika)).toEqual([25])
  })
})
