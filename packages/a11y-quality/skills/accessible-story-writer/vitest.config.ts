import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    globals: true,
    pool: 'forks',
    alias: {
      '@bit-a11y/accessible-story-writer': resolve(__dirname, './src'),
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'dist/', 'test/', 'fixtures/', '*.config.*']
    }
  },
  resolve: {
    alias: {
      '@bit-a11y/accessible-story-writer': resolve(__dirname, './src'),
    },
  },
});