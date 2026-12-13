import { describe, expect, it, vi } from 'vitest'
import { ocrFotografiniAl } from './ocr-fotograf'

const sec = async () => ({ webPath: 'local-photo' })
const izinVar = () => true
const foto = new Blob(['foto'], { type: 'image/jpeg' })
const hata = (mesaj: string) => async () => { throw new Error(mesaj) }

describe('OCR fotoğrafı', () => {
  it('iptal ayrı, izin ve diğer seçim hataları ayrıdır', async () => {
    const getir = vi.fn()
    expect(await ocrFotografiniAl(hata('User cancelled photos app'), izinVar, getir)).toEqual({ tur: 'iptal' })
    expect(await ocrFotografiniAl(hata('Permission denied'), izinVar, getir)).toEqual({ tur: 'secim-hatasi' })
    expect(getir).not.toHaveBeenCalled()
  })

  it('adres yoksa, dosya okunamazsa veya boşsa okuma hatası verir', async () => {
    const getir = vi.fn()
    expect(await ocrFotografiniAl(async () => ({}), izinVar, getir)).toEqual({ tur: 'okuma-hatasi' })
    expect(getir).not.toHaveBeenCalled()
    expect(await ocrFotografiniAl(sec, izinVar, hata('bağlantı yok'))).toEqual({ tur: 'okuma-hatasi' })
    expect(await ocrFotografiniAl(sec, izinVar, async () => ({ ok: false, blob: async () => foto }))).toEqual({ tur: 'okuma-hatasi' })
    expect(await ocrFotografiniAl(sec, izinVar, async () => ({ ok: true, blob: hata('dosya yok') }))).toEqual({ tur: 'okuma-hatasi' })
    expect(await ocrFotografiniAl(sec, izinVar, async () => ({ ok: true, blob: async () => new Blob() }))).toEqual({ tur: 'okuma-hatasi' })
  })

  it('eski pencere seçimini ve cevap beklerken kapanan pencereyi sessizce bırakır', async () => {
    let guncel = true
    const getir = vi.fn(async () => ({ ok: true, blob: async () => foto }))
    expect(await ocrFotografiniAl(async () => { guncel = false; return sec() }, () => guncel, getir)).toEqual({ tur: 'iptal' })
    expect(getir).not.toHaveBeenCalled()
    guncel = true
    expect(await ocrFotografiniAl(sec, () => guncel, async () => ({
      ok: true, blob: async () => { guncel = false; return foto },
    }))).toEqual({ tur: 'iptal' })
  })

  it('geçerli dosyayı OCR çağıran koda verir', async () => {
    expect(await ocrFotografiniAl(sec, izinVar, async () => ({ ok: true, blob: async () => foto }))).toEqual({ tur: 'hazir', blob: foto })
  })
})
