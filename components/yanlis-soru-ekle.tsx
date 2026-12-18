'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera, Check, ImagePlus, X } from 'lucide-react'
import type { YanlisSoru } from '@/lib/types'
import { CALISMA_DERSLERI, YANLIS_SORU_KONU_SINIRI, YANLIS_SORU_NOT_SINIRI } from '@/lib/dersler'
import { cihazdaMi, cihazdanFotograf, dosyadanFotograf, type Kaynak } from '@/lib/kamera'
import { resimSil, soruResimleriniYaz } from '@/lib/resim-depo'
import { denemeBilgisi, soruResimleriniBelirle, type SoruDenemesi } from '@/lib/yanlis-soru-kaynak'
import { bugun, yeniId } from '@/lib/utils'
import { DersSeridi } from '@/components/ders-seridi'
import { Alan, Buton, Etiket, Kart, Not } from '@/components/ui'
import { useGeriKatmani } from '@/lib/geri'
import { tarihYaz } from '@/lib/hesap'

function FotografAlani({ ad, blob, degistir, onHata, kilitli }: {
  ad: string
  blob: Blob | null
  degistir: (blob: Blob | null) => void
  onHata: (hata: string | null) => void
  kilitli: boolean
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [aciliyor, setAciliyor] = useState(false)
  const dosyaGirdisi = useRef<HTMLInputElement>(null)
  const kameraGirdisi = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!blob) { setUrl(null); return }
    const adres = URL.createObjectURL(blob)
    setUrl(adres)
    return () => URL.revokeObjectURL(adres)
  }, [blob])

  const yukle = async (al: () => Promise<Blob | null>, dosyadan = false) => {
    onHata(null)
    setAciliyor(true)
    try {
      const resim = await al()
      if (resim) degistir(resim)
      else if (dosyadan) onHata('Seçilen görsel açılamadı.')
    } catch {
      onHata('Fotoğraf açılamadı. Tekrar deneyebilirsin.')
    } finally {
      setAciliyor(false)
    }
  }
  const fotografAl = (kaynak: Kaynak) => {
    if (cihazdaMi()) void yukle(() => cihazdanFotograf(kaynak))
    else (kaynak === 'kamera' ? kameraGirdisi : dosyaGirdisi).current?.click()
  }
  return (
    <fieldset disabled={kilitli || aciliyor} className="min-w-0 rounded-2xl border border-border bg-muted/40 p-3">
      <legend className="px-1 text-sm font-extrabold">{ad}</legend>
      {[false, true].map((kamera) => (
        <input
          key={String(kamera)}
          ref={kamera ? kameraGirdisi : dosyaGirdisi}
          type="file"
          accept="image/*"
          capture={kamera ? 'environment' : undefined}
          className="hidden"
          onChange={(e) => {
            const dosya = e.target.files?.[0]
            e.target.value = ''
            if (dosya) void yukle(() => dosyadanFotograf(dosya), true)
          }}
        />
      ))}
      {blob && url && (
        <div className="relative mb-2 overflow-hidden rounded-xl bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={ad} className="max-h-44 w-full object-contain" />
          <Buton bicim="ikincil" boy="simge" className="absolute right-1 top-1"
            aria-label={`${ad} fotoğrafını kaldır`} onClick={() => degistir(null)}>
            <X size={16} aria-hidden />
          </Buton>
        </div>
      )}
      <div className="flex gap-2">
        <Buton bicim="ikincil" className="flex-1" aria-label={`${ad}: Fotoğraf çek`} onClick={() => fotografAl('kamera')}>
          <Camera size={17} aria-hidden /> Fotoğraf çek
        </Buton>
        <Buton bicim="ikincil" className="flex-1" aria-label={`${ad}: Galeriden`} onClick={() => fotografAl('galeri')}>
          <ImagePlus size={17} aria-hidden /> Galeriden
        </Buton>
      </div>
    </fieldset>
  )
}

