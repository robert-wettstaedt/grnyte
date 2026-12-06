import adapterVercel from '@sveltejs/adapter-vercel'
import adapterNode from '@sveltejs/adapter-node'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'
import { execSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { syncEngine } from './vite.sync-engine.ts'

const commit = (() => {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT_SHA
  if (sha) return sha
  try {
    return execSync('git rev-parse HEAD').toString().trim()
  } catch {
    return process.env.npm_package_version ?? 'dev'
  }
})()

// Read as `vite.config.ts` reads it. A same-commit build on the other engine must be a new version, or open tabs
// never reload into it (`state/pwa/serviceWorker.ts`).
const engine = syncEngine(
  loadEnv(process.env.NODE_ENV ?? 'development', fileURLToPath(new URL('.', import.meta.url)), 'PUBLIC_')
    .PUBLIC_SYNC_ENGINE,
)
const versionName = `${commit}-${engine}`

/** @type {import('@sveltejs/kit').Config} */
const config = {
  // Required to consume SvelteKit remote-function queries (authedQuery) reactively on the client.
  compilerOptions: {
    experimental: {
      async: true,
    },
  },
  extensions: ['.svelte'],
  kit: {
    adapter: process.env.VERCEL ? adapterVercel() : adapterNode(),
    // Story fixtures (the seeded grade table, the sample route counts) live beside the Storybook
    // config rather than in `$lib`, since nothing the app ships imports them. Stories sit in
    // `src/`, so without this they reach it by counting `../` up to the repo root.
    alias: {
      '$storybook/*': '.storybook/*',
    },
    // Sign in with Apple answers with a cross-origin form POST to /auth/callback/apple.
    csrf: {
      trustedOrigins: ['https://appleid.apple.com'],
    },
    experimental: {
      remoteFunctions: true,
    },
    files: {
      serviceWorker: 'src/sw.ts',
    },
    // Load-bearing for offline, and NOT the default (Kit's is `true`).
    //
    // With relative paths a prerendered page derives its asset prefixes from its own pathname, and
    // `src/sw.ts` deliberately serves the prerendered `/offline` shell *in place* at whatever URL was
    // asked for. At `/routes/748` every relative asset URL would resolve a level too deep and the
    // whole boot would 404. Kit special-cases only its own SPA fallback, not a hand-rolled one.
    paths: {
      relative: false,
    },
    // vite-pwa's `registerSW` is the only registration path (see `src/lib/state/pwa/serviceWorker.ts`); two
    // registrations would fight over the same scope. Kit's own update check still works, because it
    // goes through `getRegistration()` rather than a registration of its own.
    serviceWorker: {
      register: false,
    },
    // Must stay deterministic (never Date.now() or random). Kit re-imports this file with a
    // cache-busting query per build pass, so a varying value makes the client's
    // `__sveltekit_<hash(version)>` global miss the one the server injected.
    version: {
      name: versionName,
    },
  },

  preprocess: [vitePreprocess()],
  vitePlugin: {
    inspector: false,
  },
}
export default config
