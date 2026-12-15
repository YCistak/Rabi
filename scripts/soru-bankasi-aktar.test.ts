import { afterEach, describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AKTARICI = fileURLToPath(new URL('./soru-bankasi-aktar.mjs', import.meta.url))
const geciciler: string[] = []
const KONU = 'mat9-ornek'
const DIGER = 'mat9-diger'
const YENI_KONU = 'mat9-yeni'

function soru(konu: string, ad: string, zorluk: number) {
  return {
    konu, zorluk, soru: `${ad} örnek sorusu`,
    siklar: ['A', 'B', 'C', 'D', 'E'], dogru: 0, cozum: 'Örnek çözüm',
  }
}

function ortam() {
  const kok = mkdtempSync(join(tmpdir(), 'rabi-aktarim-test-'))
  geciciler.push(kok)
  const kaynak = join(kok, 'girdi')
  const sinif = join(kaynak, '9')
  const hedef = join(kok, 'lib', 'soru-bankasi', 'veri')
  const dizin = join(hedef, '..', 'dizin.ts')
  mkdirSync(sinif, { recursive: true })
  mkdirSync(hedef, { recursive: true })
  const hedefDosya = (id: string) => join(hedef, `${id}.json`)
  const girdi = (id: string, veri: unknown) => writeFileSync(join(sinif, `${id}.json`), JSON.stringify(veri))
  const calistir = (...bayraklar: string[]) =>
    spawnSync(process.execPath, ['--experimental-strip-types', AKTARICI, kaynak, ...bayraklar], {
      cwd: kok, encoding: 'utf8', timeout: 15_000,
    })
  return { hedefDosya, girdi, calistir, dizin }
}

afterEach(() => {
  for (const d of geciciler.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('soru bankası aktarımı', () => {
  it('eski indeksleri korur, yalnız yeni soruları sıralar ve tekrar aktarımı kopyalamaz', () => {
    const { hedefDosya, girdi, calistir, dizin } = ortam()
    const eski = [soru(KONU, 'Eski zor', 3), soru(KONU, 'Eski kolay', 1)]
    const yeniKolay = soru(KONU, 'Yeni kolay', 1)
    const yeniZor = soru(KONU, 'Yeni zor', 3)
    const yeniKonu = [soru(YENI_KONU, 'İlk soru', 2)]
    const baska = JSON.stringify([soru(DIGER, 'Başka konu', 2)])
    writeFileSync(hedefDosya(KONU), JSON.stringify(eski))
    writeFileSync(hedefDosya(DIGER), baska)
    girdi(KONU, [yeniZor, eski[0], yeniKolay])
    girdi(YENI_KONU, yeniKonu)

    const denetim = calistir('--denetle')
    expect(denetim.status, denetim.stderr).toBe(0)
    expect(readFileSync(hedefDosya(KONU), 'utf8')).toBe(JSON.stringify(eski))
    expect(existsSync(hedefDosya(YENI_KONU))).toBe(false)
    expect(existsSync(dizin)).toBe(false)

    const sonuc = calistir()
    expect(sonuc.status, sonuc.stderr).toBe(0)
    expect(JSON.parse(readFileSync(hedefDosya(KONU), 'utf8'))).toEqual([...eski, yeniKolay, yeniZor])
    expect(JSON.parse(readFileSync(hedefDosya(YENI_KONU), 'utf8'))).toEqual(yeniKonu)
    expect(readFileSync(hedefDosya(DIGER), 'utf8')).toBe(baska)
    const uretilen = readFileSync(dizin, 'utf8')
    expect(uretilen).toContain(`'${KONU}': { sayi: 4`)
    expect(uretilen).toContain(`'${DIGER}': { sayi: 1`)
    const tekrar = calistir()
    expect(tekrar.status, tekrar.stderr).toBe(0)
    expect(JSON.parse(readFileSync(hedefDosya(KONU), 'utf8'))).toEqual([...eski, yeniKolay, yeniZor])
    expect(readFileSync(dizin, 'utf8')).toBe(uretilen)
  })

  it('aynı metnin farklı tablo ve öncüllerle gelen sorularını ayrı tutar', () => {
    const { hedefDosya, girdi, calistir } = ortam()
    const taban = soru(KONU, 'Ortak', 2)
    const ilk = { ...taban, gorsel: { tur: 'tablo', basliklar: ['x'], satirlar: [['1']] } }
    const yeniTablo = { ...ilk, gorsel: { ...ilk.gorsel, satirlar: [['2']] } }
    const oncullu = { ...ilk, onculler: ['İlk öncül'] }
    const ayni = { ...ilk, gorsel: { satirlar: [['1']], basliklar: ['x'], tur: 'tablo' } }
    writeFileSync(hedefDosya(KONU), JSON.stringify([ilk]))
    girdi(KONU, [ayni, yeniTablo, oncullu])

    const sonuc = calistir()
    expect(sonuc.status, sonuc.stderr).toBe(0)
    expect(JSON.parse(readFileSync(hedefDosya(KONU), 'utf8'))).toEqual([ilk, yeniTablo, oncullu])
  })

  it('yeni soru yokken eski dizini yalnızca yazma modunda onarır', () => {
    const { hedefDosya, girdi, calistir, dizin } = ortam()
    const eski = [soru(KONU, 'Mevcut', 2)]
    writeFileSync(hedefDosya(KONU), JSON.stringify(eski))
    writeFileSync(dizin, 'eski dizin')
    girdi(KONU, eski)

    expect(calistir('--denetle').status).toBe(0)
    expect(readFileSync(dizin, 'utf8')).toBe('eski dizin')
    const sonuc = calistir()
    expect(sonuc.status, sonuc.stderr).toBe(0)
    expect(readFileSync(dizin, 'utf8')).toContain(`'${KONU}': { sayi: 1`)
    expect(readFileSync(hedefDosya(KONU), 'utf8')).toBe(JSON.stringify(eski))
  })

  it('geçersiz satır varsa yazma ve denetim modlarında hata verir, diğer dosyaları da yazmaz', () => {
    const { hedefDosya, girdi, calistir, dizin } = ortam()
    const eski = soru(KONU, 'Önceki', 2)
    writeFileSync(hedefDosya(KONU), JSON.stringify([eski]))
    writeFileSync(dizin, 'önceki dizin')
    girdi(KONU, [{ ...eski, zorluk: 0 }])
    girdi(YENI_KONU, [soru(YENI_KONU, 'Geçerli', 2)])
    for (const bayraklar of [[], ['--denetle']]) {
      const sonuc = calistir(...bayraklar)
      expect(sonuc.status).toBe(1)
      expect(sonuc.stderr).toContain('hiçbir dosya yazılmadı')
    }
    expect(existsSync(hedefDosya(YENI_KONU))).toBe(false)
    expect(readFileSync(hedefDosya(KONU), 'utf8')).toBe(JSON.stringify([eski]))
    expect(readFileSync(dizin, 'utf8')).toBe('önceki dizin')
  })

  it('önceki sorunun sessizce farklı bilgilerle değiştirilmesini reddeder', () => {
    const { hedefDosya, girdi, calistir } = ortam()
    const eski = soru(KONU, 'Önceki', 2)
    writeFileSync(hedefDosya(KONU), JSON.stringify([eski]))
    girdi(KONU, [{ ...eski, dogru: 1 }])
    const sonuc = calistir()
    expect(sonuc.status).toBe(1)
    expect(sonuc.stderr).toContain('mevcut soru farklı bilgilerle')
    expect(readFileSync(hedefDosya(KONU), 'utf8')).toBe(JSON.stringify([eski]))
  })

  // Programdaki kayıtlı kimlik `cog10-dirençli-alan` yeniden adlandırılmaz; Türkçe küçük harf geçer.
  it('Türkçe küçük harfli konu kimliğini kabul eder, büyük harfi reddeder', () => {
    const { hedefDosya, girdi, calistir } = ortam()
    const id = 'cog10-dirençli-alan'
    girdi(id, [soru(id, 'Dirençli alan', 1)])
    const sonuc = calistir()
    expect(sonuc.status, sonuc.stderr).toBe(0)
    expect(existsSync(hedefDosya(id))).toBe(true)

    const kotu = ortam()
    kotu.girdi('cog10-Dirençli', [soru('cog10-Dirençli', 'Büyük harf', 1)])
    const ret = kotu.calistir()
    expect(ret.status).toBe(1)
    expect(ret.stderr).toContain('konu kimliği geçersiz')
  })
})
