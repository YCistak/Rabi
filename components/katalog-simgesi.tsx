import * as L from 'lucide-react'
import * as P from '@phosphor-icons/react'

const simgeler = {
  '🧰': [L.BriefcaseBusiness, P.Toolbox, 'toolbox'],
  '🎮': [L.Gamepad2, P.GameController, 'gamepad'],
  '⏱️': [L.Timer, P.Timer, 'timer'],
  '🗒️': [L.NotebookPen, P.Notebook, 'notebook'],
  '✏️': [L.Pencil, P.PencilSimple, 'pencil'],
  '📝': [L.ClipboardList, P.ClipboardText, 'report'],
  '📸': [L.Camera, P.Camera, 'folder-x'],
  '📅': [L.CalendarDays, P.CalendarDots, 'calendar'],
  '📈': [L.TrendingUp, P.TrendUp, 'podium'],
  '🎓': [L.GraduationCap, P.GraduationCap, 'graduation'],
  '🎯': [L.Target, P.Target, 'target'],
  '🏅': [L.Award, P.Medal, 'rosette'],
  '📊': [L.ChartColumn, P.ChartBar, 'chart'],
  '📘': [L.BookMarked, P.BookBookmark, 'books'],
  '✍️': [L.BookOpen, P.BookOpenText, 'book'],
  '🧮': [L.Calculator, P.Calculator, 'calculator'],
  '🗺️': [L.Map, P.MapTrifold, 'map'],
  '🏛️': [L.Landmark, P.Bank, 'column'],
  '🧬': [L.Dna, P.Dna, 'leaf'],
  '🧪': [L.FlaskConical, P.Flask, 'flask'],
  '📐': [L.DraftingCompass, P.Triangle, 'ruler'],
  '❗': [L.CircleAlert, P.WarningCircle, 'messages'],
  '🔤': [L.CaseSensitive, P.TextAa, 'messages'],
  '🧩': [L.Puzzle, P.PuzzlePiece, 'gamepad'],
  '💬': [L.MessagesSquare, P.ChatsCircle, 'messages'],
  '➗': [L.Divide, P.Divide, 'calculator'],
  '📏': [L.Ruler, P.Ruler, 'ruler'],
  '🔺': [L.Triangle, P.Triangle, 'ruler'],
  '📚': [L.Library, P.Books, 'book'],
  '🌍': [L.Earth, P.GlobeHemisphereEast, 'globe'],
  '⛰️': [L.Mountain, P.Mountains, 'globe'],
  '📜': [L.ScrollText, P.Scroll, 'column'],
  '🧭': [L.Compass, P.Compass, 'globe'],
  '🚧': [L.Construction, P.Warning, 'messages'],
  '🔢': [L.Radical, P.MathOperations, 'calculator'],
  '🌱': [L.Sprout, P.Plant, 'leaf'],
  '🔬': [L.Microscope, P.Microscope, 'leaf'],
  '🧫': [L.Orbit, P.CircleDashed, 'leaf'],
  '⏳': [L.Hourglass, P.Hourglass, 'timer'],
  '🪤': [L.Brain, P.Brain, 'calculator'],
  '⚛️': [L.Atom, P.Atom, 'flask'],
  '⚗️': [L.Beaker, P.TestTube, 'flask'],
  '🔥': [L.Flame, P.Fire, 'flask'],
} as const

// Bir aday seçilene kadar Rabi'de mevcut Lucide çizgisi varsayılan.
// Diğer adaylar yalnızca geliştirme sunucusundaki görsel karşılaştırmada açılır.
const stil = process.env.NODE_ENV === 'development' ? process.env.NEXT_PUBLIC_KATALOG_SIMGE_ONIZLEME : undefined
const V = L.Shapes

export function KatalogSimgesi({ anahtar }: { anahtar: string }) {
  const simge = simgeler[anahtar as keyof typeof simgeler]
  if (!simge) return <V size={23} aria-hidden="true" />
  const [Lucide, Fosfor, Cizim] = simge
  if (stil === 'fosfor') return <Fosfor weight="duotone" size={25} aria-hidden="true" />
  if (stil === 'cizim') {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={'/simgeler/arac-oyun/' + Cizim + '.webp'} width={28} height={28} alt="" aria-hidden="true" />
  }
  return <Lucide size={23} strokeWidth={1.8} aria-hidden="true" />
}
