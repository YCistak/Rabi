'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  otoPanelYuksekligi,
  PANEL_BASLIGI,
  panelYuksekligi,
  suruklenenYukseklik,
  surukleyinceKapanirMi,
} from '@/lib/soru-bankasi/bolme'
import { cn } from '@/lib/utils'

const GECIS = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

/**
 * Bölünmüş ekran: üstte soru, altta Karalama / Çözüm paneli.
 *
 * Panelin başlığı hep görünür (kapalıyken yalnız o). Başlığa dokunmak paneli
 * açıp kapatır, sürüklemek boyunu değiştirir; çok kısa bırakılırsa kapanır.
 * İlk boy sorunun boyuna göre (`otoPanelYuksekligi`); elle ayarlanan boy
 * ekranda kaldıkça korunur.
 */
export function BolunmusEkran({
  tur,
  acik,
  onAcik,
  anahtar,
  soruYuksekligi,
  soru,
  baslik,
  govde,
  ek,
}: {
  tur: 'coz' | 'incele'
  acik: boolean
  onAcik: (acik: boolean) => void
  /** Soru değişince panel (açıksa) kendi boyunu yeniden hesaplar. */
  anahtar: string | number
  /** Sorunun %100'deki yüksekliği. */
  soruYuksekligi: () => number
  soru: React.ReactNode
  baslik: React.ReactNode
  govde: React.ReactNode
  /** Panelin boyuna göre konumlanan katmanlar (araç ayarları). */
  ek?: (panelBoyu: number) => React.ReactNode
}) {
  const govdeRef = useRef<HTMLDivElement>(null)
  const [govdeBoyu, setGovdeBoyu] = useState(0)
  const [oran, setOran] = useState(0.5)
  const elleAyar = useRef(false)
  const [surukleme, setSurukleme] = useState<number | null>(null)
  const surukle = useRef<{ id: number; y0: number; h0: number; hareket: boolean } | null>(null)

  useLayoutEffect(() => {
    const govde = govdeRef.current
    if (!govde) return
    setGovdeBoyu(govde.clientHeight)
    const gozlemci = new ResizeObserver(() => setGovdeBoyu(govde.clientHeight))
    gozlemci.observe(govde)
    return () => gozlemci.disconnect()
  }, [])

  // Açılırken (ya da açıkken soru değişince) ilk boy sorudan hesaplanır.
  const soruYuksekligiRef = useRef(soruYuksekligi)
  soruYuksekligiRef.current = soruYuksekligi
  useEffect(() => {
    if (!acik || elleAyar.current) return
    const govde = govdeRef.current?.clientHeight ?? 0
    if (govde <= 0) return
    setOran(otoPanelYuksekligi(tur, govde, Math.max(1, soruYuksekligiRef.current())) / govde)
  }, [acik, anahtar, tur])

  const h = surukleme ?? (acik && govdeBoyu > 0 ? panelYuksekligi(oran, govdeBoyu) : PANEL_BASLIGI)
  const gecis = surukleme === null ? `bottom 240ms ${GECIS}, height 240ms ${GECIS}` : 'none'

  const asagi = (olay: React.PointerEvent<HTMLDivElement>) => {
    if ((olay.target as Element).closest('button')) return
    if (olay.pointerType === 'mouse' && olay.button !== 0) return
    surukle.current = { id: olay.pointerId, y0: olay.clientY, h0: h, hareket: false }
    try {
      olay.currentTarget.setPointerCapture(olay.pointerId)
    } catch {
      // işaretçi kalktıysa yakalanamaz
    }
  }
  const hareket = (olay: React.PointerEvent<HTMLDivElement>) => {
    const d = surukle.current
    if (!d || d.id !== olay.pointerId) return
    const dy = olay.clientY - d.y0
    if (!d.hareket && Math.abs(dy) > 4) d.hareket = true
    if (d.hareket) setSurukleme(suruklenenYukseklik(d.h0, dy, govdeBoyu))
  }
  const birak = (olay: React.PointerEvent<HTMLDivElement>) => {
    const d = surukle.current
    if (!d || d.id !== olay.pointerId) return
    surukle.current = null
    if (!d.hareket) {
      onAcik(!acik)
      return
    }
    const son = surukleme ?? d.h0
    setSurukleme(null)
    if (surukleyinceKapanirMi(son)) onAcik(false)
    else {
      elleAyar.current = true
      setOran(son / Math.max(1, govdeBoyu))
      onAcik(true)
    }
  }

  return (
    <div ref={govdeRef} className="relative min-h-0 flex-1 overflow-hidden">
      <div className="absolute inset-x-0 top-0" style={{ bottom: h, transition: gecis }}>
        {soru}
      </div>
      <div
        className="absolute inset-x-0 bottom-0 z-[8] flex flex-col rounded-t-[20px] bg-background shadow-[0_-1px_0_var(--border),0_-16px_30px_-24px_rgba(60,35,20,0.55)]"
        style={{ height: h, transition: gecis }}
      >
        <div
          className="relative flex h-[58px] shrink-0 cursor-row-resize touch-none items-center gap-1.5 pt-2.5 pr-2 pb-0.5 pl-2.5"
          onPointerDown={asagi}
          onPointerMove={hareket}
          onPointerUp={birak}
          onPointerCancel={birak}
        >
          <i aria-hidden className="absolute top-[5px] left-1/2 h-1 w-[38px] -translate-x-1/2 rounded-sm bg-muted-foreground/40" />
          {baslik}
        </div>
        <div className={cn('relative min-h-0 flex-1 overflow-hidden', h > PANEL_BASLIGI + 4 && 'shadow-[inset_0_1px_0_var(--border)]')}>
          {govde}
        </div>
      </div>
      {ek?.(h)}
    </div>
  )
}

/** Panel başlığının iki sekmesi. */
export function PanelSekmeleri<T extends string>({
  sekmeler,
  secili,
  onSec,
}: {
  sekmeler: { id: T; ad: string; nokta?: boolean; kapali?: boolean }[]
  /** Panel kapalıyken hiçbiri seçili görünmez. */
  secili: T | null
  onSec: (id: T) => void
}) {
  return (
    <div role="tablist" aria-label="Alt panel" className="flex shrink-0 gap-0.5 rounded-[13px] bg-muted p-[3px]">
      {sekmeler.map((s) => (
        <button
          key={s.id}
          type="button"
          role="tab"
          aria-selected={secili === s.id}
          disabled={s.kapali}
          onClick={() => onSec(s.id)}
          className={cn(
            'relative flex h-[38px] items-center gap-[5px] rounded-[10px] px-3 text-[13.5px] font-black whitespace-nowrap disabled:opacity-40',
            secili === s.id ? 'bg-secili text-foreground shadow-[0_1px_3px_rgba(0,0,0,0.08),0_0_0_1px_var(--secili-kenar)]' : 'text-muted-foreground',
          )}
        >
          {s.ad}
          {s.nokta && <i aria-hidden className="size-[7px] rounded-full bg-primary-parlak" />}
        </button>
      ))}
    </div>
  )
}
