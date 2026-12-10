import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    globals: true,
    pool: 'forks',
    alias: {
      '@bit-a11y/a11y-quality-shared': resolve(__dirname, '../shared/src'),
      '@bit-a11y/accessible-cli-output': resolve(__dirname, '../accessible-cli-output/src'),
      '@bit-a11y/accessible-story-writer': resolve(__dirname, '../accessible-story-writer/src'),
      '@bit-a11y/advising-a11y-obligations': resolve(__dirname, '../advising-a11y-obligations/src'),
      '@bit-a11y/auditing-accessibility': resolve(__dirname, '../auditing-accessibility/src'),
      '@bit-a11y/checking-screen-reader-support': resolve(__dirname, '../checking-screen-reader-support/src'),
      '@bit-a11y/explaining-a11y-results': resolve(__dirname, '../explaining-a11y-results/src'),
      '@bit-a11y/fetching-wcag-source': resolve(__dirname, '../fetching-wcag-source/src'),
      '@bit-a11y/recording-a11y-results': resolve(__dirname, '../recording-a11y-results/src'),
      '@bit-a11y/validating-a11y-output': resolve(__dirname, '../validating-a11y-output/src'),
      '@bit-a11y/writing-a11y-tests': resolve(__dirname, '../writing-a11y-tests/src'),
      '@bit-a11y/writing-manual-sr-scripts': resolve(__dirname, '../writing-manual-sr-scripts/src'),
      '@bit-a11y/guidepup': resolve(__dirname, '../guidepup/src'),
      '@bit-a11y/act-lookup': resolve(__dirname, '../act-lookup/src'),
    },
  },
  resolve: {
    alias: {
      '@bit-a11y/a11y-quality-shared': resolve(__dirname, '../shared/src'),
      '@bit-a11y/accessible-cli-output': resolve(__dirname, '../accessible-cli-output/src'),
      '@bit-a11y/accessible-story-writer': resolve(__dirname, '../accessible-story-writer/src'),
      '@bit-a11y/advising-a11y-obligations': resolve(__dirname, '../advising-a11y-obligations/src'),
      '@bit-a11y/auditing-accessibility': resolve(__dirname, '../auditing-accessibility/src'),
      '@bit-a11y/checking-screen-reader-support': resolve(__dirname, '../checking-screen-reader-support/src'),
      '@bit-a11y/explaining-a11y-results': resolve(__dirname, '../explaining-a11y-results/src'),
      '@bit-a11y/fetching-wcag-source': resolve(__dirname, '../fetching-wcag-source/src'),
      '@bit-a11y/recording-a11y-results': resolve(__dirname, '../recording-a11y-results/src'),
      '@bit-a11y/validating-a11y-output': resolve(__dirname, '../validating-a11y-output/src'),
      '@bit-a11y/writing-a11y-tests': resolve(__dirname, '../writing-a11y-tests/src'),
      '@bit-a11y/writing-manual-sr-scripts': resolve(__dirname, '../writing-manual-sr-scripts/src'),
      '@bit-a11y/guidepup': resolve(__dirname, '../guidepup/src'),
      '@bit-a11y/act-lookup': resolve(__dirname, '../act-lookup/src'),
    },
  },
});