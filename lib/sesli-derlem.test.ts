/**
 * Derlem testi: `lib/sesli-derlem/*.json` içindeki gerçekçi öğrenci cümlelerini
 * çözücüden geçirir. Her dosya bir konuşma ailesidir (kısaltmalar, dikte
 * hataları, deneme anlatımı…). Amaç tek cümle yamalamak değil, çözücünün genel
 * başarı oranını ölçmek: yeni bir aile eklemek = yeni bir JSON dosyası.
 *
 * Girdi biçimi:
 *   { "metin": "...", "kip": "soru" | "deneme", "sablon": "tyt",
 *     "sorular": [{ "ders": "Matematik", "toplam": 40, "dogru": 30, "yanlis": 5 }],
 *     "deneme":  [{ "dersId": "turkce", "dogru": 30, "yanlis": 5 }],
 *     "toplu":   [{ "grup": "sosyal", "dogru": 15, "yanlis": 2 }],
 *     "toplamNet": 87, "anlasilmayanVar": false, "yanlisYer": "deneme",
 *     "fazlaSoru": [{ "ad": "Türkçe", "soruSayisi": 40 }] }
 * Verilmeyen beklenti denetlenmez; `anlasilmayanVar` verilmezse `false` sayılır.
 * Dersin soru sayısını aşan (imkânsız) sonuç anlaşılmayan değildir: kaydedilmez ve
 * Rabi `fazlaSoru` ile "Türkçe en fazla 40 soru" der (sesli-kabul.test.ts, Emre).
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { HAZIR_SABLONLAR, secilebilirSablonlar } from './sablonlar'
import { sesliMetniCoz, type SesliKip } from './sesli-giris'
import { rabiCevabi } from './sesli-sohbet'
import type { Sablon } from './types'

type Beklenen = {
  metin: string
  kip: SesliKip
  sablon?: string
  sorular?: { ders: string; toplam: number; dogru: number; yanlis: number }[]
  deneme?: { dersId: string; dogru: number; yanlis: number }[]
  toplu?: { grup: string; dogru: number; yanlis: number }[]
  toplamNet?: number | null
  anlasilmayanVar?: boolean
  yanlisYer?: 'deneme' | 'soru' | null
  fazlaSoru?: { ad: string; soruSayisi: number }[]
  not?: string
}

const sablonlar: Sablon[] = secilebilirSablonlar(HAZIR_SABLONLAR, 12, null)
const klasor = join(__dirname, 'sesli-derlem')
const dosyalar = readdirSync(klasor).filter((ad) => ad.endsWith('.json')).sort()

const sirala = <T>(dizi: T[], anahtar: (x: T) => string) => [...dizi].sort((a, b) => anahtar(a).localeCompare(anahtar(b)))

for (const dosya of dosyalar) {
  const ornekler = JSON.parse(readFileSync(join(klasor, dosya), 'utf8')) as Beklenen[]
  describe(`derlem — ${dosya}`, () => {
    ornekler.forEach((o, i) => {
      it(`${i + 1}: ${o.metin}`, () => {
        const sablonId = o.sablon ?? 'tyt'
        const c = sesliMetniCoz(o.metin, { sablonlar, varsayilanSablonId: sablonId, kip: o.kip })
        if (o.sorular) {
          expect(sirala(c.sorular, (s) => s.ders)).toEqual(sirala(o.sorular, (s) => s.ders))
        }
        if (o.deneme) {
          expect(sirala(c.deneme?.dersler ?? [], (d) => d.dersId)).toEqual(sirala(o.deneme, (d) => d.dersId))
        }
        if (o.toplu) {
          expect(sirala(c.deneme?.toplu ?? [], (t) => t.grup)).toEqual(sirala(o.toplu, (t) => t.grup))
        }
        if (o.toplamNet !== undefined) expect(c.deneme?.toplamNet ?? null).toBe(o.toplamNet)
        if (o.yanlisYer !== undefined) expect(c.yanlisYer ?? null).toBe(o.yanlisYer)
        if (o.fazlaSoru !== undefined) expect(c.fazlaSoru ?? []).toEqual(o.fazlaSoru)
        const anlasilmayanVar = o.anlasilmayanVar ?? false
        expect(c.anlasilmayan.length > 0, `anlaşılmayan: ${JSON.stringify(c.anlasilmayan)}`).toBe(anlasilmayanVar)
        if (!anlasilmayanVar) {
          const cevap = rabiCevabi(c, { sablonlar, mesajSirasi: 0, hedefeKalan: null, metin: o.metin, kip: o.kip }).join(' ')
          expect(cevap).not.toMatch(/anlayamadım/i)
        }
      })
    })
  })
}
