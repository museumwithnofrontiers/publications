import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'
import { defineViewerConfig } from '@museumwnf/viewer-core/vite'

// The shape every website's vite.config.js needs — the data-package alias,
// the optimizeDeps split that keeps a single copy of Vue in dev, and the
// Vitest environment — from viewer-core's own `./vite` entry.
const viewerConfig = defineViewerConfig({
  dataPackage: '@museumwnf/publications-data',
  plugins: [vue()],
  // The build's 404.html is the site itself, so an old books.museumwnf.org
  // address reaches it and opens the page it names (site.legacyHost).
  notFoundPage: true,
})

export default defineConfig({
  // GitHub Pages serves the site under /<repo>/; the deploy workflow sets
  // BASE_PATH accordingly. Local dev and root deployments use /.
  base: process.env.BASE_PATH ?? '/',
  ...viewerConfig,
  // The page tests run against their fixture package: vitest.pages.config.js.
  test: { ...viewerConfig.test, exclude: [...configDefaults.exclude, 'tests/pages/**'] },
})
