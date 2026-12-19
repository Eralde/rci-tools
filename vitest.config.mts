import {defineConfig} from 'vitest/config';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  resolve: {
    alias: [{
      find: /^@rci-tools\/interfaces$/,
      replacement: fileURLToPath(new URL('./packages/interfaces/src/index.ts', import.meta.url)),
    }],
  },
  test: {
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      // integration tests need a device; run them via `pnpm test -- --addr <device-ip>` in packages/core
      'packages/core/__tests__/integration/**',
    ],
  },
});
