'use client'

import { useSyncExternalStore } from 'react'
import { WifiOff } from 'lucide-react'

/*
  Ağ durumu: `navigator.onLine` + 'online'/'offline' olayları. Yeni bağımlılık
  yok (`@capacitor/network` yüklü değil); Android WebView bu olayları veriyor.
  Sunucu tarafında (statik dışa aktarım) çevrimiçi varsayılıyor ki ilk çizimde
  şerit titremesin.
*/
function abone(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

/**
 * "Çevrimdışısın" şeridi — ekranın üstünde, küçük ve **engellemeyen**:
 * dokunuşları geçiriyor, altındaki sayfa kullanılabilir kalıyor. Bağlantı
 * geri gelince kendiliğinden kalkar; düğmesi yok.
 */
export function CevrimdisiSeridi() {
  const cevrimdisi = useSyncExternalStore(
    abone,
    () => !navigator.onLine,
    () => false,
  )
  if (!cevrimdisi) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-[calc(0.5rem+var(--guvenli-ust))]"
      role="status"
      aria-live="polite"
    >
      <div className="acilir-giris golge-kart mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2">
        <WifiOff size={15} className="shrink-0 text-muted-foreground" aria-hidden />
        <span className="text-[12.5px] font-bold leading-tight text-foreground">
          Çevrimdışısın — internet gerektiren özellikler bağlanınca çalışır.
        </span>
      </div>
    </div>
  )
}
