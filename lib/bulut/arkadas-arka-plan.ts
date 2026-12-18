'use client'

/**
 * Arkadaş katmanının arka plan işi (yalnız bulut bayrağı açık derlemede,
 * `BulutArkaPlan` aracılığıyla çalışır): haftalık özet yayını. Kullanıcı adı
 * seçmiş, doğrulanmış hesap için arkadaşlar güncel görsün diye özeti
 * açılışta, özete giren yerel veri değişince (kısa gecikmeyle), uygulama
 * arka plana giderken (bekleme atlanır) ve öne dönünce yayınlar. İçerik
 * değişmediyse yazılmaz; en sık `EN_SIK` (yayinci.ts). Zamanlama kararları
 * `arkadas/yayin-plani.ts`. Worker adresi varsa arkadaşlık isteği anlık
 * bildirimi için cihaz jetonunu da kaydeder (`arkadas/istek-anlik.ts`).
 *
 * Profili hiç olmayan cihazda hiçbir şey yüklemez (Firebase dahil).
 */

import { useEffect } from 'react'
import { kimlikSaglayiciAl, arkadasServisiAl, istekBildirimiAl } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { moderasyonuAl } from './moderasyon'
import { ozetiYayinla, yayinaKalan } from './arkadas/yayinci'
import { DEGISIM_GECIKMESI, ILK_GECIKME, YAYIN_ARALIGI, ozeteGirerMi, yenidenDenemeGecikmesi } from './arkadas/yayin-plani'
import { yerelOzetVerisiniOku } from './arkadas/yerel-veri'
import { rizaGecerliMi } from './riza'
import { depoDegisiminiIzle } from './senkron/olay'
import { yerelProfilIpucu } from './yerel-profil'
import { yerelRizaDeposu } from './yerel-riza'

export function useOzetYayini(): void {
  useEffect(() => {
    if (!yerelProfilIpucu.herhangiVar()) return
    let iptal = false
    let birak: (() => void) | undefined
    let sayac: ReturnType<typeof setInterval> | undefined
    let plan: ReturnType<typeof setTimeout> | undefined
    let gorunurluk: (() => void) | undefined
    let degisimBirak: (() => void) | undefined

    const temizle = () => {
      if (sayac) clearInterval(sayac)
      if (plan) clearTimeout(plan)
      if (gorunurluk) document.removeEventListener('visibilitychange', gorunurluk)
      degisimBirak?.()
      sayac = plan = undefined
      gorunurluk = undefined
      degisimBirak = undefined
    }

    void kimlikSaglayiciAl().then((s) => {
      if (!s || iptal) return
      birak = s.dinle((k) => {
        temizle()
        if (!k || !yerelProfilIpucu.var(k.uid) || !rizaGecerliMi(yerelRizaDeposu.oku(k.uid))) return
        if (!cevrimiciKullanilabilirMi(k, s.epostaDogrulandiMi())) return
        const uid = k.uid
        const yayinla = async (acil = false) => {
          // Askıdaki ya da yeni ad seçmesi istenen hesap özet paylaşmaz (Rules ayrıca engeller).
          if (moderasyonuAl().cevrimiciEngelli) return
          const servis = await arkadasServisiAl(uid, () => true)
          if (!servis || iptal) return
          const r = await ozetiYayinla({ servis, uid, veriOku: yerelOzetVerisiniOku, acil })
          // Bekleme süresine takıldıysa ya da başka yazım sürüyorsa değişiklik kaybolmasın.
          if (r.tamam && r.deger === 'bekliyor') planla(yenidenDenemeGecikmesi(yayinaKalan(uid)))
        }
        /** Planlı yayın varsa ona katılır (ilk değişimden sayılır, ertelenmez). */
        const planla = (ms: number) => {
          if (plan) return
          plan = setTimeout(() => {
            plan = undefined
            void yayinla()
          }, ms)
        }
        planla(ILK_GECIKME)
        // Arkadaşlık isteği anlık bildirimi için cihaz jetonu (izin varsa; değişmediyse yazılmaz).
        void istekBildirimiAl()
          .then((b) => b?.jetonuKaydet(uid))
          .catch(() => undefined)
        sayac = setInterval(() => void yayinla(), YAYIN_ARALIGI)
        degisimBirak = depoDegisiminiIzle((anahtar) => {
          if (ozeteGirerMi(anahtar)) planla(DEGISIM_GECIKMESI)
        })
        gorunurluk = () => {
          if (document.visibilityState === 'hidden') {
            // iOS arka planda zamanlayıcıyı durdurur: son durum şimdi gitsin.
            if (plan) clearTimeout(plan)
            plan = undefined
            void yayinla(true)
          } else {
            planla(ILK_GECIKME)
          }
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
