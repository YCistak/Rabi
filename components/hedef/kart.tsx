'use client'

import type { Hedef, PuanTuru } from '@/lib/types'
import { geriSayim } from '@/lib/sinav-tarihi'
import { siraYaz } from '@/lib/siralama'
import { KATALOG_VERI_YILI, bolumBul, universiteBul } from '@/lib/hedef-katalog'
import {
  hedefNeti,
  kapsamYaz,
  tahminiSira,
  type NetDurumu,
  type OturumNeti,
} from '@/lib/hedef-net'
import { Buton } from '@/components/ui'
import { BilgiDugmesi } from '@/components/hedef/bilgi'
import { Rabi } from '@/components/maskot/rabi'
import { cn } from '@/lib/utils'

export const PUAN_TURU_ADI: Record<PuanTuru, string> = {
  say: 'Sayısal',
  ea: 'Eşit Ağırlık',
  soz: 'Sözel',
  dil: 'Dil',
}

/**
 * Hedef Kartı: kazanılacak üniversitenin öğrenci kartı. Beş bilgi veriyor (kullanıcı
 * istedi, 2026-12-16): TYT'de ve AYT'de kaç net artmalı, hedef sıra, şu anki sıra,
 * kalan süre. Denemesi olmayan oturumun neti yazılmıyor.
 */
export function HedefKarti({
  hedef,
  ad,
  alan,
  durum,
  bugunIso,
  sinif,
  onDenemeEkle,
  onBilgi,
}: {
  hedef: Hedef
  ad: string
  /** Öğrencinin kendi alanı; tahminî sıra yalnız bu puan türünde geçerli. */
  alan: PuanTuru | null
  durum: NetDurumu | null
  bugunIso: string
  sinif: number
  onDenemeEkle: () => void
  onBilgi: () => void
}) {
  const universite = universiteBul(hedef.universite)
  const program = bolumBul(universite, hedef.bolum)
  const sayim = geriSayim(bugunIso, sinif)
  const hedefSira = hedef.basariSirasi

  const kalan = kalanHesapla({ hedef, alan, durum })

  return (
    <div className="space-y-3">
      <section
        aria-label="Hedef kartı"
        className="golge-kart overflow-hidden rounded-3xl bg-card text-card-foreground"
      >
        <div className="flex items-center justify-between gap-3 bg-primary-derin px-4.5 py-2.5 text-white">
          <p className="min-w-0 text-sm font-extrabold">{hedef.universite || 'Hedefim'}</p>
          <p className="rakam shrink-0 text-[13px] font-extrabold text-white/90">
            {sayim.takvim.yil}
          </p>
        </div>

        <div className="flex gap-4 px-4.5 py-4">
          <div className="flex h-26 w-21 shrink-0 items-end justify-center overflow-hidden rounded-xl bg-primary-soft pb-1">
            <Rabi poz="cantali" boyut={80} etiket="okul çantasıyla" />
          </div>
          <div className="min-w-0 flex-1">
            {ad.trim() !== '' && (
              <div className="mb-2">
                <p className="text-xs font-semibold text-muted-foreground">Öğrenci</p>
                <p className="truncate text-base leading-tight font-extrabold">{ad}</p>
              </div>
            )}
            <p className="text-xs font-semibold text-muted-foreground">Bölüm</p>
            <p className="text-lg leading-tight font-extrabold">{hedef.bolum}</p>
            <p className="mt-0.5 text-[12.5px] font-semibold text-muted-foreground">
              {[PUAN_TURU_ADI[hedef.puanTuru], universite?.sehir].filter(Boolean).join(', ')}
            </p>
          </div>
        </div>

        <div className="border-t-2 border-dashed border-border px-4.5 pt-3 pb-4">
          <KalanBolumu kalan={kalan} onDenemeEkle={onDenemeEkle} onBilgi={onBilgi} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        {kalan.tur === 'net' && (
          <Kutu
            etiket="Şu anki sıran"
            deger={`~${siraYaz(kalan.siram)}`}
            alt={kalan.kapsam}
            ton={kalan.yetiyor ? 'text-success' : undefined}
          />
        )}
        {hedefSira !== null && (
          <Kutu
            etiket="Hedef sıra"
            deger={siraYaz(hedefSira)}
            // Elle değiştirilmiş sayıya kataloğun yılını yazmak yanlış olurdu.
            alt={
              program?.basariSirasi === hedefSira
                ? `${KATALOG_VERI_YILI} yerleşenleri`
                : 'senin girdiğin'
            }
          />
        )}
        <Kutu
          etiket="Kalan süre"
          deger={sayim.kalanGun === 0 ? 'Bugün' : `${sayim.kalanGun} gün`}
          alt={sayim.kalanGun >= 7 ? `${Math.floor(sayim.kalanGun / 7)} hafta` : undefined}
          // Kutu sayısı tek kalınca satırı doldursun.
          className={kalan.tur === 'net' || hedefSira === null ? 'col-span-2' : undefined}
        />
      </div>
    </div>
  )
}

type Kalan =
  | { tur: 'not'; baslik: string; metin: string; denemeEkle?: boolean }
  | {
      tur: 'net'
      siram: number
      kapsam: string
      oturumlar: OturumNeti[]
      yetiyor: boolean
      not: string | null
    }

