import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OYUNLAR } from '../../oyunlar/tanim'
import { AD_DESENI } from '../arkadas/kullanici-adi'
import { denemelerDeseni, gunlerDeseni } from './arkadas-dto'
import { ROZETLER } from '../../rozetler'
import { VITRIN_EN_COK } from '../../rozet-vitrini'
import { PROFIL_RESIMLERI, PROFIL_RESMI_DESENI } from '../../profil-resmi'
import {
  AD_DEGISIM_BEKLEME_GUN,
  DENEMELER_EN_UZUN,
  AD_EN_AZ,
  AD_EN_COK,
  ARKADASLAR_KOLEKSIYONU,
  ENGELLER_KOLEKSIYONU,
  GELEN_KOLEKSIYONU,
  GUN_TAVANLARI,
  HAFTALAR_KOLEKSIYONU,
  ISTEKLER_KOLEKSIYONU,
  KARTLAR_KOLEKSIYONU,
  KODLAR_KOLEKSIYONU,
  KOD_ALFABESI,
  KOD_UZUNLUGU,
  KULLANICI_ADLARI_KOLEKSIYONU,
  LISTE_KOLEKSIYONU,
  OYUN_KIMLIKLERI_KURAL,
  OZETLER_KOLEKSIYONU,
  REKOR_EN_COK,
  REKOR_EN_SAYI,
  ROZET_EN_COK,
  ROZET_KIMLIGI_DESENI,
  SERI_EN_COK,
  SIKAYETLER_KOLEKSIYONU,
  SIKAYET_SEBEPLERI,
} from './arkadas-yollar'

/**
 * `firestore.rules` Faz 2 bölümünün sabitlerle uyumu (yollar.test.ts geleneği):
 * kural dosyasını metin olarak okur. Kuralların davranışı emülatörde sınanır
 * (`npm run test:kurallar`); bu test emülatör gerektirmez.
 */

const kurallar = readFileSync('firestore.rules', 'utf8')

