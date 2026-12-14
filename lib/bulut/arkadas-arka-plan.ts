'use client'

/**
 * Arkadaş katmanının arka plan işi (yalnız bulut bayrağı açık derlemede,
 * `BulutArkaPlan` aracılığıyla çalışır): haftalık özet yayını. Kullanıcı adı
 * seçmiş, doğrulanmış hesap için arkadaşlar güncel görsün diye özeti açılışta,
 * 15 dakikada bir ve uygulama arka plana giderken yayınlar (içerik
 * değişmediyse yazılmaz).
 *
 * Profili hiç olmayan cihazda hiçbir şey yüklemez (Firebase dahil).
 */

import { useEffect } from 'react'
import { kimlikSaglayiciAl, arkadasServisiAl } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { moderasyonuAl } from './moderasyon'
import { ozetiYayinla } from './arkadas/yayinci'
import { yerelOzetVerisiniOku } from './arkadas/yerel-veri'
import { rizaGecerliMi } from './riza'
import { yerelProfilIpucu } from './yerel-profil'
import { yerelRizaDeposu } from './yerel-riza'

const YAYIN_ARALIGI = 15 * 60_000
const ILK_GECIKME = 20_000

export function useOzetYayini(): void {
  useEffect(() => {
    if (!yerelProfilIpucu.herhangiVar()) return
    let iptal = false
    let birak: (() => void) | undefined
    let sayac: ReturnType<typeof setInterval> | undefined
    let ilk: ReturnType<typeof setTimeout> | undefined
    let gorunurluk: (() => void) | undefined

    const temizle = () => {
      if (sayac) clearInterval(sayac)
      if (ilk) clearTimeout(ilk)
      if (gorunurluk) document.removeEventListener('visibilitychange', gorunurluk)
      sayac = ilk = undefined
      gorunurluk = undefined
    }

    void kimlikSaglayiciAl().then((s) => {
      if (!s || iptal) return
      birak = s.dinle((k) => {
        temizle()
        if (!k || !yerelProfilIpucu.var(k.uid) || !rizaGecerliMi(yerelRizaDeposu.oku(k.uid))) return
        if (!cevrimiciKullanilabilirMi(k, s.epostaDogrulandiMi())) return
        const uid = k.uid
        const yayinla = async () => {
          // Askıdaki ya da yeni ad seçmesi istenen hesap özet paylaşmaz (Rules ayrıca engeller).
          if (moderasyonuAl().cevrimiciEngelli) return
          const servis = await arkadasServisiAl(uid, () => true)
          if (!servis || iptal) return
          await ozetiYayinla({ servis, uid, veriOku: yerelOzetVerisiniOku })
        }
        ilk = setTimeout(() => void yayinla(), ILK_GECIKME)
        sayac = setInterval(() => void yayinla(), YAYIN_ARALIGI)
        gorunurluk = () => {
          if (document.visibilityState === 'hidden') void yayinla()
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
