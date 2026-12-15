import { defineConfig } from 'vitest/config';

// Relative base so the built game can be served from a sub-path (e.g. /farthest-round/).
export default defineConfig({
  base: './',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
