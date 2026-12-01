import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// Same headers Vercel serves, read from vercel.json so they are not duplicated
function previewHeaders(supabaseUrl: string | undefined): Record<string, string> {
  const config = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
    headers: { headers: { key: string; value: string }[] }[]
  }
  const headers = Object.fromEntries(config.headers.flatMap((h) => h.headers).map((h) => [h.key, h.value]))
  if (supabaseUrl) {
    // Local Supabase runs over http/ws, which the production policy does not allow
    const { host, protocol } = new URL(supabaseUrl)
    const ws = protocol === 'https:' ? 'wss:' : 'ws:'
    headers['Content-Security-Policy'] = headers['Content-Security-Policy'].replace(
      'connect-src ',
      `connect-src ${protocol}//${host} ${ws}//${host} `,
    )
  }
  return headers
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: { host: true },
  preview: { headers: previewHeaders(loadEnv(mode, process.cwd(), '').VITE_SUPABASE_URL) },
  // iPhones keep older Safari versions for years
  build: { target: ['es2020', 'safari14'] },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'supabase/**/*.test.ts'],
    exclude: ['**/*.int.test.*', '**/node_modules/**'],
  },
}))
