'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, Flag, GraduationCap, Info, Pencil, Trash2, TrendingUp } from 'lucide-react'
import type { Hedef, PuanTuru } from '@/lib/types'
import { siraYaz } from '@/lib/siralama'
import { hedefYolu, type HedefYolu } from '@/lib/hedef-yolu'
import { cn } from '@/lib/utils'
import {
  basariSirasiGecerli,
  bolumAdiAra,
  bolumBul,
  bolumuAcanlar,
  hedefSayilariGecerli,
  programAra,
  puanMetni,
  sayiOku,
  tabanPuanGecerli,
  tahminEt,
  turAdi,
  universiteBul,
  type BolumAdi,
  type Program,
} from '@/lib/hedef-katalog'
import { Alan, BaslikSatiri, Buton, Cip, Etiket, Kart, Onay } from '@/components/ui'
import { AramaAlani, HedefKontrolu, Liste, SecimSatiri } from '@/components/hedef-secici'
import { Rabi } from '@/components/maskot/rabi'
import { useGeriKatmani } from '@/lib/geri'

const PUAN_TURU_ADI: Record<PuanTuru, string> = {
  say: 'Sayısal',
  ea: 'Eşit Ağırlık',
  soz: 'Sözel',
  dil: 'Dil',
}

/** Kayıt bildirimi ekranda ne kadar duruyor — Yapılacaklar'daki toast'la aynı. */
const BILDIRIM_SURESI = 2400

/**
 * Üniversite listesinde bir seferde kaç satır. Hemşirelik yüzden fazla
 * üniversitede açılıyor; hepsini birden dökmek sayfayı bitmeyen bir listeye
 * çeviriyordu. Liste sayfanın içinde akıyor (iç içe kaydırma yok): telefonda
 * kutu içinde kutu kaydırmak parmağı sayfadan koparıyordu.
 */
const SAYFA_BOYU = 20

/** Elle giriş kipinde kutular boş kalabilir; yazılmışsa geçerli olmalı. */
function bosVeyaGecerli(metin: string, gecerli: (sayi: number | null) => boolean): boolean {
  return metin.trim() === '' || gecerli(sayiOku(metin))
}

/** İki program aynı mı: üniversite kimliği ve programın tam adı. */
function ayniProgram(a: Program | null, b: Program | null): boolean {
  return a !== null && b !== null && a.universite.id === b.universite.id && a.bolum.ad === b.bolum.ad
}

/**
 * Hedefim — üstte yol haritası, altında dokunarak hedef seçimi.
 *
 * Eski ekran tek kartta dört adım taşıyordu (üniversite ara, bölüm ara,
 * kontrol, kaydet) ve hedefin kendisi küçük bir satırda kalıyordu; kullanıcı
 * "çok karışık" dedi. Yeni düzen kullanıcının seçtiği "Yol" tasarımı: önce
 * hedefe ne kadar kaldığı, sonra bölümü açan üniversiteler sırasıyla. Bölüm önce
 * seçiliyor, çünkü öğrencinin kovaladığı bölüm; üniversiteler onun yanında
 * karşılaştırılıyor ("kaç sıra uzakta"). Devlet/vakıf/şehir süzgeci kullanıcı
 * isteğiyle yok: arama kutusu şehri de buluyor.
 */
