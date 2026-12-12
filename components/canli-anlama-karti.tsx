'use client'

import { useEffect, useRef, useState } from 'react'
import { dersRengi } from '@/lib/banka'
import {
  CANLI_POZLAR,
  POZ_SURESI_MS,
  bosDavet,
  yaziBosNotu,
  canliPoz,
  acilisPozAdimi,
  pozKaydirmasi,
  degerEtiketi,
  degerOkunusu,
  type CanliAnlama,
  type CanliDeger,
} from '@/lib/canli-anlama'
import { sadelestir } from '@/lib/dersler'
import type { KonuDersId } from '@/lib/konu/tip'
import { pozGorseli } from '@/lib/maskot'
import type { SesliKip } from '@/lib/sesli-giris'
import { cn } from '@/lib/utils'

function soruDersAilesi(ders: string): KonuDersId | null {
  const bankaAilesi = dersRengi(ders)
  if (bankaAilesi) return bankaAilesi
  const sade = sadelestir(ders)
  if (sade === 'yabanci dil' || sade === 'ingilizce') return 'ingilizce'
  return null
}

/** Ders rozeti tonları (`--konu-<ders>`); haritada rengi olmayan dersler nötr kalır. */
export function dersTonlari(ders: string | null) {
  const aile = ders ? soruDersAilesi(ders) : null
  if (!aile) {
    return {
      zemin: 'var(--muted)',
      kenar: 'var(--border)',
      koyu: 'var(--foreground)',
    }
  }
  return {
    zemin: `var(--konu-${aile})`,
    kenar: `var(--konu-${aile}-kenar)`,
    koyu: `var(--konu-${aile}-koyu)`,
  }
}

/** Hareket azaltma tercihi; dinleme sürerken ayardan değişirse poz dönüşü hemen durur ya da başlar. */
function useHareketAzaltilmis(): boolean {
  const [azaltilmis, setAzaltilmis] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
  )
  useEffect(() => {
    const sorgu = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!sorgu) return
    const degisti = () => setAzaltilmis(sorgu.matches)
    sorgu.addEventListener?.('change', degisti)
    return () => sorgu.removeEventListener?.('change', degisti)
  }, [])
  return azaltilmis
}

/**
 * Son görünen pozun adımı (modül düzeyinde): kart her dinlemede yeniden açılıyor;
 * yeni dinleme bir sonraki pozla başlar, Duraklat → mikrofonda aynı poz art
 * arda gelmez (`acilisPozAdimi`).
 */
let sonGorunenPozAdimi: number | null = null

/** Pozları önden yükler: ilk geçişte boş kare ya da titreme olmasın. */
export function canliPozlariYukle() {
  if (typeof window === 'undefined') return
  for (const poz of CANLI_POZLAR) {
    const resim = new Image()
    resim.src = pozGorseli(poz)
  }
}

/**
 * Dinlerken Rabi'nin pozu birkaç saniyede bir değişir. Bütün pozlar aynı kutuda
 * üst üste durur; her biri ölçülmüş hiza telafisiyle (`pozKaydirmasi`) başı
 * aynı yere gelecek biçimde kaydırılır, yalnız opaklık değişir: Rabi yerinden
 * oynamaz, zıplamaz. Geçiş çapraz solma değil "önce sol, sonra gel"
 * (`globals.css` → `.canli-poz`): iki poz uzun süre üst üste binince iki baş
 * hayaleti görünüyordu. `donsun` kapalıyken (mikrofon hazırlanıyor ya da
 * kapanıyor) o anki pozda durur. Hareket azaltılmışsa poz sabit.
 */
function RabiPozlari({ donsun }: { donsun: boolean }) {
  const [adim, setAdim] = useState(() => acilisPozAdimi(sonGorunenPozAdimi))
  const hareketAzaltilmis = useHareketAzaltilmis()

  useEffect(() => {
    sonGorunenPozAdimi = adim
  }, [adim])

  useEffect(() => {
    if (hareketAzaltilmis || !donsun) return
    const aralik = window.setInterval(() => setAdim((a) => a + 1), POZ_SURESI_MS)
    return () => window.clearInterval(aralik)
  }, [hareketAzaltilmis, donsun])

  const gorunen = canliPoz(adim)

  return (
    <span aria-hidden className="relative block size-[76px] shrink-0 self-end">
      {CANLI_POZLAR.map((poz) => (
        <img
          key={poz}
          src={pozGorseli(poz)}
          alt=""
          width={256}
          height={256}
          draggable={false}
          data-gorunur={poz === gorunen ? '' : undefined}
          data-poz={poz}
          className="canli-poz absolute inset-0 size-full object-contain object-bottom"
          style={{ transform: pozKaydirmasi(poz) }}
        />
      ))}
    </span>
  )
}

function degerRengi(deger: CanliDeger): string {
  if (deger.alan === 'dogru') return deger.sayi > 0 ? 'text-success' : 'text-muted-foreground'
  if (deger.alan === 'yanlis') return deger.sayi > 0 ? 'text-danger' : 'text-muted-foreground'
  return 'text-foreground'
}

/**
 * Sayı değişince eskisi yerine yenisi alttan kayarak gelir: anahtar sayıyı
 * taşıdığı için yalnız değişen sayı yeniden doğar ve giriş hareketini oynatır.
 */
