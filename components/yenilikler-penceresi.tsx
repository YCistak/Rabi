'use client'

import { useEffect, useRef, useState, type ComponentType } from 'react'
import {
  BookOpen,
  Carrot,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Glasses,
  GraduationCap,
  ListChecks,
  Map,
  Notebook,
  Pencil,
  Ribbon,
  Ruler,
  Shirt,
  X,
} from 'lucide-react'
import { Rabi } from '@/components/maskot/rabi'
import { useAsagiKaydirKapat } from '@/lib/asagi-kaydir'
import { useGeriKatmani } from '@/lib/geri'
import { cn } from '@/lib/utils'
import { YENILIKLER, YENILIKLER_ETIKETI, type YenilikIkonu, type ZeminSimgesi } from '@/lib/yenilikler'

const IKONLAR: Record<YenilikIkonu, ComponentType<{ size?: number; strokeWidth?: number }>> = {
  havuc: Carrot,
  kalem: Pencil,
  defter: Notebook,
  kitap: BookOpen,
  cetvel: Ruler,
  tisort: Shirt,
  gozluk: Glasses,
  kep: GraduationCap,
  tac: Crown,
  kurdele: Ribbon,
  harita: Map,
  pusula: Compass,
  liste: ListChecks,
}

const ODAKLANABILIR = 'button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Sürüm notları: alttan çıkan sayfada yana kaydırılan kartlar, her kartta bir
 * yenilik. Kartın zeminine Ders Haritası'ndaki gibi soluk simgeler serpili;
 * sürüm etiketi bilerek sade (rozet/emoji yok, kullanıcı istedi 2026-12-10).
 */