/** Kartın alt bölümünde ne yazacağı; hesap kurulamıyorsa neyin eksik olduğu. */
function kalanHesapla({
  hedef,
  alan,
  durum,
}: {
  hedef: Hedef
  alan: PuanTuru | null
  durum: NetDurumu | null
}): Kalan {
  if (hedef.basariSirasi === null) {
    return {
      tur: 'not',
      baslik: 'Başarı sırası eksik',
      metin: 'Hedefi değiştir’den sırayı girersen ne kadar kaldığını yazarım.',
    }
  }
  if (alan === null) {
    return {
      tur: 'not',
      baslik: 'Alanını seçmedin',
      metin: 'Ayarlar’dan alanını seç, sıranı ona göre hesaplayayım.',
    }
  }
  if (hedef.puanTuru !== alan) {
    return {
      tur: 'not',
      baslik: 'Bu bölüm alanının dışında',
      metin: `Sıranı ${PUAN_TURU_ADI[alan]} için hesaplıyorum, bu bölümle karşılaştıramam.`,
    }
  }
  const ikinci = alan === 'dil' ? 'YDT' : 'AYT'
  if (durum === null) {
    return {
      tur: 'not',
      baslik: 'Ne kadar kaldığını görelim',
      metin: `TYT ya da ${ikinci} denemesi ekle, sıranı hesaplayayım. Seviye tespit sınavı sıralamaya katılmaz.`,
      denemeEkle: true,
    }
  }
  const siram = tahminiSira(durum)
  const { oturumlar, ulasilir } = hedefNeti(durum, hedef.basariSirasi)
  return {
    tur: 'net',
    siram,
    kapsam: kapsamYaz(durum.kapsam, alan),
    oturumlar,
    yetiyor: siram <= hedef.basariSirasi,
    // Tek not: sayıyı en çok değiştirecek eksik önce.
    not:
      durum.kapsam !== 'ikisi'
        ? `${durum.kapsam === 'tyt' ? ikinci : 'TYT'} denemesi ekleyince onun netini de yazarım.`
        : durum.obp === null
          ? 'Diploma notunu girersen daha az net gerekebilir.'
          : ulasilir
            ? null
            : 'Bu sıra için neredeyse bütün soruları doğru yapman gerekiyor.',
  }
}

function KalanBolumu({
  kalan,
  onDenemeEkle,
  onBilgi,
}: {
  kalan: Kalan
  onDenemeEkle: () => void
  onBilgi: () => void
}) {
  const baslik =
    kalan.tur === 'not'
      ? kalan.baslik
      : kalan.yetiyor
        ? 'Tahminî sıran bu karta yetiyor'
        : 'Bu kartı almak için'
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p
          className={cn(
            'text-[14.5px] font-extrabold',
            kalan.tur === 'net' && kalan.yetiyor && 'text-success',
          )}
        >
          {baslik}
        </p>
        <BilgiDugmesi onClick={onBilgi} className="-my-1.5 -mr-2" />
      </div>
      {kalan.tur === 'not' ? (
        <>
          <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">{kalan.metin}</p>
          {kalan.denemeEkle && (
            <Buton className="mt-3 w-full" onClick={onDenemeEkle}>
              Deneme ekle
            </Buton>
          )}
        </>
      ) : (
        <>
          <div className="mt-2 space-y-3.5">
            {kalan.oturumlar.map((o) => (
              <OturumCubugu key={o.ad} oturum={o} yetiyor={kalan.yetiyor} />
            ))}
          </div>
          {kalan.not && (
            <p className="mt-3 text-[12.5px] font-semibold text-muted-foreground">{kalan.not}</p>
          )}
        </>
      )}
    </>
  )
}

/** "TYT netini ~18 artır" ve altında şimdiki netten gereken nete çubuk. */
function OturumCubugu({ oturum, yetiyor }: { oturum: OturumNeti; yetiyor: boolean }) {
  // Yazılan üç sayı birbirini tutsun: eksik, yuvarlanmış ikisinin farkı. Tersi
  // (toplamı almak) 120 soruluk TYT'de "Gereken 121" yazdırıyordu.
  const simdi = Math.round(oturum.simdi)
  const eksik = yetiyor ? 0 : Math.max(1, Math.round(oturum.simdi + oturum.eksik) - simdi)
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[13.5px] font-bold">
          {yetiyor ? `${oturum.ad} netin yeterli` : `${oturum.ad} netini artır`}
        </p>
        {!yetiyor && (
          <p className="rakam text-[19px] leading-none font-black text-primary">~{eksik} net</p>
        )}
      </div>
      <div aria-hidden className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full', yetiyor ? 'bg-success-dolu' : 'bg-primary-dolu')}
          style={{ width: `${yetiyor ? 100 : Math.max(0, (simdi / (simdi + eksik)) * 100)}%` }}
        />
      </div>
      <div className="rakam mt-1 flex justify-between text-[12.5px] font-bold text-muted-foreground">
        <span>Şu an {simdi}</span>
        {!yetiyor && <span>Gereken ~{simdi + eksik}</span>}
      </div>
    </div>
  )
}

function Kutu({
  etiket,
  deger,
  alt,
  ton,
  className,
}: {
  etiket: string
  deger: string
  alt?: string
  ton?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'golge-kart flex min-w-0 flex-col justify-center rounded-[20px] bg-card px-4 py-3.5',
        className,
      )}
    >
      <p className="text-[13px] font-semibold text-muted-foreground">{etiket}</p>
      <p
        className={cn(
          'rakam mt-0.5 font-display leading-tight font-black tracking-tight',
          // Alt yazısı olmayan kutuda sayı boşluğu dolduruyor; 360 px'te de tek satır.
          alt ? 'text-[26px] max-[374px]:text-[23px]' : 'text-[31px]',
          ton,
        )}
      >
        {deger}
      </p>
      {alt && <p className="text-[12.5px] font-semibold text-muted-foreground">{alt}</p>}
    </div>
  )
}
