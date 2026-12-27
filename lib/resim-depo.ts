'use client'

import { useEffect, useState } from 'react'
import { clear, createStore, del, get, keys, promisifyRequest, set, setMany, type UseStore } from 'idb-keyval'
import { soruResimAnahtarlari } from './yanlis-soru-kaynak'
import { ANAHTARLAR } from './depo'
import { yedekResimTuru } from './yedek-sema'

/**
 * Fotoğraf deposu — IndexedDB.
 *
 * Fotoğraflar bilerek localStorage'a **yazılmıyor**: kota ~5 MB ve base64
 * kodlaması boyutu %33 şişiriyor; birkaç soru fotoğrafında kota dolar ve
 * localStorage'a yazan her şey (denemeler, notlar, ayarlar) sessizce
 * kaydedilemez hâle gelirdi. Burada blob'lar ikili olarak, kotası çok daha
 * geniş olan IndexedDB'de duruyor; `YanlisSoru` kaydı yalnızca anahtarı tutuyor.
 */

/**
 * Depo ilk kullanımda açılır. `createStore` çağrıldığı anda `indexedDB.open`
 * çalıştığı için modül yüklenirken açmak, IndexedDB'si olmayan ortamlarda
 * (birim testleri, sunucu tarafı derleme) dosyayı içe aktarmayı bile hataya
 * düşürürdü.
 */
let depoOnbellek: UseStore | null = null

function depo(): UseStore {
  depoOnbellek ??= createStore('rabi-resimler', 'resimler')
  return depoOnbellek
}

export async function resimYaz(id: string, blob: Blob): Promise<void> {
  await set(id, blob, depo())
}

export async function soruResimleriniYaz(resimler: [string, Blob][]): Promise<void> {
  await setMany(resimler, depo())
}

export async function resimOku(id: string): Promise<Blob | undefined> {
  return get<Blob>(id, depo())
}

export async function resimSil(id: string): Promise<void> {
  await del(id, depo())
}

export async function tumResimleriSil(): Promise<void> {
  await clear(depo())
}

/**
 * Kaydı silinmiş ama blob'u depoda kalmış fotoğrafları temizler.
 *
 * Kayıt (localStorage) ile blob (IndexedDB) iki ayrı yerde tutulduğu için
 * silme işleminin ortasında uygulama kapanırsa öksüz blob kalabilir. Bu
 * fonksiyon banka ekranı açıldığında bir kez çalışır ve yeri boşa işgal eden
 * blob'ları atar.
 */
export async function oksuzResimleriSil(kullanilanIdler: string[]): Promise<number> {
  const kullanilan = new Set(kullanilanIdler)
  const mevcut = await keys(depo())
  try {
    // Başka sekmede geri yüklenmiş güncel kayıtları eski bir ekranın
    // görüntüsüyle silme. Depoyu okuyamazsak temizlik yapmıyoruz.
    const ham = localStorage.getItem(ANAHTARLAR.yanlisSorular)
    const sorular: unknown = ham === null ? [] : JSON.parse(ham)
    if (!Array.isArray(sorular)) return 0
    for (const soru of sorular) {
      if (typeof soru?.resimId !== 'string') return 0
      for (const id of soruResimAnahtarlari(soru)) kullanilan.add(id)
    }
  } catch {
    return 0
  }
  const simdi = Date.now()
  const oksuz = mevcut.filter((k): k is string => {
    if (typeof k !== 'string' || kullanilan.has(k)) return false
    // Yedek ve yeni soru fotoğrafları önce IndexedDB'ye, sonra yerel
    // listeye yazılır. Bu arada başka sekme bankayı açarsa fotoğraf henüz
    // bir soruya bağlı olmayabilir. Eski `yeniId()` kimliği zamanı 36'lık
    // tabanda taşır; kayıt biçimini değiştirmeden aynı hazırlık payını ver.
    const yedek = /^yedek-(\d+)-/.exec(k)
    const soru = /^([1-9a-z][0-9a-z]*)-[0-9a-z]{0,6}(?:-cizim)?$/.exec(k)
    const zaman = yedek ? Number(yedek[1]) : soru ? parseInt(soru[1], 36) : NaN
    return !Number.isSafeInteger(zaman) || simdi - zaman >= 10 * 60_000
  })
  await Promise.all(oksuz.map((k) => del(k, depo())))
  return oksuz.length
}

