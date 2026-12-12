import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    // GitHub Pages project sites are served from /<repository>/.
    base: env.VITE_BASE || '/',
    plugins: [react(), tailwindcss()],
  }
})
