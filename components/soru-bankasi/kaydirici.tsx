'use client'

import { useRef, useState } from 'react'
import { kaydiriciDegeri, kaydiriciOrani, kaydiriciTusu } from '@/lib/soru-bankasi/kaydirici'
import { cn } from '@/lib/utils'

function titret(sure: number) {
  try {
    const etkin = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
    if (navigator.vibrate && (!etkin || etkin.hasBeenActive)) navigator.vibrate(sure)
  } catch {
    // titreşim yoksa sessiz
  }
}

/**
 * "Kaç soru?" kaydırıcısı: büyük canlı sayı, 44 px tutamak, klavyeyle de
 * çalışır. Elle yazıldı: Android WebView'de `input type=range` dokunuşla
 * bozuk. `data-surukleme-yok`: alt sayfanın aşağı çekerek kapanması bu
 * sürüklemeyi yakalamasın.
 */
export function Kaydirici({ deger, enCok, onDeger }: { deger: number; enCok: number; onDeger: (deger: number) => void }) {
  const rayRef = useRef<HTMLSpanElement>(null)
  const [surukleniyor, setSurukleniyor] = useState(false)
  const oran = kaydiriciOrani(deger, enCok)

  const degistir = (yeni: number) => {
    if (yeni === deger) return
    onDeger(yeni)
    titret(6)
  }
  const konumdan = (x: number) => {
    const ray = rayRef.current?.getBoundingClientRect()
    if (!ray || ray.width === 0) return deger
    return kaydiriciDegeri((x - ray.left) / ray.width, enCok)
  }

  return (
    <div className="mt-3" data-surukleme-yok>
      <div className="rakam text-center text-[15px] font-extrabold text-muted-foreground" aria-hidden>
        <b className="mr-1 font-display text-[40px] leading-none font-black text-foreground">{deger}</b> soru
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Soru sayısı"
        aria-valuemin={1}
        aria-valuemax={enCok}
        aria-valuenow={deger}
        aria-valuetext={`${deger} soru`}
        className="relative mt-1 flex h-14 cursor-pointer touch-none items-center px-[22px] outline-none select-none focus-visible:rounded-2xl focus-visible:ring-2 focus-visible:ring-ring"
        onPointerDown={(olay) => {
          olay.preventDefault()
          olay.currentTarget.focus({ preventScroll: true })
          try {
            olay.currentTarget.setPointerCapture(olay.pointerId)
          } catch {
            // kalkmış işaretçi yakalanamaz
          }
          setSurukleniyor(true)
          degistir(konumdan(olay.clientX))
        }}
        onPointerMove={(olay) => {
          if (surukleniyor) degistir(konumdan(olay.clientX))
        }}
        onPointerUp={() => setSurukleniyor(false)}
        onPointerCancel={() => setSurukleniyor(false)}
        onKeyDown={(olay) => {
          const yeni = kaydiriciTusu(deger, olay.key, enCok)
          if (yeni === null) return
          olay.preventDefault()
          degistir(yeni)
        }}
      >
        <span ref={rayRef} className="relative block h-2 w-full rounded-full bg-muted">
          <i className="absolute inset-y-0 left-0 rounded-full bg-primary-parlak" style={{ width: `${oran * 100}%` }} />
          <span
            className={cn(
              'absolute top-1/2 size-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-primary-parlak bg-card shadow-[0_4px_12px_rgba(0,0,0,0.18)] transition-transform',
              surukleniyor && 'scale-110',
            )}
            style={{ left: `${oran * 100}%` }}
          />
        </span>
      </div>
      <div className="rakam flex justify-between px-1 text-[12.5px] font-extrabold text-muted-foreground">
        <span>1</span>
        <span>{enCok}</span>
      </div>
    </div>
  )
}
