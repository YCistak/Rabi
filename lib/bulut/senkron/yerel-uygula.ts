import { createStore, set, type UseStore } from 'idb-keyval'
import { yedegiDenetimliUygula, yedegiDogrula } from '../../depo'
import type { YanlisSoru } from '../../types'
import { giderAnahtarlar } from '../sozlesme/kayit-defteri'
import type { GeriYuklemeUygulayici } from './motor'

/**
 * Geri yüklemenin yerel tarafı: birleşmiş değerleri **mevcut yedek yolundan**
 * yazar (`yedegiDogrula` normalizasyonu + `yedegiDenetimliUygula`'nın
 * hata olursa geri alması; plan §5.3, §8.4).
 *
 * Ezmeden önce bu cihazdaki hâl IndexedDB'ye "geri yükleme öncesi" kaydı olarak
 * saklanır (tek kayıt, en sonuncusu). Saklanamazsa geri yükleme hiç başlamaz.
 *
 * Yanlış soru kayıtlarından fotoğrafı bu cihazda olmayanlar yazılmaz:
 * fotoğraflar buluta çıkmadığı için yeni telefonda gelmez ve görüntüsüz kart
 * galeride boş kare olurdu (`yedegiUygula` ile aynı kural). Bulut kopyası
 * yerinde kalır.
 */

export const ONCEKI_YEDEK_ANAHTARI = 'rabi-bulut-geri-yukleme-oncesi'

let depoOnbellek: UseStore | null = null
function oncekiDepo(): UseStore {
  depoOnbellek ??= createStore('rabi-bulut', 'yedekler')
  return depoOnbellek
}

export type YerelUygulamaBagimliliklari = {
  saklama: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  oncekiniSakla: (kayit: { tarih: string; degerler: Record<string, string | null> }) => Promise<void>
  resimVarMi: (id: string) => Promise<boolean>
}

function ayristir(ham: string | null): unknown {
  if (ham === null) return undefined
  try {
    return JSON.parse(ham)
  } catch {
    return undefined
  }
}

export function yerelUygulayiciOlustur(b: YerelUygulamaBagimliliklari): GeriYuklemeUygulayici {
  return async (degerler) => {
    const onceki: Record<string, string | null> = {}
    for (const g of giderAnahtarlar()) onceki[g.yerelAnahtar] = b.saklama.getItem(g.yerelAnahtar)
    await b.oncekiniSakla({ tarih: new Date().toISOString(), degerler: onceki })

    // Bulutta olmayan anahtarlar bu cihazdaki değeriyle girer (değişmez).
    const veri: Record<string, unknown> = {}
    for (const g of giderAnahtarlar()) {
      veri[g.anahtar] = g.anahtar in degerler ? degerler[g.anahtar] : ayristir(onceki[g.yerelAnahtar])
    }
    const yedekHam = {
      ...veri,
      uygulama: 'rabi',
      surum: 1,
      tarih: new Date().toISOString(),
      denemeler: veri.denemeler ?? [],
      sablonlar: veri.sablonlar ?? [],
      gunlukKayitlar: veri.gunlukKayitlar ?? [],
      devamsizlik: veri.devamsizlik ?? [],
      rozetler: veri.rozetler ?? [],
      yanlisSorular: veri.yanlisSorular ?? [],
      pomodoroGecmis: veri.pomodoroGecmis ?? [],
      hedef: veri.hedef ?? null,
      ayarlar: veri.ayarlar ?? {},
    }
    const dogrulama = yedegiDogrula(JSON.stringify(yedekHam))
    if ('hata' in dogrulama) throw new Error(dogrulama.hata)
    const yedek = dogrulama.yedek

    const sorular: YanlisSoru[] = yedek.yanlisSorular
    const varOlanlar = await Promise.all(sorular.map((s) => (s?.resimId ? b.resimVarMi(s.resimId) : false)))
    // `yedegiUygula` yalnız `resimler` anahtarlarına bakıyor; içerik yazılmıyor.
    yedek.resimler = Object.fromEntries(sorular.filter((_, i) => varOlanlar[i]).map((s) => [s.resimId, 'data:,']))
    yedegiDenetimliUygula(yedek, b.saklama)
    return { elenenYanlisSoru: varOlanlar.filter((v) => !v).length }
  }
}

/** Üretim bağımlılıkları (tarayıcı/WebView). */
export async function varsayilanYerelUygulayici(): Promise<GeriYuklemeUygulayici> {
  const { resimOku } = await import('../../resim-depo')
  return yerelUygulayiciOlustur({
    saklama: localStorage,
    oncekiniSakla: (kayit) => set(ONCEKI_YEDEK_ANAHTARI, kayit, oncekiDepo()),
    resimVarMi: async (id) => (await resimOku(id)) !== undefined,
  })
}

