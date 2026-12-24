'use client'

import { createStore, del, get, set, type UseStore } from 'idb-keyval'
import { ANAHTARLAR } from './depo'

/**
 * Yedek yüklemeden önceki verinin kopyası.
 *
 * Yedek başkasından gelebiliyor ve alan doğrulaması (`lib/yedek-sema.ts`)
 * şekli tutturuyor ama içeriğin "doğru" olduğunu bilemez. Yükleme geri
 * alınamıyordu: bozuk ya da istenmeyen bir yedeğin tek çaresi bütün veriyi
 * silmekti. Burada yüklemeden hemen önce `ANAHTARLAR`daki her kaydın ham
 * metni saklanıyor; hata ekranı (`components/hata-siniri.tsx`) onu geri
 * yazabiliyor.
 *
 * IndexedDB'de duruyor, localStorage'da değil: kopya verinin kendisi kadar
 * büyük ve localStorage kotası (~5 MB) yüklemenin kendisine lazım.
 * Fotoğraflar kopyalanmıyor: yükleme mevcut fotoğrafa dokunmuyor, yalnız
 * yenilerini ekliyor (`resimleriIceAktar`).
 */

const KOPYA = 'son'

export type GeriYuklemeKopyasi = {
  /** Kopyanın alındığı an, ISO. */
  tarih: string
  /** Anahtar → ham değer; `null` "o anahtar yoktu" demek. */
  kayitlar: Record<string, string | null>
}

let depoOnbellek: UseStore | null = null

function depo(): UseStore {
  depoOnbellek ??= createStore('rabi-geri-yukleme', 'kopya')
  return depoOnbellek
}

type Okuma = Pick<Storage, 'getItem'>
type Yazma = Pick<Storage, 'setItem' | 'removeItem'>

export function kopyaHazirla(saklama: Okuma = localStorage, simdi = new Date()): GeriYuklemeKopyasi {
  const kayitlar: Record<string, string | null> = {}
  for (const anahtar of Object.values(ANAHTARLAR)) kayitlar[anahtar] = saklama.getItem(anahtar)
  return { tarih: simdi.toISOString(), kayitlar }
}

/** Yüklemeden önce çağrılır; kopya yazılamazsa hata fırlatır ve yükleme yapılmamalı. */
export async function geriYuklemeOncesiKopyala(saklama: Okuma = localStorage): Promise<void> {
  await set(KOPYA, kopyaHazirla(saklama), depo())
}

export async function geriYuklemeKopyasi(): Promise<GeriYuklemeKopyasi | null> {
  try {
    const kopya = await get<GeriYuklemeKopyasi>(KOPYA, depo())
    return kopya && typeof kopya.tarih === 'string' && typeof kopya.kayitlar === 'object' ? kopya : null
  } catch {
    return null
  }
}

/** Kopyadaki değerleri geri yazar. Yalnız bilinen anahtarlara dokunur. */
export function kopyayiUygula(kopya: GeriYuklemeKopyasi, saklama: Yazma = localStorage): void {
  const bilinen = new Set<string>(Object.values(ANAHTARLAR))
  for (const [anahtar, deger] of Object.entries(kopya.kayitlar)) {
    if (!bilinen.has(anahtar)) continue
    if (deger === null) saklama.removeItem(anahtar)
    else if (typeof deger === 'string') saklama.setItem(anahtar, deger)
  }
}

export async function geriYuklemeyiGeriAl(saklama: Yazma = localStorage): Promise<boolean> {
  const kopya = await geriYuklemeKopyasi()
  if (!kopya) return false
  kopyayiUygula(kopya, saklama)
  await del(KOPYA, depo())
  return true
}

/** Bütün veri silinirken kopya da gitmeli; yoksa silinen veri burada kalırdı. */
export async function geriYuklemeKopyasiniSil(): Promise<void> {
  await del(KOPYA, depo())
}
