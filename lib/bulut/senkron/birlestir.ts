/**
 * Birleştirme kuralları — saf işlevler, Firebase bilmez.
 *
 * İki ayrı yer kullanır:
 *  1. **Yükleme** (plan §5.2): yalnız "yalnız eklenen" listeler her yüklemede
 *     buluttakiyle birleştirilir (`pomodoroGecmis` `id`, `oyunGecmisi`
 *     `tarih+oyun+saniye`, `rozetler` `rozetId`, ayrıca `aylikOzetler` ay
 *     anahtarı). Bunlarda silme özelliği yok, yani birleştirmek silineni geri
 *     getirmez; öbür anahtarlarda birleştirme silinen kaydı diriltirdi
 *     ("silinen deneme geri gelmiyor" kabul ölçütü).
 *  2. **Geri yükleme** (kullanıcı onayıyla, tek seferlik): kayıp olmasın diye
 *     listeler kimliğe göre birleşir; aynı kimlikte bu cihazdaki kayıt kalır.
 *     Tekil ayarlar (ayarlar, hedef, pomodoro ayarı) buluttakinden gelir:
 *     kullanıcı "buluttan geri yükle" dedi, yeni telefonda sınıf ve hedef
 *     yeniden sorulmasın (plan §2).
 */

type Kayit = Record<string, unknown>

function nesneMi(d: unknown): d is Kayit {
  return typeof d === 'object' && d !== null && !Array.isArray(d)
}

/** Kimliğe göre birleşim; aynı kimlikte `oncelikli` taraf kalır, sıra: önce öncelikli. */
export function kimligeGoreBirlestir(
  oncelikli: unknown,
  ikincil: unknown,
  kimlik: (k: unknown) => string,
): unknown[] {
  const a = Array.isArray(oncelikli) ? oncelikli : []
  const b = Array.isArray(ikincil) ? ikincil : []
  const gorulen = new Set<string>()
  const sonuc: unknown[] = []
  for (const k of [...a, ...b]) {
    const id = kimlik(k)
    if (gorulen.has(id)) continue
    gorulen.add(id)
    sonuc.push(k)
  }
  return sonuc
}

/** `id` alanı varsa o, yoksa kaydın kendisi (birebir aynı kayıt bir kez kalır). */
export function varsayilanKimlik(k: unknown): string {
  if (nesneMi(k) && typeof k.id === 'string' && k.id) return `id:${k.id}`
  return `json:${JSON.stringify(k)}`
}

export const pomodoroKimligi = (k: unknown) => (nesneMi(k) ? `id:${String(k.id)}` : varsayilanKimlik(k))
export const oyunTuruKimligi = (k: unknown) =>
  nesneMi(k) ? `${String(k.tarih)}|${String(k.oyun)}|${String(k.saniye)}` : varsayilanKimlik(k)
export const rozetKimligi = (k: unknown) => (nesneMi(k) ? String(k.rozetId) : varsayilanKimlik(k))
export const gunKimligi = (k: unknown) => (nesneMi(k) ? `gun:${String(k.tarih)}` : varsayilanKimlik(k))

/** Rozet: aynı rozetin en erken kazanılma tarihi kalır (iki cihazda ayrı günlerde kazanılmış olabilir). */
export function rozetleriBirlestir(yerel: unknown, bulut: unknown): unknown[] {
  const harita = new Map<string, unknown>()
  for (const k of [...(Array.isArray(yerel) ? yerel : []), ...(Array.isArray(bulut) ? bulut : [])]) {
    const id = rozetKimligi(k)
    const onceki = harita.get(id)
    if (!onceki) harita.set(id, k)
    else if (nesneMi(k) && nesneMi(onceki) && String(k.tarih) < String(onceki.tarih)) harita.set(id, k)
  }
  return [...harita.values()]
}

/**
 * Oyun turları: birleşim, sonra yereldeki sınır (`OYUN_GECMIS_SINIRI`) kadar en
 * yeni kayıt. Sınır burada parametre: `lib/depo.ts`'e bağlanmasın diye.
 */
export function oyunGecmisiniBirlestir(yerel: unknown, bulut: unknown, sinir: number): unknown[] {
  const hepsi = kimligeGoreBirlestir(yerel, bulut, oyunTuruKimligi)
  if (hepsi.length <= sinir) return hepsi
  // Sıra korunarak en yeni `sinir` kayıt: tarihe göre kararlı sıralayıp sondan kes.
  const sirali = hepsi
    .map((k, i) => ({ k, i, t: nesneMi(k) ? String(k.tarih) : '' }))
    .sort((x, y) => (x.t === y.t ? x.i - y.i : x.t < y.t ? -1 : 1))
  return sirali.slice(sirali.length - sinir).map((x) => x.k)
}

/** Harita birleşimi; aynı anahtarda `oncelikli` taraf kalır. */
export function haritaBirlestir(oncelikli: unknown, ikincil: unknown): Kayit {
  return { ...(nesneMi(ikincil) ? ikincil : {}), ...(nesneMi(oncelikli) ? oncelikli : {}) }
}

/** Oyun rekorları: aynı oyunda her sayı alanının büyüğü, son tarih en yenisi (rekor düşmesin). */
export function oyunRekorlariniBirlestir(yerel: unknown, bulut: unknown): Kayit {
  const a = nesneMi(yerel) ? yerel : {}
  const b = nesneMi(bulut) ? bulut : {}
  const sonuc: Kayit = { ...b, ...a }
  for (const oyun of Object.keys(a)) {
    const x = a[oyun]
    const y = b[oyun]
    if (!nesneMi(x) || !nesneMi(y)) continue
    const birlesik: Kayit = { ...y, ...x }
    for (const alan of Object.keys(birlesik)) {
      const xs = x[alan]
      const ys = y[alan]
      if (typeof xs === 'number' && typeof ys === 'number') birlesik[alan] = Math.max(xs, ys)
      else if (typeof xs === 'string' && typeof ys === 'string') birlesik[alan] = xs > ys ? xs : ys
    }
    sonuc[oyun] = birlesik
  }
  return sonuc
}

/** Soru Bankası: konu başına daha uzun (daha çok soru çözülmüş) dizi kalır. */
export function soruBankasiniBirlestir(yerel: unknown, bulut: unknown): Kayit {
  const a = nesneMi(yerel) ? yerel : {}
  const b = nesneMi(bulut) ? bulut : {}
  const sonuc: Kayit = { ...b, ...a }
  for (const konu of Object.keys(b)) {
    const x = a[konu]
    const y = b[konu]
    if (typeof x === 'string' && typeof y === 'string' && y.length > x.length) sonuc[konu] = y
  }
  return sonuc
}

/** Soru Bankası testleri: konu → test iki düzeyli birleşim, aynı testte bu cihazdaki. */
export function testleriBirlestir(yerel: unknown, bulut: unknown): Kayit {
  const a = nesneMi(yerel) ? yerel : {}
  const b = nesneMi(bulut) ? bulut : {}
  const sonuc: Kayit = { ...b, ...a }
  for (const konu of Object.keys(b)) {
    if (nesneMi(a[konu]) && nesneMi(b[konu])) sonuc[konu] = haritaBirlestir(a[konu], b[konu])
  }
  return sonuc
}
