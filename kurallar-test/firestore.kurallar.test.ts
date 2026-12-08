import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, getDocs, collection, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore'

/**
 * `firestore.rules` testleri (plan §8.9-3). Yalnız emülatörde koşar:
 *   JAVA_HOME=/usr/lib/jvm/java-21-openjdk npm run test:kurallar
 * Proje kimliği `demo-…`: emülatör gerçek projeye hiç bağlanmaz.
 */

let ortam: RulesTestEnvironment

// `firebase emulators:exec` adresi ortam değişkeniyle verir; yoksa firebase.json'daki.
const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8085').split(':')

beforeAll(async () => {
  ortam = await initializeTestEnvironment({
    projectId: 'demo-rabi',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: HOST, port: Number(PORT) },
  })
})

afterAll(async () => {
  await ortam?.cleanup()
})

beforeEach(async () => {
  await ortam.clearFirestore()
})

/** Varsayılan: doğrulanmış e-posta/şifre hesabı. */
function kullanici(uid: string, saglayici = 'password', dogrulandi = true): RulesTestContext {
  return ortam.authenticatedContext(uid, { email_verified: dogrulandi, firebase: { sign_in_provider: saglayici } } as never)
}

function zarf(ek: Record<string, unknown> = {}) {
  return {
    anahtar: 'ayarlar',
    yil: null,
    sema_surumu: 1,
    surum: 1,
    icerik: '{"ad":"A"}',
    boyut: 10,
    guncelleme: serverTimestamp(),
    riza_surumu: 1,
    ...ek,
  }
}

const yol = (c: RulesTestContext, uid: string, belge: string) => doc(c.firestore(), 'kullanicilar', uid, 'belgeler', belge)

describe('kullanıcı yedek belgeleri', () => {
  it('doğrulanmış e-posta hesabı yedek yazar ve okur', async () => {
    const u = kullanici('u1', 'password', true)
    await assertSucceeds(setDoc(yol(u, 'u1', 'ayarlar'), zarf()))
    await assertSucceeds(getDoc(yol(u, 'u1', 'ayarlar')))
    await assertSucceeds(getDocs(collection(u.firestore(), 'kullanicilar', 'u1', 'belgeler')))
  })

  it('doğrulanmamış e-posta hesabı yedek yazamaz (create ve update)', async () => {
    const u = kullanici('u1', 'password', false)
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf()))
    // Doğrulanmışken yazılmış belge, doğrulama düşünce (ör. başka hesap) güncellenemez.
    await ortam.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'kullanicilar', 'u1', 'belgeler', 'ayarlar'), zarf({ guncelleme: Timestamp.now() }))
    })
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ surum: 2 })))
  })

  it('doğrulanmamış hesap yine de kendi yedeğini listeleyip silebilir (hesap silme istisnası)', async () => {
    await ortam.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'kullanicilar', 'u1', 'belgeler', 'ayarlar'), zarf({ guncelleme: Timestamp.now() }))
    })
    const u = kullanici('u1', 'password', false)
    await assertSucceeds(getDocs(collection(u.firestore(), 'kullanicilar', 'u1', 'belgeler')))
    await assertSucceeds(deleteDoc(yol(u, 'u1', 'ayarlar')))
  })

  it('Google ve Apple girişi email_verified olmadan da yazar', async () => {
    await assertSucceeds(setDoc(yol(kullanici('g2', 'google.com', false), 'g2', 'ayarlar'), zarf()))
    await assertSucceeds(setDoc(yol(kullanici('a2', 'apple.com', false), 'a2', 'ayarlar'), zarf()))
  })

  it('Google ve Apple ile girenler de yazar', async () => {
    await assertSucceeds(setDoc(yol(kullanici('g', 'google.com'), 'g', 'ayarlar'), zarf()))
    await assertSucceeds(setDoc(yol(kullanici('a', 'apple.com'), 'a', 'ayarlar'), zarf()))
  })

  it('başkası okuyamaz, yazamaz, silemez; oturumsuz erişim yok', async () => {
    await assertSucceeds(setDoc(yol(kullanici('u1'), 'u1', 'ayarlar'), zarf()))
    const baska = kullanici('u2')
    await assertFails(getDoc(yol(baska, 'u1', 'ayarlar')))
    await assertFails(getDocs(collection(baska.firestore(), 'kullanicilar', 'u1', 'belgeler')))
    await assertFails(setDoc(yol(baska, 'u1', 'hedef'), zarf({ anahtar: 'hedef' })))
    await assertFails(deleteDoc(yol(baska, 'u1', 'ayarlar')))
    const anonim = ortam.unauthenticatedContext()
    await assertFails(getDoc(yol(anonim, 'u1', 'ayarlar')))
  })

  it('anonim giriş yöntemiyle yazılamaz', async () => {
    await assertFails(setDoc(yol(kullanici('u1', 'anonymous'), 'u1', 'ayarlar'), zarf()))
  })

  it('sürüm kilidi: yeni belge 1, güncelleme tam +1', async () => {
    const u = kullanici('u1')
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ surum: 2 })))
    await assertSucceeds(setDoc(yol(u, 'u1', 'ayarlar'), zarf()))
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ surum: 1 })))
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ surum: 3 })))
    await assertSucceeds(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ surum: 2 })))
  })

  it('rıza alanı olmadan ya da 0 ile yazılamaz', async () => {
    const u = kullanici('u1')
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ riza_surumu: 0 })))
    const { riza_surumu: _r, ...rizasiz } = zarf()
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), rizasiz))
  })

  it('alanlar sayılı: fazla ya da eksik alan reddedilir', async () => {
    const u = kullanici('u1')
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ fazla: 'x' })))
    const { boyut: _b, ...eksik } = zarf()
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), eksik))
  })

  it('boyut: 900000 karakter sınırı ve boyut ≥ içerik', async () => {
    const u = kullanici('u1')
    const buyuk = 'x'.repeat(900_001)
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ icerik: buyuk, boyut: 900_001 })))
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ icerik: 'abcdef', boyut: 2 })))
    const sinirda = 'x'.repeat(900_000)
    await assertSucceeds(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ icerik: sinirda, boyut: 900_000 })))
  })

  it('belge kimliği anahtar ve yılla birebir', async () => {
    const u = kullanici('u1')
    await assertSucceeds(setDoc(yol(u, 'u1', 'denemeler-2026'), zarf({ anahtar: 'denemeler', yil: 2026 })))
    await assertSucceeds(setDoc(yol(u, 'u1', 'denemeler-0'), zarf({ anahtar: 'denemeler', yil: 0 })))
    await assertFails(setDoc(yol(u, 'u1', 'denemeler-2025'), zarf({ anahtar: 'denemeler', yil: 2026 })))
    await assertFails(setDoc(yol(u, 'u1', 'baska'), zarf()))
    await assertFails(setDoc(yol(u, 'u1', 'denemeler'), zarf({ anahtar: 'denemeler', yil: 2026 })))
    await assertFails(setDoc(yol(u, 'u1', '..x'), zarf({ anahtar: '..x' })))
  })

  it('güncelleme zamanı sunucu saati olmalı', async () => {
    const u = kullanici('u1')
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ guncelleme: Timestamp.fromMillis(0) })))
  })

  it('güncellemede anahtar değiştirilemez', async () => {
    const u = kullanici('u1')
    await assertSucceeds(setDoc(yol(u, 'u1', 'ayarlar'), zarf()))
    await assertFails(setDoc(yol(u, 'u1', 'ayarlar'), zarf({ surum: 2, anahtar: 'hedef' })))
  })

  it('sahibi silebilir (hesap silme)', async () => {
    const u = kullanici('u1')
    await assertSucceeds(setDoc(yol(u, 'u1', 'ayarlar'), zarf()))
    await assertSucceeds(deleteDoc(yol(u, 'u1', 'ayarlar')))
  })

  it('kullanıcı kök belgesi ve başka koleksiyonlar kapalı', async () => {
    const u = kullanici('u1')
    await assertFails(setDoc(doc(u.firestore(), 'kullanicilar', 'u1'), { a: 1 }))
    await assertFails(setDoc(doc(u.firestore(), 'kullanicilar', 'u1', 'baska', 'x'), { a: 1 }))
    await assertFails(getDoc(doc(u.firestore(), 'ozet', 'x')))
  })
})

