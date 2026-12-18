/**
 * Bir sözü en çok `ms` bekler; süre dolarsa `hata()` ile reddeder. Alttaki iş
 * kendiliğinden durmaz: durdurulabiliyorsa `hata` içinde durdur (ör. `abort`).
 */
export function zamanAsimli<T>(is: Promise<T>, ms: number, hata: () => unknown): Promise<T> {
  return new Promise<T>((coz, reddet) => {
    const zamanlayici = setTimeout(() => reddet(hata()), ms)
    is.then(
      (d) => {
        clearTimeout(zamanlayici)
        coz(d)
      },
      (h) => {
        clearTimeout(zamanlayici)
        reddet(h)
      },
    )
  })
}
