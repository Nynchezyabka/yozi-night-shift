import { defineConfig } from 'vitest/config';

// Logic and content tests run in Node: game code has no DOM dependency.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
