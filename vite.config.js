import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Stamped into the build so the plain vendor stylesheets (which have no hashed
// filename of their own) are re-fetched after an edit instead of being served
// from the browser cache — a stale style.css previously showed old styling
// alongside new markup.
const BUILD_ID = String(Date.now())

/** Appends ?v=<build id> to the vendor CSS links in index.html. */
const versionVendorCss = () => ({
  name: 'focma-version-vendor-css',
  transformIndexHtml: (html) =>
    html.replace(new RegExp('(href="[^"]*vendor/css/[^"]+[.]css)"', 'g'), `$1?v=${BUILD_ID}"`),
})

export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  // Relative asset paths, so the built site runs from any location: the domain
  // root, a subfolder, or straight off the disk via file://. Paired with the
  // HashRouter in main.jsx (absolute paths would 404 outside the root).
  base: './',
  plugins: [react(), versionVendorCss()],
  server: {
    port: 3000,
    open: true,
    // Proxy the API in development so the browser sees one origin. Session
    // cookies then behave exactly as they will in production, and there is no
    // CORS preflight in the way while developing.
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: false,
      },
    },
  },
})
