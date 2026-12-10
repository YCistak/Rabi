import { readFileSync } from 'node:fs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { goOffline } from 'firebase/database'
import type { OdaGorunumu, OdaServisi } from '../lib/bulut/arayuzler/oda'
import { TurTakibi, type BitenTur } from '../lib/bulut/oda/tur-takibi'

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
  await vi.waitFor(() => expect(uidler(a)).toEqual(['A', 'B']), 5000)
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

  it('uzaktayken dolan tur, oda silinmiş olsa da bir kez yazılır', async () => {
    const { a, b } = await ikili()
    const bitenler: BitenTur[] = []
    let ileri = 0
    const takip = new TurTakibi({ simdi: () => b.s.sunucuSimdi() + ileri, tazele: () => b.s.tazele(), bitti: (t) => bitenler.push(t) })
    b.s.odayiDinle(KOD, (g) => (g ? takip.gorunum(KOD, g.sayac) : takip.kapat()))
    await a.s.sayacIstegiYap(KOD, { tur: 'baslat', asama: 'calisma', toplamSn: 1500 })
    await vi.waitFor(() => expect(b.son()?.sayac?.durum).toBe('calisiyor'), 5000)
    b.kop()
    await vi.waitFor(() => expect(uidler(a)).toEqual(['A']), 5000)
    await a.s.ayril()
    ileri = 1500_000
    takip.tik()
    await vi.waitFor(() => expect(bitenler).toHaveLength(1), 8000)
    takip.tik()
    expect(bitenler.map((t) => t.seans?.dakika)).toEqual([25])
    expect(b.son()).toBeNull()
  })
})
