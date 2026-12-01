import { defineConfig } from 'vitest/config'

// Integration tests: real Supabase running locally (npm run db:start) and Mailpit.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.int.test.ts', 'supabase/**/*.int.test.ts'],
    passWithNoTests: true,
    fileParallelism: false,
    testTimeout: 30_000,
  },
})
