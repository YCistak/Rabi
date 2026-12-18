'use client'

import { type RefObject, useEffect, useRef, useState } from 'react'

export type GorunurAlan = {
  /** Görünür alanın (visualViewport) yerleşim görünümündeki üst kenarı, px. */
  ust: number
  /** Görünür alanın yüksekliği, px; ölçülemiyorsa `null` (sunucu / eski motor). */
  yukseklik: number | null
  /** Yazılım klavyesi açık: görünür alan klavyesiz yüksekliğinden belirgin kısa. */
  klavyeAcik: boolean
}

/** Bundan küçük kısalma klavye değil (adres çubuğu, ev çubuğu oynaması). */
const KLAVYE_ESIGI_PX = 100

/**
 * Klavye açılınca görünür kalan alanı izler.
 *
 * iOS'ta klavye pencereyi küçültmüyor, yalnız `visualViewport`u kısaltıp sayfayı
 * yukarı itiyor: sabit (`fixed`) bir alt pencere yerinde kaldığı için üstü
 * ekranın dışına taşıyor, odaklanan yazı kutusunun üstünde de boşluk kalıyordu
 * ("Rabi'ye anlat"ta üstteki mesajlar kayboluyor, altta boşluk görünüyordu).
 * Katman bu ölçüyle görünür alana oturtulunca başlık ve son mesajlar klavyenin
 * üstünde kalır. Klavyesiz yükseklik `innerHeight` ile değil, görülen en büyük
 * değerle karşılaştırılır: iOS klavye açıkken `innerHeight`i de küçültüyor
 * (bkz. `components/tanitim/spot-isigi.tsx`).
 *
 * `katmanRef` verilirse katmanın `top`/`height`i ölçüldüğü karede doğrudan
 * yazılır. Yalnız state'e yazınca katman React'in sonraki çiziminde, en az bir
 * kare geç yerine oturuyordu: yazarken klavye görünür alanı kaydırınca
 * (imleci göstermek için, öneri çubuğu açılıp kapanınca) yazı kutusu ve imleç
 * bir an kayıp geri geliyordu. State yine güncellenir (`klavyeAcik` ve ilk
 * çizim için); React aynı değerleri yazar.
 */
export function useGorunurAlan(katmanRef?: RefObject<HTMLElement | null>): GorunurAlan {
  const [alan, setAlan] = useState<GorunurAlan>({ ust: 0, yukseklik: null, klavyeAcik: false })
  const tamRef = useRef({ genislik: 0, yukseklik: 0 })

  useEffect(() => {
    const gorunum = window.visualViewport
    if (!gorunum) return
    let kare = 0
    const olc = () => {
      kare = 0
      const tam = tamRef.current
      // Telefon döndü: klavyesiz yükseklik yeniden öğrenilir.
      if (Math.abs(tam.genislik - window.innerWidth) > 1) {
        tam.genislik = window.innerWidth
        tam.yukseklik = 0
      }
      tam.yukseklik = Math.max(tam.yukseklik, window.innerHeight, gorunum.height)
      const klavyeAcik = tam.yukseklik - gorunum.height > KLAVYE_ESIGI_PX
      const yeni: GorunurAlan = {
        ust: Math.max(0, gorunum.offsetTop),
        yukseklik: gorunum.height,
        klavyeAcik,
      }
      const katman = katmanRef?.current
      if (katman) {
        katman.style.top = `${yeni.ust}px`
        katman.style.height = `${yeni.yukseklik}px`
        katman.style.bottom = ''
      }
      setAlan((o) =>
        Math.abs(o.ust - yeni.ust) < 0.5 &&
        o.yukseklik !== null &&
        Math.abs(o.yukseklik - (yeni.yukseklik ?? 0)) < 0.5 &&
        o.klavyeAcik === yeni.klavyeAcik
          ? o
          : yeni,
      )
    }
    const zamanla = () => {
      if (!kare) kare = window.requestAnimationFrame(olc)
    }
    olc()
    gorunum.addEventListener('resize', zamanla)
    gorunum.addEventListener('scroll', zamanla)
    return () => {
      if (kare) window.cancelAnimationFrame(kare)
      gorunum.removeEventListener('resize', zamanla)
      gorunum.removeEventListener('scroll', zamanla)
    }
  }, [katmanRef])

  return alan
}
