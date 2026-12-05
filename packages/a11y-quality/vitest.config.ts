import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['skills/**/test/**/*.test.ts', 'scripts/test/**/*.test.ts'],
    environment: 'node',
    globals: true,
    pool: 'forks',
  },
});