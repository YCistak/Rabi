'use client'

import { useEffect } from 'react'
import { hatirlatmaIptal, hatirlatmaPlanla } from './bildirim'
import { gunlukToplam } from './hesap'
import { gunKaydir } from './utils'
import type { GunlukKayit, YanlisSoru } from './types'

export function useGunlukHatirlatma({
  hazir,
  acik,
  gorunur,
  saat,
  dakika,
  bugunIso,
  gunlukKayitlar,
  yanlisSorular,
  denemeVar,
}: {
  hazir: boolean
  acik: boolean
  gorunur: boolean
  saat: number
  dakika: number
  bugunIso: string
  gunlukKayitlar: GunlukKayit[]
  yanlisSorular: YanlisSoru[]
  denemeVar: boolean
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
      baglam: {
        calisilanGunler: [gunKaydir(bugunIso, -1), bugunIso].filter(
          (gun) => gunlukToplam(gunlukKayitlar, gun) > 0,
        ),
        yanlisGunleri: yanlisSorular.filter((soru) => !soru.cozuldu).map((soru) => soru.tarih),
        denemeVar,
      },
    })
  }, [hazir, acik, gorunur, saat, dakika, bugunIso, gunlukKayitlar, yanlisSorular, denemeVar])
}
