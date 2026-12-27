import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/",
  plugins: [
    tailwindcss(),
    // Offline cache + installable app. Updates are applied by src/pwa.js
    // (automatically, but never mid-game), so registration is manual.
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["favicon.ico", "apple-touch-icon.png"],
      manifest: {
        name: "Turner Overdrive — The Old World companion",
        short_name: "Turner Overdrive",
        description:
          "Phase-by-phase rules companion for Warhammer: The Old World.",
        theme_color: "#131110",
        background_color: "#131110",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        // The Battle Builder catalog is only needed to import a .bb.json
        // list: cached the first time it's used, not downloaded up front
        // An iPhone keeps its own copy of the one splash it needs
        globIgnores: ["**/battle-builder-catalog-*.js", "splash/*.png"],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/battle-builder-catalog-.*\.js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "battle-builder-catalog",
              expiration: { maxEntries: 2 },
            },
          },
        ],
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    // Warn past ~250 kB gzipped. Vite measures minified size before
    // compression, and the app's code compresses about 4.4×.
    chunkSizeWarningLimit: 1100,
    // DevTools and error stacks show the original files (the repo is
    // public anyway). Not precached: the service worker only stores *.js
    // etc., and the browser fetches a map only when DevTools is open.
    sourcemap: true,
  },
  test: {
    // Node 25+ has its own localStorage, which hides jsdom's in the tests
    execArgv: ["--no-experimental-webstorage"],
    projects: [
      {
        extends: true,
        test: {
          name: "app",
          environment: "jsdom",
          setupFiles: "./src/test/setup.js",
          // e2e/ holds the Playwright tests (npm run test:e2e)
          include: ["src/**/*.test.js"],
        },
      },
      {
        // The Worker (worker/): Node, no DOM, its bindings faked per test
        extends: true,
        test: {
          name: "worker",
          environment: "node",
          include: ["worker/**/*.test.js"],
        },
      },
    ],
  },
});
