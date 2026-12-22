/** Eski İngilizce kelime havuzu: yalnız İngilizce → Türkçe, CC BY-SA 4.0. */
export type KelimeSorusu = {
  kimlik: string
  anlam: string
  secenekler: readonly string[]
}

type Satir = [string, string, number, number, number]
let yuklenen: Promise<readonly KelimeSorusu[]> | undefined

export function ingilizceKelimeHavuzu(): Promise<readonly KelimeSorusu[]> {
  return yuklenen ??= Promise.all([
    import('./veri/kelimeler-0.json'),
    import('./veri/kelimeler-1.json'),
    import('./veri/kelimeler-2.json'),
    import('./veri/kelimeler-3.json'),
    import('./veri/kelimeler-4.json'),
    import('./veri/kelimeler-5.json'),
    import('./veri/kelimeler-6.json'),
    import('./veri/kelimeler-7.json'),
    import('./veri/kelimeler-8.json'),
    import('./veri/kelimeler-9.json'),
  ]).then((dosyalar) => {
    const satirlar = dosyalar.flatMap(({ default: satirlar }) => satirlar) as Satir[]
    return satirlar.map(([kimlik, anlam, ...digerleri]): KelimeSorusu => ({
      kimlik,
      anlam,
      secenekler: [anlam, ...digerleri.map((id) => satirlar[id][1])],
    }))
  }).catch((hata: unknown) => {
    yuklenen = undefined
    throw hata
  })
}

/** Yedekten gelen bir kaydın ekranda dört tekil şıkla güvenle açılması. */
export function kelimeSorusuMu(ham: unknown): ham is KelimeSorusu {
  if (!ham || typeof ham !== 'object') return false
  const s = ham as Partial<KelimeSorusu>
  return typeof s.kimlik === 'string' && /^[a-z]{2,23}$/.test(s.kimlik)
    && typeof s.anlam === 'string' && s.anlam.trim().length > 0
    && Array.isArray(s.secenekler) && s.secenekler.length === 4
    && s.secenekler.every((x) => typeof x === 'string' && x.trim().length > 0)
    && new Set(s.secenekler).size === 4 && s.secenekler.includes(s.anlam)
}
