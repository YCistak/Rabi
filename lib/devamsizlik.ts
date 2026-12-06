import { dersYilininKayitlari, devamsizlikOzeti, egitimYili } from './hesap'
import type { Devamsizlik } from './types'
import { tariheCevir } from './utils'

/** Ana kart bugünün, ekleme formu seçilen günün ders yılına bakar. */
export function devamsizlikDonemOzetleri(kayitlar: Devamsizlik[], bugunIso: string, seciliIso: string) {
  const guncelYil = egitimYili(tariheCevir(bugunIso))
  const secilenYil = egitimYili(tariheCevir(seciliIso))
  const guncel = devamsizlikOzeti(dersYilininKayitlari(kayitlar, guncelYil))
  const secilen = secilenYil === guncelYil
    ? guncel
    : devamsizlikOzeti(dersYilininKayitlari(kayitlar, secilenYil))
  return { guncel, secilen }
}
