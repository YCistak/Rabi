'use client'

import { useId, useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Buton } from '@/components/ui'
import { useGeriKatmani } from '@/lib/geri'

/** Üyeliksiz kurulum için bilgi penceresi; iki seçenek de ilk açılışta görünür. */
export function KurulumMisafirOnayi({ onKapat, onHesap, onMisafir }: {
  onKapat: () => void
  onHesap: () => void
  onMisafir: () => void
}) {
  const baslikKimligi = useId()
  const aciklamaKimligi = useId()
  const pencere = useRef<HTMLDivElement>(null)
  const baslik = useRef<HTMLHeadingElement>(null)
  useGeriKatmani(true, onKapat)
  useLayoutEffect(() => {
    const oncekiTasmasi = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    baslik.current?.focus()
    return () => { document.body.style.overflow = oncekiTasmasi }
  }, [])

  const klavye = (olay: KeyboardEvent<HTMLDivElement>) => {
    if (olay.key === 'Escape') {
      olay.preventDefault()
      onKapat()
    }
    if (olay.key !== 'Tab') return
    const dugmeler = pencere.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
    if (!dugmeler?.length) return
    const ilk = dugmeler[0]
    const son = dugmeler[dugmeler.length - 1]
    if (olay.shiftKey && document.activeElement === ilk) {
      olay.preventDefault()
      son.focus()
    } else if (!olay.shiftKey && document.activeElement === son) {
      olay.preventDefault()
      ilk.focus()
    }
  }

  return createPortal(
    <div className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 pt-[calc(1rem+var(--guvenli-ust))] pb-[calc(1rem+var(--guvenli-alt))]">
      <div ref={pencere} role="dialog" aria-modal="true" aria-labelledby={baslikKimligi} aria-describedby={aciklamaKimligi}
        onKeyDown={klavye}
        className="alt-pencere-girisi relative max-h-full w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5">
        <Buton aria-label="Uyarıyı kapat" type="button" bicim="hayalet" className="absolute right-2 top-2 h-11 w-11 px-0" onClick={onKapat}><X size={18} aria-hidden /></Buton>
        <h2 ref={baslik} id={baslikKimligi} tabIndex={-1} className="pr-9 font-display text-lg font-extrabold leading-tight focus:outline-none">Üye olmadan devam edilsin mi?</h2>
        <p id={aciklamaKimligi} className="mt-2 text-sm leading-normal text-muted-foreground">Çalışma kayıtların bu cihazda kalır. İstersen daha sonra Ayarlar’dan hesap oluşturabilirsin.</p>
        <div className="mt-5 grid gap-2">
          <Buton type="button" onClick={onHesap} className="h-11 w-full">Hesap oluştur</Buton>
          <Buton type="button" onClick={onMisafir} bicim="ikincil" className="h-11 w-full">Üye olmadan devam et</Buton>
        </div>
      </div>
    </div>,
    document.body,
  )
}
