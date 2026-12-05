import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    globals: true,
    pool: 'forks',
    alias: {
      '@bit-a11y/checking-screen-reader-support': resolve(__dirname, './src'),
    },
  },
  resolve: {
    alias: {
      '@bit-a11y/checking-screen-reader-support': resolve(__dirname, './src'),
    },
  },
});