/** Ortak katman: deneme formu altta açık kalır, böylece girilen netler kaybolmaz. */
export function YanlisSoruEklemeKatmani({ deneme, denemeler = [], sorulariKaydet, onKapat, onEklendi }: {
  deneme?: SoruDenemesi
  denemeler?: SoruDenemesi[]
  sorulariKaydet: (guncelleyici: (onceki: YanlisSoru[]) => YanlisSoru[]) => boolean
  onKapat: () => void
  onEklendi: () => void
}) {
  const [soru, setSoru] = useState<Blob | null>(null)
  const [cozum, setCozum] = useState<Blob | null>(null)
  const [kaynak, setKaynak] = useState<'ders' | 'deneme'>(deneme ? 'deneme' : 'ders')
  const [denemeId, setDenemeId] = useState('')
  const [ders, setDers] = useState('')
  const [konu, setKonu] = useState('')
  const [not, setNot] = useState('')
  const [hata, setHata] = useState<string | null>(null)
  const [yaziliyor, setYaziliyor] = useState(false)
  const yazim = useRef(false)
  const bagliDeneme = deneme ?? (kaynak === 'deneme' ? denemeler.find((d) => d.id === denemeId) : undefined)
  const hazir = Boolean((soru || cozum) && ders && (kaynak === 'ders' || bagliDeneme) && !yaziliyor)
  useGeriKatmani(true, () => { if (!yazim.current) onKapat() })

  const kaydet = async () => {
    if (!hazir || yazim.current) return
    const soruId = soru ? yeniId() : undefined
    const cozumId = cozum ? yeniId() : undefined
    const kimlikler = soruResimleriniBelirle(soruId, cozumId)
    if (!kimlikler) return
    const resimler: [string, Blob][] = []
    if (soruId && soru) resimler.push([soruId, soru])
    if (cozumId && cozum) resimler.push([cozumId, cozum])
    yazim.current = true
    setYaziliyor(true)
    setHata(null)
    try {
      await soruResimleriniYaz(resimler)
      const kayit: YanlisSoru = {
        id: yeniId(), ders, tarih: bugun(), ...kimlikler, cozuldu: false,
        konu: konu.trim().slice(0, YANLIS_SORU_KONU_SINIRI) || undefined,
        not: not.trim().slice(0, YANLIS_SORU_NOT_SINIRI) || undefined,
        ...(bagliDeneme && { deneme: denemeBilgisi(bagliDeneme) }),
      }
      if (!sorulariKaydet((onceki) => [...onceki, kayit])) {
        await Promise.allSettled(resimler.map(([id]) => resimSil(id)))
        setHata('Soru kaydedilemedi. Cihaz depolamasını kontrol edip tekrar dene.')
        return
      }
      onEklendi()
    } catch {
      setHata('Fotoğraflar kaydedilemedi. Cihazda yer açıp tekrar deneyebilirsin.')
    } finally {
      yazim.current = false
      setYaziliyor(false)
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="yanlis-ekle-baslik"
      className="tam-katman-girisi fixed inset-0 z-50 overflow-y-auto bg-background">
      <div className="mx-auto max-w-md px-4 pt-[calc(1.25rem+var(--guvenli-ust))] pb-[calc(2rem+var(--guvenli-alt))]">
        <h2 id="yanlis-ekle-baslik" className="mb-4 font-display text-2xl font-extrabold">Yanlış soru ekle</h2>
        <Kart className="space-y-4">
          {deneme ? (
            <p className="rounded-xl bg-primary-soft px-3 py-2 text-sm font-bold text-primary">Deneme: {deneme.ad}</p>
          ) : (
            <div>
              <Etiket id="yanlis-kaynak">Nereden?</Etiket>
              <div role="group" aria-labelledby="yanlis-kaynak" className="mt-1 flex gap-2">
                {(['ders', 'deneme'] as const).map((k) => (
                  <Buton key={k} bicim={kaynak === k ? 'birincil' : 'ikincil'} className="flex-1"
                    aria-pressed={kaynak === k} disabled={yaziliyor} onClick={() => setKaynak(k)}>
                    {k === 'ders' ? 'Ders / Soru Bankası' : 'Deneme'}
                  </Buton>
                ))}
              </div>
              {kaynak === 'deneme' && (
                denemeler.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Önce Denemeler’e bir deneme kaydet.</p> : (
                  <label className="mt-2 block text-sm font-bold">
                    Deneme seç
                    <select value={denemeId} onChange={(e) => setDenemeId(e.target.value)} disabled={yaziliyor}
                      className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm">
                      <option value="">Bir deneme seç</option>
                      {denemeler.map((d) => <option key={d.id} value={d.id}>{d.ad} · {tarihYaz(d.tarih)}</option>)}
                    </select>
                  </label>
                )
              )}
            </div>
          )}
          <div>
            <Etiket id="yanlis-ders">Ders</Etiket>
            <div role="group" aria-labelledby="yanlis-ders">
              <DersSeridi dersler={[...CALISMA_DERSLERI]} secili={ders || null} onSec={(d) => { if (!yazim.current) setDers(d ?? '') }} />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Soru ve çözüm fotoğrafını ayrı ayrı ekle. Tek fotoğraf da yeterli.</p>
            <FotografAlani ad="Çözülmemiş soru" blob={soru} degistir={setSoru} onHata={setHata} kilitli={yaziliyor} />
            <FotografAlani ad="Çözümlü fotoğraf" blob={cozum} degistir={setCozum} onHata={setHata} kilitli={yaziliyor} />
          </div>
          <div>
            <Etiket htmlFor="banka-konu">Konu (isteğe bağlı)</Etiket>
            <Alan id="banka-konu" value={konu} onChange={(e) => setKonu(e.target.value)} disabled={yaziliyor}
              maxLength={YANLIS_SORU_KONU_SINIRI} placeholder="örn. Türev" />
            <p className="rakam mt-1 text-right text-xs text-muted-foreground">{konu.length}/{YANLIS_SORU_KONU_SINIRI}</p>
          </div>
          <div>
            <Etiket htmlFor="banka-not">Not (isteğe bağlı)</Etiket>
            <Alan id="banka-not" value={not} onChange={(e) => setNot(e.target.value)} disabled={yaziliyor}
              maxLength={YANLIS_SORU_NOT_SINIRI} placeholder="örn. İkinci adımda takıldım" />
            <p className="rakam mt-1 text-right text-xs text-muted-foreground">{not.length}/{YANLIS_SORU_NOT_SINIRI}</p>
          </div>
          {hata && <Not tur="tehlike">{hata}</Not>}
          <div className="flex gap-2">
            <Buton bicim="ikincil" className="flex-1" disabled={yaziliyor} onClick={onKapat}>Vazgeç</Buton>
            <Buton className="flex-1" disabled={!hazir} onClick={() => void kaydet()}>
              <Check size={18} aria-hidden /> {yaziliyor ? 'Kaydediliyor…' : 'Kaydet'}
            </Buton>
          </div>
        </Kart>
      </div>
    </div>
  )
}
