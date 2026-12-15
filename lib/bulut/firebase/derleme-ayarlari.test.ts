import { describe, expect, it, vi } from 'vitest'
import { spawnSync } from 'node:child_process'

const bulut = {
  NEXT_PUBLIC_BULUT_ACIK: '1',
  NEXT_PUBLIC_FIREBASE_PROJE_KIMLIGI: 'rabi-test-bulut',
  NEXT_PUBLIC_FIREBASE_API_ANAHTARI: 'sentetik-anahtar',
  NEXT_PUBLIC_FIREBASE_UYGULAMA_KIMLIGI: 'sentetik-uygulama',
}
const geri = {
  NEXT_PUBLIC_GERI_BILDIRIM_FIREBASE_PROJE_KIMLIGI: 'rabi-test-geri',
  NEXT_PUBLIC_GERI_BILDIRIM_FIREBASE_API_ANAHTARI: 'sentetik-geri-anahtari',
}
function nextAyariniYukle(ayar: Record<string, string>) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([ad]) => !ad.startsWith('NEXT_PUBLIC_')))
  return spawnSync(process.execPath, ['--input-type=module', '-e',
    "import ayar from './next.config.mjs'; ayar()"], { env: { ...env, ...ayar, NODE_ENV: 'test' }, encoding: 'utf8' })
}

describe('Firebase yapılandırması', () => {
  it('temiz derleme bulutsuz; eksik bulut veya tek geri bildirim değeri hata verir', () => {
    expect(nextAyariniYukle({}).status).toBe(0)
    const eksik = nextAyariniYukle({ NEXT_PUBLIC_BULUT_ACIK: '1' })
    expect(eksik.status).not.toBe(0)
    expect(eksik.stderr).toContain('NEXT_PUBLIC_FIREBASE_PROJE_KIMLIGI')
    expect(nextAyariniYukle({ NEXT_PUBLIC_GERI_BILDIRIM_FIREBASE_API_ANAHTARI: 'tek' }).status).not.toBe(0)
    expect(nextAyariniYukle(bulut).status).toBe(0)
    expect(nextAyariniYukle({ ...bulut, ...geri }).status).toBe(0)
  })

  it('bulut ve geri bildirim kayıtlarını farklı projelere yönlendirir', async () => {
    vi.resetModules()
    for (const ad of Object.keys(geri)) vi.stubEnv(ad, '')
    for (const [ad, deger] of Object.entries(bulut)) vi.stubEnv(ad, deger)
    try {
      const { yapilandirma } = await import('./baslat')
      const { veritabaniAdresi } = await import('./veritabani')
      const { firestoreHazirMi } = await import('../../veri/firestore-adresi')
      expect(yapilandirma().projectId).toBe('rabi-test-bulut')
      expect(veritabaniAdresi()).toBe('https://rabi-test-bulut-default-rtdb.europe-west1.firebasedatabase.app')
      expect(firestoreHazirMi()).toBe(false)
      for (const [ad, deger] of Object.entries(geri)) vi.stubEnv(ad, deger)
      vi.resetModules()
      const { koleksiyonAdresi } = await import('../../veri/firestore-adresi')
      expect(new URL(koleksiyonAdresi('geri-bildirimler')).pathname).toContain('/projects/rabi-test-geri/')
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
