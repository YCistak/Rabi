'use client'

import type { Hedef, PuanTuru } from '@/lib/types'
import { geriSayim } from '@/lib/sinav-tarihi'
import { siraYaz } from '@/lib/siralama'
import { KATALOG_VERI_YILI, bolumBul, universiteBul } from '@/lib/hedef-katalog'
import { eksikOturum, haftalikNet, hedefNeti, type NetDurumu } from '@/lib/hedef-net'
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

const OTURUM_ADI = { tyt: 'TYT', ayt: 'AYT', ydt: 'YDT' } as const

/**
 * Hedef Kartı: kazanılacak üniversitenin öğrenci kartı, altında dört kutu
 * (kullanıcı seçti, 2026-12-16). Eskiden yalnızca "174.993 sıra uzaktasın"
 * yazıyordu; öğrencinin elinde tutabildiği ölçü net, o yüzden kart sırayı nete
 * çeviriyor.
 */
export function HedefKarti({
  hedef,
  ad,
  alan,
  siram,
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
  siram: number | null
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

  const kalan = kalanHesapla({ hedef, alan, siram, durum })
  // Haftalık net yoksa (son iki hafta, hesap tutmuyor, sıra yetiyor) kutu farkı yazıyor.
  const haftalik = kalan.tur === 'net' ? haftalikNet(kalan.eksik, sayim.kalanGun) : null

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
        {kalan.tur !== 'not' && (
          <Kutu etiket="Şu anki sıran" deger={`~${siraYaz(kalan.siram)}`} alt="son denemene göre" />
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
          className={hedefSira === null ? 'col-span-2' : undefined}
        />
        {kalan.tur !== 'not' &&
          (haftalik !== null ? (
            <Kutu
              etiket="Haftada"
              deger={`+${haftalik.toLocaleString('tr-TR')} net`}
              alt="artarsan yetişiyorsun"
              ton="text-primary"
            />
          ) : kalan.tur === 'yetiyor' ? (
            <Kutu etiket="Öndesin" deger={siraYaz(kalan.fark)} alt="sıra" ton="text-success" />
          ) : (
            <Kutu etiket="Aradaki fark" deger={siraYaz(kalan.fark)} alt="sıra" ton="text-primary" />
          ))}
      </div>
    </div>
  )
}

type Kalan =
  | { tur: 'not'; baslik: string; metin: string; denemeEkle?: boolean }
  | { tur: 'yetiyor'; siram: number; fark: number }
  | { tur: 'sira'; siram: number; fark: number; diplomaYok: boolean }
  | { tur: 'net'; siram: number; fark: number; simdi: number; eksik: number }

/** Kartın alt bölümünde ne yazacağı; hesap kurulamıyorsa neyin eksik olduğu. */
function kalanHesapla({
  hedef,
  alan,
  siram,
  durum,
}: {
  hedef: Hedef
  alan: PuanTuru | null
  siram: number | null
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
  if (durum === null || siram === null) {
    return {
      tur: 'not',
      baslik: 'Ne kadar kaldığını görelim',
      metin: 'Bir deneme ekle, sıranı hesaplayayım.',
      denemeEkle: true,
    }
  }
  const fark = siram - hedef.basariSirasi
  if (fark <= 0) return { tur: 'yetiyor', siram, fark: -fark }

  // Bir oturumun netleri sıfır sayılmışsa sıra da net de gerçeğin çok uzağında.
  const eksik = eksikOturum(durum)
  if (eksik !== null) {
    return {
      tur: 'not',
      baslik: `${OTURUM_ADI[eksik]} denemen eksik`,
      metin: `Bir ${OTURUM_ADI[eksik]} denemesi ekle, kaç net kaldığını yazayım.`,
      denemeEkle: true,
    }
  }
  const net = hedefNeti(durum, hedef.basariSirasi)
  if (net === null) return { tur: 'sira', siram, fark, diplomaYok: durum.obp === null }
  return { tur: 'net', siram, fark, simdi: net.simdi, eksik: net.eksik }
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
  if (kalan.tur === 'not') {
    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[14.5px] font-extrabold">{kalan.baslik}</p>
          <BilgiDugmesi onClick={onBilgi} className="-my-1.5 -mr-2" />
        </div>
        <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">{kalan.metin}</p>
        {kalan.denemeEkle && (
          <Buton className="mt-3 w-full" onClick={onDenemeEkle}>
            Deneme ekle
          </Buton>
        )}
      </>
    )
  }

  // Yazılan üç sayı birbirini tutsun: gereken, yuvarlanmış ikisinin toplamı.
  const simdi = kalan.tur === 'net' ? Math.round(kalan.simdi) : 0
  const eksik = kalan.tur === 'net' ? Math.max(1, Math.round(kalan.eksik)) : 0

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p
          className={cn(
            'rakam text-[14.5px] font-extrabold',
            kalan.tur === 'yetiyor' && 'text-success',
          )}
        >
          {kalan.tur === 'net'
            ? `Bu kartı almana ~${eksik} net kaldı`
            : kalan.tur === 'sira'
              ? `Bu kartı almana ~${siraYaz(kalan.fark)} sıra kaldı`
              : 'Tahminî sıran bu karta yetiyor'}
        </p>
        <BilgiDugmesi onClick={onBilgi} className="-my-1.5 -mr-2" />
      </div>
      {kalan.tur === 'sira' ? (
        <p className="mt-0.5 text-[13px] font-semibold text-muted-foreground">
          {kalan.diplomaYok
            ? 'Diploma notunu girersen kaç net kaldığını da hesaplarım.'
            : 'Yeni deneme ekledikçe bu sayıyı güncellerim.'}
        </p>
      ) : (
        <>
          <div aria-hidden className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                'h-full rounded-full',
                kalan.tur === 'net' ? 'bg-primary-dolu' : 'bg-success-dolu',
              )}
              style={{
                width: kalan.tur === 'net' ? `${(simdi / (simdi + eksik)) * 100}%` : '100%',
              }}
            />
          </div>
          {kalan.tur === 'net' && (
            <div className="rakam mt-1.5 flex justify-between text-[12.5px] font-bold text-muted-foreground">
              <span>{simdi} net</span>
              <span>~{simdi + eksik} net</span>
            </div>
          )}
        </>
      )}
    </>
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
