import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { KoordinatGorseli } from '@/lib/konu/tip'
import { akisSahnesi, akisYaziGenisligi } from './akis'
import { devreSahnesi, duzenekSahnesi, optikSahnesi } from './fizik-sekil'
import { svgKoyudaCevrilir } from './koyu-sekil'
import { koordinatSahnesi, SEKIL_GENISLIGI, type Sahne } from './sekil'
import { TABLO_EN_KUCUK_YAZI, tabloEnDarGenislik, tabloOlcusu } from './tablo'
import type { BankaSorusu } from './tip'

/*
  Bütün derslerin bütün soru şekilleri için denetim: telefonda (360 px)
  yana kaydırmadan görünsün, yazı kesilmesin, koyu temada kaybolmasın.

  Şekil çizen bileşen (`components/soru-bankasi/soru-sekli.tsx`) ölçüyü
  buradaki saf yerleşimlerden alır: SVG şekiller `viewBox` + `width: 100%`
  ile sütuna oturur, akış şeması ve tablo ise yazısını sütuna göre böler.
*/

const VERI = join(__dirname, 'veri')
const sorular: { yer: string; soru: BankaSorusu }[] = readdirSync(VERI)
  .filter((d) => d.endsWith('.json'))
  .flatMap((d) => (JSON.parse(readFileSync(join(VERI, d), 'utf8')) as BankaSorusu[]).map((soru, i) => ({ yer: `${d.replace('.json', '')}#${i}`, soru })))
const sekilli = sorular.filter((s) => s.soru.gorsel)
const turden = <T extends string>(tur: T) => sekilli.filter((s) => s.soru.gorsel?.tur === tur)

/** Sahnedeki her sayı sonlu (NaN koordinat şekli boş çiziyordu). */
function sonluMu(deger: unknown): boolean {
  let tamam = true
  JSON.stringify(deger, (_, v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) tamam = false
    if (typeof v === 'string' && /NaN|Infinity/.test(v)) tamam = false
    return v
  })
  return tamam
}

describe('soru şekilleri: bütün dersler', () => {
  it('veri okunuyor ve şekilli soru var', () => {
    expect(sekilli.length).toBeGreaterThan(5000)
  })

  it('akış şeması sütunu aşmıyor, yazı kesilmiyor ve kutusuna sığıyor', () => {
    const sorunlu: string[] = []
    for (const { yer, soru } of turden('akis')) {
      if (soru.gorsel?.tur !== 'akis') continue
      const g = soru.gorsel
      const s = akisSahnesi(g)
      if (!sonluMu(s) || s.gen > SEKIL_GENISLIGI) sorunlu.push(`${yer}: ölçü`)
      g.adimlar.forEach((adim, i) => {
        const k = s.kutular[i]
        // Yazı eksiksiz: satırlar birleşince verideki ad ve alt yazı çıkıyor ("…" yok).
        const yazilan = k.satirlar.map((x) => x.metin).join(' ').replace(/\s+/g, '')
        const beklenen = [adim.ad, adim.alt ?? ''].join('').replace(/\s+/g, '')
        if (yazilan !== beklenen) sorunlu.push(`${yer}: "${adim.ad}" kesik`)
        if (k.x - k.gen / 2 < 0 || k.x + k.gen / 2 > s.gen) sorunlu.push(`${yer}: kutu dışarıda`)
        for (const satir of k.satirlar) {
          const gen = akisYaziGenisligi(satir.metin, satir.boy, satir.kalin)
          if (gen > k.yaziGen + 0.5) sorunlu.push(`${yer}: "${satir.metin}" taşıyor`)
          // Eşkenar dörtgende satırın köşeleri kenarların içinde kalmalı.
          if (k.sekil === 'karar') {
            const dy = Math.abs(satir.y - satir.boy * 0.35 - k.y) + satir.boy * 0.6
            if (gen / 2 / (k.gen / 2) + dy / (k.yuk / 2) > 1) sorunlu.push(`${yer}: "${satir.metin}" eşkenar dörtgenden taşıyor`)
          }
        }
      })
    }
    expect(sorunlu).toEqual([])
  })

  it('tablo 360 px telefonda en çok küçük bir orantılı küçültmeyle sığıyor', () => {
    const sorunlu: string[] = []
    let sigmayan = 0
    for (const { yer, soru } of turden('tablo')) {
      if (soru.gorsel?.tur !== 'tablo') continue
      const o = tabloOlcusu(soru.gorsel)
      expect(o.boy).toBeGreaterThanOrEqual(TABLO_EN_KUCUK_YAZI)
      if (!o.sigmiyor) continue
      sigmayan++
      // Tahmin sığmıyor diyorsa bileşen `zoom` ile küçültür; bu küçültme
      // yazıyı okunmaz yapmasın (en küçük boyda %80'den az küçülme).
      const enDar = tabloEnDarGenislik(soru.gorsel, o.boy, o.dar, o.kisaBolunmez)
      if (290 / enDar < 0.8) sorunlu.push(`${yer}: ${Math.round(enDar)} px`)
    }
    expect(sorunlu).toEqual([])
    expect(sigmayan).toBeLessThan(20)
  })

  it('koordinat ve fizik şekilleri sonlu ve sütun genişliğinde', () => {
    const sorunlu: string[] = []
    for (const { yer, soru } of sekilli) {
      const g = soru.gorsel!
      let sahne: Sahne | undefined
      if (g.tur === 'koordinat') sahne = koordinatSahnesi(g as KoordinatGorseli, { otomatikDik: !yer.startsWith('fzk') })
      else if (g.tur === 'devre') sahne = devreSahnesi(g)
      else if (g.tur === 'optik') sahne = optikSahnesi(g)
      else if (g.tur === 'duzenek') sahne = duzenekSahnesi(g)
      if (!sahne) continue
      if (!sonluMu(sahne)) sorunlu.push(`${yer}: NaN`)
      // viewBox genişliği sütunu çok aşarsa `width: 100%` yazıyı okunmaz küçültür.
      else if (sahne.viewBox[2] > SEKIL_GENISLIGI * 1.25) sorunlu.push(`${yer}: viewBox ${sahne.viewBox[2]}`)
    }
    expect(sorunlu).toEqual([])
  })

  it('hazır SVG şekillerin çoğu koyu temada çevriliyor; açıklığı anlamlı olanlar açık kâğıtta', () => {
    const svgler = turden('svg')
    const cevrilmeyen = svgler.filter(({ soru }) => soru.gorsel?.tur === 'svg' && !svgKoyudaCevrilir(soru.gorsel, soru))
    expect(svgler.length).toBeGreaterThan(1500)
    expect(cevrilmeyen.length).toBeLessThan(svgler.length * 0.05)
  })
})