export function HedefEkrani({
  hedef,
  setHedef,
  varsayilanTur,
  /** Denemeden denemeye tahmini sıra, en eski önde; son eleman güncel tahmin. */
  siraGecmisi,
}: {
  hedef: Hedef | null
  setHedef: (hedef: Hedef | null) => void
  /** Öğrencinin kendi alanı; bölüm listesini süzüyor. `null` = karar vermedi. */
  varsayilanTur: PuanTuru | null
  siraGecmisi: number[]
}) {
  // Kayıtlı hedef katalogdaysa onun programı; listede işaretli duruyor.
  const kayitliProgram = useMemo<Program | null>(() => {
    if (!hedef) return null
    const universite = universiteBul(hedef.universite)
    const bolum = bolumBul(universite, hedef.bolum)
    return universite && bolum ? { universite, bolum } : null
  }, [hedef])

  const [bolumSecimi, setBolumSecimi] = useState<BolumAdi | null>(() =>
    kayitliProgram
      ? { ad: kayitliProgram.bolum.ad, puanTuru: kayitliProgram.bolum.puanTuru }
      : null,
  )
  const [bolumArama, setBolumArama] = useState('')
  const [uniArama, setUniArama] = useState('')
  const [gosterilen, setGosterilen] = useState(SAYFA_BOYU)
  /*
    Dokunulan program. Kaydetmeden önce sıra ve taban puan kontrol kutusunda
    gösteriliyor (kullanıcı istedi: ETL bir satırı yanlış okumuş olabilir, puan
    zaten tahmin); satıra dokunmak bu yüzden doğrudan kaydetmiyor, kutuyu o
    satırın altında açıyor.
  */
  const [secim, setSecim] = useState<Program | null>(null)
  const [tabanPuan, setTabanPuan] = useState('')
  const [basariSirasi, setBasariSirasi] = useState('')
  /*
    Bölüm listesi öğrencinin alanına göre süzülüyor; bu anahtar süzgeci
    kaldırıyor. Süzgeç olmadan sözel öğrenciye Bilgisayar Mühendisliği
    çıkıyordu; anahtar da şart, alan değiştirmeyi düşünen öğrenci aradığını
    hiç bulamazdı.
  */
  const [alanDisiniGoster, setAlanDisiniGoster] = useState(false)
  const alanSuzgeci = alanDisiniGoster ? null : varsayilanTur

  // Katalog dışı bir hedef kayıtlıysa ekran elle giriş kipinde açılıyor: eski
  // sürümde herkes iki adı serbest metin yazıyordu ve o kayıtlar duruyor.
  const [elleMod, setElleMod] = useState(() => hedef !== null && kayitliProgram === null)
  const [elleUniversite, setElleUniversite] = useState(hedef?.universite ?? '')
  const [elleBolum, setElleBolum] = useState(hedef?.bolum ?? '')
  const [ellePuanTuru, setEllePuanTuru] = useState<PuanTuru>(
    hedef?.puanTuru ?? varsayilanTur ?? 'ea',
  )
  const [elleTaban, setElleTaban] = useState(
    hedef?.tabanPuan != null && kayitliProgram === null ? puanMetni(hedef.tabanPuan) : '',
  )
  const [elleSira, setElleSira] = useState(
    kayitliProgram === null ? (hedef?.basariSirasi?.toString() ?? '') : '',
  )

  /*
    Seçim bölümü açık mı. Hedef kaydedilince kapanıyor (kullanıcı istedi:
    kaydettikten sonra liste açık kalınca iş bitmemiş gibi duruyordu); hedef
    üstteki kartta görünüyor, değiştirmek için tek düğme kalıyor. Hedef yoksa
    seçim her zaman açık.
  */
  const [seciciAcik, setSeciciAcik] = useState(false)
  const seciciGorunur = seciciAcik || hedef === null

  const [silmeAcik, setSilmeAcik] = useState(false)
  const [bilgiAcik, setBilgiAcik] = useState(false)
  /*
    Kayıt bildirimi. Kaydet ekranı kapatmıyor (kullanıcı kaldırttı: araç
    menüsüne atılmak, kaydettiği değeri görmeden ekrandan çıkarıyordu); kaydın
    işlendiğini bu kısa şerit söylüyor. Değer bir sayaç: art arda iki kayıtta
    şerit yeniden başlasın.
  */
  const [kayitBildirimi, setKayitBildirimi] = useState(0)
  useEffect(() => {
    if (kayitBildirimi === 0) return
    const zamanlayici = window.setTimeout(() => setKayitBildirimi(0), BILDIRIM_SURESI)
    return () => window.clearTimeout(zamanlayici)
  }, [kayitBildirimi])

  const bolumSonuclari = useMemo(
    () => bolumAdiAra(bolumArama, alanSuzgeci),
    [bolumArama, alanSuzgeci],
  )
  const acanlar = useMemo(
    () => (bolumSecimi ? bolumuAcanlar(bolumSecimi.ad, bolumSecimi.puanTuru) : []),
    [bolumSecimi],
  )
  const uniSonuclari = useMemo(() => programAra(acanlar, uniArama), [acanlar, uniArama])

  const yol = useMemo(
    () => hedefYolu(siraGecmisi, hedef?.basariSirasi ?? null),
    [siraGecmisi, hedef?.basariSirasi],
  )
  const guncelSiralama = siraGecmisi.length > 0 ? siraGecmisi[siraGecmisi.length - 1] : null

  const bolumSec = (secilen: BolumAdi) => {
    setBolumSecimi(secilen)
    setBolumArama('')
    setUniArama('')
    setGosterilen(SAYFA_BOYU)
    setSecim(null)
  }

  const programSec = (program: Program) => {
    if (ayniProgram(secim, program)) {
      setSecim(null)
      return
    }
    setSecim(program)
    // Kayıtlı hedefin kendisine dokunulduysa kutular kaydedilen sayılarla
    // açılıyor: kullanıcı onları elle düzeltmiş olabilir.
    if (hedef && ayniProgram(kayitliProgram, program) && hedef.tabanPuan != null && hedef.basariSirasi != null) {
      setTabanPuan(puanMetni(hedef.tabanPuan))
      setBasariSirasi(hedef.basariSirasi.toString())
      return
    }
    const t = tahminEt(program.universite, program.bolum)
    // Ondalık ayraç virgül: arayüzün geri kalanı puanı virgülle yazıyor.
    setTabanPuan(puanMetni(t.tabanPuan))
    setBasariSirasi(t.siralama.toString())
  }

  const secimKaydedilebilir = secim !== null && hedefSayilariGecerli(tabanPuan, basariSirasi)

  const secimiKaydet = () => {
    if (!secim || !secimKaydedilebilir) return
    setHedef({
      universite: secim.universite.ad,
      bolum: secim.bolum.ad,
      puanTuru: secim.bolum.puanTuru,
      tabanPuan: sayiOku(tabanPuan),
      basariSirasi: sayiOku(basariSirasi),
    })
    setSecim(null)
    setUniArama('')
    setSeciciAcik(false)
    setKayitBildirimi((n) => n + 1)
  }

  const elleKaydedilebilir =
    elleBolum.trim() !== '' &&
    bosVeyaGecerli(elleTaban, tabanPuanGecerli) &&
    bosVeyaGecerli(elleSira, basariSirasiGecerli)

  const elleKaydet = () => {
    if (!elleKaydedilebilir) return
    setHedef({
      universite: elleUniversite.trim(),
      bolum: elleBolum.trim(),
      puanTuru: ellePuanTuru,
      tabanPuan: sayiOku(elleTaban),
      basariSirasi: sayiOku(elleSira),
    })
    setSeciciAcik(false)
    setKayitBildirimi((n) => n + 1)
  }

  const isaretli = secim ?? kayitliProgram

  return (
    <div>
      <BaslikSatiri arac="hedef" baslik="Hedefim" />

      <HedefKarti
        hedef={hedef}
        program={kayitliProgram}
        yol={yol}
        onBilgi={() => setBilgiAcik(true)}
      />

      {seciciGorunur ? (
        <Kart className="mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="flex items-center gap-1 font-display text-[17px] font-extrabold">
              Hedef üniversiten
              <BilgiDugmesi onClick={() => setBilgiAcik(true)} />
            </h2>
            {hedef && (
              <button
                type="button"
                onClick={() => {
                  setSeciciAcik(false)
                  setSecim(null)
                }}
                className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-extrabold text-muted-foreground transition active:opacity-70"
              >
                Vazgeç
              </button>
            )}
          </div>

          {elleMod ? (
            <div className="mt-3 space-y-3">
              <div>
                <Etiket htmlFor="hedef-bolum">Bölüm</Etiket>
                <Alan
                  id="hedef-bolum"
                  value={elleBolum}
                  onChange={(e) => setElleBolum(e.target.value)}
                  placeholder="örn. Hukuk"
                />
              </div>
              <div>
                <Etiket htmlFor="hedef-universite">Üniversite</Etiket>
                <Alan
                  id="hedef-universite"
                  value={elleUniversite}
                  onChange={(e) => setElleUniversite(e.target.value)}
                  placeholder="örn. Ankara Üniversitesi"
                />
              </div>
              <div>
                <Etiket>Puan türü</Etiket>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(PUAN_TURU_ADI) as PuanTuru[]).map((t) => (
                    <Cip key={t} secili={ellePuanTuru === t} onClick={() => setEllePuanTuru(t)}>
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
                    value={elleTaban}
                    onChange={(e) => setElleTaban(e.target.value.replace(/[^0-9,.]/g, '').slice(0, 7))}
                    placeholder="örn. 470"
                    className="rakam"
                  />
                </div>
                <div>
                  <Etiket htmlFor="hedef-sira">Başarı sırası</Etiket>
                  <Alan
                    id="hedef-sira"
                    inputMode="numeric"
                    value={elleSira}
                    onChange={(e) => setElleSira(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))}
                    placeholder="örn. 25000"
                    className="rakam"
                  />
                </div>
              </div>
              <Buton className="w-full" onClick={elleKaydet} disabled={!elleKaydedilebilir}>
                <Check size={18} aria-hidden />
                Kaydet
              </Buton>
            </div>
          ) : (
            <>
              {bolumSecimi ? (
                <div className="mt-3 flex items-center gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                    <GraduationCap size={20} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold text-muted-foreground">
                      Bölüm · {PUAN_TURU_ADI[bolumSecimi.puanTuru]}
                    </span>
                    <span className="block text-[15px] leading-tight font-extrabold">
                      {bolumSecimi.ad}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBolumSecimi(null)
                      setSecim(null)
                    }}
                    className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-extrabold text-primary transition active:opacity-70"
                  >
                    Değiştir
                  </button>
                </div>
              ) : (
                <div className="mt-3">
                  <Etiket htmlFor="hedef-bolum-ara">Önce bölümünü seç</Etiket>
                  <AramaAlani
                    id="hedef-bolum-ara"
                    deger={bolumArama}
                    onDegis={setBolumArama}
                    ipucu="Bölüm ara"
                  />
                  <Liste
                    bos={
                      bolumArama.trim() === ''
                        ? 'Bölüm adını yazmaya başla.'
                        : alanSuzgeci
                          ? 'Alanına uyan böyle bir bölüm bulamadım.'
                          : 'Bu adla bölüm bulamadım.'
                    }
                  >
                    {bolumSonuclari.map((b) => (
                      <SecimSatiri
                        key={`${b.puanTuru}|${b.ad}`}
                        baslik={b.ad}
                        alt={PUAN_TURU_ADI[b.puanTuru]}
                        onSec={() => bolumSec(b)}
                      />
                    ))}
                  </Liste>
                  {varsayilanTur !== null && (
                    <button
                      type="button"
                      onClick={() => setAlanDisiniGoster((a) => !a)}
                      className="mt-2 w-full rounded-lg py-1 text-center text-[13px] font-bold text-ikincil transition active:opacity-70"
                    >
                      {alanDisiniGoster
                        ? 'Yalnızca alanımdaki bölümler'
                        : 'Alanım dışındaki bölümleri de göster'}
                    </button>
                  )}
                </div>
              )}

              {bolumSecimi && (
                <>
                  {/* Bir üniversiteye dokununca liste yalnız onu gösteriyor
                      (kullanıcı istedi: öbürleri altta kalınca kontrol kutusu
                      kalabalıkta kayboluyordu). Aynı satıra ya da "Başka
                      üniversite seç"e dokunmak listeyi geri getiriyor. */}
                  {!secim && (
                    <div className="mt-3">
                      <AramaAlani
                        id="hedef-universite-ara"
                        deger={uniArama}
                        onDegis={(deger) => {
                          setUniArama(deger)
                          setGosterilen(SAYFA_BOYU)
                        }}
                        ipucu="Üniversite ya da şehir ara"
                      />
                    </div>
                  )}

                  {!secim && uniSonuclari.length === 0 ? (
                    <p className="px-3 py-4 text-center text-sm text-muted-foreground">
                      Bu bölümü açan böyle bir üniversite bulamadım.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {(secim ? [secim] : uniSonuclari.slice(0, gosterilen)).map((p) => {
                        const acik = ayniProgram(secim, p)
                        return (
                          <li key={p.universite.id}>
                            <UniversiteSatiri
                              program={p}
                              guncelSiralama={guncelSiralama}
                              isaretli={ayniProgram(isaretli, p)}
                              kayitli={ayniProgram(kayitliProgram, p)}
                              onSec={() => programSec(p)}
                            />
                            {acik && (
                              <div className="mt-2 space-y-3 rounded-xl border border-border px-3 pt-1 pb-3">
                                <HedefKontrolu
                                  idOneki="hedef-kontrol"
                                  tabanPuan={tabanPuan}
                                  basariSirasi={basariSirasi}
                                  onTabanPuan={setTabanPuan}
                                  onBasariSirasi={setBasariSirasi}
                                />
                                <Buton
                                  className="w-full"
                                  onClick={secimiKaydet}
                                  disabled={!secimKaydedilebilir}
                                >
                                  <Check size={18} aria-hidden />
                                  {ayniProgram(kayitliProgram, p) ? 'Kaydet' : 'Hedefim yap'}
                                </Buton>
                                <button
                                  type="button"
                                  onClick={() => setSecim(null)}
                                  className="w-full rounded-lg py-1 text-center text-[13px] font-bold text-ikincil transition active:opacity-70"
                                >
                                  Başka üniversite seç
                                </button>
                              </div>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  {!secim && uniSonuclari.length > gosterilen && (
                    <button
                      type="button"
                      onClick={() => setGosterilen((n) => n + SAYFA_BOYU)}
                      className="mt-2 w-full rounded-lg py-2 text-center text-[13px] font-bold text-ikincil transition active:opacity-70"
                    >
                      Daha fazla göster ({uniSonuclari.length - gosterilen} üniversite daha)
                    </button>
                  )}
                </>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setElleMod((a) => !a)
              setSecim(null)
            }}
            className="mt-3 w-full rounded-lg py-1 text-center text-[13px] font-bold text-ikincil transition active:opacity-70"
          >
            {elleMod ? 'Listeden seçeyim' : 'Listede yok mu? Kendim yazayım'}
          </button>
        </Kart>
      ) : (
        <Buton bicim="ikincil" className="mt-4 w-full" onClick={() => setSeciciAcik(true)}>
          <Pencil size={17} aria-hidden />
          Hedefi değiştir
        </Buton>
      )}

      {hedef && (
        <Buton bicim="tehlike" className="mt-3 w-full" onClick={() => setSilmeAcik(true)}>
          <Trash2 size={17} aria-hidden />
          Hedefi sil
        </Buton>
      )}

      {/* Tahmin ve ÖSYM notu sayfanın altında duruyordu; kullanıcı kaldırttı
          (ekranın sonunda iki kutu kötü duruyordu). Cümleler süs değil, o yüzden
          silinmedi: sayıların yanındaki (i) düğmesi bu pencereyi açıyor. Sayının
          tahmin olduğunu ekranda "~" ve kutulardaki "(tahmini)" de söylüyor. */}
      <BilgiPenceresi acik={bilgiAcik} onKapat={() => setBilgiAcik(false)} />

      {/* Kayıt bildirimi — Yapılacaklar'daki toast'ın kalıbı, alt menünün üstünde. */}
      {kayitBildirimi > 0 && (
        <div
          key={kayitBildirimi}
          className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+var(--guvenli-alt))] z-40 flex justify-center px-6 tablet:right-[var(--ray)] tablet:bottom-[calc(1.5rem+var(--guvenli-alt))]"
        >
          <p
            role="status"
            className="acilir-giris max-w-md rounded-2xl bg-ters px-4 py-3 text-center text-[13.5px] font-bold text-ters-yazi shadow-kart"
          >
            Hedefin kaydedildi.
          </p>
        </div>
      )}

      <Onay
        acik={silmeAcik}
        baslik="Hedef silinsin mi?"
        aciklama="Kaydettiğin bölüm ve sıralama bilgisi silinecek."
        onOnayla={() => {
          setHedef(null)
          setSilmeAcik(false)
          setSecim(null)
        }}
        onIptal={() => setSilmeAcik(false)}
      />
    </div>
  )
}

/** Ekranın başı: hedefin kendisi ve ona giden yol. */
function HedefKarti({
  hedef,
  program,
  yol,
  onBilgi,
}: {
  hedef: Hedef | null
  program: Program | null
  yol: HedefYolu | null
  onBilgi: () => void
}) {
  if (!hedef) {
    return (
      <Kart className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight font-extrabold">Henüz hedefin yok.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Aşağıdan bölümünü ve üniversiteni seç, yolunu birlikte çizelim.
          </p>
        </div>
        <Rabi poz="haritali" boyut={68} etiket="haritaya bakıyor" />
      </Kart>
    )
  }

  return (
    <Kart>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display text-[20px] leading-tight font-extrabold">{hedef.bolum}</p>
          {hedef.universite && (
            <p className="mt-0.5 text-sm font-medium text-muted-foreground">{hedef.universite}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
              {PUAN_TURU_ADI[hedef.puanTuru]}
            </span>
            {program && (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                {program.universite.sehir ? `${program.universite.sehir} · ` : ''}
                {turAdi(program.universite)}
              </span>
            )}
          </div>
        </div>
        <Rabi poz="haritali" boyut={64} etiket="haritadan yol buluyor" className="-mt-1 -mr-1" />
      </div>

      <div className="mt-3 border-t border-border pt-3">
        {hedef.basariSirasi == null ? (
          <p className="text-sm text-muted-foreground">
            Gereken başarı sırasını girersen yolunu çizerim.
          </p>
        ) : yol === null ? (
          <p className="text-sm text-muted-foreground">
            Bir deneme ekleyince hedefine ne kadar kaldığını burada çizerim.
          </p>
        ) : (
          <>
            {yol.kalan > 0 ? (
              <p className="flex items-baseline gap-2">
                <span className="rakam font-display text-[34px] leading-none font-extrabold text-primary">
                  {siraYaz(yol.kalan)}
                </span>
                <span className="text-[15px] font-bold text-muted-foreground">sıra kaldı</span>
                <BilgiDugmesi onClick={onBilgi} className="ml-auto self-center" />
              </p>
            ) : (
              <p className="text-[17px] font-extrabold text-success">
                Tahminî sıran hedefine yetiyor
                {yol.kalan < 0 && (
                  <span className="rakam"> · {siraYaz(-yol.kalan)} sıra öndesin</span>
                )}
                .
              </p>
            )}

            {yol.yukselis > 0 ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-bold text-success">
                <TrendingUp size={15} aria-hidden />
                <span>
                  İlk denemenden bu yana <span className="rakam">{siraYaz(yol.yukselis)}</span> sıra
                  yükseldin.
                </span>
              </p>
            ) : yol.yukselis < 0 ? (
              <p className="mt-1.5 text-[13px] font-medium text-muted-foreground">
                İlk denemene göre <span className="rakam">{siraYaz(-yol.yukselis)}</span> sıra
                gerisindesin.
              </p>
            ) : null}

            <YolCizgisi yol={yol} />
          </>
        )}
      </div>
    </Kart>
  )
}

/**
 * İlk denemeden hedefe giden çizgi: geçilen kısım dolu, kalan kısım kesik,
 * ucunda bayrak. Rabi öğrencinin durduğu yerde.
 *
 * Rabi'nin başı daire içine kırpılmıyor: önceki taslakta tam boy görselden
 * kare kesilip daireye sokulmuştu, kulaklar kesiliyor ve yüz kutuya
 * sıkışıyordu (kullanıcı "Rabi profilinde hata var" dedi). Artık uygulamanın
 * kendi `kafa` pozu olduğu gibi duruyor; oranı `Rabi` bileşeni koruyor.
 */
function YolCizgisi({ yol }: { yol: HedefYolu }) {
  const yuzde = (konum: number) => `${konum * 100}%`
  // "Sen" etiketi uçlarda kart dışına taşmasın diye ortaya doğru itiliyor;
  // tavşan ve işaret gerçek yerinde kalıyor.
  const etiketKonumu = Math.min(0.82, Math.max(0.18, yol.konum))

  return (
    <div className="mt-3" aria-hidden>
      <div className="relative mr-6 ml-2 h-[78px]">
        {/* Geçilen yol */}
        <div
          className="absolute top-[48px] left-0 h-[5px] rounded-full bg-primary-dolu"
          style={{ width: yuzde(yol.konum) }}
        />
        {/* Kalan yol */}
        <div
          className="absolute top-[50px] right-0 border-t-2 border-dashed border-primary/35"
          style={{ left: yuzde(yol.konum) }}
        />
        {/* Önceki denemeler */}
        {yol.noktalar.map((konum, i) => (
          <span
            key={i}
            className="absolute top-[50.5px] size-2.5 -translate-1/2 rounded-full border-2 border-primary-dolu bg-card"
            style={{ left: yuzde(konum) }}
          />
        ))}
        {/* Bayrak */}
        <Flag
          size={22}
          className="absolute top-[30px] left-full -ml-1 text-primary"
          fill="currentColor"
          fillOpacity={0.18}
        />
        {/* Öğrenci */}
        <span
          className="absolute top-[50.5px] size-3.5 -translate-1/2 rounded-full bg-primary-dolu ring-[3px] ring-card"
          style={{ left: yuzde(yol.konum) }}
        />
        <span className="absolute top-0 -translate-x-1/2" style={{ left: yuzde(yol.konum) }}>
          <Rabi poz="kafa" boyut={40} etiket="yoldaki yerin" />
        </span>
        <span
          className="rakam absolute top-[60px] -translate-x-1/2 rounded-full bg-primary-dolu px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap text-white"
          style={{ left: yuzde(etiketKonumu) }}
        >
          Sen ~{siraYaz(yol.simdi)}
        </span>
      </div>
      <div className="mt-1 flex justify-between text-[11.5px] font-bold text-muted-foreground">
        <span>
          İlk deneme <span className="rakam">~{siraYaz(yol.ilk)}</span>
        </span>
        <span>
          Hedef <span className="rakam">{siraYaz(yol.hedef)}</span>
        </span>
      </div>
    </div>
  )
}

/** Üniversite listesinin satırı: ad, uzaklık, programın sırası ve seçim dairesi. */
function UniversiteSatiri({
  program,
  guncelSiralama,
  isaretli,
  kayitli,
  onSec,
}: {
  program: Program
  guncelSiralama: number | null
  isaretli: boolean
  kayitli: boolean
  onSec: () => void
}) {
  const { universite, bolum } = program
  const uzaklik = guncelSiralama === null ? null : guncelSiralama - bolum.basariSirasi

  return (
    <button
      type="button"
      onClick={onSec}
      aria-pressed={isaretli}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.99]',
        isaretli ? 'border-primary bg-primary-soft' : 'border-border bg-card',
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-tight font-extrabold">{universite.ad}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {uzaklik !== null &&
            (uzaklik <= 0 ? (
              <span className="rounded-full bg-success-soft px-2 py-px text-[11px] font-bold text-success">
                Sıran yetiyor
              </span>
            ) : (
              <span className="rakam rounded-full bg-primary-soft px-2 py-px text-[11px] font-bold text-primary">
                {siraYaz(uzaklik)} sıra uzakta
              </span>
            ))}
          <span className="text-xs font-medium text-muted-foreground">
            {universite.sehir ? `${universite.sehir} · ` : ''}
            {turAdi(universite)}
            {kayitli && ' · Hedefin'}
          </span>
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="rakam block text-[15px] leading-tight font-extrabold">
          {siraYaz(bolum.basariSirasi)}
        </span>
        <span className="block text-[11px] font-medium text-muted-foreground">sıra</span>
      </span>
      <span
        className={cn(
          'grid size-5 shrink-0 place-items-center rounded-full border-2',
          isaretli ? 'border-primary-dolu bg-primary-dolu text-white' : 'border-border',
        )}
      >
        {isaretli && <Check size={12} strokeWidth={3.5} aria-hidden />}
      </span>
    </button>
  )
}

/** Sayıların nereden geldiğini anlatan pencereyi açan küçük (i). */
function BilgiDugmesi({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Bu sayılar nereden geliyor?"
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition active:opacity-70',
        className,
      )}
    >
      <Info size={17} aria-hidden />
    </button>
  )
}

/**
 * Tahmin ve ÖSYM notu. `Onay`ın alttan açılan penceresiyle aynı görünüm, ama
 * tek düğmeli: burada onaylanacak bir şey yok, yalnızca okunup kapatılıyor.
 */
function BilgiPenceresi({ acik, onKapat }: { acik: boolean; onKapat: () => void }) {
  // Geri tuşu pencereyi kapatsın; yoksa ekrandan tamamen çıkardı.
  useGeriKatmani(acik, onKapat)
  const baslikId = useId()
  const tamamRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (acik) tamamRef.current?.focus({ preventScroll: true })
  }, [acik])

  if (!acik) return null
  return (
    <div
      className="katman-zemin fixed inset-0 z-50 flex items-end justify-center bg-black/40 px-4 pt-[calc(1rem+var(--guvenli-ust))] pb-[calc(1rem+var(--guvenli-alt))]"
      onClick={(olay) => {
        if (olay.target === olay.currentTarget) onKapat()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={baslikId}
        onKeyDown={(olay) => {
          olay.stopPropagation()
          if (olay.key === 'Escape') {
            olay.preventDefault()
            onKapat()
          }
        }}
        className="alt-pencere-girisi w-full max-w-md rounded-2xl border border-border bg-card p-5"
      >
        <p id={baslikId} className="font-display text-lg font-extrabold">
          Bu sayılar nereden geliyor?
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Taban puan ve senin sıran <strong className="text-foreground">tahmindir</strong>. Sıran
          denemelerinden hesaplanıyor.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Rabi ÖSYM ile bağlantılı değildir; sayılar ÖSYM'nin herkese açık yayınlarından
          derlenmiştir.
        </p>
        <Buton ref={tamamRef} type="button" className="mt-5 w-full" onClick={onKapat}>
          Tamam
        </Buton>
      </div>
    </div>
  )
}
