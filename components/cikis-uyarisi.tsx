'use client'

import { useEffect } from 'react'
import { CIKIS_PENCERESI_MS } from '@/lib/cikis-uyarisi'

/** Geri tuşuyla çıkmadan önceki kısa uyarı; alt menünün üstünde, dokunuşları yutmaz. */
export function CikisUyarisi({ gorunur, onBitti }: { gorunur: boolean; onBitti: () => void }) {
  useEffect(() => {
    if (!gorunur) return
    const zamanlayici = setTimeout(onBitti, CIKIS_PENCERESI_MS)
    return () => clearTimeout(zamanlayici)
  }, [gorunur, onBitti])

  if (!gorunur) return null
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--guvenli-alt))] z-[70] flex justify-center px-4"
    >
      <p className="acilir-giris max-w-md rounded-2xl bg-ters px-4 py-3 text-center text-[13.5px] font-bold text-ters-yazi shadow-kart">
        Çıkmak için tekrar bas
      </p>
    </div>
  )
}
