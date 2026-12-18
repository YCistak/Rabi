'use client'

import { useEffect, useState } from 'react'
import { ANAHTARLAR, depo } from './depo'
import type { SosyalSayac } from './rozetler'
import { davetResmiAcikMi } from './davet-odulu'

/**
 * Arkadaş sayısı ve davet linkini açan kişi sayısı — başarımların sosyal ölçüsü.
 *
 * İki ayrı kaynak: arkadaş sayısı buluttaki listeden (`useArkadas`), davet
 * sayısı link sitesinden (`lib/davet-sayisi.ts`). Başarım denetimi `AppShell`de
 * ve ikisi de orada yok, bu yüzden son bilinen sayılar cihazda tutulur. Rozet
 * kalıcı olduğu için sayının sonradan düşmesi kazanılmışı geri almaz.
 *
 * Kayıttaki alan `linkAcilis`: eski `davet` alanı arkadaş koduyla sayılmıştı,
 * yeni eşiklere karışmasın diye okunmaz.
 */

const BOS: SosyalSayac = { arkadas: 0, davet: 0 }
const dinleyiciler = new Set<(s: SosyalSayac) => void>()

const sayi = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0)

export function sosyalSayaciCoz(ham: unknown): SosyalSayac {
  if (typeof ham !== 'object' || ham === null) return BOS
  const h = ham as Record<string, unknown>
  return { arkadas: sayi(h.arkadas), davet: sayi(h.linkAcilis) }
}

export function sosyalSayaciOku(): SosyalSayac {
  return sosyalSayaciCoz(depo.oku<unknown>(ANAHTARLAR.sosyalSayac, null))
}

/** Değiştiyse yazar ve `useSosyalSayac` kullananlara haber verir. */
function yaz(degisen: Partial<SosyalSayac>): void {
  const eski = sosyalSayaciOku()
  const s = { ...eski, ...degisen }
  if (eski.arkadas === s.arkadas && eski.davet === s.davet) return
  depo.yaz(ANAHTARLAR.sosyalSayac, { arkadas: s.arkadas, linkAcilis: s.davet })
  for (const fn of dinleyiciler) fn(s)
}

export const arkadasSayisiniYaz = (arkadas: number): void => yaz({ arkadas })
export const davetSayisiniYaz = (davet: number): void => yaz({ davet })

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
