'use client'

/**
 * Çevrimiçi kullanıcı adı adımı: girişten sonra adı olmayan
 * hesaba ilk sorulan şey. Kurulumda (`kurulum-hesabi.tsx`) ve Ayarlar →
 * Çevrimiçi'de aynı bileşen; Arkadaşlar bölümündeki eski "kullanıcı adı seç"
 * kartının yerine geçti (iki yerde ayrı kart yok).
 *
 * Rabi konuşma balonunda sorar; alan kayıtlı addan türetilmiş geçerli bir
 * öneriyle dolu gelir (`adOnerisi`). Doğrulama ve benzersizlik mevcut
 * altyapıdan (`kullaniciAdiniDogrula`, `kullaniciAdiKoy`).
 */

import { useState, type ReactNode, type Ref } from 'react'
import { Buton, Kart, Not } from '@/components/ui'
import { Rabi, type MaskotPozu } from '@/components/maskot/rabi'
import { adOnerisi, kullaniciAdiniDogrula } from '@/lib/bulut/arkadas/kullanici-adi'

/** Rabi + konuşma balonu (`--rabi-balon`; Deneme ekleme ekranındaki balonla aynı dil). */
export function RabiBalonu({ poz = 'el-sallayan', boyut = 72, children }: { poz?: MaskotPozu; boyut?: number; children: ReactNode }) {
  return (
    <div className="flex items-end gap-1.5">
      <Rabi poz={poz} boyut={boyut} className="-mb-1 shrink-0" />
      <div className="relative min-w-0 flex-1 rounded-2xl border border-[var(--rabi-balon-kenar)] bg-[var(--rabi-balon)] px-3.5 py-3 shadow-kart">
        <span aria-hidden className="absolute bottom-4 -left-[7px] size-3 rotate-45 rounded-[2px] border-b border-l border-[var(--rabi-balon-kenar)] bg-[var(--rabi-balon)]" />
        <div className="relative">{children}</div>
      </div>
    </div>
  )
}

export function KullaniciAdiAdimi({
  kayitliAd,
  mesgul,
  adKoy,
  onTamam,
  baslikRef,
  zorunlu = false,
}: {
  /** Kurulumda/ayarlarda kayıtlı ad ("Ben sana … diyorum"); boşsa adsız selam. */
  kayitliAd: string
  mesgul: boolean
  /** Hata varsa Türkçe metin, tamamsa `null`. */
  adKoy: (ad: string) => Promise<string | null>
  /**
   * Ad kaydedilince. Atlama yolu yok (kullanıcı istedi, 2026-12-11): üye olan
   * kullanıcı adını seçmeden ilerleyemez. Hesabı açmayan kurulum bu adımı hiç
   * görmez; ağ yokken profil yüklenemezse `HesapTamam`'ın "Şimdilik geç"i kalır.
   */
  onTamam?: () => void
  /** Kurulum sayfa değişince odağı soruya taşır. */
  baslikRef?: Ref<HTMLHeadingElement>
  /**
   * Yönetici yeni ad seçtiriyor (moderasyon): soru değişir, öneri verilmez
   * (önerilen ad eskisiyle aynı olabilir; aynı ad zaten kabul edilmez).
   */
  zorunlu?: boolean
}) {
  const ad = kayitliAd.trim()
  const [deger, setDeger] = useState(() => (zorunlu ? '' : adOnerisi(ad)))
  const [hata, setHata] = useState<string | null>(null)
  const sonuc = deger.trim() === '' ? null : kullaniciAdiniDogrula(deger)

  async function kaydet() {
    if (!sonuc?.tamam || mesgul) return
    setHata(null)
    const h = await adKoy(deger)
    if (h) setHata(h)
    else onTamam?.()
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(o) => {
        o.preventDefault()
        void kaydet()
      }}
    >
      <RabiBalonu>
        <h1 ref={baslikRef} tabIndex={-1} className="text-[15px] leading-snug font-extrabold text-foreground focus:outline-none">
          {zorunlu
            ? 'Kullanıcı adını değiştirmen gerekiyor. Yeni adını seç.'
            : `${ad ? `Ben sana ${ad} diyorum.` : 'Selam!'} Arkadaşların seni hangi adla görsün?`}
        </h1>
      </RabiBalonu>

      <Kart className="space-y-2 rounded-[22px]">
        <label htmlFor="kullanici-adi" className="sr-only">
          Kullanıcı adı
        </label>
        <div className="flex h-12 items-center rounded-xl border border-border bg-background px-3 focus-within:border-primary-parlak">
          <span aria-hidden className="text-[16px] font-extrabold text-muted-foreground">
            @
          </span>
          <input
            id="kullanici-adi"
            className="h-full min-w-0 flex-1 bg-transparent pl-1 text-[16px] font-bold text-foreground outline-none placeholder:font-semibold placeholder:text-muted-foreground/70"
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
            placeholder="kullanici_adin"
            value={deger}
            onChange={(o) => {
              setDeger(o.target.value)
              setHata(null)
            }}
          />
        </div>
        <div className="min-h-[18px] text-[12px] leading-snug font-semibold" aria-live="polite">
          {sonuc && !sonuc.tamam ? (
            <span className="text-danger">{sonuc.mesaj}</span>
          ) : sonuc?.tamam && sonuc.ad !== deger.trim() ? (
            <span className="text-muted-foreground">
              Şöyle kaydedilir: <span className="text-foreground">@{sonuc.ad}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">3–20 karakter: harf, rakam, _ ve .</span>
          )}
        </div>
      </Kart>

      {hata && (
        <div role="status">
          <Not tur="tehlike">{hata}</Not>
        </div>
      )}

      <Buton type="submit" className="w-full" disabled={!sonuc?.tamam || mesgul}>
        {mesgul ? 'Bekle…' : 'Devam'}
      </Buton>
    </form>
  )
}
