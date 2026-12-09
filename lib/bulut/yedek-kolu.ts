'use client'

/**
 * Bulut yedeğini React'e bağlayan ince dosya (`kimlik-kolu.ts` geleneği).
 * Mantık motor ve yöneticide; burada yalnız durum aboneliği ve başlatma.
 * Firebase bilmez.
 */

import { useEffect, useState } from 'react'
import type { KimlikKolu } from './kimlik-kolu'
import { kimlikSaglayiciAl } from './kablolama'
import { rizaGecerliMi } from './riza'
import { yerelRizaDeposu } from './yerel-riza'
import { arkaPlanAdayi, senkronuBaslat, senkronuDurdur } from './senkron/baslatici'
import { senkronYoneticisi, type YedekDurumu } from './senkron/yonetici'

/**
 * Çevrimiçi ekranındaki yedek durumu için. Giriş + rıza varken senkronu
 * başlatır; yedekleme ve buluttakiyle birleştirme tamamen otomatik
 * (elle "Şimdi yedekle" / "Geri yükle" yok).
 */
export function useYedekleme(kimlik: KimlikKolu): YedekDurumu {
  const [durum, setDurum] = useState<YedekDurumu>(() => senkronYoneticisi().durum())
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

  return durum
}

/**
 * Uygulama açılışında (AppShell): son oturumda senkron açıktıysa (ya da
 * kurulumda giriş yapıldıysa) ve hesap + rıza hâlâ geçerliyse arka planda
 * başlatır. Hiç giriş yapılmamış cihazda hiçbir şey yüklenmez (Firebase
 * dahil). `etkin` kurulum bitince açılır: kurulumda başlarsa buluttakiyle
 * otomatik birleştirme sayfayı yenileyip kurulumu yarıda keserdi.
 */
export function useBulutArkaPlan(etkin: boolean): void {
  useEffect(() => {
    if (!etkin) return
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
  }, [etkin])
}
