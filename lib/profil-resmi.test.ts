import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PROFIL_RESIMLERI, PROFIL_RESMI_DESENI, profilResmiBicimiGecerli, profilResmiGecerli, profilResmiYolu } from './profil-resmi'
import { BEN, _profilResmiSifirla, resimBul, resimOnbelleginiTemizle, resimleriIsle, resmimiAyarla } from './profil-resmi-onbellek'
import { haftalikOzetHesapla, ozetGecerliMi, ozetImzasi, ozetleriBirlestir, type YerelOzetVerisi } from './bulut/arkadas/ozet-hesap'
import { ayarlariNormalize } from './depo'

describe('profil resimleri', () => {
  it('her kimliğin görseli public/profil altında var ve küçük (APK şişmesin)', () => {
    for (const r of PROFIL_RESIMLERI) {
      const yol = join(process.cwd(), 'public', profilResmiYolu(r.kimlik))
      expect(existsSync(yol), yol).toBe(true)
      expect(statSync(yol).size, yol).toBeLessThan(16_000)
    }
  })

  it('her kimliğin iOS kilit ekranı PNG\'si eklentinin kataloğunda var (canlı etkinlik web dosyasına erişemez)', () => {
    const katalog = join(process.cwd(), 'ios', 'App', 'KilitSayaci', 'ProfilResimleri.xcassets')
    for (const r of PROFIL_RESIMLERI) {
      const kume = join(katalog, `${r.kimlik}.imageset`)
      const icerik = JSON.parse(readFileSync(join(kume, 'Contents.json'), 'utf8')) as { images: Array<{ filename?: string }> }
      const dosyalar = icerik.images.flatMap((i) => (i.filename ? [i.filename] : []))
      expect(dosyalar, r.kimlik).toEqual([`${r.kimlik}@2x.png`, `${r.kimlik}@3x.png`])
      for (const d of dosyalar) expect(statSync(join(kume, d)).size, d).toBeLessThan(8_000)
    }
  })

  it('kimlikler benzersiz, biçime uyuyor ve üretim betiğindeki listeyle aynı', () => {
    const kimlikler = PROFIL_RESIMLERI.map((r) => r.kimlik)
    expect(new Set(kimlikler).size).toBe(kimlikler.length)
    for (const k of kimlikler) expect(new RegExp(PROFIL_RESMI_DESENI).test(k), k).toBe(true)
    const betik = readFileSync(join(process.cwd(), 'scripts', 'profil-resmi-uret.mjs'), 'utf8')
    expect([...betik.matchAll(/['"](rabi-\d{2})['"]/g)].map((m) => m[1])).toEqual(kimlikler)
  })

  it('bilinmeyen kimlik gösterilmez ama biçimi doğruysa taşınır', () => {
    expect(profilResmiGecerli('rabi-07')).toBe(true)
    expect(profilResmiGecerli('rabi-42')).toBe(false)
    expect(profilResmiBicimiGecerli('rabi-42')).toBe(true)
    for (const v of ['rabi-7', 'https://x/a.png', '', null, 7]) expect(profilResmiBicimiGecerli(v), String(v)).toBe(false)
  })

  it('ayar: eski kurulumda yok → null; bozuk değer → null; yeni sürümün resmi korunur', () => {
    expect(ayarlariNormalize({}).profilResmi).toBeNull()
    expect(ayarlariNormalize({ profilResmi: 'rabi-03' }).profilResmi).toBe('rabi-03')
    expect(ayarlariNormalize({ profilResmi: 'rabi-42' }).profilResmi).toBe('rabi-42')
    expect(ayarlariNormalize({ profilResmi: 'javascript:alert(1)' }).profilResmi).toBeNull()
  })
})

describe('resim önbelleği', () => {
  beforeEach(() => {
    const m = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    })
  })
  afterEach(() => {
    _profilResmiSifirla()
    vi.unstubAllGlobals()
  })

  it('arkadaş resmi işlenir, kaldırılınca harfe döner; bilinmeyen kimlik gösterilmez', () => {
    resimleriIsle([['u1', 'rabi-05'], ['u2', 'rabi-42'], ['u3', undefined]])
    expect(resimBul('u1')).toBe('rabi-05')
    expect(resimBul('u2')).toBeNull()
    expect(resimBul('u3')).toBeNull()
    resimleriIsle([['u1', undefined]])
    expect(resimBul('u1')).toBeNull()
  })

  it('arkadaşlarınki cihazda kalıcı, kendi resmim ayrı; çıkışta arkadaşlarınki silinir', () => {
    resmimiAyarla('rabi-02')
    resimleriIsle([['u1', 'rabi-05']])
    expect(JSON.parse(localStorage.getItem('rabi-profil-resimleri')!)).toEqual({ u1: 'rabi-05' })
    _profilResmiSifirla()
    expect(resimBul('u1')).toBe('rabi-05')
    resmimiAyarla('rabi-02')
    resimOnbelleginiTemizle()
    expect(resimBul('u1')).toBeNull()
    expect(resimBul(BEN)).toBe('rabi-02')
    expect(localStorage.getItem('rabi-profil-resimleri')).toBeNull()
  })
})

describe('özette resim', () => {
  const veri = (profilResmi: string | null): YerelOzetVerisi => ({
    gunlukKayitlar: [], soruSayaci: {}, oyunGecmisi: [], pomodoroGecmis: [], oyunlar: {},
    rozetSayisi: 0, gunlukHedef: 0, denemeler: [], sablonlar: [], denemePaylas: true, profilResmi,
  })

  it('seçildiyse özete girer, imza değişir (yeniden yayınlanır), geçerli sayılır', () => {
    const yok = haftalikOzetHesapla(veri(null), '2026-12-10', 'u1')
    const var_ = haftalikOzetHesapla(veri('rabi-07'), '2026-12-10', 'u1')
    expect(yok).not.toHaveProperty('resim')
    expect(var_.resim).toBe('rabi-07')
    expect(ozetImzasi(var_)).not.toBe(ozetImzasi(yok))
    expect(ozetGecerliMi(var_)).toBe(true)
    expect(ozetGecerliMi({ ...var_, resim: 'https://x' })).toBe(false)
  })

  it('birleştirmede son yazanın resmi geçer; kaldırılınca düşer', () => {
    const eski = haftalikOzetHesapla(veri('rabi-07'), '2026-12-10', 'u1')
    const yeni = haftalikOzetHesapla(veri(null), '2026-12-10', 'u1')
    expect(ozetleriBirlestir(eski, yeni).resim).toBeUndefined()
    expect(ozetleriBirlestir(yeni, eski).resim).toBe('rabi-07')
  })
})
