'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, X } from 'lucide-react'
import { Takvim, type GunIsareti } from '@/components/takvim'
import { useGeriKatmani } from '@/lib/geri'
import { tarihYaz } from '@/lib/hesap'
import { bugun, cn, tariheCevir } from '@/lib/utils'

const ISARETSIZ = new Map<string, GunIsareti>()

/**
 * Tarih kutusu — telefonun kendi tarih seçicisi yerine uygulamanın takvimini
 * açılır pencerede açar. Kullanıcı istedi: `type="date"` Android'de sistemin,
 * iOS'ta tekerleğin seçicisini açıyordu, uygulamanın geri kalanına benzemiyordu.
 * Bir güne dokunmak seçer ve kapatır; zemine dokunmak ya da geri tuşu seçmeden
 * kapatır.
 */
export function TarihSecici({
  id,
  deger,
  onDegis,
  className,
}: {
  id?: string
  /** 'YYYY-AA-GG'. */
  deger: string
  onDegis: (tarih: string) => void
  className?: string
}) {
  const [acik, setAcik] = useState(false)
  const [ay, setAy] = useState(() => tariheCevir(deger))
  const dugmeRef = useRef<HTMLButtonElement>(null)
  const takvimRef = useRef<HTMLDivElement>(null)

  useGeriKatmani(acik, () => setAcik(false))

  useEffect(() => {
    if (!acik || !takvimRef.current) return
    const panel = takvimRef.current
    const dugme = dugmeRef.current
    const ilk = panel.querySelector<HTMLButtonElement>('button[aria-pressed="true"]:not(:disabled)')
      ?? panel.querySelector<HTMLButtonElement>('button:not(:disabled)')
      ?? panel
    ilk.focus({ preventScroll: true })
    return () => {
      if (dugme?.isConnected) dugme.focus({ preventScroll: true })
    }
  }, [acik])

  const klavye = (olay: KeyboardEvent<HTMLDivElement>) => {
    if (olay.key === 'Escape') {
      olay.preventDefault()
      olay.stopPropagation()
      setAcik(false)
      return
    }
    if (olay.key !== 'Tab') return
    const dugmeler = Array.from(olay.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
    const ilk = dugmeler[0]
    const son = dugmeler.at(-1)
    if (!ilk || !son) {
      olay.preventDefault()
      return
    }
    const odak = document.activeElement
    if (odak === olay.currentTarget || (olay.shiftKey ? odak === ilk : odak === son)) {
      olay.preventDefault()
      const hedef = olay.shiftKey ? son : ilk
      hedef.focus()
    }
  }

  const ac = () => {
    // Pencere her açılışta seçili tarihin ayından başlar; önceki gezinti kalmaz.
    setAy(tariheCevir(deger))
    setAcik(true)
  }

  // React olayları portaldan da ata kabarır: pencerede bir dokunuş, formu
  // çizen katmanın işleyicilerine ulaşmasın (`useKapatmaOnayi` ile aynı sebep).
  const durdur = (e: React.SyntheticEvent) => e.stopPropagation()

  return (
    <>
      <button
        id={id}
        ref={dugmeRef}
        type="button"
        onClick={ac}
        aria-haspopup="dialog"
        aria-expanded={acik}
        className={cn(
          'flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-input bg-background px-3 text-left text-[15px]',
          'focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring/40',
          'active:bg-muted',
          className,
        )}
      >
        <span className={cn('truncate rakam', !deger && 'text-muted-foreground/70')}>
          {deger ? tarihYaz(deger) : 'Tarih seç'}
        </span>
        <CalendarDays size={17} aria-hidden className="shrink-0 text-muted-foreground" />
      </button>

      {/* Pencere `body`ye taşınıyor: form kaydırılan, dönüşümlü bir kabın
          içinde; orada çizilse kabın içine hapsolurdu. */}
      {acik &&
        createPortal(
          <div
            className="relative z-[100]"
            onClick={durdur}
            onPointerDown={durdur}
            onPointerUp={durdur}
            onTouchStart={durdur}
            onTouchEnd={durdur}
          >
            <div className="katman-zemin fixed inset-0 grid place-items-center bg-black/35 px-6">
              <div
                aria-hidden="true"
                onClick={() => setAcik(false)}
                className="absolute inset-0 cursor-default"
              />
              <div
                ref={takvimRef}
                role="dialog"
                aria-modal="true"
                aria-label="Tarih seç"
                tabIndex={-1}
                onKeyDown={klavye}
                onMouseDown={(olay) => {
                  // Başlık ya da boşluğa tıklamak klavye odağını panelden çıkarmasın.
                  if (olay.target instanceof Element && !olay.target.closest('button:not(:disabled)')) {
                    olay.preventDefault()
                  }
                }}
                className="pencere-girisi golge-kart relative w-full max-w-[340px] rounded-[22px] bg-card p-3"
              >
                <div className="mb-1 flex justify-end">
                  <button
                    type="button"
                    aria-label="Takvimi kapat"
                    onClick={() => setAcik(false)}
                    className="grid size-10 place-items-center rounded-lg text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
                <Takvim
                  ay={ay}
                  onAyDegis={setAy}
                  secili={deger}
                  onSec={(tarih) => {
                    onDegis(tarih)
                    setAcik(false)
                  }}
                  isaretler={ISARETSIZ}
                  bugunIso={bugun()}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
