import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { KatalogSimgesi } from './katalog-simgesi'
import { KARTLAR } from '@/lib/gezinme'
import { BOLUMLER, DERSLER, OYUNLAR } from '@/lib/oyunlar/tanim'
import { KONU_DERSLERI } from '@/lib/konu'
import { MODLAR } from '@/lib/oyunlar/mod'
import { ROZETLER } from '@/lib/rozetler'
import { DAVET_ODULU } from '@/lib/davet-odulu'

const dizin = join(process.cwd(), 'public', 'simgeler', 'arac-oyun')
const basliklar = ['🧰', '🎮']
const katalogAnahtarlari = [...new Set([...basliklar,
  ...[...KARTLAR, ...BOLUMLER, ...DERSLER, ...OYUNLAR].map((kart) => kart.ikon),
])]
const digerAnahtarlar = [...new Set([
  ...KONU_DERSLERI.map((ders) => ders.ikon),
  ...Object.values(MODLAR).map((mod) => mod.simge),
  ...[...ROZETLER, ...DAVET_ODULU.kademeler].map((rozet) => rozet.ikon),
  '⚙️', '🔥', '📍', '🔁', '⭐', '🧠', '💬', '🎉', '💡', '⚠️', '🗂️',
])]

describe('KatalogSimgesi', () => {
  it.each(katalogAnahtarlari)('%s için paketli özgün WebP çizimini kullanır', (anahtar) => {
    const simge = KatalogSimgesi({ anahtar })
    const yol = (simge.props as { src: string }).src
    expect(simge.type).toBe('img')
    expect(yol).toMatch(/^\/simgeler\/arac-oyun\/[a-z-]+\.webp$/)
    if (anahtar !== '🧰') expect(yol).not.toBe('/simgeler/arac-oyun/toolbox.webp')
    expect(simge.props).toMatchObject({ width: 28, height: 28, alt: '', 'aria-hidden': true })
    expect(readFileSync(join(dizin, yol.split('/').at(-1)!)).subarray(8, 12).toString()).toBe('WEBP')
  })

  it.each(digerAnahtarlar)('%s arayüze emoji metni veya araç kutusu olarak düşmez', (anahtar) => {
    const html = renderToStaticMarkup(KatalogSimgesi({ anahtar, boyut: 18 }))
    expect(html).toMatch(/<(img|svg)\b/)
    expect(html).not.toMatch(/\p{Emoji_Presentation}|\uFE0F/u)
    expect(html).not.toContain('/toolbox.webp')
    expect(html).toContain('width="18"')
    expect(html).toContain('height="18"')
    expect(html).toContain('aria-hidden="true"')
  })

  it.each(readdirSync(dizin).filter((dosya) => dosya.endsWith('.webp')))(
    '%s: çizimin görünür kısmı ortalanmış ve aynı oranda ölçeklenmiş',
    async (dosya) => {
      const { data, info } = await sharp(join(dizin, dosya)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      expect(info).toMatchObject({ width: 112, height: 112, channels: 4 })
      let sol = info.width
      let ust = info.height
      let sag = -1
      let alt = -1
      for (let y = 0; y < info.height; y++) {
        for (let x = 0; x < info.width; x++) {
          if (data[(y * info.width + x) * 4 + 3] <= 32) continue
          sol = Math.min(sol, x)
          sag = Math.max(sag, x)
          ust = Math.min(ust, y)
          alt = Math.max(alt, y)
        }
      }
      expect(Math.abs(sol + sag - (info.width - 1))).toBeLessThanOrEqual(2)
      expect(Math.abs(ust + alt - (info.height - 1))).toBeLessThanOrEqual(2)
      const uzunKenar = Math.max(sag - sol + 1, alt - ust + 1)
      expect(uzunKenar).toBeGreaterThanOrEqual(90)
      expect(uzunKenar).toBeLessThanOrEqual(96)
    },
  )

  it('rozet simgesi hiçbir ekranda düz yazı olarak basılmaz', () => {
    const ekranlar = readdirSync(join(process.cwd(), 'components'), { recursive: true, encoding: 'utf8' })
      .filter((dosya) => dosya.endsWith('.tsx'))
    const hamlar = ekranlar.filter((dosya) =>
      /^\s*\{(?:r|rozet)\.ikon\}/m.test(readFileSync(join(process.cwd(), 'components', dosya), 'utf8')))
    expect(hamlar).toEqual([])
  })
})