/**
 * Blob'u `<img src>` için geçici bir nesne adresine (object URL) çevirir.
 *
 * Adres bileşen ekrandan kalkarken serbest bırakılıyor; bırakılmazsa galeride
 * gezindikçe blob'lar bellekte birikir. `iptal` bayrağı, okuma bitmeden bileşen
 * kaldırılırsa oluşan adresin de sızmasını engelliyor.
 */
export function useResimUrl(
  resimId: string | null | undefined,
  /** Aynı anahtarın içeriği değiştiyse artırılır (soru çizimi kaydedilince). */
  yenile: unknown = 0,
): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!resimId) {
      setUrl(null)
      return
    }

    let iptal = false
    let olusan: string | null = null

    void resimOku(resimId).then((blob) => {
      if (!blob) return
      olusan = URL.createObjectURL(blob)
      if (iptal) {
        URL.revokeObjectURL(olusan)
        return
      }
      setUrl(olusan)
    })

    return () => {
      iptal = true
      if (olusan) URL.revokeObjectURL(olusan)
      setUrl(null)
    }
  }, [resimId, yenile])

  return url
}

// ---------------------------------------------------------------------------
// Yedekleme
// ---------------------------------------------------------------------------

/**
 * Fotoğrafları yedeğe konabilecek biçime çevirir (`data:` adresi).
 *
 * Boyutu yaklaşık üçte bir şişiriyor (base64), o yüzden yalnızca kullanıcı
 * fotoğraflı yedek istediğinde çağrılıyor. Depoda bulunamayan kimlikler
 * atlanıyor — eksik bir kayıt yüzünden bütün yedek başarısız olmasın.
 */
export async function resimleriDisaAktar(
  idler: string[],
): Promise<Record<string, string>> {
  const harita: Record<string, string> = {}
  for (const id of idler) {
    const blob = await resimOku(id)
    if (!blob) continue
    harita[id] = await blobdanDataUrl(blob)
  }
  return harita
}

/**
 * Fotoğrafları önce çözer ve yeni anahtarları tek işlemde ekler.
 * Başvurular güncellenmeden önce hiçbir mevcut fotoğrafı değiştirmez.
 */
export async function resimleriIceAktar(harita: Record<string, string>): Promise<void> {
  const resimler: [string, Blob][] = []
  for (const [id, dataUrl] of Object.entries(harita)) {
    // Tür, bildirilen MIME'den değil içerikten: Blob yalnız bilinen bir
    // raster türle saklanıyor (bkz. `yedekResimTuru`).
    const tur = yedekResimTuru(dataUrl)
    if (!tur) throw new Error('Yedekte geçersiz fotoğraf adresi.')
    const yanit = await fetch(dataUrl)
    if (!yanit.ok) throw new Error('Yedekteki fotoğraf okunamadı.')
    const ham = await yanit.blob()
    resimler.push([id, new Blob([ham], { type: tur })])
  }

  await depo()('readwrite', async (magaza) => {
    const islem = magaza.transaction
    const tamamlanma = promisifyRequest(islem)
    try {
      for (const [id, blob] of resimler) magaza.add(blob, id)
    } catch (hata) {
      islem.abort()
      await tamamlanma.catch(() => {})
      throw hata
    }
    await tamamlanma
  })
}

/** Toplam fotoğraf boyutu (bayt) — yedek almadan önce kullanıcıya gösterilir. */
export async function resimBoyutu(idler: string[]): Promise<number> {
  let toplam = 0
  for (const id of idler) {
    const blob = await resimOku(id)
    if (blob) toplam += blob.size
  }
  return toplam
}

function blobdanDataUrl(blob: Blob): Promise<string> {
  return new Promise((coz, sik) => {
    const okuyucu = new FileReader()
    okuyucu.onload = () => coz(String(okuyucu.result))
    okuyucu.onerror = () => sik(okuyucu.error)
    okuyucu.readAsDataURL(blob)
  })
}
