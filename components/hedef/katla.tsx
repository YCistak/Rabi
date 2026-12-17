'use client'

import { useEffect, useRef, useState } from 'react'

/** `globals.css` → `.hedef-katla` ile aynı süre. */
const SURE = 320

/** Yüksekliği yumuşakça açılıp kapanan kutu; kapalıyken içine dokunulamaz. */
export function Katla({
  acik,
  etiket: Etiket = 'div',
  children,
}: {
  acik: boolean
  etiket?: 'div' | 'li'
  children: React.ReactNode
}) {
  return (
    <Etiket className="hedef-katla" data-acik={acik} inert={!acik}>
      <div>{children}</div>
    </Etiket>
  )
}

/**
 * Kapalıyken içeriği hiç çizmeyen `Katla`. Listede yüze yakın satır var; hepsinin
 * giriş kutularını gizli tutmak hem yavaş hem de yarım düzeltmeyi saklardı.
 */
export function KatlaVeKaldir({ acik, children }: { acik: boolean; children: React.ReactNode }) {
  const [cizili, setCizili] = useState(acik)
  const [acildi, setAcildi] = useState(acik)

  useEffect(() => {
    if (!acik) {
      setAcildi(false)
      const zamanlayici = window.setTimeout(() => setCizili(false), SURE)
      return () => window.clearTimeout(zamanlayici)
    }
    setCizili(true)
    // İki kare: kutu önce kapalı boyansın, yoksa geçiş başlamadan açık çiziliyor.
    let kare = requestAnimationFrame(() => {
      kare = requestAnimationFrame(() => setAcildi(true))
    })
    return () => cancelAnimationFrame(kare)
  }, [acik])

  if (!cizili) return null
  return <Katla acik={acildi}>{children}</Katla>
}

/**
 * Satır açılınca sayfayı en üste, kapanınca eski yerine götürür. Katlanmayla aynı
 * sürede, kare kare: diğer satırlar kapanınca sayfa kısalıyor ve `scrollTo`nun
 * kendi yumuşak kaydırması yarıda kesiliyordu.
 */
export function useSayfaKaydir() {
  const eskiYer = useRef(0)
  const kare = useRef(0)
  useEffect(() => () => cancelAnimationFrame(kare.current), [])

  const kaydir = (hedef: number) => {
    cancelAnimationFrame(kare.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Yükseklik bir sonraki çizimde değişiyor; önce kaydırmak sınıra takılır.
      kare.current = requestAnimationFrame(() => window.scrollTo(0, hedef))
      return
    }
    const bas = window.scrollY
    const baslangic = performance.now()
    const adim = (simdi: number) => {
      const t = Math.min(1, Math.max(0, (simdi - baslangic) / SURE))
      window.scrollTo(0, bas + (hedef - bas) * (1 - (1 - t) ** 3))
      if (t < 1) kare.current = requestAnimationFrame(adim)
    }
    kare.current = requestAnimationFrame(adim)
  }

  return {
    enUste: () => {
      eskiYer.current = window.scrollY
      kaydir(0)
    },
    geriDon: () => kaydir(eskiYer.current),
    /** Liste değişti; süren kaydırmayı da bırak. */
    unut: () => {
      cancelAnimationFrame(kare.current)
      eskiYer.current = 0
    },
  }
}
