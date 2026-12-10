import type { LucideIcon } from 'lucide-react'
import { GeriDugmesi, useGeriEylemi } from '@/components/ui'
import { programDersi, type BankaDersi } from '@/lib/soru-bankasi/ders'
import { cn } from '@/lib/utils'

/**
 * Ders rengi değişkenleri: bir kutunun içindeki her parça (`--d`, `--d-koyu`,
 * `--d-ok`…) aynı dersin tonunu okur. Renk derse aittir (Edebiyat →
 * `turkce` ailesi); değerler tema değişkenlerinden geldiği için iki temada da
 * doğru.
 */
export function dersStili(ders: BankaDersi): React.CSSProperties {
  const renk = programDersi(ders)
  return {
    '--d': `var(--konu-${renk})`,
    '--d-kenar': `var(--konu-${renk}-kenar)`,
    '--d-koyu': `var(--konu-${renk}-koyu)`,
    '--d-ok': `var(--konu-${renk}-ok)`,
    '--d-dolgu': `var(--konu-${renk}-dolgu)`,
    '--d-kart': `var(--konu-${renk}-kart)`,
  } as React.CSSProperties
}

/**
 * Tablette sorunun sütunu (soru çözme ve inceleme aynı): soru okunur
 * genişlikte ortada, iki yanı ve altı tek kareli kâğıt. Sorunun sütunu
 * `data-defter-sutunu` taşır: kayıtlı çizgiler onun sol kenarına göre
 * (`KaralamaKatmani`), sütun yer değiştirse de not soruyla gider. Eni iki
 * ekranda aynı olmalı: en değişirse metin kırılır, not satırından kayar.
 */
export const TABLET_SORU_SUTUNU = 'tablet:mx-auto tablet:max-w-[36rem] yatay:max-w-[40rem]'

export type Zorluk = 'Kolay' | 'Orta' | 'Zor'

const ZORLUK_RENGI: Record<Zorluk, string> = {
  Kolay: 'bg-success-soft text-success',
  Orta: 'bg-warning-soft text-warning',
  Zor: 'bg-danger-soft text-danger',
}

export function ZorlukCipi({ zorluk }: { zorluk: Zorluk }) {
  return (
    <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-black whitespace-nowrap', ZORLUK_RENGI[zorluk])}>
      {zorluk}
    </span>
  )
}

export type HizliKutu = {
  ad: string
  /** Ekran okuyucu için tam ad ("Yıldızlı sorular"). */
  tamAd?: string
  ikon: LucideIcon
  ton: 'turuncu' | 'kirmizi' | 'sari'
  var: boolean
  onAc: () => void
}

const TON: Record<HizliKutu['ton'], string> = {
  turuncu: 'bg-primary-soft text-primary',
  kirmizi: 'bg-danger-soft text-danger',
  sari: 'bg-warning-soft text-warning [&_svg]:fill-current',
}

/** Kare hızlı başlat kutuları (girişte üç, konuda iki); sayı yazmaz. */
export function HizliKutular({ kutular, className }: { kutular: HizliKutu[]; className?: string }) {
  return (
    <div className={cn('mt-2.5 grid gap-2', kutular.length === 2 ? 'grid-cols-2' : 'grid-cols-3', className)}>
      {kutular.map((k) => (
        <button
          key={k.ad}
          type="button"
          disabled={!k.var}
          onClick={k.onAc}
          aria-label={k.tamAd ?? k.ad}
          className="golge-kart flex min-h-24 min-w-0 flex-col justify-between gap-2.5 rounded-[18px] border border-secili-kenar bg-card py-3 pr-2.5 pl-[11px] text-left transition active:scale-[0.97] disabled:opacity-50"
        >
          <span className={cn('grid size-9 place-items-center rounded-xl', TON[k.ton])}>
            <k.ikon size={19} strokeWidth={2.2} aria-hidden />
          </span>
          <b className="line-clamp-2 text-[13.5px] leading-tight font-black tracking-tight">{k.ad}</b>
        </button>
      ))}
    </div>
  )
}

/**
 * Alt ekranların başlığı: solda geri, yanında iki satır (kalın başlık, soluk
 * alt satır). Geri düğmesi kabuğun geri eylemini sahiplenir (`useGeriEylemi`):
 * kabuk ikinci bir düğme çizmez.
 */
export function UstBaslik({ baslik, alt }: { baslik?: string; alt?: string }) {
  const geri = useGeriEylemi()
  return (
    <div className="mb-2 flex min-h-[54px] items-center gap-2">
      {geri && <GeriDugmesi onClick={geri} />}
      <div className="min-w-0 flex-1 leading-tight">
        {baslik && <b className="block truncate text-[16.5px] font-black">{baslik}</b>}
        {alt && <span className="block truncate text-[12.5px] font-bold text-muted-foreground">{alt}</span>}
      </div>
    </div>
  )
}

/** Küçük, büyük harfli bölüm etiketi ("KONU", "KALDIĞIN YER"). */
export function UstEtiket({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn('text-[11px] font-black tracking-[0.09em] text-muted-foreground uppercase', className)}>{children}</span>
}

/** Başlıklı kare bilgi kutusu: başlık üstte, değer altta, aralarında küçük boşluk, ortalı. */
export function BilgiKutusu({
  baslik,
  children,
  className,
}: {
  baslik: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-[16px] px-1.5 py-2.5 text-center', className)}>
      <small className="text-[11.5px] leading-tight font-extrabold opacity-80">{baslik}</small>
      <b className="rakam text-[21px] leading-none font-black whitespace-nowrap">{children}</b>
    </div>
  )
}

/** Süre değeri: sayı büyük, birim küçük ve soluk ("1.05 dk."). */
export function SureDegeri({ sayi, birim }: { sayi: string; birim: string }) {
  return (
    <>
      {sayi}
      <small className="ml-0.5 text-[0.55em] font-extrabold text-muted-foreground">{birim}</small>
    </>
  )
}
