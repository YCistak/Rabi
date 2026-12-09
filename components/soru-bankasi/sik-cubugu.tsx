'use client'

import { Check, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { BankaSorusu } from '@/lib/soru-bankasi/tip'
import { cn } from '@/lib/utils'
import { HARFLER } from './soru-kagidi'

const UZUN_BASIS_MS = 450
/** Parmak bu kadar kayarsa uzun basış sayılmaz. */
const KAYMA_ESIGI = 10

/**
 * Ekranın altındaki şık çubuğu: A B C D E. Cevap buradan işaretlenir; sayfa
 * ne kadar aşağı kaydırılırsa kaydırılsın görünür kalır. Uzun basış ya da
 * sağ tık şıkkı eler (elenmiş şıkka dokunmak geri getirir, seçmez). Cevaptan
 * sonra doğru yeşil, yanlış seçim kırmızı, ötekiler soluk; çubuk kilitlenir.
 */
export function SikCubugu({
  soru,
  secim,
  elenenler = [],
  animasyon,
  onSec,
  onEle,
}: {
  soru: BankaSorusu
  secim: number | undefined
  elenenler?: readonly number[]
  animasyon?: { sik: number; tur: 'pop' | 'salla' } | null
  onSec: (sik: number) => void
  onEle: (sik: number) => void
}) {
  const cevapli = secim !== undefined
  const basis = useRef<{ id: number; x: number; y: number; zamanlayici: number } | null>(null)
  /** Uzun basışın ardından gelen sağ tık menüsü yutulur. */
  const sonUzunBas = useRef(-Infinity)
  /** Uzun basışla biten dokunuşun tıklaması cevap vermesin (ilk cevap kalıcı). */
  const tiklamayiYut = useRef(false)

  const iptal = () => {
    if (basis.current) window.clearTimeout(basis.current.zamanlayici)
    basis.current = null
  }
  useEffect(() => iptal, [])

  const asagi = (olay: React.PointerEvent, sik: number) => {
    if (cevapli || (olay.pointerType === 'mouse' && olay.button !== 0)) return
    iptal()
    tiklamayiYut.current = false
    basis.current = {
      id: olay.pointerId,
      x: olay.clientX,
      y: olay.clientY,
      zamanlayici: window.setTimeout(() => {
        basis.current = null
        sonUzunBas.current = performance.now()
        tiklamayiYut.current = true
        onEle(sik)
      }, UZUN_BASIS_MS),
    }
  }
  const hareket = (olay: React.PointerEvent) => {
    const b = basis.current
    if (b && b.id === olay.pointerId && Math.hypot(olay.clientX - b.x, olay.clientY - b.y) > KAYMA_ESIGI) iptal()
  }

  return (
    <div role="group" aria-label="Cevabını işaretle" className="grid grid-cols-5 gap-1.5">
      {soru.siklar.map((metin, sik) => {
        const elenmis = !cevapli && elenenler.includes(sik)
        const durum = cevapli ? (sik === soru.dogru ? 'dogru' : sik === secim ? 'yanlis' : 'soluk') : elenmis ? 'elenmis' : 'bos'
        const anim = animasyon?.sik === sik ? (animasyon.tur === 'pop' ? 'sik-pop' : 'sik-salla') : ''
        return (
          <button
            key={sik}
            type="button"
            disabled={cevapli}
            aria-pressed={sik === secim}
            aria-label={`${HARFLER[sik]} şıkkı: ${metin}${elenmis ? ', elendi' : ''}${durum === 'dogru' ? ', doğru cevap' : ''}${durum === 'yanlis' ? ', senin cevabın, yanlış' : ''}`}
            onPointerDown={(olay) => asagi(olay, sik)}
            onPointerMove={hareket}
            onPointerUp={iptal}
            onPointerCancel={iptal}
            onPointerLeave={iptal}
            onContextMenu={(olay) => {
              olay.preventDefault()
              iptal()
              if (cevapli || performance.now() - sonUzunBas.current < 1000) return
              sonUzunBas.current = performance.now()
              tiklamayiYut.current = true
              onEle(sik)
            }}
            onClick={() => {
              if (tiklamayiYut.current) {
                tiklamayiYut.current = false
                return
              }
              if (elenmis) onEle(sik)
              else onSec(sik)
            }}
            className={cn(
              'relative grid h-12 place-items-center rounded-[14px] text-[19px] font-black transition-[background,box-shadow,opacity,transform] active:scale-[0.94] disabled:active:scale-100',
              durum === 'bos' && 'bg-card text-foreground shadow-[inset_0_0_0_1.5px_var(--border),0_2px_6px_-4px_rgba(60,35,20,0.3)]',
              durum === 'elenmis' && 'bg-muted text-muted-foreground',
              durum === 'dogru' && 'bg-success-dolu text-white',
              durum === 'yanlis' && 'bg-danger-dolu text-white',
              durum === 'soluk' && 'bg-muted text-muted-foreground opacity-50',
              anim,
            )}
          >
            <span className={cn(elenmis && 'opacity-45')}>{HARFLER[sik]}</span>
            {elenmis && (
              <i aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 h-0.5 w-7 -translate-x-1/2 -translate-y-1/2 -rotate-[24deg] rounded-sm bg-muted-foreground" />
            )}
            {(durum === 'dogru' || durum === 'yanlis') && (
              <span aria-hidden className="absolute top-1 right-1.5">
                {durum === 'dogru' ? <Check size={13} strokeWidth={3.4} /> : <X size={13} strokeWidth={3.4} />}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
