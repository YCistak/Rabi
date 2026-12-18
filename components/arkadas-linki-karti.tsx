'use client'

/**
 * Arkadaş linkine dokununca çıkan kart: tek iş "İstek gönder". İstek yalnız bu
 * düğmeyle gider, linke dokunmak tek başına bir şey göndermez.
 *
 * Ad ve resim arkadaşın kod belgesinden gelir; kural, adın gerçekten o hesabın
 * kullanıcı adı olmasını ister. Linkin içine ad yazılmaz: başkasının adıyla
 * istek toplanabilirdi. Eski sürümdeki arkadaşın kodunda ad yoksa kod görünür.
 *
 * Davet linki (`/d/`) uygulamayı yalnız açar; burada alınır ve bırakılır.
 */

import { useEffect, useState } from 'react'
import { AltPencere, HarfDairesi } from '@/components/ekranlar/arkadaslar'
import { Rabi } from '@/components/maskot/rabi'
import { Buton, Not } from '@/components/ui'
import { kartDurumu, yenidenDenenir } from '@/lib/arkadas-linki-karti'
import { bekleyenArkadas, type BekleyenArkadas } from '@/lib/bekleyen-arkadas'
import type { KodKarti } from '@/lib/bulut/arayuzler/arkadas'
import { kodGoster } from '@/lib/bulut/arkadas/kod'
import { arkadasServisiAl } from '@/lib/bulut/kablolama'
import { useKimlik } from '@/lib/bulut/kimlik-kolu'
import { useModerasyon } from '@/lib/bulut/moderasyon'
import { useCevrimici } from '@/lib/cevrimici'
import { linkCoz } from '@/lib/davet-linki'
import { linkDinle } from '@/lib/uygulama-linki'

export function ArkadasLinkiKatmani({ acik, hesapEkraninda, onHesap }: { acik: boolean; hesapEkraninda: boolean; onHesap: () => void }) {
  const [kayit, setKayit] = useState<BekleyenArkadas | null>(null)

  useEffect(() => {
    setKayit(bekleyenArkadas.oku())
    return linkDinle((adres) => {
      const l = linkCoz(adres)
      if (!l) return false
      if (l.tur === 'arkadas') {
        const yeni = { kod: l.kod, zaman: Date.now(), hesapBekliyor: false }
        bekleyenArkadas.yaz(yeni)
        setKayit(yeni)
      }
      return true
    })
  }, [])

  // Hesap açılırken kart sökülür; ekrandan çıkınca oturum ve profil baştan okunur.
  if (!acik || !kayit || (hesapEkraninda && kayit.hesapBekliyor)) return null
  return (
    <LinkKarti
      key={`${kayit.kod}:${kayit.zaman}`}
      kayit={kayit}
      onKapat={() => {
        bekleyenArkadas.sil()
        setKayit(null)
      }}
      onHesap={() => {
        const yeni = { ...kayit, hesapBekliyor: true }
        bekleyenArkadas.yaz(yeni)
        setKayit(yeni)
        onHesap()
      }}
    />
  )
}

