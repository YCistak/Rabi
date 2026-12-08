'use client'

/**
 * Bulut yedeğini React'e bağlayan ince dosya (`kimlik-kolu.ts` geleneği).
 * Mantık motor ve yöneticide; burada yalnız durum aboneliği ve düğmeler.
 * Firebase bilmez.
 */

import { useCallback, useEffect, useState } from 'react'
import type { KimlikKolu } from './kimlik-kolu'
import { kimlikSaglayiciAl } from './kablolama'
import { rizaGecerliMi } from './riza'
import { yerelRizaDeposu } from './yerel-riza'
import { arkaPlanAdayi, senkronuBaslat, senkronuDurdur } from './senkron/baslatici'
import { senkronYoneticisi, type YedekDurumu } from './senkron/yonetici'
import { varsayilanYerelUygulayici } from './senkron/yerel-uygula'

export type YedekBilgisi = { tur: 'bilgi' | 'hata'; metin: string }

export type YedekKolu = {
  durum: YedekDurumu
  mesgul: boolean
  bilgi: YedekBilgisi | null
  simdiYedekle: () => Promise<void>
  /** Onaydan sonra çağrılır; başarıda sayfa yenilenir (ekranlar yeni veriyi okusun). */
  geriYukle: () => Promise<void>
}

/** Çevrimiçi ekranındaki Yedekleme kartı için. Giriş + rıza varken senkronu başlatır. */
export function useYedekleme(kimlik: KimlikKolu): YedekKolu {
  const [durum, setDurum] = useState<YedekDurumu>(() => senkronYoneticisi().durum())
  const [mesgul, setMesgul] = useState(false)
  const [bilgi, setBilgi] = useState<YedekBilgisi | null>(null)
  const uid = kimlik.kullanici?.uid ?? null
  const izinli = Boolean(uid && kimlik.rizaVar && kimlik.cevrimiciKullanilabilir)

  useEffect(() => senkronYoneticisi().abone(setDurum), [])

  useEffect(() => {
    if (!izinli || !uid) return
    let iptal = false
    void kimlikSaglayiciAl().then((s) => {
      if (s && !iptal) void senkronuBaslat(s, uid)
    })
    return () => {
      iptal = true
    }
  }, [izinli, uid])

  const simdiYedekle = useCallback(async () => {
    setMesgul(true)
    setBilgi(null)
    try {
      const r = await senkronYoneticisi().calistir(true)
      if (!r) setBilgi({ tur: 'hata', metin: 'Yedekleme şu an başlatılamadı. Biraz sonra tekrar dene.' })
      else if (r.tur === 'tamam') setBilgi({ tur: 'bilgi', metin: 'Yedeklendi.' })
      else if (r.tur === 'degisiklikYok') setBilgi({ tur: 'bilgi', metin: 'Yedek zaten güncel.' })
    } finally {
      setMesgul(false)
    }
  }, [])

  const geriYukle = useCallback(async () => {
    setMesgul(true)
    setBilgi(null)
    try {
      const r = await senkronYoneticisi().geriYukle(await varsayilanYerelUygulayici())
      if (!r) {
        setBilgi({ tur: 'hata', metin: 'Geri yükleme şu an başlatılamadı. Biraz sonra tekrar dene.' })
      } else if (r.tur === 'bos') {
        setBilgi({ tur: 'bilgi', metin: 'Bu hesapta henüz bulut yedeği yok.' })
      } else if (r.tur === 'hata') {
        setBilgi({ tur: 'hata', metin: r.mesaj })
      } else if (r.tur === 'tamam') {
        const ek =
          r.elenenYanlisSoru > 0
            ? ` Fotoğraflar buluta çıkmadığı için ${r.elenenYanlisSoru} yanlış soru kaydı bu telefona alınmadı (bulutta duruyor).`
            : ''
        setBilgi({ tur: 'bilgi', metin: `Bulut yedeği bu telefondakilerle birleştirildi.${ek} Uygulama yenileniyor…` })
        // Ekranlar veriyi açılışta okuyor; yedek dosyasından geri yüklemedeki gibi yenile.
        setTimeout(() => window.location.reload(), 1500)
      }
    } catch (hata) {
      setBilgi({ tur: 'hata', metin: hata instanceof Error ? hata.message : 'Geri yükleme yapılamadı.' })
    } finally {
      setMesgul(false)
    }
  }, [])

  return { durum, mesgul, bilgi, simdiYedekle, geriYukle }
}

/**
 * Uygulama açılışında (AppShell): son oturumda senkron açıktıysa ve hesap +
 * rıza hâlâ geçerliyse arka planda başlatır. Hiç giriş yapılmamış cihazda
 * hiçbir şey yüklenmez (Firebase dahil).
 */
export function useBulutArkaPlan(): void {
  useEffect(() => {
    const uid = arkaPlanAdayi()
    if (!uid) return
    let iptal = false
    let birak: (() => void) | undefined
    void kimlikSaglayiciAl().then((s) => {
      if (!s || iptal) return
      birak = s.dinle((k) => {
        if (k?.uid === uid && rizaGecerliMi(yerelRizaDeposu.oku(uid))) void senkronuBaslat(s, uid)
        else if (k === null || k.uid !== uid) senkronuDurdur()
      })
    })
    return () => {
      iptal = true
      birak?.()
    }
  }, [])
}
