'use client'

/**
 * Dosya paylaşma (aylık özet görseli, yedek dosyası).
 *
 * Cihazda ve tarayıcıda iki ayrı yol var:
 *
 * - **Cihaz (Capacitor):** blob önce önbellek klasörüne yazılıyor, sonra dosya
 *   adresi Android'in paylaş penceresine veriliyor. Android'in paylaşımı
 *   `data:` adresi kabul etmiyor, dosya yazmadan bu iş olmuyor.
 * - **Tarayıcı:** `navigator.share` dosya destekliyorsa o, desteklemiyorsa
 *   görsel indiriliyor. Geliştirmede özeti gözle görebilmek için gerekli.
 */

import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export type PaylasimSonucu = 'paylasildi' | 'indirildi' | 'iptal' | 'hata'

const PAYLASIM_ONBELLEGI = 'rabi-paylasim'
const PAYLASIM_ONBELLEK_OMRU = 7 * 24 * 60 * 60 * 1000
const PAYLASIM_KLASORU = /^(\d{13})-[0-9a-f]{32}$/

function paylasimYolu(dosyaAdi: string, simdi: number): string {
  if (!dosyaAdi || dosyaAdi === '.' || dosyaAdi === '..' || dosyaAdi.includes('/') || dosyaAdi.includes('\\')) {
    throw new Error('Geçersiz dosya adı.')
  }
  const baytlar = crypto.getRandomValues(new Uint8Array(16))
  const kimlik = Array.from(baytlar, (bayt) => bayt.toString(16).padStart(2, '0')).join('')
  // Alıcı için dosya adı aynı kalır; her paylaşımın adresi farklıdır.
  return `${PAYLASIM_ONBELLEGI}/${simdi}-${kimlik}/${dosyaAdi}`
}

async function eskiPaylasimlariTemizle(simdi: number): Promise<void> {
  const { files } = await Filesystem.readdir({ path: PAYLASIM_ONBELLEGI, directory: Directory.Cache })
  const eskiKlasorler = files.filter(({ name, type }) => {
    const eslesme = PAYLASIM_KLASORU.exec(name)
    return type === 'directory' && eslesme !== null && simdi - Number(eslesme[1]) > PAYLASIM_ONBELLEK_OMRU
  })
  await Promise.allSettled(eskiKlasorler.map(({ name }) => Filesystem.rmdir({
    path: `${PAYLASIM_ONBELLEGI}/${name}`,
    directory: Directory.Cache,
    recursive: true,
  })))
}

/**
 * Blob'u `data:` adresine çevirir.
 *
 * `FileReader` kullanılıyor: Capacitor'ın `Filesystem.writeFile` çağrısı base64
 * bekliyor ve blob'u kendisi çözemiyor.
 */
function base64Cevir(blob: Blob): Promise<string> {
  return new Promise((coz, reddet) => {
    const okuyucu = new FileReader()
    okuyucu.onerror = () => reddet(new Error('Dosya okunamadı'))
    okuyucu.onload = () => {
      const sonuc = String(okuyucu.result)
      // "data:image/png;base64,XXXX" → yalnızca XXXX kısmı isteniyor.
      coz(sonuc.slice(sonuc.indexOf(',') + 1))
    }
    okuyucu.readAsDataURL(blob)
  })
}

/** Bir linki sistem paylaşım penceresiyle gönderir; pencere olmayan tarayıcıda panoya kopyalar. */
export async function linkiPaylas(baslik: string, metin: string, adres: string): Promise<PaylasimSonucu | 'kopyalandi'> {
  try {
    if (Capacitor.isNativePlatform()) await Share.share({ title: baslik, text: metin, url: adres })
    else if (navigator.share) await navigator.share({ title: baslik, text: metin, url: adres })
    else {
      await navigator.clipboard.writeText(adres)
      return 'kopyalandi'
    }
    return 'paylasildi'
  } catch (hata) {
    return iptalMi(hata) ? 'iptal' : 'hata'
  }
}

