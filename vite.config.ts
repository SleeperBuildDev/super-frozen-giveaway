import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

const BUILD_ID = `sf-${Date.now().toString(36)}`
const BUILT_AT = new Date().toISOString()

function superFrozenVersionPlugin(): Plugin {
  const payload = `${JSON.stringify({ buildId: BUILD_ID, builtAt: BUILT_AT }, null, 2)}\n`

  return {
    name: 'super-frozen-version-manifest',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanPath = (req.url ?? '').split('?')[0]
        if (cleanPath === '/super-frozen-giveaway/version.json' || cleanPath === '/version.json') {
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
          res.setHeader('Pragma', 'no-cache')
          res.setHeader('Expires', '0')
          res.end(payload)
          return
        }
        next()
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: payload,
      })
    },
  }
}

export default defineConfig({
  base: '/super-frozen-giveaway/',
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [react(), tailwindcss(), superFrozenVersionPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          gsap: ['gsap', '@gsap/react'],
        },
      },
    },
  },
})
