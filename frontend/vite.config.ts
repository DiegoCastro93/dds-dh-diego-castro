/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/**
 * Al compilar para publicar, VITE_API_URL es obligatoria: se incrusta en el
 * bundle y sin ella el front llamaría a "undefined/v1". Falla el build en vez
 * de desplegar una aplicación rota. Lee los .env y las variables del entorno
 * (así llegan en Vercel).
 */
function assertApiUrl(mode: string): void {
  const { VITE_API_URL: apiUrl } = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'VITE_')

  if (!apiUrl || !URL.canParse(apiUrl) || !['http:', 'https:'].includes(new URL(apiUrl).protocol)) {
    throw new Error(
      `VITE_API_URL debe ser la URL de la API, p. ej. https://decameron-api.ddev.site/api (valor actual: "${apiUrl ?? ''}").`,
    )
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    assertApiUrl(mode)
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          // Las dependencias cambian poco: en su propio chunk se cachean entre despliegues.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/, priority: 2 },
              { name: 'vendor', test: /node_modules[\\/]/, priority: 1 },
            ],
          },
        },
      },
    },
    server: {
      // Debe coincidir con FRONTEND_URL del backend (CORS).
      port: 5173,
      strictPort: true,
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      restoreMocks: true,
      // La API simulada con MSW responde en esta URL.
      env: { VITE_API_URL: 'http://api.test/api' },
    },
  }
})