describe('mevcut iki koleksiyon değişmedi', () => {
  const hataliSoru = {
    kimlik: 'oyun:soru',
    oyun: 'ses',
    soru: 'Soru metni',
    cevap: 'Cevap',
    sebep: 'Cevap yanlış',
    surum: '1.0.8',
    cihaz: 'web (mavi-tavsan-1)',
  }
  const geriBildirim = { tur: 'Öneri', metin: 'Bir öneri', surum: '1.0.8', cihaz: 'web (x)', tarih: '2026-12-07T10:00:00.000Z' }

  it('hatalı soru: oturumsuz create geçer, okuma/güncelleme/silme kapalı, bozuk alan reddedilir', async () => {
    const c = ortam.unauthenticatedContext()
    await assertSucceeds(setDoc(doc(c.firestore(), 'hatali-sorular', 'b1'), hataliSoru))
    await assertFails(getDoc(doc(c.firestore(), 'hatali-sorular', 'b1')))
    await assertFails(setDoc(doc(c.firestore(), 'hatali-sorular', 'b2'), { ...hataliSoru, sebep: 'Uydurma' }))
    await assertFails(setDoc(doc(c.firestore(), 'hatali-sorular', 'b3'), { ...hataliSoru, fazla: 'x' }))
  })

  it('geri bildirim: create geçer, okuma kapalı', async () => {
    const c = ortam.unauthenticatedContext()
    await assertSucceeds(setDoc(doc(c.firestore(), 'geri-bildirimler', 'g1'), geriBildirim))
    await assertFails(getDoc(doc(c.firestore(), 'geri-bildirimler', 'g1')))
    await assertFails(setDoc(doc(c.firestore(), 'geri-bildirimler', 'g2'), { ...geriBildirim, tur: 'Reklam' }))
  })
})
