import { describe, expect, it } from 'vitest'
import { sessizlikteSurmeli } from './ses-tanima'

describe('sessizlikteSurmeli', () => {
  it('söz arasındaki ilk sessizlikte sürer, ikincide kapanır', () => {
    expect(sessizlikteSurmeli('speech_timeout', true, 0)).toBe(true)
    expect(sessizlikteSurmeli('speech_timeout', true, 1)).toBe(false)
  })

  it('henüz bir şey söylenmemişken de ilk sessizlik oturumu kapatmaz', () => {
    expect(sessizlikteSurmeli('no_match', false, 0)).toBe(true)
    expect(sessizlikteSurmeli('no_match', false, 1)).toBe(false)
  })

  it('sessizlik dışı hatada hiç sürmez', () => {
    expect(sessizlikteSurmeli('network', true, 0)).toBe(false)
    expect(sessizlikteSurmeli('audio', false, 0)).toBe(false)
  })
})
