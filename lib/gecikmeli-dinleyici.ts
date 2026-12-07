/** Ekran kapanırken kurulumu bekleyen yerli dinleyiciyi de kaldırır. */
export function gecikmeliDinleyiciyiKur<T>(
  kaydet: (dinleyici: (olay: T) => void) => Promise<() => void>,
  dinleyici: (olay: T) => void,
): () => void {
  let etkin = true
  let kaldir: (() => void) | undefined

  void kaydet((olay) => {
    if (etkin) dinleyici(olay)
  }).then((birak) => {
    if (etkin) kaldir = birak
    else birak()
  }).catch(() => {})

  return () => {
    etkin = false
    const birak = kaldir
    kaldir = undefined
    birak?.()
  }
}
