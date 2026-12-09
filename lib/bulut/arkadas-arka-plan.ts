'use client'

/**
 * Arkadaş katmanının arka plan işleri (yalnız bulut bayrağı açık derlemede,
 * `BulutArkaPlan` aracılığıyla çalışır):
 *
 *  1. Soru Bankası günlük sayacı: kayıttaki yeni cevapları günlüğe yazar
 *     (Soru Bankası tarih tutmadığı için özet bunu ister).
 *  2. Haftalık özet yayını: kullanıcı adı seçmiş, doğrulanmış hesap için
 *     arkadaşlar güncel görsün diye özeti açılışta, 15 dakikada bir ve uygulama
 *     arka plana giderken yayınlar (içerik değişmediyse yazılmaz).
 *
 * Profili hiç olmayan cihazda ikincisi hiçbir şey yüklemez (Firebase dahil).
 */

import { useEffect, useRef } from 'react'
import { ANAHTARLAR, depo } from '../depo'
import type { SoruBankasiKaydi } from '../soru-bankasi/tip'
import { bugun } from '../utils'
import { kimlikSaglayiciAl, arkadasServisiAl } from './kablolama'
import { cevrimiciKullanilabilirMi } from './kullanilabilir'
import { ozetiYayinla } from './arkadas/yayinci'
import { sayaciArtir, sayaciCoz, soruBankasiFarki } from './arkadas/soru-sayaci'
import { yerelOzetVerisiniOku } from './arkadas/yerel-veri'
import { rizaGecerliMi } from './riza'
import { yerelProfilIpucu } from './yerel-profil'
import { yerelRizaDeposu } from './yerel-riza'

/**
 * Tek değişiklikte sayılabilecek en çok yeni soru. Bir test onlarca soru; bunun
 * çok üstü yedek dosyasından geri yükleme gibi toplu bir değişimdir ve günlüğe
 * sayılmaz (sıralamayı şişirmesin).
 */
export const TEK_DEGISIKLIK_EN_COK = 500

export function useSoruSayaci(soruBankasi: SoruBankasiKaydi, hazir: boolean): void {
  const onceki = useRef<SoruBankasiKaydi | null>(null)
  useEffect(() => {
    if (!hazir) return
    if (onceki.current === null) {
      onceki.current = soruBankasi // ilk yükleme taban çizgisi: geçmiş sayılmaz
      return
    }
    const fark = soruBankasiFarki(onceki.current, soruBankasi)
    onceki.current = soruBankasi
    if (fark <= 0 || fark > TEK_DEGISIKLIK_EN_COK) return
    depo.yaz(ANAHTARLAR.soruSayaci, sayaciArtir(sayaciCoz(depo.oku<unknown>(ANAHTARLAR.soruSayaci, {})), bugun(), fark))
  }, [soruBankasi, hazir])
}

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