function Sayi({ deger }: { deger: CanliDeger }) {
  return (
    <span className="inline-flex overflow-hidden">
      <span
        key={`${deger.alan}-${deger.sayi}`}
        aria-hidden
        className={cn('canli-sayi-cevir inline-block', degerRengi(deger))}
      >
        {degerEtiketi(deger)}
      </span>
      <span className="sr-only">{degerOkunusu(deger)}</span>
    </span>
  )
}

type Props = {
  anlama: CanliAnlama
  kip: SesliKip
  /** Dinlerken Rabi'nin dönen pozları görünür; yazarken kart yalnız anlaşılanları gösterir. */
  dinliyor: boolean
  /** Poz yalnız mikrofon gerçekten dinlerken döner; hazırlanırken ve kapanırken durur. */
  pozDonsun?: boolean
  /** Kararlı hâle gelmiş ipucu (dinlerken konuşma sürdükçe yanıp sönmesin diye üstte geciktirilir). */
  ipucu: string | null
  /** Pencere açılışında bir kez seçilen tohum: davet metni sohbetten sohbete değişir, render'da değişmez. */
  tohum: number
}

/**
 * Canlı anlama kartı: Rabi'nin o an anladıkları. Ham dikte metni gösterilmez;
 * yeni ders çipi kayarak ve solarak girer, değişen sayı yumuşakça çevrilir.
 * İkisi de giriş hareketi: çip ders anahtarıyla, sayı değeriyle anahtarlandığı
 * için yalnız yeni olan yeniden doğar, duranlar yerinde kalır.
 * Yalnız önizleme: birikime gönderilmeden hiçbir şey yazılmaz.
 */
export function CanliAnlamaKarti({ anlama, kip, dinliyor, pozDonsun = dinliyor, ipucu, tohum }: Props) {
  const dersler = anlama.satirlar.filter((s) => !s.ozet)
  const ozetler = anlama.satirlar.filter((s) => s.ozet)
  const bos = anlama.satirlar.length === 0

  /*
    Yeni ders sona eklenir; çipler üç satırı aşınca kutu kendi içinde kayar.
    Yeni söylenen görünsün diye en alta inilir; yalnız ders eklenince (bir çip
    düşünce kullanıcının baktığı yer kaymasın).
  */
  const ciplerRef = useRef<HTMLDivElement | null>(null)
  const oncekiDersSayisiRef = useRef(0)
  useEffect(() => {
    const artti = dersler.length > oncekiDersSayisiRef.current
    oncekiDersSayisiRef.current = dersler.length
    const kutu = ciplerRef.current
    if (kutu && artti) kutu.scrollTop = kutu.scrollHeight
  }, [dersler.length])

  return (
    <div
      role="group"
      className="acilir-giris mb-2 flex items-stretch gap-2.5 rounded-[20px] border border-border bg-card py-2 pr-3 pl-2"
      /*
        Dinlerken canlı bölge susar: kart saniyede birkaç kez değişiyor, ekran
        okuyucu sürekli konuşup hem sözü bölüyor hem kendi sesini mikrofona
        veriyordu. Duraklayınca ve yazarken yeniden duyurur.
      */
      aria-live={dinliyor ? 'off' : 'polite'}
      aria-label="Rabi'nin anladığı"
    >
      {dinliyor ? <RabiPozlari donsun={pozDonsun} /> : null}
      <div className={cn('flex min-w-0 flex-1 flex-col justify-center', !dinliyor && 'pl-1')}>
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
          Rabi&apos;nin anladığı
        </p>

        {bos ? (
          <p className="mt-0.5 text-[13.5px] font-bold leading-snug text-foreground/80">
            {dinliyor ? bosDavet(kip, tohum) : yaziBosNotu(tohum)}
          </p>
        ) : (
          <div ref={ciplerRef} className="mt-1 flex max-h-[5.75rem] flex-wrap gap-1.5 overflow-y-auto">
            {dersler.map((satir) => {
              const ton = dersTonlari(satir.ders)
              return (
                <span
                  key={satir.anahtar}
                  className={cn(
                    'canli-cip-giris rakam inline-flex items-center gap-1.5 rounded-[10px] border border-border bg-muted/40 py-0.5 pr-2 pl-0.5 text-[12.5px] font-extrabold',
                  )}
                >
                  <span
                    className="rounded-[8px] border px-1.5 py-0.5 font-display tracking-tight"
                    style={{ backgroundColor: ton.zemin, borderColor: ton.kenar, color: ton.koyu }}
                  >
                    {satir.ad}
                  </span>
                  {satir.degerler.map((deger) => (
                    <Sayi key={deger.alan} deger={deger} />
                  ))}
                </span>
              )
            })}
          </div>
        )}

        {ozetler.map((satir) => (
          <p
            key={satir.anahtar}
            className="canli-cip-giris rakam mt-1 flex items-baseline gap-1.5 text-[12.5px] font-bold text-muted-foreground"
          >
            <span>{satir.ad}</span>
            {satir.degerler.map((deger) => (
              <Sayi key={deger.alan} deger={deger} />
            ))}
          </p>
        ))}

        {ipucu && (
          <p className="canli-cip-giris mt-1 text-[12px] font-semibold leading-snug text-muted-foreground">
            {ipucu}
          </p>
        )}
      </div>
    </div>
  )
}
