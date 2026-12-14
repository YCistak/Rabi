'use client'

/**
 * Moderasyon durumunun arka plan okuyucusu (yalnız bulut bayrağı açık
 * derlemede, `BulutArkaPlan` aracılığıyla çalışır). Giriş yapmış, doğrulanmış,
 * rızası geçerli hesap için kendi `moderasyon/durum` belgesini açılışta bir
 * kez okur; uygulama uzun süre arka planda kaldıysa öne dönünce yeniden okur.
 *
 * Bu cihazda hiç çevrimiçi hesap izi yoksa (profil ipucu ya da yedek durumu)
 * hiçbir şey yüklemez: Firebase bile açılmaz, bayrak kapalıyken olduğu gibi.
 */

import { useEffect } from 'react'
import { kimlikSaglayiciAl, moderasyonServisiAl } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { moderasyonuAl, moderasyonuOku, moderasyonuSifirla } from './moderasyon'
import { rizaGecerliMi } from './riza'
import { arkaPlanAdayi } from './senkron/baslatici'
import { yerelProfilIpucu } from './yerel-profil'
import { yerelRizaDeposu } from './yerel-riza'

/** Uygulama öne dönünce bu süreden eskiyse yeniden okunur (Spark okuma bütçesi). */
export const YENIDEN_OKUMA_MS = 30 * 60_000

export function useModerasyonOkuyucu(): void {
  useEffect(() => {
    if (!arkaPlanAdayi() && !yerelProfilIpucu.herhangiVar()) return
    let iptal = false
    let birak: (() => void) | undefined
    let gorunurluk: (() => void) | undefined
    let sonOkuma = 0

    const temizle = () => {
      if (gorunurluk) document.removeEventListener('visibilitychange', gorunurluk)
      gorunurluk = undefined
    }

    void kimlikSaglayiciAl().then((s) => {
      if (!s || iptal) return
      birak = s.dinle((k) => {
        temizle()
        if (!k || !rizaGecerliMi(yerelRizaDeposu.oku(k.uid)) || !cevrimiciKullanilabilirMi(k, s.epostaDogrulandiMi())) {
          moderasyonuSifirla()
          return
        }
        const uid = k.uid
        if (moderasyonuAl().uid !== uid) moderasyonuSifirla()
        const oku = async () => {
          const servis = await moderasyonServisiAl(uid)
          if (!servis || iptal) return
          if (await moderasyonuOku(uid, servis)) sonOkuma = Date.now()
        }
        void oku()
        gorunurluk = () => {
          if (document.visibilityState === 'visible' && Date.now() - sonOkuma > YENIDEN_OKUMA_MS) void oku()
        }
        document.addEventListener('visibilitychange', gorunurluk)
      })
    })
    return () => {
      iptal = true
      temizle()
      birak?.()
    }
  }, [])
}
