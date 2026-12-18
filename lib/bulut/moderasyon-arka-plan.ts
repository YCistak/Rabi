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
import { istekBildirimiAl, kimlikSaglayiciAl, moderasyonServisiAl } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { moderasyonuAl, moderasyonuOku, moderasyonuSifirla } from './moderasyon'
import { rizaGecerliMi } from './riza'
import { arkaPlanAdayi } from './senkron/baslatici'
import { yerelProfilIpucu } from './yerel-profil'
import { yerelRizaDeposu } from './yerel-riza'

/** Uygulama öne dönünce bu süreden eskiyse yeniden okunur (Spark okuma bütçesi). */
export const YENIDEN_OKUMA_MS = 30 * 60_000

/**
 * Arkadaşlık isteği anlık bildiriminin cihaz jetonu, askı durumu okunduktan
 * SONRA eşitlenir: engelli hesapta silinir (kapalı özellik için bildirim
 * gelmesin), öbürlerinde yazılır (izin varsa; değişmediyse yazılmaz). Durum
 * okunamadıysa engel yok sayılır. Profili olmayan hesapta yazılmaz.
 */
export async function istekJetonunuEsitle(uid: string): Promise<void> {
  try {
    const engelli = moderasyonuAl().uid === uid && moderasyonuAl().cevrimiciEngelli
    if (!engelli && !yerelProfilIpucu.var(uid)) return
    const b = await istekBildirimiAl()
    if (engelli) await b?.jetonuSil(uid)
    else await b?.jetonuKaydet(uid)
  } catch {
    // Bildirim yan iş: parça yüklenemezse sonraki açılışta yeniden denenir.
  }
}

/** `kurulumTamam`: kurulum bitince başlar; kurulumda giriş yapan hesap da böylece hemen okunur. */
export function useModerasyonOkuyucu(kurulumTamam: boolean): void {
  useEffect(() => {
    if (!kurulumTamam) return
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
          // Okurken çıkış yapıldı ya da hesap değişti: jetona dokunulmaz.
          if (!iptal && s.mevcut()?.uid === uid) await istekJetonunuEsitle(uid)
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
  }, [kurulumTamam])
}
