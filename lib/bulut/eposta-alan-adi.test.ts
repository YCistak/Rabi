import { describe, expect, it, vi } from 'vitest'
import { alanAdiAl, alanAdiDenetle } from './eposta-alan-adi'

type Cevap = { Status: number; Answer?: Array<{ type: number; data: string }> }

/** Tür → cevap; adresleri de kaydeder (yalnız alan adı gitmeli). */
function sahte(cevaplar: Partial<Record<'MX' | 'A', Cevap | 'hata' | 'http500'>>) {
  const adresler: string[] = []
  const getir = vi.fn(async (adres: string, _ayar?: { headers: Record<string, string>; signal: AbortSignal }) => {
    adresler.push(adres)
    const tur = new URL(adres).searchParams.get('type') as 'MX' | 'A'
    const c = cevaplar[tur]
    if (c === 'hata' || c === undefined) throw new TypeError('Failed to fetch')
    if (c === 'http500') return { ok: false, json: async () => ({}) }
    return { ok: true, json: async () => c }
  })
  return { getir, adresler }
}

describe('e-posta alan adı denetimi', () => {
  it('alan adını ayıklar, biçimi bozuksa null', () => {
    expect(alanAdiAl('  Ali@Gmail.COM ')).toBe('gmail.com')
    expect(alanAdiAl('ali@')).toBeNull()
    expect(alanAdiAl('@gmail.com')).toBeNull()
    expect(alanAdiAl('ali@localhost')).toBeNull()
    expect(alanAdiAl('ali@ex ample.com')).toBeNull()
  })

  it('MX kaydı varsa geçerli; yalnız alan adı gönderilir, e-posta asla', async () => {
    const { getir, adresler } = sahte({ MX: { Status: 0, Answer: [{ type: 15, data: '10 mx.gmail.com.' }] } })
    expect(await alanAdiDenetle('gizli.ad@gmail.com', { getir })).toBe('gecerli')
    expect(adresler).toHaveLength(1)
    expect(adresler[0]).toBe('https://cloudflare-dns.com/dns-query?name=gmail.com&type=MX')
    expect(adresler[0]).not.toContain('gizli')
    expect(getir.mock.calls[0][1]).toMatchObject({ headers: { accept: 'application/dns-json' } })
  })

  it('alan adı yoksa (NXDOMAIN) geçersiz', async () => {
    const { getir } = sahte({ MX: { Status: 3 } })
    expect(await alanAdiDenetle('ali@gmial.con', { getir })).toBe('gecersiz')
  })

  it('MX yok ama A kaydı varsa geçerli; ikisi de yoksa geçersiz', async () => {
    const aVar = sahte({ MX: { Status: 0 }, A: { Status: 0, Answer: [{ type: 1, data: '1.2.3.4' }] } })
    expect(await alanAdiDenetle('a@ornek.com.tr', { getir: aVar.getir })).toBe('gecerli')
    const ikisiYok = sahte({ MX: { Status: 0, Answer: [{ type: 5, data: 'baska.com.' }] }, A: { Status: 0 } })
    expect(await alanAdiDenetle('a@ornek.com.tr', { getir: ikisiYok.getir })).toBe('gecersiz')
  })

  it('"null MX" (0 .) e-posta almayan alan adıdır', async () => {
    const { getir, adresler } = sahte({ MX: { Status: 0, Answer: [{ type: 15, data: '0 .' }] } })
    expect(await alanAdiDenetle('a@example.com', { getir })).toBe('gecersiz')
    expect(adresler).toHaveLength(1)
  })

  it('ağ hatası, HTTP hatası, SERVFAIL ve zaman aşımı engellemez (bilinmiyor)', async () => {
    expect(await alanAdiDenetle('a@b.com', { getir: sahte({ MX: 'hata' }).getir })).toBe('bilinmiyor')
    expect(await alanAdiDenetle('a@b.com', { getir: sahte({ MX: 'http500' }).getir })).toBe('bilinmiyor')
    expect(await alanAdiDenetle('a@b.com', { getir: sahte({ MX: { Status: 2 } }).getir })).toBe('bilinmiyor')
    expect(await alanAdiDenetle('a@b.com', { getir: sahte({ MX: { Status: 0 }, A: 'hata' }).getir })).toBe('bilinmiyor')

    const asili = vi.fn(
      (_a: string, ayar: { signal: AbortSignal }) =>
        new Promise<never>((_coz, reddet) => ayar.signal.addEventListener('abort', () => reddet(new Error('abort')))),
    )
    expect(await alanAdiDenetle('a@b.com', { getir: asili, zamanAsimiMs: 20 })).toBe('bilinmiyor')
  })

  it('biçimi bozuk e-postada ağa çıkılmaz', async () => {
    const { getir } = sahte({})
    expect(await alanAdiDenetle('bozuk', { getir })).toBe('bilinmiyor')
    expect(getir).not.toHaveBeenCalled()
  })
})
