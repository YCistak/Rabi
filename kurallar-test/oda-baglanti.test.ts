import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { goOffline } from 'firebase/database'
import type { OdaGorunumu, OdaServisi } from '../lib/bulut/arayuzler/oda'
import { TurTakibi, type SeansTaslagi } from '../lib/bulut/oda/tur-takibi'

/**
 * Gerçek oda adapter'ı, gerçek kurallar, iki istemci (emülatör): bağlantı kopup
 * gelince odaya yeniden giriş. Kilitli telefonun benzeri `goOffline`dır.
 */

let ortam: RulesTestEnvironment
const [FS_HOST, FS_PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8085').split(':')
const [DB_HOST, DB_PORT] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:8086').split(':')

beforeAll(async () => {
  ortam = await initializeTestEnvironment({
    projectId: 'demo-rabi',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: FS_HOST, port: Number(FS_PORT) },
    database: { rules: readFileSync('database.rules.json', 'utf8'), host: DB_HOST, port: Number(DB_PORT) },
  })
})
afterAll(async () => {
  await ortam?.cleanup()
})
beforeEach(async () => {
  await ortam.clearFirestore()
  await ortam.clearDatabase()
})
const acik: OdaServisi[] = []
afterEach(async () => {
  for (const s of acik.splice(0)) await s.kapat()
})

const KOD = 'ABCDEFGH23'
type Istemci = { s: OdaServisi; db: never; son: () => OdaGorunumu | null | undefined; kop: () => void }

/** Her istemciye kendi bağlantısıyla ayrı bir adapter modülü. */
async function istemci(uid: string, ad: string): Promise<Istemci> {
  const c = ortam.authenticatedContext(uid, { email_verified: true, firebase: { sign_in_provider: 'password' } } as never)
  const db = c.database() as never
  const fs = c.firestore() as never
  vi.resetModules()
  vi.doMock('../lib/bulut/firebase/veritabani', () => ({ veritabaniAl: () => db }))
  vi.doMock('../lib/bulut/firebase/baslat', () => ({ firestoreAl: () => fs }))
  const { firebaseOdaOlustur } = await import('../lib/bulut/firebase/oda')
  const s = firebaseOdaOlustur(uid, ad, () => true)
  acik.push(s)
  s.baglan()
  let son: OdaGorunumu | null | undefined
  const r = await s.katil(KOD, 'calisiyor')
  if (!r.tamam) throw r.hata
  s.odayiDinle(KOD, (g) => (son = g))
  return { s, db, son: () => son, kop: () => goOffline(db) }
}

const uidler = (i: Istemci) => i.son()?.uyeler.map((u) => u.uid).sort()

async function ikili() {
  await ortam.withSecurityRulesDisabled(async (c) => {
    await c.database().ref(`odalar/${KOD}`).set({ sahip: 'A', olusturma: Date.now(), izinli: { u0: 'A', u1: 'B' } })
  })
  const a = await istemci('A', 'ayse')
  const b = await istemci('B', 'burak')
  await vi.waitFor(() => {
    expect(uidler(a)).toEqual(['A', 'B'])
    expect(uidler(b)).toEqual(['A', 'B'])
  }, 5000)
  return { a, b }
}

