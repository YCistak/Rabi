'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import type { Hedef, PuanTuru } from '@/lib/types'
import { basariSirasiGecerli, puanMetni, sayiOku, tabanPuanGecerli } from '@/lib/hedef-katalog'
import { Alan, Buton, Cip, Etiket, Kart } from '@/components/ui'
import { PUAN_TURU_ADI } from '@/components/hedef/kart'

/** Elle giriş kipinde kutular boş kalabilir; yazılmışsa geçerli olmalı. */
function bosVeyaGecerli(metin: string, gecerli: (sayi: number | null) => boolean): boolean {
  return metin.trim() === '' || gecerli(sayiOku(metin))
}

/**
 * Katalogda olmayan hedefler için serbest metin. Eski sürümde herkes iki adı
 * elle yazıyordu ve o kayıtlar duruyor; ekran onları bu kiple açıyor.
 */
export function ElleGiris({
  hedef,
  alan,
  onSec,
  onListe,
}: {
  hedef: Hedef | null
  alan: PuanTuru | null
  onSec: (hedef: Hedef) => void
  onListe: () => void
}) {
  const [bolum, setBolum] = useState(hedef?.bolum ?? '')
  const [universite, setUniversite] = useState(hedef?.universite ?? '')
  const [puanTuru, setPuanTuru] = useState<PuanTuru>(hedef?.puanTuru ?? alan ?? 'ea')
  const [tabanPuan, setTabanPuan] = useState(
    hedef?.tabanPuan != null ? puanMetni(hedef.tabanPuan) : '',
  )
  const [basariSirasi, setBasariSirasi] = useState(hedef?.basariSirasi?.toString() ?? '')

  const gecerli =
    bolum.trim() !== '' &&
    bosVeyaGecerli(tabanPuan, tabanPuanGecerli) &&
    bosVeyaGecerli(basariSirasi, basariSirasiGecerli)

  return (
    <Kart className="space-y-3">
      <div>
        <Etiket htmlFor="hedef-bolum">Bölüm</Etiket>
        <Alan
          id="hedef-bolum"
          value={bolum}
          onChange={(e) => setBolum(e.target.value)}
          placeholder="örn. Hukuk"
        />
      </div>
      <div>
        <Etiket htmlFor="hedef-universite">Üniversite</Etiket>
        <Alan
          id="hedef-universite"
          value={universite}
          onChange={(e) => setUniversite(e.target.value)}
          placeholder="örn. Ankara Üniversitesi"
        />
      </div>
      <div>
        <Etiket>Puan türü</Etiket>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PUAN_TURU_ADI) as PuanTuru[]).map((t) => (
            <Cip key={t} secili={puanTuru === t} onClick={() => setPuanTuru(t)}>
              {PUAN_TURU_ADI[t]}
            </Cip>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Etiket htmlFor="hedef-taban">Taban puan</Etiket>
          <Alan
            id="hedef-taban"
            inputMode="decimal"
            value={tabanPuan}
            onChange={(e) => setTabanPuan(e.target.value.replace(/[^0-9,.]/g, '').slice(0, 7))}
            placeholder="örn. 470"
            className="rakam"
          />
        </div>
        <div>
          <Etiket htmlFor="hedef-sira">Başarı sırası</Etiket>
          <Alan
            id="hedef-sira"
            inputMode="numeric"
            value={basariSirasi}
            onChange={(e) => setBasariSirasi(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))}
            placeholder="örn. 25000"
            className="rakam"
          />
        </div>
      </div>
      <Buton
        className="w-full"
        disabled={!gecerli}
        onClick={() =>
          onSec({
            universite: universite.trim(),
            bolum: bolum.trim(),
            puanTuru,
            tabanPuan: sayiOku(tabanPuan),
            basariSirasi: sayiOku(basariSirasi),
          })
        }
      >
        <Check size={18} aria-hidden />
        Kaydet
      </Buton>
      <button
        type="button"
        onClick={onListe}
        className="min-h-9 w-full rounded-lg text-center text-[13px] font-bold text-ikincil transition active:opacity-70"
      >
        Listeden seçeyim
      </button>
    </Kart>
  )
}
