'use client'

import { useId, useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { Ayarlar, Deneme, OkulYili, Sablon } from '@/lib/types'
import { netYaz, tarihYaz } from '@/lib/hesap'
import { bantYaz, siraYaz } from '@/lib/siralama'
import { kapsamYaz } from '@/lib/hedef-net'
import { aytAdaylari, enYeni, obpHesapla, tahminUret, tytAdaylari } from '@/lib/tahmin'
import { BilgiDugmesi, BilgiPenceresi } from '@/components/bilgi'
import { BaslikSatiri, BosDurum, Deger, Kart, Not, Etiket } from '@/components/ui'
import { Rabi } from '@/components/maskot/rabi'

export function SiralamaEkrani({
  denemeler,
  sablonlar,
  okulYillari,
  ayarlar,
}: {
  denemeler: Deneme[]
  sablonlar: Sablon[]
  okulYillari: OkulYili[]
  ayarlar: Ayarlar
}) {
  const tur = ayarlar.puanTuru

  // TYT ve AYT ayrı denemelerden geliyor; seviye tespit iki listede de yok.
  const tytListesi = useMemo(() => tytAdaylari(denemeler, sablonlar), [denemeler, sablonlar])
  const aytListesi = useMemo(() => aytAdaylari(denemeler, sablonlar, tur), [denemeler, sablonlar, tur])

  const [tytId, setTytId] = useState<string>(() => enYeni(tytListesi)?.id ?? '')
  const [aytId, setAytId] = useState<string>(() => enYeni(aytListesi)?.id ?? '')

  const [bilgiAcik, setBilgiAcik] = useState(false)

  const obpSonucu = useMemo(
    () => obpHesapla(okulYillari, ayarlar.elleObp),
    [okulYillari, ayarlar.elleObp],
  )

  const tahmin = useMemo(
    () =>
      tur === null
        ? null
        : tahminUret({
            tytDenemesi: tytListesi.find((d) => d.id === tytId),
            aytDenemesi: aytListesi.find((d) => d.id === aytId),
            sablonlar,
            tur,
            obp: obpSonucu?.obp ?? null,
          }),
    [tytListesi, aytListesi, tytId, aytId, sablonlar, tur, obpSonucu],
  )

  const siralama = tahmin?.siralama
  const bant = siralama && siralama.enIyi !== null && siralama.enKotu !== null
    ? bantYaz(siralama.enIyi, siralama.enKotu)
    : null

  /*
    Alan seçilmemişse hesap yapılmıyor. Puan katsayıları da yerleştirme
    dağılımı da türe bağlı; bir tür varsayıp sayı göstermek, kullanıcının hiç
    söylemediği bir alana göre hesaplanmış bir sıralama göstermek olurdu.
    Boş durum kullanıcıyı ayarlara yollamakla yetiniyor: buradan seçtirmek,
    aynı ayarın iki ayrı yerde durması demekti.
  */
  if (tur === null) {
    return (
      <div>
        <BaslikSatiri arac="siralama" baslik="Sıralama Hesapla" />
        <BosDurum
          simge={<Rabi durum="normal" poz="dusunen" boyut={96} />}
          baslik="Önce alanını seç"
          aciklama="Sıralama tahmini alanına göre hesaplanıyor. Ayarlar › Alanım'dan seçtiğinde burası dolacak."
        />
      </div>
    )
  }

  if (denemeler.length === 0) {
    return (
      <div>
        <BaslikSatiri arac="siralama" baslik="Sıralama Hesapla" />
        <BosDurum
          simge={<Rabi durum="normal" poz="abakuslu" boyut={96} />}
          baslik="Önce bir deneme ekle"
          aciklama={`Sıralama tahmini için bir TYT veya ${tur === 'dil' ? 'YDT' : 'AYT'} denemesi yeterli. İki oturumu da eklersen eksik oturum varsayılmaz. Deneme sekmesinden ekleyebilirsin.`}
        />
      </div>
    )
  }

  return (
    <div>
      <BaslikSatiri arac="siralama" baslik="Sıralama Hesapla" />
      <BilgiPenceresi acik={bilgiAcik} baslik="Bu sayılar hakkında" onKapat={() => setBilgiAcik(false)}>
        <p>
          <strong className="text-foreground">Bu bir tahmindir.</strong>{bant !== null && ' Tek bir sayıya değil, banda bak.'}
        </p>
        {/* ÖSYM adı kaynak olarak geçiyor, marka olarak değil; bağlantısızlık
            cümlesi bunun karşılığı, Hedefim ekranında da var. */}
        <p>
          Rabi ÖSYM ile bağlantılı değildir; sayılar ÖSYM'nin herkese açık yayınlarından
          derlenmiştir.
        </p>
      </BilgiPenceresi>

      <Kart className="mb-3 space-y-3">
        <DenemeSecici
          etiket="TYT denemesi"
          denemeler={tytListesi}
          secili={tytId}
          onSec={setTytId}
        />
        <DenemeSecici
          etiket={tur === 'dil' ? 'YDT denemesi' : 'AYT denemesi'}
          denemeler={aytListesi}
          secili={aytId}
          onSec={setAytId}
        />

        <div className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5 text-sm">
          <span className="text-muted-foreground">OBP</span>
          {obpSonucu ? (
            <span className="rakam font-medium">
              {netYaz(obpSonucu.obp, 0)}
              <span className="ml-1 font-normal text-muted-foreground">
                (diploma {netYaz(obpSonucu.diplomaNotu)})
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">Okul notlarını gir</span>
          )}
        </div>
      </Kart>

      {tahmin === null ? (
        <Not tur="uyari">Hesap için bir TYT ya da {tur === 'dil' ? 'YDT' : 'AYT'} denemesi gerekiyor. Seviye tespit sınavı sıralamaya katılmaz.</Not>
      ) : (
        <>
          {tahmin.kapsam !== 'ikisi' && (
            <Not tur="uyari" className="mb-3">
              Sonuç yalnız {kapsamYaz(tahmin.kapsam, tur)}: öteki sınavda da aynı seviyede
              olduğunu varsaydım. Onun da denemesini ekle, sıran netleşsin.
            </Not>
          )}

          <div className="mb-3 grid grid-cols-2 gap-3">
            <Deger etiket="Tahmini sınav puanı" deger={netYaz(tahmin.sinavPuani)} />
            <Deger
              etiket="Tahmini yerleştirme"
              deger={netYaz(tahmin.yerlestirmePuani)}
              vurgu
              altNot={obpSonucu ? 'OBP dahil' : 'OBP hariç'}
            />
          </div>

          <Kart className="mb-3">
            {/* Tahmin ve ÖSYM notu (i)'de; altta iki kutu hâlinde duruyordu, ekranı
                karıştırıyordu (kullanıcı istedi, 2026-12-16). Başlıkta değil:
                emojinin yanında "Sıralama Hesapla"yı iki satıra bölüyordu. */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-medium">Tahmini sıralama</p>
              <BilgiDugmesi etiket="Bu sayılar hakkında" onClick={() => setBilgiAcik(true)} className="-my-2.5 -mr-3" />
            </div>
            <ul className="space-y-2">
              {tahmin.siralama.yillar.map((yil) => (
                <li key={yil.yil} className="flex items-baseline justify-between gap-2">
                  <span className="text-sm text-muted-foreground">{yil.yil} YKS'de olsaydı</span>
                  <span className="rakam font-display text-lg font-semibold">
                    {yil.tabloDisi ? '—' : `~${siraYaz(yil.siralama)}`}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">Yaklaşık bant</p>
              {bant !== null ? (
                <p className="rakam font-display text-2xl font-semibold text-primary">{bant}</p>
              ) : (
                <>
                  <p className="font-medium">Veri aralığı dışında</p>
                  <p className="text-sm text-muted-foreground">
                    Geçmiş yılların tabloları bu puanı kapsamadığı için sıralama hesaplanamıyor.
                  </p>
                </>
              )}
            </div>
          </Kart>

        </>
      )}
    </div>
  )
}

function DenemeSecici({
  etiket,
  denemeler,
  secili,
  onSec,
}: {
  etiket: string
  denemeler: Deneme[]
  secili: string
  onSec: (id: string) => void
}) {
  const alanId = useId()
  const secilenVar = denemeler.some((d) => d.id === secili)
  const etiketSayilari = new Map<string, number>()
  const gorulen = new Map<string, number>()
  const secenekler = denemeler.map((deneme) => {
    const ad = denemeYaz(deneme)
    etiketSayilari.set(ad, (etiketSayilari.get(ad) ?? 0) + 1)
    return { id: deneme.id, ad }
  })

  return (
    <div>
      <Etiket htmlFor={denemeler.length ? alanId : undefined}>{etiket}</Etiket>
      {denemeler.length === 0 ? (
        <p className="rounded-xl bg-muted/60 px-3 py-2.5 text-sm text-muted-foreground">
          Bu türde kayıtlı deneme yok.
        </p>
      ) : (
        <div className="relative">
          <select
            id={alanId}
            value={secilenVar ? secili : ''}
            onChange={(olay) => onSec(olay.currentTarget.value)}
            className="h-11 w-full appearance-none rounded-xl border border-input bg-background pl-3 pr-9 text-[15px] focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring/40"
          >
            {!secilenVar && <option value="" disabled>Deneme seç</option>}
            {secenekler.map(({ id, ad }) => {
              const sira = (gorulen.get(ad) ?? 0) + 1
              gorulen.set(ad, sira)
              const metin = (etiketSayilari.get(ad) ?? 0) > 1 ? `${ad} · Kayıt ${sira}` : ad
              return <option key={id} value={id}>{metin}</option>
            })}
          </select>
          <ChevronDown size={18} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        </div>
      )}
    </div>
  )
}

function denemeYaz(deneme: Deneme): string {
  return `${deneme.ad} · ${tarihYaz(deneme.tarih)}`
}
