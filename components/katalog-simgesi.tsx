import { createElement } from 'react'
import {
  ShoppingBasket, BicepsFlexed, Bird, Brain, Camera, Carrot, Check, TriangleAlert,
  Coffee, Crown, Dices, Flame, Gem, Handshake, Hourglass, Lightbulb, Link2,
  Lock, Magnet, Mail, MapPin, Megaphone, Mountain, PartyPopper, Pin,
  Repeat2, Rocket, Send, Settings, Shield, Sparkles, Star, Sun, Sunrise,
  Umbrella, UserRoundPlus, Users, Zap, type LucideIcon,
} from 'lucide-react'

const cizimler: Readonly<Record<string, string>> = {
  '🧰': 'toolbox',
  '🎮': 'gamepad',
  '⏱️': 'timer',
  '🗒️': 'notebook',
  '✏️': 'pencil',
  '📝': 'report',
  '📸': 'folder-x',
  '📅': 'calendar',
  '📈': 'podium',
  '🎓': 'graduation',
  '🎯': 'target',
  '🏅': 'rosette',
  '📊': 'chart',
  '📘': 'books',
  '✍️': 'book',
  '🧮': 'calculator',
  '🗺️': 'map',
  '🏛️': 'column',
  '🧬': 'leaf',
  '🧪': 'flask',
  '📐': 'ruler',
  '❗': 'messages',
  '🔤': 'messages',
  '🧩': 'gamepad',
  '💬': 'messages',
  '➗': 'calculator',
  '📏': 'ruler',
  '🔺': 'ruler',
  '📚': 'book',
  '🌍': 'globe',
  '⛰️': 'globe',
  '📜': 'column',
  '🧭': 'globe',
  '🚧': 'messages',
  '🔢': 'calculator',
  '🌱': 'leaf',
  '🔬': 'leaf',
  '🧫': 'leaf',
  '🪤': 'calculator',
  '⚛️': 'flask',
  '⚗️': 'flask',
  '📖': 'book',
  '🌐': 'globe',
  '🌿': 'leaf',
  '🏆': 'trophy',
  '🗂️': 'clipboard',
  '🗓️': 'calendar',
  '📆': 'calendar',
  '📗': 'book',
  '📕': 'book',
  '🎖️': 'rosette',
  '🗃️': 'clipboard',
  '⏳': 'timer',
  '🔥': 'flask',
}


// Özgün çizimi bulunmayan simgelerde uygulamanın çizgi ikon ailesi kullanılır.
// Veri anahtarları aynı kalır; bunlar kullanıcıya metin olarak çizilmez.
const cizgiSimgeleri = new Map<string, LucideIcon>([
  ['⚙️', Settings], ['⚡', Zap], ['⌛', Hourglass],
  ['🧲', Magnet], ['ates', Flame], ['📍', MapPin], ['📌', Pin], ['🔁', Repeat2],
  ['🔂', Repeat2], ['⭐', Star], ['🌟', Star], ['🧠', Brain], ['💡', Lightbulb],
  ['🎉', PartyPopper], ['⚠️', TriangleAlert], ['💫', Sparkles], ['✨', Sparkles],
  ['🍅', Hourglass], ['🏔️', Mountain], ['☕', Coffee], ['🔆', Sun], ['🚀', Rocket],
  ['🥕', Carrot], ['💪', BicepsFlexed], ['👑', Crown], ['📷', Camera], ['✅', Check],
  ['🧹', Sparkles], ['🎈', PartyPopper], ['🧺', ShoppingBasket], ['🎲', Dices], ['💎', Gem],
  ['☄️', Rocket], ['🤝', Handshake], ['👯', Users], ['👋', UserRoundPlus], ['🫂', Users],
  ['🏖️', Umbrella], ['🛡️', Shield], ['🌅', Sunrise], ['🐓', Bird], ['🔒', Lock],
  ['🥊', BicepsFlexed], ['💌', Mail], ['📣', Megaphone], ['🔗', Link2], ['📨', Send], ['🎊', PartyPopper],
])

export function KatalogSimgesi({
  anahtar,
  boyut = 28,
  className,
}: {
  anahtar: string
  boyut?: number
  className?: string
}) {
  const Cizgi = cizgiSimgeleri.get(anahtar)
  const sinif = ['block shrink-0', className].filter(Boolean).join(' ')
  if (Cizgi) {
    return createElement(Cizgi, { size: boyut, strokeWidth: 2, 'aria-hidden': true, className: sinif })
  }

  const cizim = Object.prototype.hasOwnProperty.call(cizimler, anahtar) ? cizimler[anahtar] : 'toolbox'
  return createElement('img', {
    src: '/simgeler/arac-oyun/' + cizim + '.webp',
    width: boyut,
    height: boyut,
    alt: '',
    'aria-hidden': true,
    className: 'katalog-simgesi object-contain ' + sinif,
  })
}
