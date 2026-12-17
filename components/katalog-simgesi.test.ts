import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KatalogSimgesi } from './katalog-simgesi'
import { KARTLAR } from '@/lib/gezinme'
import { BOLUMLER, DERSLER, OYUNLAR } from '@/lib/oyunlar/tanim'

const basliklar = ['🧰', '🎮']
const anahtarlar = [...new Set([...basliklar,
  ...[...KARTLAR, ...BOLUMLER, ...DERSLER, ...OYUNLAR].map((kart) => kart.ikon),
])]

describe('KatalogSimgesi', () => {
  it.each(anahtarlar)('%s için paketli özgün WebP çizimini kullanır', (anahtar) => {
    const simge = KatalogSimgesi({ anahtar })
    const yol = simge.props.src as string
    expect(simge.type).toBe('img')
    expect(yol).toMatch(/^\/simgeler\/arac-oyun\/[a-z-]+\.webp$/)
    if (anahtar !== '🧰') expect(yol).not.toBe('/simgeler/arac-oyun/toolbox.webp')
    expect(simge.props).toMatchObject({ width: 28, height: 28, alt: '', 'aria-hidden': true })
    expect(readFileSync(join(process.cwd(), 'public', yol.slice(1))).subarray(8, 12).toString()).toBe('WEBP')
  })
})
