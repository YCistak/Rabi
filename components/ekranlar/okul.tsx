'use client'

import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import type { Ayarlar, OkulYili } from '@/lib/types'
import {
  elleObpKilitliMi,
  ILK_SINIF,
  mezunMu,
  netYaz,
  NOT_EN_COK,
  obpSonucu,
  obpTahmini,
  ORTAOGRETIM_YIL_SAYISI,
  sayiSuz,
  yilNotuSonrasiElleObp,
  yilSayisiYaz,
  type ObpSonucu,
} from '@/lib/hesap'
import { cn, yeniId } from '@/lib/utils'
import { Alan, BaslikSatiri, Buton, Deger, Kart, Not } from '@/components/ui'

/**
 * Okul notları.
 *
 * Sistem bilerek tek sayıya indirildi: her ders için yazılı/sözlü/proje girmek
 * yerine yıl başına **bir** ortalama yazılıyor. Öğrenci karnesindeki sayıyı zaten
 * biliyor; on beş dersin notunu tek tek girmek aynı sonucu daha çok emekle
 * veriyordu (ve yarım kalırsa yanlış veriyordu).
 */
export function OkulEkrani({
  yillar,
  setYillar,
  ayarlar,
  setAyarlar,
  hazir,
}: {
  yillar: OkulYili[]
  setYillar: (guncelleyici: (onceki: OkulYili[]) => OkulYili[]) => boolean | void
  ayarlar: Ayarlar
  setAyarlar: (guncelleyici: (onceki: Ayarlar) => Ayarlar) => boolean | void
  hazir: boolean
}) {
  const mezun = mezunMu(ayarlar.buYilSinif)
  const obp = useMemo(
    () => obpSonucu(yillar, ayarlar.elleObp),
    [yillar, ayarlar.elleObp],
  )
  // Bildirilen OBP, yıl sonu notlarının girildiği anlamına gelmez.
  const notlardanObp = useMemo(() => obpTahmini(yillar), [yillar])
  const elleGirildi = ayarlar.elleObp !== null
  const elleKilitli = elleObpKilitliMi(yillar, ayarlar.elleObp)

  // 9'dan bu yılki sınıfa kadar. Henüz okunmamış sınıflar gösterilmiyor.
  // 9'dan bu yılki sınıfa kadar; mezunda dördü birden görünüyor.
  const siniflar = useMemo(() => {
    const son = Math.max(ILK_SINIF, Math.min(12, ayarlar.buYilSinif))
    return Array.from({ length: son - ILK_SINIF + 1 }, (_, i) => ILK_SINIF + i)
  }, [ayarlar.buYilSinif])

  const yilBul = (sinif: number) => yillar.find((y) => y.sinif === sinif)

  const notuYaz = (sinif: number, metin: string): boolean => {
    const temiz = metin.replace(',', '.').trim()
    const girilen = temiz === '' ? null : Number(temiz)
    // Ondalık ayıracı tek başına geçici metindir, depoya yazılmaz.
    if (girilen !== null && !Number.isFinite(girilen)) return true

    const kaydedildi = setYillar((onceki) => {
      const kalan = onceki.filter((y) => y.sinif !== sinif)
      if (girilen === null) return kalan

      const mevcut = onceki.find((y) => y.sinif === sinif)
      return [
        ...kalan,
        {
          id: mevcut?.id ?? yeniId(),
          sinif,
          ortalama: Math.min(NOT_EN_COK, Math.max(0, girilen)),
        },
      ].sort((a, b) => a.sinif - b.sinif)
    })
    if (kaydedildi === false) return false

    // Not gerçekten yazılmadan eski elle OBP silinirse iki değer de
    // kaybolabilir. İkinci yazım da başarılı olana dek hata görünür kalsın.
    if (ayarlar.elleObp !== null && yilNotuSonrasiElleObp(ayarlar.elleObp, girilen) === null) {
      return setAyarlar((onceki) => ({ ...onceki, elleObp: null })) !== false
    }
    return true
  }

  if (!hazir) return <div className="h-40 animate-pulse rounded-2xl bg-muted" />

  return (
    <div>
      <BaslikSatiri arac="okul" baslik="Okul Notları" />

      <Kart className="mb-3 border-primary/30 bg-primary-soft/50">
        {/* Elle girilen puan tahmin değil; başlık da öyle demiyor. */}
        <p className="text-sm font-medium text-muted-foreground">
          {elleGirildi ? 'OBP’n' : 'OBP tahmini'}
        </p>
        <p className="font-display text-5xl font-semibold text-primary">
          {obp ? netYaz(obp.obp, obp.obp % 1 === 0 ? 0 : 2) : '—'}
        </p>
        {obp ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {elleGirildi
              ? `Kendin girdin; diploma notu ${netYaz(obp.diplomaNotu)} olarak geri hesaplandı.`
              : `Diploma notu ${netYaz(obp.diplomaNotu)} × 5. ${
                  obp.tamMi
                    ? 'Dört yılın hepsi yıl sonu notuyla girili — tahmin değil, gerçek OBP.'
                    : aciklama(obp.girilenYil)
                }`}
          </p>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">
            {mezun
              ? 'OBP’ni biliyorsan doğrudan yaz, bilmiyorsan yıl ortalamalarını gir.'
              : 'Aşağıya yıl ortalamalarını yazdığında burada hesaplanır.'}
          </p>
        )}
      </Kart>

      {/* Doğrudan OBP yalnızca mezuna soruluyor: okuyan öğrencinin OBP'si zaten
          kesinleşmemiş oluyor, oraya bir sayı yazdırmak yanlış bir kesinlik
          duygusu verirdi. Mezun ise puanını ÖSYM'den biliyor ve nakil, sınıf
          tekrarı gibi durumlarda o sayı okul ortalamalarından ayrışabiliyor. */}
      {mezun && (
        <ElleObpKarti
          // Kilit açılıp kapanırken yerel metin sıfırdan başlasın.
          key={elleKilitli ? 'kilitli' : 'acik'}
          kilitli={elleKilitli}
          deger={ayarlar.elleObp}
          onDegis={(yeni) => setAyarlar((onceki) => ({ ...onceki, elleObp: yeni })) !== false}
        />
      )}

      <div className="mb-4 grid grid-cols-2 gap-3">
        <Deger
          etiket="Diploma notu"
          deger={obp ? netYaz(obp.diplomaNotu) : '—'}
          altNot="100 üzerinden"
        />
        <Deger
          etiket="Girilen yıl"
          deger={`${notlardanObp?.girilenYil ?? 0} / ${ORTAOGRETIM_YIL_SAYISI}`}
          altNot={yilAltNotu(notlardanObp, elleGirildi)}
        />
      </div>

      <p className="mb-2 font-display text-lg font-semibold">
        {mezun ? 'Yıl sonu notların' : 'Yıl ortalamaların'}
      </p>

      <ul className="space-y-2">
        {siniflar.map((sinif) => (
          <li key={sinif}>
            <YilSatiri
              sinif={sinif}
              yil={yilBul(sinif)}
              onDegis={(metin) => notuYaz(sinif, metin)}
            />
          </li>
        ))}
      </ul>

    </div>
  )
}

