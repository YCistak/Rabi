import { karistir } from './tur'
import { yakinlariSonaAt } from './gecmis'

export type TytOyun = 'yazim' | 'noktalama'

/** Doğru yanıt veri dosyasında ilk sırada; ekranda sıra her defa karışır. */
export type TytSatir = readonly [
  id: string, kural: string, soru: string, dogru: string,
  yanlis1: string, yanlis2: string, yanlis3: string, yanlis4: string, aciklama: string,
]

export type TytSoru = {
  id: string
  kural: string
  metin: string
  dogru: string
  yanlislar: readonly [string, string, string, string]
  aciklama: string
}

export function satirdanTyt([id, kural, metin, dogru, a, b, c, d, aciklama]: TytSatir): TytSoru {
  return { id, kural, metin, dogru, yanlislar: [a, b, c, d], aciklama }
}

export function tytKimligi(oyun: TytOyun, id: string): string {
  return `${oyun}:tyt:${id}`
}

export function tytSorusuMu(ham: unknown): ham is TytSoru {
  if (typeof ham !== 'object' || ham === null) return false
  const s = ham as Partial<TytSoru>
  const dolu = (x: unknown) => typeof x === 'string' && x.trim().length > 0
  return typeof s.id === 'string' && /^[yn]-[a-z0-9-]+$/.test(s.id) &&
    [s.kural, s.metin, s.dogru, s.aciklama].every(dolu) &&
    Array.isArray(s.yanlislar) && s.yanlislar.length === 4 && s.yanlislar.every(dolu) &&
    new Set([s.dogru, ...s.yanlislar].map((sik) => sik!.trim().normalize('NFC'))).size === 5
}

type TytCevap = { tarih: string; dogru: boolean; telafi?: Record<string, boolean> }
export type TytIlerleme = Record<string, TytCevap>

function gununCevabi(cevap: TytCevap | undefined, tarih: string): boolean {
  return cevap?.tarih === tarih || typeof cevap?.telafi?.[tarih] === 'boolean'
}

function telafiUygunMu(cevap: TytCevap | undefined, tarih: string): boolean {
  if (!cevap) return false
  const son = Object.keys(cevap.telafi ?? {}).reduce((a, b) => a > b ? a : b, cevap.tarih)
  return Date.parse(tarih) - Date.parse(son) >= 7 * 86_400_000
}

/** İlk cevabı sakla; bir konu tamamen görüldüğünde gecikmeli yeni denemeye izin ver. */
export function tytIlerle(
  onceki: TytIlerleme, soru: TytSoru, tarih: string, dogru: boolean,
  havuz?: readonly TytSoru[],
): TytIlerleme {
  const cevap = onceki[soru.id]
  const konu = havuz?.filter((s) => s.kural === soru.kural)
  if (konu && konu.filter((s) => gununCevabi(onceki[s.id], tarih)).length >= 4) return onceki
  if (!cevap) return { ...onceki, [soru.id]: { tarih, dogru } }
  if (!konu?.every((s) => onceki[s.id]) || !telafiUygunMu(cevap, tarih)) return onceki
  return { ...onceki, [soru.id]: { ...cevap, telafi: { ...cevap.telafi, [tarih]: dogru } } }
}

/** İki ayrı günde, günde en az dört yeni soru ve en az %75 doğruluk. */
export function tytUstalik(havuz: readonly TytSoru[], ilerleme: TytIlerleme) {
  const kurallar = new Map<string, Map<string, { toplam: number; dogru: number }>>()
  for (const soru of havuz) {
    const gunler = kurallar.get(soru.kural) ?? new Map()
    kurallar.set(soru.kural, gunler)
    const cevap = ilerleme[soru.id]
    if (!cevap || typeof cevap.tarih !== 'string' || typeof cevap.dogru !== 'boolean') continue
    const yanitlar = { ...cevap.telafi, [cevap.tarih]: cevap.dogru }
    for (const [tarih, dogru] of Object.entries(yanitlar)) {
      if (typeof dogru !== 'boolean') continue
      const gun = gunler.get(tarih) ?? { toplam: 0, dogru: 0 }
      gunler.set(tarih, { toplam: gun.toplam + 1, dogru: gun.dogru + (dogru ? 1 : 0) })
    }
  }
  return [...kurallar].map(([kural, gunler]) => {
    const basariliGun = [...gunler.values()].filter(({ toplam, dogru }) => toplam >= 4 && dogru * 4 >= toplam * 3).length
    return { kural, basariliGun, tamam: basariliGun >= 2 }
  })
}

/** Görülmemiş sorular önce, her gruptan sırayla bir soru. */
export function tytSirasi(
  oyun: TytOyun, havuz: readonly TytSoru[], gecmis: readonly string[],
  ilerleme: TytIlerleme, rastgele = Math.random, tarih?: string,
): TytSoru[] {
  const liste = yakinlariSonaAt(karistir(havuz, rastgele), gecmis, (s) => tytKimligi(oyun, s.id))
  const eski = new Set(gecmis)
  function donusum(kaynak: TytSoru[]) {
    const gruplar = new Map<string, TytSoru[]>()
    for (const soru of kaynak) {
      const grup = gruplar.get(soru.kural) ?? []
      grup.push(soru)
      gruplar.set(soru.kural, grup)
    }
    const siralar = [...gruplar.values()]
    const cikti: TytSoru[] = []
    for (let i = 0; cikti.length < kaynak.length; i++) {
      for (const grup of siralar) if (grup[i]) cikti.push(grup[i])
    }
    return cikti
  }
  const yeni: TytSoru[] = [], tekrar: TytSoru[] = []
  for (const soru of liste) {
    (Object.prototype.hasOwnProperty.call(ilerleme, soru.id) || eski.has(tytKimligi(oyun, soru.id)) ? tekrar : yeni).push(soru)
  }
  // Bir günde tüm havuzu tüketmek, ertesi gün ölçülecek yeni soru bırakmaz.
  // Günün seti bitince, geri kalan yeni sorular yerine önceki sorularla tekrar yapılır.
  const pay = new Map<string, number>()
  if (tarih) {
    for (const soru of havuz) {
      if (gununCevabi(ilerleme[soru.id], tarih)) pay.set(soru.kural, (pay.get(soru.kural) ?? 0) + 1)
    }
  }
  const gununSorulari = tarih ? yeni.filter((soru) => {
    const kullanilan = pay.get(soru.kural) ?? 0
    if (kullanilan >= 4) return false
    pay.set(soru.kural, kullanilan + 1)
    return true
  }) : yeni
  const yeniKonular = new Set(havuz.filter((soru) => !ilerleme[soru.id]).map((soru) => soru.kural))
  const telafi = tarih ? tekrar.filter((soru) => {
    const kullanilan = pay.get(soru.kural) ?? 0
    if (kullanilan >= 4 || yeniKonular.has(soru.kural) || !telafiUygunMu(ilerleme[soru.id], tarih)) return false
    pay.set(soru.kural, kullanilan + 1)
    return true
  }) : []
  const telafiIds = new Set(telafi.map((soru) => soru.id))
  return [...donusum([...gununSorulari, ...telafi]), ...donusum(tekrar.filter((soru) => !telafiIds.has(soru.id)))]
}