export function YeniliklerPenceresi({ onKapat }: { onKapat: () => void }) {
  useGeriKatmani(true, onKapat)
  const kaydir = useAsagiKaydirKapat(onKapat)
  const pencereRef = useRef<HTMLDivElement>(null)
  const rayRef = useRef<HTMLDivElement>(null)
  const ileriRef = useRef<HTMLButtonElement>(null)
  const [aktif, setAktif] = useState(0)
  // Kayma sürerken `aktif` hâlâ eski kartta; art arda basılan İleri/Geri
  // gidilmekte olan karttan saymalı, yoksa ikinci dokunuş boşa gidiyordu.
  const hedefRef = useRef(0)
  /** Düğmeyle başlatılan kayma hedefine varmadı; o sürede kaydırma olayı hedefi değiştirmez. */
  const yoldaRef = useRef(false)
  const son = YENILIKLER.length - 1

  useEffect(() => {
    const oncekiOdak = document.activeElement
    const oncekiTasma = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ileriRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = oncekiTasma
      if (oncekiOdak instanceof HTMLElement && oncekiOdak.isConnected) {
        oncekiOdak.focus({ preventScroll: true })
      }
    }
  }, [])

  const kartaGit = (sira: number) => {
    const ray = rayRef.current
    if (!ray) return
    const hedef = Math.max(0, Math.min(son, sira))
    hedefRef.current = hedef
    yoldaRef.current = Math.abs(ray.scrollLeft - hedef * ray.clientWidth) >= 2
    const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ray.scrollTo({ left: hedef * ray.clientWidth, behavior: azHareket ? 'instant' : 'smooth' })
  }

  return (
    <div
      ref={pencereRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Sürüm ${YENILIKLER_ETIKETI} yenilikleri`}
      className="katman-zemin tablet-orta-zemin fixed inset-0 z-[60] flex items-end justify-center bg-[var(--perde)]"
      onClick={onKapat}
      onKeyDown={(olay) => {
        if (olay.key === 'Escape') {
          olay.preventDefault()
          onKapat()
          return
        }
        if (olay.key === 'ArrowRight') kartaGit(hedefRef.current + 1)
        if (olay.key === 'ArrowLeft') kartaGit(hedefRef.current - 1)
        if (olay.key !== 'Tab') return
        // Odak pencerenin içinde döner; arkadaki ana sayfaya kaçmaz.
        const ogeler = [...(pencereRef.current?.querySelectorAll<HTMLElement>(ODAKLANABILIR) ?? [])]
          .filter((o) => !o.closest('[inert]'))
        const ilk = ogeler[0]
        const sonOge = ogeler[ogeler.length - 1]
        if (olay.shiftKey && document.activeElement === ilk) {
          olay.preventDefault()
          sonOge?.focus()
        } else if (!olay.shiftKey && document.activeElement === sonOge) {
          olay.preventDefault()
          ilk?.focus()
        }
      }}
    >
      <div
        ref={kaydir}
        className="alt-pencere-girisi tablet-orta-pencere flex h-[calc(404px+var(--guvenli-alt))] w-full max-w-md flex-col rounded-t-[24px] border-t border-border bg-card pt-2 pb-[calc(1rem+var(--guvenli-alt))] text-card-foreground shadow-[0_-14px_36px_rgba(27,26,25,0.14)]"
        onClick={(olay) => olay.stopPropagation()}
      >
        <div aria-hidden className="tablet-orta-tutamac mx-auto mb-2 h-1 w-[38px] shrink-0 rounded-full bg-border" />
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 pb-2.5">
          {/* Sade etiket: başta küçük nokta, vurgu yok. */}
          <p className="inline-flex items-center gap-[7px] text-[13px] font-bold text-muted-foreground">
            <span aria-hidden className="size-[5px] rounded-full bg-muted-foreground" />
            Sürüm {YENILIKLER_ETIKETI}
          </p>
          <button
            type="button"
            aria-label="Kapat"
            onClick={onKapat}
            className="-my-2 -mr-2 grid size-11 place-items-center rounded-full text-muted-foreground active:text-foreground"
          >
            <span className="grid size-7 place-items-center rounded-full bg-muted">
              <X size={15} strokeWidth={2.3} aria-hidden />
            </span>
          </button>
        </div>

        {/* Yatay kaydırma alt sayfayı aşağı çekme sanılmasın: ray çekmeye kapalı. */}
        <div
          ref={rayRef}
          data-surukleme-yok
          // Parmak değince düğmenin başlattığı kayma bırakılır, kart parmağı izler.
          onPointerDown={() => { yoldaRef.current = false }}
          className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(olay) => {
            const ray = olay.currentTarget
            if (!ray.clientWidth) return
            const sira = Math.max(0, Math.min(son, Math.round(ray.scrollLeft / ray.clientWidth)))
            if (sira !== aktif) setAktif(sira)
            const oturdu = Math.abs(ray.scrollLeft - sira * ray.clientWidth) < 2
            if (yoldaRef.current) {
              if (oturdu && sira === hedefRef.current) yoldaRef.current = false
            } else if (oturdu) {
              // Parmakla kaydırılıp bir karta oturunca hedef o kart olur.
              hedefRef.current = sira
            }
          }}
        >
          {YENILIKLER.map((yenilik, sira) => (
            <section
              key={yenilik.baslik}
              inert={sira !== aktif}
              aria-label={`${sira + 1}. yenilik: ${yenilik.baslik}`}
              className="relative grid w-full shrink-0 snap-start snap-always content-center gap-1.5 overflow-hidden px-4 pt-1.5 max-[360px]:px-3"
            >
              <KartZemini simgeler={yenilik.zemin} />
              <div className="relative grid place-items-center">
                <Rabi poz={yenilik.poz} boyut={131} etiket={yenilik.pozEtiketi} />
              </div>
              <div className="relative min-h-[63px] text-center">
                <h2 className="mb-[5px] font-display text-lg leading-tight font-black tracking-[-0.02em]">
                  {yenilik.baslik}
                </h2>
                <p className="line-clamp-2 text-[13px] leading-[1.4] font-semibold text-balance text-muted-foreground max-[360px]:text-xs">
                  {yenilik.aciklama}
                </p>
              </div>
            </section>
          ))}
        </div>

        <div role="group" aria-label="Yenilik kartları" className="flex shrink-0 items-center justify-center gap-[7px] pt-0.5 pb-1.5">
          {YENILIKLER.map((yenilik, sira) => (
            <button
              key={yenilik.baslik}
              type="button"
              aria-label={`${sira + 1}. kart: ${yenilik.baslik}`}
              aria-current={sira === aktif ? 'true' : undefined}
              onClick={() => kartaGit(sira)}
              className={cn(
                'h-[7px] rounded-full transition-[width,background-color] duration-200 motion-reduce:transition-none',
                sira === aktif ? 'w-[22px] bg-primary-parlak' : 'w-[7px] bg-[var(--nokta-pasif)]',
              )}
            />
          ))}
        </div>

        <nav aria-label="Kart gezinmesi" className="flex shrink-0 gap-2.5 px-5 pt-1">
          {aktif > 0 && (
            <button
              type="button"
              onClick={() => kartaGit(hedefRef.current - 1)}
              className="flex min-h-11 items-center justify-center gap-2 rounded-[14px] border border-border bg-card px-4 text-sm font-extrabold active:scale-[0.98]"
            >
              <ChevronLeft size={16} aria-hidden />
              Geri
            </button>
          )}
          <button
            ref={ileriRef}
            type="button"
            onClick={() => (hedefRef.current === son ? onKapat() : kartaGit(hedefRef.current + 1))}
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[14px] bg-primary-derin px-4 text-sm font-extrabold text-primary-foreground active:scale-[0.98]"
          >
            {aktif === son ? 'Tamam' : 'İleri'}
            {aktif !== son && <ChevronRight size={16} aria-hidden />}
          </button>
        </nav>
      </div>
    </div>
  )
}

/**
 * Kartın zeminine serpilen simgeler — Ders Haritası'ndaki dil: yazı simgeler
 * serif italik, ikonlar çizgi; hepsi tek renk (`--yenilik-simge`) ve soluk.
 */
function KartZemini({ simgeler }: { simgeler: ZeminSimgesi[] }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 font-serif font-bold italic"
      style={{ color: 'var(--yenilik-simge)' }}
    >
      {simgeler.map(({ simge, yan, kenar, ust, boy, donus }, sira) => {
        const Ikon = simge.tur === 'ikon' ? IKONLAR[simge.ad] : null
        return (
          <span
            key={sira}
            className="absolute leading-none whitespace-nowrap"
            style={{
              top: ust,
              [yan === 'sol' ? 'left' : 'right']: kenar,
              transform: donus ? `rotate(${donus}deg)` : undefined,
              fontSize: Ikon ? undefined : boy,
            }}
          >
            {Ikon ? <Ikon size={boy} strokeWidth={2.3} /> : simge.tur === 'yazi' && simge.metin}
          </span>
        )
      })}
    </div>
  )
}
