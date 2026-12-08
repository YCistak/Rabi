import { defineConfig } from 'vitest/config'

/**
 * Firestore Rules testleri — yalnız `npm run test:kurallar` ile, Firebase
 * Emulator içinde (`firebase emulators:exec`). Varsayılan `npm test` bunları
 * dışlar: emülatör Java ve firebase-tools ister.
 */
export default defineConfig({
  test: {
    include: ['kurallar-test/**/*.test.ts'],
    // Emülatör tek; dosyalar sırayla.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
})
