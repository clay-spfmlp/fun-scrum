import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves the site from /fun-scrum/, not from the top of an address. Vite moves the
// addresses in index.html by itself, but not the '/images/…' and '/sounds/…' written in our own
// code, so this does. With the usual base of '/' (npm run dev, the desktop app) it changes nothing.
function publicPaths() {
  let base = '/'
  return {
    name: 'public-paths',
    configResolved(config) {
      base = config.base
    },
    transform(code, id) {
      if (base === '/' || !/\/src\/.*\.jsx?$/.test(id.split('?')[0])) return null
      return { code: code.replace(/(['"`])\/(images|sounds)\//g, `$1${base}$2/`), map: null }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), publicPaths()],
  // effects-test.html is intentionally not a build input. The dev server still serves
  // it at /effects-test.html, but it's an internal tool for auditioning celebrations
  // and doesn't belong in a production deploy.
  server: {
    // Cargo writes build artifacts here while `tauri dev` is running; Vite's watcher
    // otherwise trips over Windows file locks on in-progress .exe files.
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
})
