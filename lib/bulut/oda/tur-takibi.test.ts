import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OdaSayaci } from '../arayuzler/oda'
import { BellekOdaMerkezi } from '../bellek/oda'
import { DOGRULAMA_OMRU_MS, TAZELEME_BEKLEME_MS, TurTakibi, YENIDEN_DENEME_MS, type IzlenenTur, type SeansTaslagi } from './tur-takibi'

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
  const bitenler: SeansTaslagi[] = []
  const haberler: Array<{ mola: boolean; bitis: number }> = []
  const kayit: { son: (IzlenenTur & { ayrildi: boolean }) | null } = { son: null }
  const takip = new TurTakibi({
    simdi: () => Date.now(),
    tazele: async () => (await tazele()) !== false,
    haber: (t) => haberler.push(t),
    yaz: (_kod, _surum, s) => bitenler.push(s),
    sakla: (_kod, t) => (kayit.son = t),
  })
  /** Saat `ms`ye gider, uygulama bir kez tikler ve bekleyen sözler çözülür. */
  const git = async (ms: number) => {
    vi.setSystemTime(T0 + ms)
    takip.tik()
    await vi.advanceTimersByTimeAsync(0)
  }
  return { takip, bitenler, haberler, kayit, git }
}

describe('ortak turun bitişi', () => {
  it('baştan izleyene tam süre yazılır; ikinci kez yazılmaz', async () => {
    const { takip, bitenler, haberler, kayit, git } = kur()
    takip.gorunum('K', sayac())
    expect(kayit.son).toEqual({ sayac: sayac(), ilkKalan: 1500, ayrildi: false })
    await git(24 * DK)
    expect(bitenler).toEqual([])
    await git(25 * DK)
    await git(26 * DK)
    takip.gorunum('K', sayac())
    takip.ayril()
    expect(bitenler).toEqual([{ baslangic: new Date(T0).toISOString(), dakika: 25 }])
    expect(haberler).toEqual([{ mola: false, bitis: T0 + 25 * DK }])
    expect(kayit.son).toBeNull()
  })

  it('aynı turda öneriyle eklenen süre seansa eklenir ve eski bitişte tur kapanmaz', async () => {
    const { takip, bitenler, haberler, git } = kur()
    vi.setSystemTime(T0 + 5 * DK)
    takip.gorunum('K', sayac())
    await git(10 * DK)
    takip.gorunum('K', sayac({ toplamSn: 1800, kalanSn: 1200, baslangic: T0 + 10 * DK }))
    await git(25 * DK)
    expect(bitenler).toEqual([])
    await git(30 * DK)
    expect(bitenler).toEqual([{ baslangic: new Date(T0).toISOString(), dakika: 25 }])
    expect(haberler).toEqual([{ mola: false, bitis: T0 + 30 * DK }])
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
    expect(orta.bitenler[0]!.dakika).toBe(10)
  })

  it('mola biter ama yazılmaz; bir dakikadan kısa katkı yazılmaz', async () => {
    const m = kur()
    m.takip.gorunum('K', sayac({ asama: 'mola', toplamSn: 300, kalanSn: 300 }))
    await m.git(5 * DK)
    expect(m.bitenler).toEqual([])
    expect(m.haberler).toEqual([{ mola: true, bitis: T0 + 5 * DK }])

    const k = kur()
    vi.setSystemTime(T0 + 25 * DK - 20_000)
    k.takip.gorunum('K', sayac())
    await k.git(25 * DK)
    expect(k.bitenler).toEqual([])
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
    expect(t.bitenler.map((b) => b.dakika)).toEqual([25])
  })

  it('bağlantı gelmezse zil çalar ama tur yazılmaz; bağlanınca bir kez yazılır', async () => {
    let bagli = false
    const { takip, bitenler, haberler, kayit, git } = kur(() => (bagli ? Promise.resolve() : new Promise(() => undefined)))
    takip.gorunum('K', sayac())
    await git(30 * DK)
    await vi.advanceTimersByTimeAsync(TAZELEME_BEKLEME_MS)
    expect(haberler).toHaveLength(1)
    expect(bitenler).toEqual([])
    expect(kayit.son).not.toBeNull()
    bagli = true
    await git(30 * DK + TAZELEME_BEKLEME_MS + YENIDEN_DENEME_MS)
    await git(40 * DK)
    expect(bitenler).toHaveLength(1)
    expect(haberler).toHaveLength(1)
  })

  it('doğrulanamayan tur bir gün sonra bilinen bitişe göre yazılır', async () => {
    const { takip, bitenler, git } = kur(async () => false)
    takip.gorunum('K', sayac())
    await git(DOGRULAMA_OMRU_MS)
    expect(bitenler).toEqual([])
    await git(DOGRULAMA_OMRU_MS + 26 * DK)
    expect(bitenler).toHaveLength(1)
  })

  it('ayrılınca süren tur bırakılır, dolmuş ama doğrulanmamış tur saklı kalır', async () => {
    const s = kur()
    s.takip.gorunum('K', sayac())
    s.takip.ayril()
    expect(s.kayit.son).toBeNull()

    const d = kur(async () => false)
    vi.setSystemTime(T0)
    d.takip.gorunum('K', sayac())
    await d.git(30 * DK)
    d.takip.ayril()
    expect(d.kayit.son?.ayrildi).toBe(true)
    expect(d.bitenler).toEqual([])
  })

  it('yeniden açılan uygulamada tur kaldığı yerden izlenir', async () => {
    const { takip, bitenler, git } = kur()
    vi.setSystemTime(T0 + 20 * DK)
    takip.yukle('K', { sayac: sayac(), ilkKalan: 1500 })
    takip.gorunum('K', sayac())
    await git(25 * DK)
    expect(bitenler.map((b) => b.dakika)).toEqual([25])
  })

  it('uzaktayken başlayan yeni tur öncekini kaybettirmez; yarıda bırakılanı saymaz', () => {
    const bitmis = kur()
    bitmis.takip.gorunum('K', sayac())
    vi.setSystemTime(T0 + 32 * DK)
    bitmis.takip.gorunum('K', sayac({ surum: 2, baslangic: T0 + 30 * DK, turBaslangic: T0 + 30 * DK }))
    expect(bitmis.bitenler.map((b) => b.dakika)).toEqual([25])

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
      takip.odaYok()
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
    b.odayiDinle(kod, (g) => (g ? t.takip.gorunum(kod, g.sayac) : t.takip.odaYok()))
    await a.sayacIstegiYap(kod, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    vi.setSystemTime(T0 + 5 * DK)
    m.uyut('B')
    return { m, a, b, kod, ...t }
  }

  it('tur kilitliyken bitti: dönünce odaya yeniden girilir ve tur bir kez yazılır', async () => {
    const { m, kod, bitenler, git } = await ikili()
    expect(m.gorunum(kod)!.uyeler.map((u) => u.uid)).toEqual(['A'])
    await git(40 * DK)
    await git(41 * DK)
    expect(bitenler.map((b) => b.dakika)).toEqual([25])
    expect(m.gorunum(kod)!.uyeler.map((u) => u.uid)).toEqual(['A', 'B'])
  })

  it('kilitliyken duraklatıldı: dönünce yazılmaz', async () => {
    const { a, kod, bitenler, git } = await ikili()
    vi.setSystemTime(T0 + 10 * DK)
    await a.sayacIstegiYap(kod, { tur: 'duraklat' })
    await git(40 * DK)
    expect(bitenler).toEqual([])
  })

  it('arkadaş turu bitirip çıktı: kilitli üyenin turu yazılır, odayı son çıkan siler', async () => {
    const { m, a, b, kod, bitenler, git } = await ikili()
    vi.setSystemTime(T0 + 26 * DK)
    await a.ayril()
    expect(m.gorunum(kod)?.izinli).toEqual(['B'])
    await git(40 * DK)
    expect(bitenler.map((t) => t.dakika)).toEqual([25])
    await b.ayril()
    expect(m.gorunum(kod)).toBeNull()
  })

  it('sahip duraklatıp çıktı: kilitli üyeye tur yazılmaz', async () => {
    const { a, kod, bitenler, git } = await ikili()
    vi.setSystemTime(T0 + 10 * DK)
    await a.sayacIstegiYap(kod, { tur: 'duraklat' })
    await a.ayril()
    await git(40 * DK)
    await git(60 * DK)
    expect(bitenler).toEqual([])
  })

  it('cevaplanmamış davet odayı ayakta tutmaz', async () => {
    const { m, a, b, kod } = await ikili()
    m.arkadasYap('A', 'C')
    await a.davetEt(kod, 'C')
    await b.tazele()
    await b.ayril()
    await a.ayril()
    expect(m.gorunum(kod)).toBeNull()
  })

  it('sahip sayacı bağlı üyeye bırakır; sayaç kesilmez', async () => {
    const { m, a, b, kod } = await ikili()
    expect((await a.sahipligiDevret(kod, 'B')).tamam).toBe(false) // B kopuk
    await b.tazele()
    const once = m.gorunum(kod)!.sayac
    expect((await b.sahipligiDevret(kod, 'B')).tamam).toBe(false)
    expect((await a.sahipligiDevret(kod, 'B')).tamam).toBe(true)
    expect(m.gorunum(kod)).toMatchObject({ sahip: 'B', sayac: once })
    expect((await a.sayacIstegiYap(kod, { tur: 'duraklat' })).tamam).toBe(false)
    expect((await b.sayacIstegiYap(kod, { tur: 'duraklat' })).tamam).toBe(true)
  })
})
