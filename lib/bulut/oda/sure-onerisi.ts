import type { OdaSayaci, SayacAsamasi, SureOnerisi } from '../arayuzler/oda'
import { basarisiz, tamam, type Sonuc } from '../hata'
import { CALISMA_SECENEKLERI, MOLA_SECENEKLERI, SURE_ONERISI_OMRU_MS } from '../sozlesme/oda-yollar'
import { sayacHesapla } from './mantik'

export function sureOnerisiGuncelMi(oneri: SureOnerisi, sayac: OdaSayaci | null, simdi: number): boolean {
  return sayac?.surum === oneri.surum && sayac.toplamSn !== oneri.toplamSn && simdi < oneri.zaman + SURE_ONERISI_OMRU_MS &&
    sayacHesapla(sayac, simdi).kalanSn > 0
}

export function sureOnerisiKimligiUret(): string {
  const baytlar = crypto.getRandomValues(new Uint8Array(16))
  baytlar[6] = (baytlar[6]! & 0x0f) | 0x40
  baytlar[8] = (baytlar[8]! & 0x3f) | 0x80
  const onaltilik = Array.from(baytlar, (b) => b.toString(16).padStart(2, '0')).join('')
  return [onaltilik.slice(0, 8), onaltilik.slice(8, 12), onaltilik.slice(12, 16), onaltilik.slice(16, 20), onaltilik.slice(20)].join('-')
}

export function sureSecenegiMi(asama: SayacAsamasi, toplamSn: number): boolean {
  const secenekler: readonly number[] = asama === 'calisma' ? CALISMA_SECENEKLERI : MOLA_SECENEKLERI
  return secenekler.includes(toplamSn / 60)
}

export function sureOnerilebilirMi(sayac: Pick<OdaSayaci, 'toplamSn' | 'kalanSn'>, toplamSn: number): boolean {
  return sayac.toplamSn !== toplamSn && sayac.kalanSn + toplamSn > sayac.toplamSn
}

/** Anlık kalan süre değişirken, çalışılmış saniyeler ve tur kimliği korunur. */
export function sayacSuresiniDegistir(
  sayac: OdaSayaci | null,
  surum: number,
  toplamSn: number,
  simdi: number,
): Sonuc<OdaSayaci> {
  const g = sayacHesapla(sayac, simdi)
  if (!sayac || sayac.surum !== surum || g.kalanSn <= 0) {
    return basarisiz('cakisma', 'Bu tur sona erdi.')
  }
  if (!sureSecenegiMi(sayac.asama, toplamSn)) return basarisiz('gecersiz', 'Geçerli bir süre seç.')
  if (sayac.toplamSn === toplamSn) return basarisiz('gecersiz', 'Sayaç zaten bu süreye ayarlı.')
  const kalanSn = g.kalanSn + toplamSn - sayac.toplamSn
  if (!sureOnerilebilirMi(g, toplamSn)) return basarisiz('gecersiz', 'Önerilen süre bu turda zaten doldu.')
  return tamam({ ...sayac, toplamSn, kalanSn, baslangic: simdi })
}
