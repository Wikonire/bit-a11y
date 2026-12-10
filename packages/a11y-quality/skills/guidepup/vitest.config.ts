import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
	test: {
		include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
		environment: 'node',
		globals: true,
		pool: 'forks',
	},
	resolve: {
		alias: {
			'@bit-a11y/guidepup': resolve(__dirname, './src'),
		},
	},
});