function LinkKarti({ kayit, onKapat, onHesap }: { kayit: BekleyenArkadas; onKapat: () => void; onHesap: () => void }) {
  const kimlik = useKimlik()
  const moderasyon = useModerasyon()
  const cevrimici = useCevrimici()
  const uid = kimlik.kullanici?.uid ?? null
  const dogrulandi = kimlik.cevrimiciKullanilabilir
  const [kendiKodum, setKendiKodum] = useState<string | null | undefined>(undefined)
  const [kisi, setKisi] = useState<KodKarti | 'yok' | 'kapali' | Record<string, never> | undefined>(undefined)
  const [mesgul, setMesgul] = useState(false)
  const [sonuc, setSonuc] = useState<{ tur: 'bilgi' | 'tehlike'; metin: string; bitti: boolean } | null>(null)

  useEffect(() => {
    setKendiKodum(undefined)
    setKisi(undefined)
    if (!uid || !dogrulandi || !cevrimici) return
    let iptal = false
    void (async () => {
      const s = await arkadasServisiAl(uid, () => true)
      const p = await s?.profilOku()
      if (iptal) return
      const kendi = p?.tamam ? (p.deger?.kod ?? null) : 'hata'
      setKendiKodum(kendi)
      if (!s || kendi === null || kendi === 'hata' || kendi === kayit.kod) return
      const k = await s.kodKarti(kayit.kod)
      if (iptal) return
      if (k.tamam) setKisi(k.deger)
      // Ad okunamadıysa kart kodla açılır; istek yine gönderilebilir.
      else setKisi(k.hata.kod === 'bulunamadi' ? 'yok' : k.hata.kod === 'yetki' ? 'kapali' : {})
    })().catch(() => !iptal && setKendiKodum('hata'))
    return () => {
      iptal = true
    }
  }, [uid, dogrulandi, cevrimici, kayit.kod])

  const durum = kartDurumu({
    cevrimici,
    oturumHazir: kimlik.hazir,
    hesapVar: uid !== null,
    dogrulandi,
    askida: moderasyon.askida,
    yeniAdGerek: moderasyon.adDegistirmeZorunlu,
    kendiKodum,
    linkKodu: kayit.kod,
    kisi,
  })
  const arkadas = typeof kisi === 'object' && 'kullaniciAdi' in kisi ? (kisi as KodKarti) : null
  // "Hesap aç"tan sonra kart her açılışta yeniden sormaz, hesap hazır olunca gelir.
  if (kayit.hesapBekliyor && (durum.tur === 'hesap' || durum.tur === 'bekle' || !cevrimici)) return null

  async function gonder() {
    if (!uid || mesgul) return
    setMesgul(true)
    setSonuc(null)
    try {
      const s = await arkadasServisiAl(uid, () => true)
      const r = await s?.kodlaIstekGonder(kayit.kod)
      if (!r) setSonuc({ tur: 'tehlike', metin: 'Çevrimiçi servis hazır değil. Tekrar dene.', bitti: false })
      else if (r.tamam) setSonuc({ tur: 'bilgi', metin: 'İstek gönderildi. Kabul edince arkadaş olursunuz.', bitti: true })
      else setSonuc({ tur: r.hata.kod === 'zatenVar' ? 'bilgi' : 'tehlike', metin: r.hata.message, bitti: !yenidenDenenir(r.hata.kod) })
    } catch {
      setSonuc({ tur: 'tehlike', metin: 'İstek gönderilemedi. Tekrar dene.', bitti: false })
    } finally {
      setMesgul(false)
    }
  }

  const gonderilebilir = (durum.tur === 'gonder' || durum.tur === 'bekle') && !sonuc?.bitti
  return (
    <div className="relative z-[70]">
      <AltPencere etiket="Arkadaşlık isteği" onKapat={onKapat}>
        <div className="space-y-3 px-2 pb-1 text-center">
          <div className="flex justify-center">
            {arkadas?.kullaniciAdi ? (
              <HarfDairesi ad={arkadas.kullaniciAdi} resim={arkadas.resim} className="size-24 text-[38px]" />
            ) : (
              <Rabi poz="kucak-acan" boyut={120} />
            )}
          </div>
          <div>
            <h2 className="text-[21px] font-extrabold break-words">{arkadas?.kullaniciAdi ? `@${arkadas.kullaniciAdi}` : 'Arkadaş olun'}</h2>
            {!arkadas?.kullaniciAdi && <p className="rakam mt-0.5 text-[15px] font-bold tracking-[0.06em] text-muted-foreground">{kodGoster(kayit.kod)}</p>}
          </div>
          {durum.tur === 'gonder' && !sonuc && (
            <p className="text-[15px] font-semibold text-balance text-muted-foreground">Kabul edince birbirinizin çalışmasını görürsünüz.</p>
          )}
          {(durum.tur === 'bilgi' || durum.tur === 'hesap') && !sonuc && <p className="text-[15px] font-semibold text-balance text-muted-foreground">{durum.metin}</p>}
          <div role="status">{sonuc && <Not tur={sonuc.tur}>{sonuc.metin}</Not>}</div>
          {gonderilebilir && (
            <Buton className="h-12 w-full rounded-2xl" disabled={mesgul || durum.tur === 'bekle'} onClick={() => void gonder()}>
              {mesgul || durum.tur === 'bekle' ? 'Bekle…' : 'İstek gönder'}
            </Buton>
          )}
          {durum.tur === 'hesap' && (
            <Buton className="h-12 w-full rounded-2xl" onClick={onHesap}>
              {durum.dugme}
            </Buton>
          )}
          <Buton bicim="hayalet" className="h-12 w-full rounded-2xl" onClick={onKapat}>
            {sonuc?.bitti || durum.tur === 'bilgi' ? 'Tamam' : 'Şimdi değil'}
          </Buton>
        </div>
      </AltPencere>
    </div>
  )
}
