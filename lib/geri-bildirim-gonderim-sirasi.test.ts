import { describe, expect, it } from 'vitest'
import { GeriBildirimGonderimSirasi } from './geri-bildirim-gonderim-sirasi'

function ertelenen() {
  let bitir!: () => void
  const bekle = new Promise<void>((coz) => { bitir = coz })
  return { bekle, bitir }
}

describe('geri bildirim gönderim sırası', () => {
  it('elle gönderim bekleyen isteği geçmez ve iş varken meşgul kalır', async () => {
    const sira = new GeriBildirimGonderimSirasi()
    const ilk = ertelenen()
    const ikinci = ertelenen()
    const olaylar: string[] = []
    const a = sira.sirayaAl(async () => { olaylar.push('ilk'); await ilk.bekle })
    const b = sira.sirayaAl(async () => { olaylar.push('ikinci'); await ikinci.bekle })
    expect(sira.mesgul).toBe(true)
    await Promise.resolve()
    expect(olaylar).toEqual(['ilk'])
    ilk.bitir()
    await a
    expect(sira.mesgul).toBe(true)
    ikinci.bitir()
    await b
    expect(olaylar).toEqual(['ilk', 'ikinci'])
    expect(sira.mesgul).toBe(false)
  })

  it('başarısız bir gönderim sıradaki kaydı engellemez', async () => {
    const sira = new GeriBildirimGonderimSirasi()
    const a = sira.sirayaAl(async () => { throw new Error('çevrimdışı') })
    const b = sira.sirayaAl(async () => 'sonraki')
    await expect(a).rejects.toThrow('çevrimdışı')
    await expect(b).resolves.toBe('sonraki')
    expect(sira.mesgul).toBe(false)
  })
})
