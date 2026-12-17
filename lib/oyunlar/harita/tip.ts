import type { KonuDersId } from '@/lib/konu'

export type HaritaParca = { id: string; ad: string; karsilik?: string }
type Temel = { kimlik?: string; soru: string; aciklama: string; baglam?: string; zorluk?: 1 | 2 | 3 }
export type HaritaTur = Temel & (
  | { tur: 'sec'; tekSecim?: boolean; parcalar: readonly HaritaParca[]; dogru: readonly string[]; dizilim?: 'satir' | 'dize'; satirlar?: readonly (readonly string[])[]; tersCeviri?: { soru: string; baglam: string; parcalar: readonly HaritaParca[]; dogru: readonly string[] } }
  | { tur: 'sirala'; parcalar: readonly HaritaParca[]; dogru: readonly string[] }
  | { tur: 'esle'; parcalar: readonly HaritaParca[]; hedefler: readonly HaritaParca[]; dogru: Readonly<Record<string, string>> }
  | { tur: 'sayi'; alanlar: readonly { ad: string; min: number; max: number; adim?: number; baslangic?: number; dogru: number }[] }
  | { tur: 'harita'; tekSecim?: boolean; noktalar: readonly (HaritaParca & { x: number; y: number; seciliYol?: string })[]; dogru: readonly string[]; yollar?: readonly { d: string; dolgu?: string; cizgi?: string; genislik?: number }[]; zemin?: string; altyazi?: string; etiketleriGizle?: boolean }
)
export type HaritaOyunu = {
  id: string
  ad: string
  aciklama: string
  ders: KonuDersId
  konular: readonly string[]
  turlar: readonly HaritaTur[]
  havuzYukle?: () => Promise<readonly HaritaTur[]>
  kelimeTekrari?: boolean
  sunum?: 'kelime' | 'cumle'
  kaynak?: { ad: string; url: string }
}
