'use client'

import { useSyncExternalStore } from 'react'

/*
  Ağ durumu: `navigator.onLine` + 'online'/'offline' olayları. Yeni bağımlılık
  yok (`@capacitor/network` yüklü değil); Android WebView ve iOS WKWebView bu
  olayları veriyor. Sunucu tarafında (statik dışa aktarım) çevrimiçi varsayılır
  ki ilk çizimde "Çevrimdışı" ibaresi ya da pasif düğme titremesin.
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
 * Cihaz internete bağlı mı. Çevrimiçi gerektiren düğmeler `disabled={!cevrimici}`
 * ile pasifleşir; çevrimdışı penceresi ve Sayfam ibaresi de bunu okur.
 * Not: `navigator.onLine` "ağa bağlı" demektir, internetin çalıştığını
 * garanti etmez; gerçek hatalar yine kendi mesajlarıyla gösterilir.
 */
export function useCevrimici(): boolean {
  return useSyncExternalStore(
    abone,
    () => navigator.onLine,
    () => true,
  )
}

/**
 * Çevrimdışı penceresi ne zaman açılsın: bağlantı gidince (önceki çevrimiçi
 * ya da hiç bilinmiyor = uygulama çevrimdışı açıldı) bir kez. Aynı çevrimdışı
 * dönemde, yani çevrimdışından çevrimdışına, yeniden açılmaz.
 */
export function cevrimdisiPenceresiAcilsin(onceki: boolean | null, simdi: boolean): boolean {
  return !simdi && onceki !== false
}