export async function gorseliPaylas(
  blob: Blob,
  dosyaAdi: string,
  baslik: string,
  /**
   * Görselin yanında gidecek yazı. Ayrı veriliyor çünkü paylaşım penceresinde
   * bazı uygulamalar (mesajlaşma, not) görseli değil yalnızca yazıyı alıyor;
   * o durumda "rabi-aylik-ozet-2026-08.png" yerine ayın özeti gitsin.
   */
  metin: string = baslik,
): Promise<PaylasimSonucu> {
  return dosyayiPaylas(blob, dosyaAdi, baslik, metin)
}

/**
 * Herhangi bir dosyayı paylaşır ya da indirir — görsel de, yedek JSON'u da.
 *
 * Yedek indirme uzun süre yalnızca `<a download>` ile blob adresiydi; tarayıcıda
 * çalışıyor ama Android WebView'de hiçbir şey olmuyordu: WebView `blob:`
 * adresini indiriciye veriyor, indirici de blob'u okuyamıyor. Cihazda dosya
 * önce yazılıyor, sonra paylaş penceresi açılıyor; kullanıcı Drive, Dosyalar
 * ya da WhatsApp'a oradan kaydediyor.
 */
export async function dosyayiPaylas(
  blob: Blob,
  dosyaAdi: string,
  baslik: string,
  metin: string = baslik,
): Promise<PaylasimSonucu> {
  if (Capacitor.isNativePlatform()) {
    try {
      const simdi = Date.now()
      const path = paylasimYolu(dosyaAdi, simdi)
      // Paylaşım bittiğinde hemen silme: alıcı dosyayı henüz okumamış olabilir.
      void eskiPaylasimlariTemizle(simdi).catch(() => {})
      const yazma = await Filesystem.writeFile({
        path,
        recursive: true,
        data: await base64Cevir(blob),
        // Önbellek klasörü: paylaşılan dosyanın kalıcı olması gerekmiyor,
        // sistem yer açtığında silebilir. Belgeler klasörü olsaydı kullanıcının
        // galerisi her hafta bir dosyayla dolardı; yedek de zaten paylaş
        // penceresinden seçilen yere gidiyor.
        directory: Directory.Cache,
      })
      await Share.share({ title: baslik, text: metin, files: [yazma.uri] })
      return 'paylasildi'
    } catch (hata) {
      // Kullanıcı paylaş penceresini kapattığında da hata fırlıyor; ayırt
      // edilemediği için "iptal" sayılıyor, ekranda hata gösterilmiyor.
      return iptalMi(hata) ? 'iptal' : 'hata'
    }
  }

  const dosya = new File([blob], dosyaAdi, { type: blob.type })
  // Tarayıcıda görsel için paylaşım penceresi, ama JSON için değil: masaüstü
  // tarayıcılar JSON'u paylaşamıyor, telefondaki tarayıcıda da yedeğin gideceği
  // yer indirilenler. Görselde ise paylaşım asıl amaç.
  if (blob.type.startsWith('image/') && navigator.canShare?.({ files: [dosya] })) {
    try {
      await navigator.share({ files: [dosya], title: baslik, text: metin })
      return 'paylasildi'
    } catch (hata) {
      return iptalMi(hata) ? 'iptal' : 'hata'
    }
  }

  try {
    const adres = URL.createObjectURL(blob)
    const bag = document.createElement('a')
    bag.href = adres
    bag.download = dosyaAdi
    bag.click()
    URL.revokeObjectURL(adres)
    return 'indirildi'
  } catch {
    return 'hata'
  }
}

function iptalMi(hata: unknown): boolean {
  const metin = hata instanceof Error ? `${hata.name} ${hata.message}` : String(hata)
  return /abort|cancel|iptal|dismiss/i.test(metin)
}
