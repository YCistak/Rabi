'use client'

import { Check, ChevronRight, Play, RotateCcw, Star, Timer } from 'lucide-react'
import { sureMetni, sureSayiBirim } from '@/lib/soru-bankasi/bicim'
import { dersAdi, konuDersi } from '@/lib/soru-bankasi/ders'
import { BANKA_DIZINLERI, type BankaKonusu } from '@/lib/soru-bankasi/dizin'
import { konuIstatistigi, siradakiTest, testDurumu, testSayisi, testSoruSayisi } from '@/lib/soru-bankasi/ilerleme'
import { TEST_BOYUTU, zorlukEtiketi } from '@/lib/soru-bankasi/mantik'
import { yarimTestBul } from '@/lib/soru-bankasi/oturum'
import type { OturumKayitlari } from '@/lib/soru-bankasi/oturum-kaydi'
import type { BankaSorusu, SoruBankasiKaydi, SoruBankasiTestleri } from '@/lib/soru-bankasi/tip'
import { cn } from '@/lib/utils'
import { BilgiKutusu, dersStili, HizliKutular, SureDegeri, UstBaslik, UstEtiket, ZorlukCipi } from './ortak'

/** Konunun dizindeki yeri: ders, sınıf, tema adı (başlıkta "Matematik · 9. sınıf · Sayılar"). */
export function konuYeri(konuId: string): { sinif: 9 | 10 | 11; tema: string } | null {
  for (const sinif of BANKA_DIZINLERI[konuDersi(konuId)]) {
    for (const tema of sinif.temalar) if (tema.konular.some((k) => k.id === konuId)) return { sinif: sinif.sinif, tema: tema.ad }
  }
  return null
}

/** Bir testin zorluğu: sorularının çoğunluğu. */
export function testZorlugu(sorular: readonly BankaSorusu[], test: number) {
  const parca = sorular.slice(test * TEST_BOYUTU, (test + 1) * TEST_BOYUTU)
  return parca.length > 0 ? zorlukEtiketi(parca.map((s) => s.zorluk)) : 'Orta'
}

/**
 * Konu ekranı: özet kutuları, doğru/yanlış yığını, konunun Yanlışlarım ve
 * Yıldızlılar kutuları ve testlerin yolu (bitmiş, yarım, sıradaki, yeni).
 * Teste basmak başlatma sayfasını açar.
 */
