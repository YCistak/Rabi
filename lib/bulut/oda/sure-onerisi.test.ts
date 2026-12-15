import { describe, expect, it } from 'vitest'
import type { OdaSayaci } from '../arayuzler/oda'
import { sayacSuresiniDegistir, sureOnerisiGuncelMi, sureOnerisiKimligiUret } from './sure-onerisi'

const BASLANGIC = 1_700_000_000_000
const DK = 60_000
const sayac: OdaSayaci = {
  durum: 'calisiyor', asama: 'calisma', toplamSn: 2700, kalanSn: 2700,
  baslangic: BASLANGIC, turBaslangic: BASLANGIC, surum: 1,
}

describe('önerilen süreyi uygulama', () => {
  it('duraklatılmış turda çalışılmış süre ve duraklama korunur', () => {
    const duraklatilmis: OdaSayaci = { ...sayac, durum: 'duraklatildi', kalanSn: 2100, baslangic: BASLANGIC + 10 * DK }
    expect(sayacSuresiniDegistir(duraklatilmis, 1, 1500, BASLANGIC + 50 * DK)).toMatchObject({
      tamam: true, deger: { durum: 'duraklatildi', toplamSn: 1500, kalanSn: 900, turBaslangic: BASLANGIC, surum: 1 },
    })
  })

  it('başlamamış ve sona ermiş tur, aynı toplam ve çok kısa öneri reddedilir', () => {
    expect(sayacSuresiniDegistir(null, 0, 1500, BASLANGIC).tamam).toBe(false)
    expect(sayacSuresiniDegistir(sayac, 1, 3000, BASLANGIC + 45 * DK).tamam).toBe(false)
    expect(sayacSuresiniDegistir(sayac, 1, 2700, BASLANGIC).tamam).toBe(false)
    expect(sayacSuresiniDegistir(sayac, 1, 1500, BASLANGIC + 25 * DK).tamam).toBe(false)
    expect(sayacSuresiniDegistir(sayac, 1, 900, BASLANGIC).tamam).toBe(false)
  })

  it('öneri tur sonuna kadar ve iki dakikanın altında görünür', () => {
    const oneri = { uid: 'B', toplamSn: 3000, surum: 1, zaman: BASLANGIC + 44 * DK, kimlik: sureOnerisiKimligiUret() }
    expect(oneri.kimlik).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/)
    expect(sureOnerisiGuncelMi(oneri, sayac, BASLANGIC + 44.5 * DK)).toBe(true)
    expect(sureOnerisiGuncelMi(oneri, sayac, BASLANGIC + 45 * DK)).toBe(false)
    expect(sureOnerisiGuncelMi({ ...oneri, zaman: BASLANGIC }, sayac, BASLANGIC + 2 * DK)).toBe(false)
    expect(sureOnerisiGuncelMi(oneri, { ...sayac, surum: 2 }, BASLANGIC + 44.5 * DK)).toBe(false)
  })
})