describe('şekil çizen bileşen: sabit renk yok', () => {
  const kaynak = readFileSync(join(__dirname, '..', '..', 'components', 'soru-bankasi', 'soru-sekli.tsx'), 'utf8')

  it('onaltılık / adlı renk yazılmamış (maske içindeki white/black dışında)', () => {
    expect(kaynak).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    const adli = [...kaynak.matchAll(/(?:fill|stroke|color)=["'](white|black|gray|grey|red|blue)["']/g)]
    // Venn maskeleri: maskede beyaz "göster", siyah "gizle" demek, renk değil.
    expect(adli.every((m) => m[1] === 'white' || m[1] === 'black')).toBe(true)
    expect(adli.length).toBe(4)
  })

  it('tek SVG kökü var ve rengi yazılmamış her şey yazı rengini alıyor', () => {
    const kokler = kaynak.match(/<svg\b[^>]*?>/gs) ?? []
    expect(kokler).toHaveLength(1)
    expect(kokler[0]).toContain('fill="currentColor"')
  })

  it('tablo yana kaymıyor', () => {
    expect(kaynak).not.toMatch(/overflow-x-auto|min-w-max/)
  })
})

describe('koyu temada açıklığı anlamlı şekil', () => {
  const svg = { tur: 'svg' as const, yol: 'soru-bankasi/kimya/10/x.svg', aciklama: 'İki kap', en: 600, boy: 300 }
  it('siyah/beyaz katı, koyu bölge, ampul parlaklığı çevrilmez', () => {
    expect(svgKoyudaCevrilir(svg, { soru: '1. kapta beyaz katı oluşmuş', siklar: ['', '', '', '', ''], cozum: '' })).toBe(false)
    expect(svgKoyudaCevrilir({ ...svg, aciklama: 'Koyu renkli bölge X' })).toBe(false)
    expect(svgKoyudaCevrilir(svg, { soru: 'Ampulün parlaklığı azalır', siklar: ['', '', '', '', ''], cozum: '' })).toBe(false)
  })
  it('renk tonu (mavi, kırmızı) ve "koyun" çevrilmeye engel değil', () => {
    expect(svgKoyudaCevrilir(svg, { soru: 'Mavi küreler X, kırmızı küreler Y atomudur.', siklar: ['', '', '', '', ''], cozum: 'Koyun sürüsü' })).toBe(true)
  })
})
