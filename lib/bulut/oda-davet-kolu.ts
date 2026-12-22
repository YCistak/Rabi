'use client'

/**
 * Oda daveti ve arkadaşlık isteği dinleyicileri. Yalnız giriş yapmış, doğrulanmış, kullanıcı adı olan
 * hesapta ve uygulama öndeyken açık; profili olmayan cihazda Firebase bile
 * yüklenmez (`useOzetYayini` ile aynı kapı).
 */

import { useEffect, useRef, useState } from 'react'
import type { GelenIstek } from './arayuzler/arkadas'
import type { OdaDavetiKaydi } from './arayuzler/oda'
import { canliIstekleriYaz } from './arkadas/istek-bildirimi'
import { arkadasServisiAl, istekleriDinle, kimlikSaglayiciAl, odaDavetleriniDinle } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { rizaGecerliMi } from './riza'
import { resimleriIsle } from '../profil-resmi-onbellek'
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

/** Yalnız uygulama öndeyken açık abonelik; arka planda bırakılır, dönünce yeniden kurulur. */
function useOndeDinle<T>(uid: string | null, dinle: (uid: string, fn: (deger: T) => void) => Promise<() => void>, fn: (deger: T) => void): void {
  const fnRef = useRef(fn)
  fnRef.current = fn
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
      void dinle(uid, (d) => benim === nesil && fnRef.current(d)).then((b) => {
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
    }
  }, [uid, dinle])
}

export function useOdaDavetleri(uid: string | null): OdaDavetiKaydi[] {
  const [davetler, setDavetler] = useState<OdaDavetiKaydi[]>([])
  useOndeDinle(uid, odaDavetleriniDinle, setDavetler)
  useEffect(() => () => setDavetler([]), [uid])
  return davetler
}

/** Gelen arkadaşlık istekleri; aynı liste Sayfam ve Arkadaşlar'ı da tazeler. */
export function useGelenIstekler(uid: string | null): GelenIstek[] {
  const [istekler, setIstekler] = useState<GelenIstek[]>([])
  useOndeDinle(uid, istekleriDinle, (l) => {
    if (!l || !uid) return
    setIstekler(l)
    canliIstekleriYaz(uid, l)
    // Gönderen henüz arkadaş değil: resmi yalnız profil kartından öğrenilir.
    if (l.length === 0) return
    void arkadasServisiAl(uid, () => true)
      .then((s) => s?.kartlariOku(l.map((i) => i.uid)))
      .then((r) => r?.tamam && resimleriIsle([...r.deger].map(([u, k]) => [u, k.resim] as const)))
      .catch(() => undefined)
  })
  useEffect(() => () => setIstekler([]), [uid])
  return istekler
}
