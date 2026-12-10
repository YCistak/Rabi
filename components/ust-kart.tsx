'use client'

import type { ReactNode } from 'react'
import { HarfDairesi } from '@/components/ekranlar/arkadaslar'
import { Buton } from '@/components/ui'

type Dugme = { ad: string; onClick: () => void }

/**
 * Üstten inen kartların kabı. Kap hep duruyor, içi sonradan doluyor: ekran
 * okuyucu ancak var olan bir canlı bölgenin değişimini okur. Odak yerinden
 * oynamıyor. `z-[60]`: Pomodoro sahnesinin (z-50) de üstünde.
 */
export function UstKartAlani({ children }: { children: ReactNode }) {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] px-3 pt-[calc(0.5rem+var(--guvenli-ust))]"
      role="status"
      aria-live="polite"
    >
      {children}
    </div>
  )
}

/** Bir arkadaştan gelen ve yanıt bekleyen şey: oda daveti, arkadaşlık isteği. */
export function UstKart({ ad, uid, metin, ret, kabul, mesgul, hata }: {
  ad: string
  /** Gönderen: arkadaşsa resmi bilinir, değilse harf. */
  uid?: string
  /** Adın devamı: "seni odasına çağırıyor". */
  metin: string
  ret: Dugme
  kabul: Dugme
  mesgul?: boolean
  hata?: string | null
}) {
  return (
    <div className="ust-pencere-girisi golge-kart pointer-events-auto mx-auto w-full max-w-md rounded-[26px] border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <HarfDairesi ad={ad} uid={uid} />
        <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold break-words">
          <strong className="font-extrabold">@{ad}</strong> {metin}
        </p>
      </div>
      {hata && <p className="mt-2.5 text-[13.5px] font-bold text-danger">{hata}</p>}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        <Buton bicim="ikincil" className="h-12 rounded-2xl" disabled={mesgul} onClick={ret.onClick}>
          {ret.ad}
        </Buton>
        <Buton className="h-12 rounded-2xl" disabled={mesgul} onClick={kabul.onClick}>
          {kabul.ad}
        </Buton>
      </div>
    </div>
  )
}
