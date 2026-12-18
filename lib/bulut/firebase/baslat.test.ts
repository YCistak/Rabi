import { describe, expect, it, vi } from 'vitest'

vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: () => 'web' } }))

import { firestoreAyarlari } from './baslat'

describe('firestoreAyarlari', () => {
  it('iOS: uzun yoklama açık, fetch akışı kapalı (WebKit 26.4 takılması)', () => {
    expect(firestoreAyarlari('ios')).toEqual({ experimentalForceLongPolling: true, useFetchStreams: false })
  })

  it('Android ve web: SDK varsayılanı', () => {
    expect(firestoreAyarlari('android')).toEqual({})
    expect(firestoreAyarlari('web')).toEqual({})
  })
})