describe('arkadaş kuralları sabitlerle uyumlu', () => {
  it('koleksiyon adları kural dosyasında var', () => {
    for (const yol of [
      `/${KULLANICI_ADLARI_KOLEKSIYONU}/{ad}`,
      `/${KODLAR_KOLEKSIYONU}/{kod}`,
      `/${ISTEKLER_KOLEKSIYONU}/{hedef}/${GELEN_KOLEKSIYONU}/{gonderen}`,
      `/${ARKADASLAR_KOLEKSIYONU}/{uid}/${LISTE_KOLEKSIYONU}/{diger}`,
      `/${ENGELLER_KOLEKSIYONU}/{uid}/${LISTE_KOLEKSIYONU}/{hedef}`,
      `/${SIKAYETLER_KOLEKSIYONU}/{id}`,
      `/${KARTLAR_KOLEKSIYONU}/{uid}`,
      `/${OZETLER_KOLEKSIYONU}/{uid}/${HAFTALAR_KOLEKSIYONU}/{hafta}`,
    ]) {
      expect(kurallar, yol).toContain(`match ${yol}`)
    }
  })

  it('kullanıcı adı kalıbı istemci kalıbıyla aynı', () => {
    const m = kurallar.match(/ad\.matches\('(\^\[a-z0-9\][^']+)'\)/)
    expect(m?.[1]).toBe(AD_DESENI.source)
    expect(AD_EN_AZ).toBe(3)
    expect(AD_EN_COK).toBe(20)
    // Kuraldaki {1,18} = 3..20 karakter.
    expect(AD_DESENI.source).toContain('{1,18}')
  })

  it('uygulamadaki tüm oyun kimlikleri kuraldaki rekor desenine uyar', () => {
    const m = kurallar.match(/r\[i\]\.o\.matches\('([^']+)'\)/)
    expect(m).not.toBeNull()
    const desen = new RegExp(m![1])
    for (const o of OYUNLAR) expect(desen.test(o.id), o.id).toBe(true)
  })

  it('ad değiştirme beklemesi kuralda aynı gün sayısıdır', () => {
    expect(kurallar).toContain(`duration.value(${AD_DEGISIM_BEKLEME_GUN}, 'd')`)
  })

  it('arkadaş kodu alfabesi kuraldaki aralıkla eşleşir', () => {
    const m = kurallar.match(/kod\.matches\('\^(\[[^\]]+\])\{(\d+)\}\$'\)/)
    expect(m).not.toBeNull()
    const desen = new RegExp(`^${m![1]}$`)
    for (const h of KOD_ALFABESI) expect(desen.test(h), h).toBe(true)
    for (const h of '0O1Iabcdefghijklmnopqrstuvwxyz-') expect(desen.test(h), h).toBe(false)
    expect(Number(m![2])).toBe(KOD_UZUNLUGU)
  })

  it('gün dizgesi düzenli ifadesi sabitlerden üretilenle birebir aynı (tavanlar dahil)', () => {
    expect(kurallar).toContain(`g.matches('${gunlerDeseni()}')`)
    expect(Object.values(GUN_TAVANLARI)).toEqual([1500, 1500, 5000, 720, 48, 400, 14_400])
  })

  it('deneme netleri düzenli ifadesi ve uzunluk sınırı sabitlerden üretilenle aynı', () => {
    expect(kurallar).toContain(`v.denemeler.matches('${denemelerDeseni()}')`)
    expect(kurallar).toContain(`v.denemeler.size() <= ${DENEMELER_EN_UZUN}`)
    expect(kurallar).toContain("'rekorlar', 'denemeler', 'resim', 'guncelleme'")
  })

  it('profil resmi düzenli ifadesi lib/profil-resmi.ts ile aynı ve bütün resimler ona uyuyor', () => {
    expect(kurallar).toContain(`v.resim.matches('${PROFIL_RESMI_DESENI}')`)
    for (const r of PROFIL_RESIMLERI) expect(new RegExp(PROFIL_RESMI_DESENI).test(r.kimlik), r.kimlik).toBe(true)
  })

  it('vitrin sınırı ve rozet kimliği biçimi kuralda aynı; bütün rozetler uyuyor', () => {
    expect(kurallar).toContain(`r is list && r.size() <= ${VITRIN_EN_COK}`)
    expect(kurallar.split(`.matches('${ROZET_KIMLIGI_DESENI}')`)).toHaveLength(VITRIN_EN_COK + 1)
    for (const r of ROZETLER) expect(new RegExp(ROZET_KIMLIGI_DESENI).test(r.id), r.id).toBe(true)
  })

  it('rozet, seri ve rekor tavanları kuralda aynı sayılar', () => {
    expect(kurallar).toContain(`v.rozet_sayisi <= ${ROZET_EN_COK}`)
    expect(kurallar).toContain(`v.seri <= ${SERI_EN_COK}`)
    expect(kurallar).toContain(`r[i].d <= ${REKOR_EN_COK}`)
    expect(kurallar).toContain(`r.size() <= ${REKOR_EN_SAYI}`)
  })

  it('şikâyet sebepleri kuralda sabit liste', () => {
    const liste = SIKAYET_SEBEPLERI.map((s) => `'${s}'`).join(', ')
    expect(kurallar).toContain(`sebep in [${liste}]`)
  })

  it('rekor oyun kimlikleri gerçek oyun listesiyle eşleşir', () => {
    expect([...OYUN_KIMLIKLERI_KURAL].sort()).toEqual(OYUNLAR.map((o) => o.id).sort())
  })

  it('tüm Faz 2 yazımları doğrulanmış hesap ister', () => {
    // Her allow create/update bloğu dogrulanmis() içermeli (arkadaş koleksiyonları).
    const bolum = kurallar.slice(kurallar.indexOf('match /kullanicilar/{uid} {'))
    const bloklar = bolum.split(/\n\s*match /).slice(1)
    for (const b of bloklar) {
      const ad = b.split('{')[0].trim()
      if (ad.startsWith('/kullanicilar/{uid}/belgeler')) continue
      if (ad.startsWith('/{diger')) continue
      const yazma = [...b.matchAll(/allow (create|update)[^:]*: if ([^;]+);/g)]
      for (const y of yazma) {
        if (y[2].trim() === 'false') continue
        expect(y[2], `${ad} ${y[1]}`).toContain('dogrulanmis()')
      }
    }
  })
})
