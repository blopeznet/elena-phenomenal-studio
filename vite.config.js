import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import pkg from './package.json' with { type: 'json' }

// Rellena en dist/sw.js la lista de ficheros que se guardan para usar sin conexión
function precache() {
  return {
    name: 'precache',
    apply: 'build',
    closeBundle() {
      const files = readdirSync('dist', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js' && !f.name.startsWith('.'))
        .map((f) => `${f.parentPath}/${f.name}`.replace(/^.*?dist\//, './'))
      const sw = readFileSync('dist/sw.js', 'utf8')
      writeFileSync(
        'dist/sw.js',
        sw.replace('const PRECACHE = []', `const PRECACHE = ${JSON.stringify(['./', ...files])}`)
      )
    },
  }
}

export default defineConfig({
  plugins: [vue(), precache()],
  base: '/elena-phenomenal-studio/',
  // Versión visible en Ajustes: 0.95.0 se muestra como 0.95
  define: { __APP_VERSION__: JSON.stringify(pkg.version.replace(/\.0$/, '')) },
})