/** OBP'nin neden tahmin olduğunu anlatan cümle: tek sebep kaldı, eksik yıl. */
function aciklama(girilen: number): string {
  return `Dört yılın ${yilSayisiYaz(girilen)} girili; bu yüzden sonuç bir tahmin.`
}

/** "Girilen yıl" kutusunun alt notu. */
function yilAltNotu(obp: ObpSonucu | null, elleGirildi: boolean): string {
  if (obp?.tamMi) return 'dört yıl tamam'
  if (elleGirildi) return 'OBP doğrudan girildi'
  if (!obp) return 'henüz not girilmedi'
  return 'eksik yıllar tahmin edilir'
}

function YilSatiri({
  sinif,
  yil,
  onDegis,
}: {
  sinif: number
  yil: OkulYili | undefined
  onDegis: (metin: string) => boolean
}) {
  // Yazarken serbest bırakmak için yerel metin; boş bırakılabilsin diye
  // doğrudan sayıya bağlanmıyor ("9" yazarken 9'a kırpılmasın).
  const [metin, setMetin] = useState(yil ? String(yil.ortalama) : '')
  const [kayitHatasi, setKayitHatasi] = useState(false)
  const yaz = (yeni: string) => {
    setMetin(yeni)
    setKayitHatasi(!onDegis(yeni))
  }

  const dolu = metin.trim() !== ''

  return (
    <>
      <div
        className={cn(
          'flex items-center gap-3 rounded-2xl border p-3',
          dolu ? 'border-primary/40 bg-primary/8' : 'border-border bg-card',
        )}
      >
        <div className="min-w-0 flex-1">
          <p className="font-medium">{sinif}. sınıf</p>
          <p className="text-xs text-muted-foreground">yıl sonu notun</p>
        </div>

        <Alan
          inputMode="decimal"
          value={metin}
          onChange={(e) => {
            // Sınırı aşan tuş yok sayılıyor: kayıt 100'e kırpılırken ekranda 105
            // kalması, hesapta kullanılmayan bir sayıyı gösteriyordu.
            const temiz = sayiSuz(e.target.value, NOT_EN_COK)
            if (temiz === null) return
            yaz(temiz)
          }}
          placeholder="—"
          aria-label={`${sinif}. sınıf yıl sonu notu`}
          className="rakam h-11 w-24 shrink-0 text-center text-lg font-semibold focus:placeholder:text-transparent"
        />

        {dolu && (
          <button
            type="button"
            onClick={() => yaz('')}
            aria-label={`${sinif}. sınıf notunu sil`}
            className="-ml-1 shrink-0 rounded-full p-1.5 text-muted-foreground active:bg-muted"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </div>
      {kayitHatasi && (
        <KayitHatasi etiket={`${sinif}. sınıf notunu tekrar kaydet`} onTekrar={() => yaz(metin)} />
      )}
    </>
  )
}

/** Kaydedilemeyen metin alanda kalır, yeniden yazmak gerekmesin. */
function KayitHatasi({ etiket, onTekrar }: { etiket: string; onTekrar: () => void }) {
  return (
    <div className="mt-2 flex items-center justify-between gap-2">
      <p role="alert" className="text-sm text-danger">Değişiklik kaydedilemedi.</p>
      <Buton type="button" bicim="ikincil" boy="kucuk" aria-label={etiket} onClick={onTekrar}>
        Tekrar dene
      </Buton>
    </div>
  )
}

/**
 * Doğrudan OBP girişi (yalnız mezun).
 *
 * Yıl notlarını silmiyor, yalnızca önüne geçiyor: kullanıcı buradaki sayıyı
 * temizlediğinde notlarından hesaplanan tahmine geri dönülüyor. Alt sınır 250,
 * üst sınır 500 — ÖSYM'nin OBP aralığı; arada olmayan bir sayı yazılırsa
 * kırpılıyor ve bu ekranda söyleniyor.
 */
function ElleObpKarti({
  kilitli,
  deger,
  onDegis,
}: {
  kilitli: boolean
  deger: number | null
  onDegis: (yeni: number | null) => boolean
}) {
  const [metin, setMetin] = useState(deger === null ? '' : String(deger))
  const [kayitHatasi, setKayitHatasi] = useState(false)

  const yaz = (ham: string) => {
    const temiz = ham.replace(',', '.').replace(/[^0-9.]/g, '').slice(0, 6)
    setMetin(temiz)
    if (temiz === '') {
      setKayitHatasi(!onDegis(null))
      return
    }
    const sayi = Number(temiz)
    setKayitHatasi(Number.isFinite(sayi) && !onDegis(sayi))
  }

  const sayi = Number(metin)
  const aralikDisi = metin !== '' && Number.isFinite(sayi) && (sayi < 250 || sayi > 500)

  return (
    <Kart className="mb-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">OBP’ni biliyorsan</p>
          <p className="text-xs text-muted-foreground">
            {kilitli
              ? 'Yıl sonu notlarından hesaplanıyor.'
              : 'Doğrudan yaz; yıl notlarından hesaplamam gerekmez.'}
          </p>
        </div>

        <Alan
          inputMode="decimal"
          value={metin}
          onChange={(e) => yaz(e.target.value)}
          placeholder="—"
          aria-label="Elle girilen OBP"
          disabled={kilitli}
          className="rakam h-11 w-24 shrink-0 text-center text-lg font-semibold focus:placeholder:text-transparent disabled:cursor-not-allowed disabled:opacity-50"
        />

        {!kilitli && metin !== '' && (
          <button
            type="button"
            onClick={() => yaz('')}
            aria-label="Girdiğin OBP'yi sil"
            className="-ml-1 shrink-0 rounded-full p-1.5 text-muted-foreground active:bg-muted"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </div>

      {kayitHatasi && <KayitHatasi etiket="OBP değerini tekrar kaydet" onTekrar={() => yaz(metin)} />}
      {aralikDisi && !kayitHatasi && (
        <Not className="mt-3">OBP 250 ile 500 arasında olur; girdiğin sayı bu aralığa çekildi.</Not>
      )}
    </Kart>
  )
}