export function KonuSayfasi({
  konu,
  sorular,
  kayit,
  testler,
  oturumlar,
  yanlisVar,
  yildizVar,
  onTest,
  onListe,
}: {
  konu: BankaKonusu
  sorular: BankaSorusu[]
  kayit: SoruBankasiKaydi
  testler: SoruBankasiTestleri
  oturumlar: OturumKayitlari
  yanlisVar: boolean
  yildizVar: boolean
  onTest: (test: number) => void
  onListe: (tur: 'yanlis' | 'yildiz') => void
}) {
  const ders = konuDersi(konu.id)
  const yer = konuYeri(konu.id)
  const sayi = sorular.length
  const ist = konuIstatistigi(kayit, testler, oturumlar, konu.id, sayi)
  const adet = testSayisi(sayi)
  // Eski sürümün yarım testi (ayrı kaydı yok, yalnız d/y'den bulunur).
  const eskiYarim = yarimTestBul(kayit, testler, konu.id, sayi)
  const durumlar = Array.from({ length: adet }, (_, test) => {
    const d = testDurumu(testler, oturumlar, konu.id, test, testSoruSayisi(sayi, test))
    return { ...d, eskiYarim: !d.oturum && !d.sonuc && eskiYarim?.test === test }
  })
  const siradaki = siradakiTest(durumlar.map((d) => (d.eskiYarim ? { ...d, oturum: undefined } : d)))
  const soruBasi = ist.soruBasi === null ? null : sureSayiBirim(ist.soruBasi)

  return (
    <main className="sayfa-girisi mx-auto max-w-md px-4 pb-28 tablet:max-w-none tablet:px-0 tablet:pb-6 tablet:@container" style={dersStili(ders)}>
      <UstBaslik alt={`${dersAdi(ders)}${yer ? ` · ${yer.sinif}. sınıf · ${yer.tema}` : ''}`} />
      {/* Tablette (≥ 40rem) özet kartı ile iki kutu yan yana; testler ızgara. */}
      <div className="tablet:@min-[40rem]:grid tablet:@min-[40rem]:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] tablet:@min-[40rem]:gap-x-3">
      <section className="rounded-[22px] border-[1.5px] border-[color:var(--d-kenar)] bg-[color:var(--d)] p-4">
        <UstEtiket className="text-[color:var(--d-koyu)] opacity-80">Konu</UstEtiket>
        <h1 className="mt-1 font-display text-[22px] leading-tight font-black text-foreground">{konu.ad}</h1>
        <div className="mt-3.5 grid grid-cols-3 gap-2">
          <BilgiKutusu baslik={<>Çözülen<br />sorular</>} className="bg-[color:var(--d-kart)]">
            {ist.cozulen}
            <small className="text-[0.6em] font-extrabold text-muted-foreground">/{sayi}</small>
          </BilgiKutusu>
          <BilgiKutusu baslik={<>Doğruluk<br />oranı</>} className="bg-[color:var(--d-kart)]">
            {ist.dogruluk === null ? '—' : `%${ist.dogruluk}`}
          </BilgiKutusu>
          <BilgiKutusu baslik={<>Soru başına<br />dakika</>} className="bg-[color:var(--d-kart)]">
            {soruBasi ? <SureDegeri {...soruBasi} /> : '—'}
          </BilgiKutusu>
        </div>
        <div className="mt-3 flex h-2 overflow-hidden rounded-[5px] bg-[color:var(--d-kenar)]" aria-hidden>
          <i className="block h-full bg-success-dolu" style={{ width: `${(ist.dogru / Math.max(1, sayi)) * 100}%` }} />
          <i className="block h-full bg-danger-dolu" style={{ width: `${(ist.yanlis / Math.max(1, sayi)) * 100}%` }} />
        </div>
        <div className="rakam mt-[7px] flex flex-wrap gap-x-3 gap-y-1 text-[12px] font-extrabold text-muted-foreground">
          <span><i className="mr-1 inline-block size-2 rounded-[2px] bg-success-dolu" />{ist.dogru} doğru</span>
          <span><i className="mr-1 inline-block size-2 rounded-[2px] bg-danger-dolu" />{ist.yanlis} yanlış</span>
          <span><i className="mr-1 inline-block size-2 rounded-[2px] bg-[color:var(--d-kenar)]" />{sayi - ist.cozulen} çözülmedi</span>
        </div>
      </section>

      <HizliKutular
        kutular={[
          { ad: 'Yanlışlarım', ikon: RotateCcw, ton: 'kirmizi', var: yanlisVar, onAc: () => onListe('yanlis') },
          { ad: 'Yıldızlılar', tamAd: 'Yıldızlı sorular', ikon: Star, ton: 'sari', var: yildizVar, onAc: () => onListe('yildiz') },
        ]}
        className="tablet:@min-[40rem]:mt-0 tablet:@min-[40rem]:grid-cols-1 tablet:@min-[40rem]:grid-rows-2"
      />
      </div>

      <h2 className="mx-1 mt-[22px] mb-2.5 font-display text-[17px] font-black">Testler</h2>
      <ol className="relative pb-2 tablet:@min-[36rem]:grid tablet:@min-[36rem]:grid-cols-2 tablet:@min-[36rem]:gap-x-4 tablet:@min-[54rem]:grid-cols-3">
        {/* Yolun kesik çizgisi düğümlerin arkasında; ızgarada yol yok. */}
        <span
          aria-hidden
          className="absolute top-[30px] bottom-[30px] left-[21px] w-0.5 tablet:@min-[36rem]:hidden"
          style={{ background: 'repeating-linear-gradient(var(--border) 0 6px, transparent 6px 11px)' }}
        />
        {durumlar.map((d, test) => {
          const zorluk = testZorlugu(sorular, test)
          const soruSayisi = testSoruSayisi(sayi, test)
          const yarim = d.oturum ?? null
          const bitti = !yarim && !d.eskiYarim && d.sonuc
          const siradakiMi = test === siradaki && !yarim && !d.eskiYarim
          return (
            <li key={test}>
              <button type="button" onClick={() => onTest(test)} className="group relative flex w-full items-center gap-3 py-1.5 text-left">
                <span
                  className={cn(
                    'rakam relative z-[1] grid size-11 shrink-0 place-items-center rounded-full text-[16px] font-black',
                    bitti && 'bg-success-dolu text-white',
                    (yarim || d.eskiYarim) && 'bg-card text-primary shadow-[inset_0_0_0_3px_var(--primary-parlak)]',
                    siradakiMi && 'bg-primary-parlak text-white shadow-[0_0_0_5px_var(--primary-soft)]',
                    !bitti && !yarim && !d.eskiYarim && !siradakiMi && 'bg-card text-muted-foreground shadow-[inset_0_0_0_2px_var(--border)]',
                  )}
                >
                  {bitti ? <Check size={20} strokeWidth={3} aria-hidden /> : test + 1}
                </span>
                <span
                  className={cn(
                    'flex min-h-[66px] min-w-0 flex-1 items-center gap-2.5 rounded-[18px] border border-secili-kenar py-[11px] pr-3 pl-3.5 transition group-active:scale-[0.985]',
                    yarim || d.eskiYarim ? 'bg-primary-soft' : 'golge-kart bg-card',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <b className="flex items-center gap-[7px] text-[15.5px] font-black">
                      Test <span className="rakam">{test + 1}</span> <ZorlukCipi zorluk={zorluk} />
                    </b>
                    <small className="rakam mt-[3px] flex items-center gap-[5px] text-[12.5px] font-bold text-muted-foreground">
                      {bitti && d.sonuc ? (
                        <>
                          <Timer size={14} aria-hidden /> {sureMetni(d.sonuc.sure)}
                        </>
                      ) : yarim ? (
                        <span>
                          {yarim.sira + 1}. soruda kaldın · {Object.keys(yarim.secimler).length}/{soruSayisi}
                        </span>
                      ) : d.eskiYarim && eskiYarim ? (
                        <span>
                          {eskiYarim.cozulen}/{eskiYarim.toplam} çözüldü
                        </span>
                      ) : (
                        <span>
                          {siradakiMi && <b className="font-black text-primary">Sıradaki · </b>}
                          {soruSayisi} soru
                        </span>
                      )}
                    </small>
                  </span>
                  {bitti && d.sonuc ? (
                    <span className="rakam text-right text-[16px] leading-tight font-black">
                      {d.sonuc.dogru}/{d.sonuc.dogru + d.sonuc.yanlis + d.sonuc.bos}
                      <small className="block text-[11px] font-extrabold text-muted-foreground">doğru</small>
                    </span>
                  ) : yarim || d.eskiYarim ? (
                    <span className="flex h-9 items-center gap-1 rounded-xl bg-primary-parlak px-3 text-[13.5px] font-black text-white">
                      <Play size={13} className="fill-current" aria-hidden /> Devam
                    </span>
                  ) : (
                    <ChevronRight size={18} className="shrink-0 text-muted-foreground" aria-hidden />
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </main>
  )
}
