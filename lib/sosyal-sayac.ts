'use client'

import { useEffect, useState } from 'react'
import { ANAHTARLAR, depo } from './depo'
import type { SosyalSayac } from './rozetler'
import { davetResmiAcikMi } from './davet-odulu'

/**
 * Arkadaş ve kabul edilmiş davet sayısı — başarımların sosyal ölçüsü.
 *
 * Kaynak buluttaki arkadaş listesi (`useArkadas` her liste gelişinde yazar);
 * başarım denetimi `AppShell`de ve liste orada yok, bu yüzden son bilinen
 * sayı cihazda tutulur. Rozet kalıcı olduğu için sayının sonradan düşmesi
 * (arkadaş çıkarma) kazanılmışı geri almaz.
 */

const BOS: SosyalSayac = { arkadas: 0, davet: 0 }
const dinleyiciler = new Set<(s: SosyalSayac) => void>()

const sayi = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0)

export function sosyalSayaciCoz(ham: unknown): SosyalSayac {
  if (typeof ham !== 'object' || ham === null) return BOS
  const h = ham as Record<string, unknown>
  return { arkadas: sayi(h.arkadas), davet: sayi(h.davet) }
}

export function sosyalSayaciOku(): SosyalSayac {
  return sosyalSayaciCoz(depo.oku<unknown>(ANAHTARLAR.sosyalSayac, null))
}

/** Arkadaş listesinden: kaç arkadaş, kaçı benim davetimle geldi. */
export function sosyalSayaciHesapla(liste: readonly { davet?: boolean }[]): SosyalSayac {
  return { arkadas: liste.length, davet: liste.filter((a) => a.davet === true).length }
}

/** Değiştiyse yazar ve `useSosyalSayac` kullananlara haber verir. */
export function sosyalSayaciYaz(s: SosyalSayac): void {
  const eski = sosyalSayaciOku()
  if (eski.arkadas === s.arkadas && eski.davet === s.davet) return
  depo.yaz(ANAHTARLAR.sosyalSayac, s)
  for (const fn of dinleyiciler) fn(s)
}

export function useSosyalSayac(): SosyalSayac {
  const [s, setS] = useState<SosyalSayac>(BOS)
  useEffect(() => {
    setS(sosyalSayaciOku())
    dinleyiciler.add(setS)
    return () => void dinleyiciler.delete(setS)
  }, [])
  return s
}

/** Davet ödülü resmi bu cihazda açık mı: resmi açan rozet kazanılmış mı (`rabi-rozetler`). */
export function davetResmiYereldeAcikMi(): boolean {
  const ham = depo.oku<unknown>(ANAHTARLAR.rozetler, [])
  const idler = Array.isArray(ham) ? ham.map((k) => (k as { rozetId?: unknown })?.rozetId).filter((x): x is string => typeof x === 'string') : []
  return davetResmiAcikMi(idler)
}
