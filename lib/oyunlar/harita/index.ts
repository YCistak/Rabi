import type { KonuDersId } from '@/lib/konu'
import { edebiyatOyunlari } from './edebiyat'
import { matematikOyunlari } from './matematik'
import { sosyalOyunlari } from './sosyal'
import { fenOyunlari } from './fen'
import { fizikOyunlari } from './fizik'
import { ingilizceOyunlari } from './ingilizce'
import type { HaritaOyunu } from './tip'

export const HARITA_OYUNLARI: readonly HaritaOyunu[] = [
  ...edebiyatOyunlari, ...matematikOyunlari, ...sosyalOyunlari,
  ...fenOyunlari, ...fizikOyunlari, ...ingilizceOyunlari,
]

export const haritaDersOyunlari = (ders: KonuDersId) => HARITA_OYUNLARI.filter((oyun) => oyun.ders === ders)
export const haritaKonuOyunlari = (ders: KonuDersId, konuId: string) =>
  HARITA_OYUNLARI.filter((oyun) => oyun.ders === ders && oyun.konular.includes(konuId))
