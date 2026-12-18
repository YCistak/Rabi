'use client'

import { useEffect, useRef, useState } from 'react'
import { Onay } from '@/components/ui'
import { cevrimdisiPenceresiAcilsin, useCevrimici } from '@/lib/cevrimici'

/**
 * "Çevrimdışısın" bilgi penceresi. Eski sürekli şerit (ekranı daraltıyordu)
 * yerine: internet gidince ya da uygulama çevrimdışı açılınca **bir kez**,
 * "Tamam"la kapanır. Aynı çevrimdışı dönemde yeniden çıkmaz; bağlantı gelip
 * yeniden giderse bir kez daha çıkar. Pencere açıkken bağlantı gelirse kapanır.
 */
export function CevrimdisiPenceresi() {
  const cevrimici = useCevrimici()
  const [acik, setAcik] = useState(false)
  const onceki = useRef<boolean | null>(null)

  useEffect(() => {
    if (cevrimdisiPenceresiAcilsin(onceki.current, cevrimici)) setAcik(true)
    if (cevrimici) setAcik(false)
    onceki.current = cevrimici
  }, [cevrimici])

  return (
    <Onay
      acik={acik}
      baslik="Çevrimdışısın"
      aciklama="İnternet gerektiren özellikler bağlanınca çalışır."
      onayMetni="Tamam"
      tehlikeli={false}
      yalnizOnay
      onOnayla={() => undefined}
      onIptal={() => setAcik(false)}
    />
  )
}
