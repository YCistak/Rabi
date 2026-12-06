/** Son çizimi gecikmeli yazar; çıkarken beklemeden yazılabilir. */
export function cizimYazimiKur(yazilabilir: () => boolean, gecikme = 500) {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined
  let bekleyen: (() => void) | undefined

  function iptal() {
    if (zamanlayici !== undefined) clearTimeout(zamanlayici)
    zamanlayici = undefined
    bekleyen = undefined
  }

  function yaz() {
    const islem = bekleyen
    iptal()
    if (islem && yazilabilir()) islem()
  }

  return {
    planla(islem: () => void) {
      iptal()
      bekleyen = islem
      zamanlayici = setTimeout(yaz, gecikme)
    },
    yaz,
    iptal,
  }
}

/** Okunamayan veya kapanmış oturumun eski çizimlerini kaydetmeye açma. */
export function cizimOturumunuHazirla<T>(
  oku: () => Promise<T>,
  hazir: (cizimler: T) => void,
  hata: () => void,
): () => void {
  let iptal = false
  void oku().then(
    (cizimler) => { if (!iptal) hazir(cizimler) },
    () => { if (!iptal) hata() },
  )
  return () => { iptal = true }
}
