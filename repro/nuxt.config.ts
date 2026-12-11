// Reproduction of nuxt/nuxt#37130 run against the local source. Pages come from the reporter's repo.
export default defineNuxtConfig({
  compatibilityDate: 'latest',
  devtools: { enabled: false },
  buildDir: process.env.BUILD_DIR || '.nuxt',
  // GLOBAL=1 sets the transition app-wide instead of per page (pages g1 and g2 have no page meta)
  app: process.env.GLOBAL === '1' ? { pageTransition: { name: 'cross-fade' } } : {},
  runtimeConfig: {
    public: { smooth: process.env.SMOOTH === '1' },
  },
})
