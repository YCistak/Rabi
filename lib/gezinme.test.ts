import { describe, expect, it } from 'vitest'
import { ustEkran } from './gezinme'

describe('ustEkran', () => {
  it("Ayarlar'dan açılanlar Ayarlar'a, gerisi sekmeye döner", () => {
    expect(ustEkran('yasal')).toBe('ayarlar')
    expect(ustEkran('geri-bildirim')).toBe('ayarlar')
    expect(ustEkran('birlikte')).toBe('pomodoro')
    expect(ustEkran('ayarlar')).toBeNull()
    expect(ustEkran('arkadaslar')).toBeNull()
    expect(ustEkran('pomodoro')).toBeNull()
    expect(ustEkran(null)).toBeNull()
  })
})
