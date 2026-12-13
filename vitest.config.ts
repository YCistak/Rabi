import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  // `tsconfig.json` › `paths` ile aynı: bileşen testleri `@/` içe aktarımlarını çözsün.
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: {
    // `.claude/worktrees/` altındaki depo kopyalarının testleri de taranıyordu;
    // varsayılan dışlamalar korunuyor, `.claude` ekleniyor.
    // `kurallar-test/` Firebase Emulator ister; ayrı komut: `npm run test:kurallar`.
    exclude: [...configDefaults.exclude, '.claude/**', 'kurallar-test/**'],
  },
})
