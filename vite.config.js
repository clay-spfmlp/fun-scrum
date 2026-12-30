import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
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
