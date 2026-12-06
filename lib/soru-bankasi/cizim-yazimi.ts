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