describe('kopan bağlantı', () => {
  it('kopan üye düşer, tazeleyince odaya girer ve uzaktaki değişikliği görmüş olur', async () => {
    const { a, b } = await ikili()
    expect((await a.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })).tamam).toBe(true)
    await vi.waitFor(() => expect(b.son()?.sayac?.durum).toBe('calisiyor'), 5000)
    b.kop()
    await vi.waitFor(() => expect(uidler(a)).toEqual(['A']), 5000)
    expect((await a.s.sayacIstegiYap(KOD, { tur: 'duraklat' })).tamam).toBe(true)
    expect(b.son()?.sayac?.durum).toBe('calisiyor')
    expect((await b.s.tazele()).tamam).toBe(true)
    // `tazele` döndüğünde son durum elde olmalı: tur kararı buna dayanıyor.
    expect(b.son()?.sayac?.durum).toBe('duraklatildi')
    await vi.waitFor(() => expect(uidler(a)).toEqual(['A', 'B']), 5000)
  })

  it('kopan üyenin kopma anı ötekine görünür, dönünce kalkar; isteyerek çıkan kopuk görünmez', async () => {
    const { a, b } = await ikili()
    b.kop()
    await vi.waitFor(() => expect(Object.keys(a.son()?.kopuklar ?? {})).toEqual(['B']), 5000)
    expect((await b.s.tazele()).tamam).toBe(true)
    await vi.waitFor(() => expect(a.son()?.kopuklar).toEqual({}), 5000)
    await b.s.ayril()
    await vi.waitFor(() => expect(uidler(a)).toEqual(['A']), 5000)
    expect(a.son()?.kopuklar).toEqual({})
  })

  it('süresi dolan kopuğu bağlı üye çıkarır; dolmayanı çıkaramaz', async () => {
    const { a, b } = await ikili()
    b.kop()
    await vi.waitFor(() => expect(Object.keys(a.son()?.kopuklar ?? {})).toEqual(['B']), 5000)
    expect(await a.s.kopuklariCikar(KOD, ['B'])).toEqual({ tamam: true, deger: [] })
    await ortam.withSecurityRulesDisabled(async (c) => {
      await c.database().ref(`odalar/${KOD}/kopuk/B`).set(Date.now() - 11 * 60_000)
    })
    await vi.waitFor(() => expect(a.son()?.kopuklar.B).toBeLessThan(Date.now() - 10 * 60_000), 5000)
    const r = await a.s.kopuklariCikar(KOD, ['B'])
    expect(r).toEqual({ tamam: true, deger: ['B'] })
    await vi.waitFor(() => expect(a.son()?.izinli).toEqual(['A']), 5000)
    expect(a.son()?.kopuklar).toEqual({})
  })

  it('bağlıyken tazelemek üyeliği ve sahipliği değiştirmez', async () => {
    const { a, b } = await ikili()
    const once = a.son()?.uyeler
    expect((await a.s.tazele()).tamam).toBe(true)
    expect(a.son()?.uyeler).toEqual(once)
    expect(b.son()?.sahip).toBe('A')
  })

  it('askıya alınan sahip `baglan` ile kendiliğinden döner; sahiplik kalan üyeye geçmiştir', async () => {
    const { a, b } = await ikili()
    a.s.askiyaAl()
    await vi.waitFor(() => expect(b.son()?.sahip).toBe('B'), 5000)
    a.s.baglan()
    await vi.waitFor(() => expect(uidler(b)).toEqual(['A', 'B']), 5000)
    expect((await b.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'mola', toplamSn: 300 })).tamam).toBe(true)
    await vi.waitFor(() => expect(a.son()?.sayac?.asama).toBe('mola'), 5000)
  })

  it('tek başına kopan sahip dönünce sayacı yine yönetir', async () => {
    const { a, b } = await ikili()
    await b.s.ayril()
    a.kop()
    expect((await a.s.tazele()).tamam).toBe(true)
    expect((await a.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })).tamam).toBe(true)
  })

  /** B'nin tur takibi; `ileri` saati sarar. */
  function takipEt(b: Istemci) {
    const bitenler: SeansTaslagi[] = []
    const saat = { ileri: 0 }
    const takip = new TurTakibi({
      simdi: () => b.s.sunucuSimdi() + saat.ileri,
      tazele: async () => (await b.s.tazele()).tamam,
      haber: () => undefined,
      yaz: (_kod, _surum, s) => bitenler.push(s),
      sakla: () => undefined,
    })
    b.s.odayiDinle(KOD, (g) => (g ? takip.gorunum(KOD, g.sayac) : takip.odaYok()))
    return { bitenler, saat, takip }
  }

  it('uzaktayken dolan tur, arkadaş çıkmış olsa da bir kez yazılır; odayı son çıkan siler', async () => {
    const { a, b } = await ikili()
    const { bitenler, saat, takip } = takipEt(b)
    await a.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    await vi.waitFor(() => expect(b.son()?.sayac?.durum).toBe('calisiyor'), 5000)
    b.kop()
    await vi.waitFor(() => expect(uidler(a)).toEqual(['A']), 5000)
    expect((await a.s.ayril()).tamam).toBe(true)
    saat.ileri = 1500_000
    takip.tik()
    await vi.waitFor(() => expect(bitenler).toHaveLength(1), 8000)
    takip.tik()
    expect(bitenler.map((t) => t.dakika)).toEqual([25])
    // Sahip çıktı: dönen üye devralır, çıkınca oda kalmaz.
    await vi.waitFor(() => expect(b.son()?.sahip).toBe('B'), 5000)
    expect((await b.s.ayril()).tamam).toBe(true)
    await ortam.withSecurityRulesDisabled(async (c) => {
      expect((await c.database().ref('odalar').get()).exists()).toBe(false)
    })
  })

  it('sahip duraklatıp çıktıysa kopuk üyeye tur yazılmaz', async () => {
    const { a, b } = await ikili()
    const { bitenler, saat, takip } = takipEt(b)
    await a.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    await vi.waitFor(() => expect(b.son()?.sayac?.durum).toBe('calisiyor'), 5000)
    b.kop()
    await vi.waitFor(() => expect(uidler(a)).toEqual(['A']), 5000)
    expect((await a.s.sayacIstegiYap(KOD, { tur: 'duraklat' })).tamam).toBe(true)
    expect((await a.s.ayril()).tamam).toBe(true)
    saat.ileri = 1500_000
    takip.tik()
    await vi.waitFor(() => expect(b.son()?.sayac?.durum).toBe('duraklatildi'), 8000)
    takip.tik()
    expect(bitenler).toEqual([])
  })

  it('öldürülen uygulama: odaya girmeden son durumu okur ve odayı bırakır', async () => {
    const { a, b } = await ikili()
    await a.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    b.kop()
    await vi.waitFor(() => expect(uidler(a)).toEqual(['A']), 5000)
    await a.s.ayril()
    const c = ortam.authenticatedContext('B', { email_verified: true, firebase: { sign_in_provider: 'password' } } as never)
    vi.resetModules()
    vi.doMock('../lib/bulut/firebase/veritabani', () => ({ veritabaniAl: () => c.database() }))
    vi.doMock('../lib/bulut/firebase/baslat', () => ({ firestoreAl: () => c.firestore() }))
    const { firebaseOdaOlustur } = await import('../lib/bulut/firebase/oda')
    const yeni = firebaseOdaOlustur('B', 'burak', () => true)
    acik.push(yeni)
    yeni.baglan()
    const r = await yeni.odaOku(KOD)
    expect(r.tamam && r.deger?.sayac?.durum).toBe('calisiyor')
    expect((await yeni.birak(KOD)).tamam).toBe(true)
    const son = await yeni.odaOku(KOD)
    expect(son.tamam && son.deger).toBeNull()
  })
})

describe('sayacı devretme', () => {
  it('sayaç kesilmeden geçer; yeni sahip yönetir, eski sahip yönetemez', async () => {
    const { a, b } = await ikili()
    await a.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    await vi.waitFor(() => expect(b.son()?.sayac?.durum).toBe('calisiyor'), 5000)
    const once = b.son()?.sayac
    expect((await b.s.sahipligiDevret(KOD, 'B')).tamam).toBe(false)
    expect((await a.s.sahipligiDevret(KOD, 'B')).tamam).toBe(true)
    await vi.waitFor(() => expect(b.son()?.sahip).toBe('B'), 5000)
    expect(b.son()?.sayac).toEqual(once)
    expect((await a.s.sayacIstegiYap(KOD, { tur: 'duraklat' })).tamam).toBe(false)
    expect((await b.s.sayacIstegiYap(KOD, { tur: 'duraklat' })).tamam).toBe(true)
    await vi.waitFor(async () => {
      await ortam.withSecurityRulesDisabled(async (c) => {
        expect((await c.database().ref('sahipOda').get()).val()).toEqual({ B: KOD })
      })
    }, 5000)
  })
})
