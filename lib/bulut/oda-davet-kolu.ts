'use client'

/**
 * Oda daveti dinleyicisi. Yalnız giriş yapmış, doğrulanmış, kullanıcı adı olan
 * hesapta ve uygulama öndeyken açık; profili olmayan cihazda Firebase bile
 * yüklenmez (`useOzetYayini` ile aynı kapı).
 */

import { useEffect, useState } from 'react'
import type { OdaDavetiKaydi } from './arayuzler/oda'
import { kimlikSaglayiciAl, odaDavetleriniDinle } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { rizaGecerliMi } from './riza'
import { yerelProfilIpucu } from './yerel-profil'
import { yerelRizaDeposu } from './yerel-riza'

export type OdaKimligi = { uid: string; kullaniciAdi: string }

/**
 * Odaya girebilecek hesap; yoksa `null`, henüz bilinmiyorsa `undefined`.
 * `profilAnahtari` değişince (bu oturumda ad seçildi) yeniden bakılır.
 */
export function useOdaKimligi(acik: boolean): OdaKimligi | null | undefined {
  const profilAnahtari = acik ? yerelProfilIpucu.sonAd() : null
  const [kim, setKim] = useState<OdaKimligi | null | undefined>(undefined)
  useEffect(() => {
    if (profilAnahtari === null) {
      setKim(null)
      return
    }
    // Yeni okunana kadar "bilinmiyor": `null` (hesap yok) açık odayı kapattırırdı.
    setKim(undefined)
    let iptal = false
    let birak: (() => void) | undefined
    void kimlikSaglayiciAl().then((s) => {
      if (!s || iptal) return
      birak = s.dinle((k) => {
        const ad = k ? yerelProfilIpucu.ad(k.uid) : null
        const uygun = k && ad !== null && rizaGecerliMi(yerelRizaDeposu.oku(k.uid)) && cevrimiciKullanilabilirMi(k, s.epostaDogrulandiMi())
        setKim((o) => (!uygun ? null : o?.uid === k.uid && o.kullaniciAdi === ad ? o : { uid: k.uid, kullaniciAdi: ad }))
      })
    })
    return () => {
      iptal = true
      birak?.()
    }
  }, [profilAnahtari])
  return kim
}

export function useOdaDavetleri(uid: string | null): OdaDavetiKaydi[] {
  const [davetler, setDavetler] = useState<OdaDavetiKaydi[]>([])
  useEffect(() => {
    if (!uid) return
    let birak: (() => void) | null = null
    let nesil = 0
    const kes = () => {
      nesil++
      birak?.()
      birak = null
    }
    const ayarla = () => {
      kes()
      if (document.visibilityState === 'hidden') return
      const benim = nesil
      void odaDavetleriniDinle(uid, (d) => benim === nesil && setDavetler(d)).then((b) => {
        // Yüklenirken uygulama arka plana gittiyse abonelik hemen bırakılır.
        if (benim === nesil) birak = b
        else b()
      })
    }
    ayarla()
    document.addEventListener('visibilitychange', ayarla)
    return () => {
      document.removeEventListener('visibilitychange', ayarla)
      kes()
      setDavetler([])
    }
  }, [uid])
  return davetler
}
