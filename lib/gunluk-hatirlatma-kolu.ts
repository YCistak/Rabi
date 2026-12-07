'use client'

import { useEffect } from 'react'
import { hatirlatmaIptal, hatirlatmaPlanla } from './bildirim'
import { gunlukToplam } from './hesap'
import type { GunlukKayit } from './types'

export function useGunlukHatirlatma({
  hazir,
  acik,
  gorunur,
  saat,
  dakika,
  bugunIso,
  gunlukKayitlar,
}: {
  hazir: boolean
  acik: boolean
  gorunur: boolean
  saat: number
  dakika: number
  bugunIso: string
  gunlukKayitlar: GunlukKayit[]
}) {
  useEffect(() => {
    if (!hazir) return
    if (!acik) {
      void hatirlatmaIptal()
      return
    }
    // Telefonun ayarlarından verilen izni aynı gün öne dönünce de gör.
    if (!gorunur) return
    void hatirlatmaPlanla({
      saat,
      dakika,
      bugunGirdiVar: gunlukToplam(gunlukKayitlar, bugunIso) > 0,
    })
  }, [hazir, acik, gorunur, saat, dakika, bugunIso, gunlukKayitlar])
}
