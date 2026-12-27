import { paraglideVitePlugin } from '@inlang/paraglide-js'
import { sveltekit } from '@sveltejs/kit/vite'
import tailwindcss from '@tailwindcss/vite'
import { svelteTesting } from '@testing-library/svelte/vite'
import { SvelteKitPWA } from '@vite-pwa/sveltekit'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadEnv, type Plugin } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'

/**
 * Tests that carry `// @vitest-environment node`. The pragma alone is not enough: `svelteTesting()`
 * injects Testing Library's auto-cleanup into every file of the jsdom PROJECT, and that cleanup
 * calls Svelte's `tick()`, which since 5.56 schedules through `requestAnimationFrame` - undefined
 * without a DOM. They have to leave the project, not just the environment.
 */
const NODE_ENVIRONMENT_TESTS = [
  'src/lib/components/display/text/Markdown/remark-safe-urls.coverage.test.ts',
  'src/lib/infra/db/policy/regionPolicies.test.ts',
  'src/lib/infra/db/scripts/migrations/migrate-promote-originals.test.ts',
  'src/lib/entities/feed/event/cases/coverage.test.ts',
  'src/lib/sync/zero/tenancy.test.ts',
  'svelte.config.test.ts',
]

/** Server tests that count rows across a whole table or lock one: they run alone, after everything else. */
const SERIAL_TESTS = [
  'src/lib/auth/session/gotrue/events.server.test.ts',
  // Compares and clears the whole inbox of the seeded user, whom other tests notify.
  'src/lib/sync/powersync/streams/feeds/inbox.server.test.ts',
  'src/lib/sync/powersync/streams/syncFlags.server.test.ts',
  'src/lib/sync/read/readSlots.remote.test.ts',
  'src/lib/sync/write/syncMutate.server.test.ts',
  'src/routes/api/tasks/cleanup/cleanup.server.test.ts',
]

/** ngrok's free static domains, which local Apple sign-in tests need for an https callback. */
const NGROK_HOSTS = ['.ngrok-free.app', '.ngrok-free.dev']

const file = fileURLToPath(new URL('package.json', import.meta.url))
const json = readFileSync(file, 'utf8')
const pkg = JSON.parse(json)

/**
 * For the PWA manifest below, assembled out here where `$env/static/public` does not exist yet.
 * No default: an absent name is read once at install time, so a later deploy cannot correct it.
 */
const env = loadEnv(process.env.NODE_ENV ?? 'development', fileURLToPath(new URL('.', import.meta.url)), 'PUBLIC_')
const APPLICATION_NAME = env.PUBLIC_APPLICATION_NAME

if (APPLICATION_NAME == null || APPLICATION_NAME === '') {
  throw new Error('PUBLIC_APPLICATION_NAME is not set, and the PWA manifest is built from it.')
}

const ASYNC_SQLITE_IMPORT = "await import('@journeyapps/wa-sqlite/dist/wa-sqlite-async.mjs')"

/**
 * PowerSync loads wa-sqlite's Asyncify build for IndexedDB unconditionally, and Safari 27 runs it ~10x slower after a
 * few seconds of work (WebKit 329813). Where the browser has JSPI the worker loads the cipher JSPI build instead, the
 * one JSPI build that carries the PowerSync core. Two literal imports: Vite does not rewrite a computed specifier.
 */
const powerSyncJspi = (): Plugin => ({
  enforce: 'pre',
  name: 'grnyte:powersync-jspi',
  transform(code, id) {
    if (!id.includes('@powersync/web/lib/db/adapters/wa-sqlite/vfs.js')) return
    if (!code.includes(ASYNC_SQLITE_IMPORT)) {
      this.error('PowerSync no longer imports wa-sqlite-async.mjs as expected; recheck the JSPI swap')
    }
    return code.replace(
      ASYNC_SQLITE_IMPORT,
      "await (typeof WebAssembly.Suspending === 'function' ? import('@journeyapps/wa-sqlite/dist/mc-wa-sqlite-jspi.mjs') : import('@journeyapps/wa-sqlite/dist/wa-sqlite-async.mjs'))",
    )
  },
})

/**
 * True once SvelteKit's own `writeBundle` has finished the SSR pass, which is where it emits
 * `.svelte-kit/output/client/service-worker.js`. Anything that kills the build before that point
 * (an unresolved import, a Svelte compile error, a failing prerender) leaves it false.
 */
let serviceWorkerEmitted = false

const trackServiceWorkerEmit: Plugin = {
  apply: 'build',
  name: 'grnyte:track-service-worker-emit',
  writeBundle: {
    // `post` + `sequential` so this observes SvelteKit's own `writeBundle` *completing*, and `dir`
    // to tell the SSR pass (the one that emits the worker) from the client build SvelteKit starts
    // from inside that same hook.
    handler(options) {
      if (options.dir?.replaceAll('\\', '/').endsWith('/server') === true) {
        serviceWorkerEmitted = true
      }
    },
    order: 'post',
    sequential: true,
  },
}

/**
 * Report why a build failed, instead of reporting the service worker it never got as far as
 * building.
 *
 * `@vite-pwa/sveltekit` pins both its build plugin and that plugin's `closeBundle` hook to
 * `enforce: 'pre'` (`dist/index.mjs`: `SvelteKitPlugin`, plus `integration.closeBundleOrder`), so
 * it is the first `closeBundle` to run and nothing ordered after it can step in. Vite calls
 * `bundle.close()` from a `finally`, so that hook runs even when the build has already thrown: it
 * looks for `.svelte-kit/output/client/service-worker.js`, which SvelteKit only emits at the very
 * end of its own `writeBundle`, and throws ENOENT. A throw inside a `finally` replaces the
 * exception on its way out, which is why every failing build was reported as
 * `[vite-plugin-pwa:sveltekit:build] ... swSrc ... ENOENT` and the real cause was never printed.
 *
 * So the injection is skipped, loudly, exactly when SvelteKit never emitted a worker. A build that
 * did finish still runs the hook untouched, so a worker that is genuinely missing (a renamed
 * `src/sw.ts`, say) still fails the build with the ENOENT it deserves.
 *
 * Delete this once the upstream hook is ordered after SvelteKit's.
 */
function unmaskBuildFailure(plugin: Plugin): Plugin {
  const hook = plugin.closeBundle

  if (plugin.name !== 'vite-plugin-pwa:sveltekit:build' || hook == null || typeof hook === 'function') {
    return plugin
  }

  const inject = hook.handler

  return {
    ...plugin,
    closeBundle: {
      ...hook,
      handler(...args) {
        if (serviceWorkerEmitted) {
          return inject.apply(this, args)
        }

        console.error(
          '[pwa] skipped the service worker manifest injection: the build failed before SvelteKit emitted a service worker. The real failure is reported below.',
        )
      },
    },
  }
}

export default defineConfig({
  // The emoji picker fetches its data at runtime, so this JSON has to stay JSON. Without this it
  // goes through Vite's JSON plugin and the dev server answers the fetch with an ES module, which
  // the picker reports as "Could not load emoji" - a 200 whose body is JavaScript.
  //
  // Imported as an asset rather than copied into `static/`, so the ~450KB per locale stays out of
  // the repo, gets a hashed filename, and can never drift from the installed package.
  assetsInclude: ['**/emoji-picker-element-data/**/*.json'],
  build: {
    // Pinned, not raised, and pinned at exactly what Vite already resolves to today, so this
    // changes no output. Left unset, the floor is Vite's `baseline-widely-available` default:
    // Baseline Widely as of a date frozen per Vite major (8 uses 2026-01-01), which is roughly
    // 30 months behind the front of the web by design and moves silently on a Vite upgrade.
    // Pinning turns that into a reviewed diff.
    //
    // Raising it was measured and buys nothing: application JS is byte-identical at safari17.4
    // and six bytes LARGER at safari18. The CSS saving
    // (193 to 557 bytes gzipped) is smaller than this build's own run-to-run variance. The cost
    // would be every iPhone hardware-capped at iOS 16.x, on a PWA used outdoors on old phones.
    //
    // Do NOT use safari17.5: lightningcss stops lowering `light-dark()` there, and Skeleton's
    // palette uses it, so Safari 16.4 to 17.4 would lose the theme colours.
    //
    // firefox115 rather than the default's 114: `Array.prototype.toSorted` is Firefox 115, and
    // map/base/Map.svelte and CreateOnMap.svelte use it with no fallback. Firefox 114 gets a
    // TypeError, not a cosmetic degradation.
    //
    // Raising this past safari26.2 and firefox147 makes the Navigation API available everywhere,
    // at which point state/navigation.svelte.ts can drop its trail and read history entries directly.
    //
    // Two things this does not cover. Pre-bundled node_modules deps are transformed at Vite's
    // hardcoded constant regardless, and SvelteKit builds src/sw.ts in a separate Vite build with
    // `configFile: false`, so this never reaches the service worker. Neither matters while the
    // target moves zero JS bytes, but both matter if that ever stops being true.
    target: ['chrome111', 'edge111', 'firefox115', 'safari16.4', 'ios16.4'],
  },
  define: {
    __APP_REPO__: JSON.stringify(pkg.repository.url),
  },
  // PowerSync's workers and wasm must not be pre-bundled.
  optimizeDeps: { exclude: ['@powersync/web'] },
  plugins: [
    powerSyncJspi(),
    paraglideVitePlugin({
      outdir: './src/lib/paraglide',
      project: '../../packages/shared/project.inlang',
      // globalVariable first: getLocale() re-runs this chain on every m.*() call, and the
      // cookie strategy parses document.cookie each time (~80ms on /explore's initial load).
      // setLocale keeps the cookie in sync, so the in-memory variable can safely win.
      strategy: ['globalVariable', 'cookie', 'preferredLanguage', 'baseLocale'],
    }),
    tailwindcss(),
    sveltekit(),
    svelteTesting(),
    ...SvelteKitPWA({
      base: '/',
      devOptions: {
        enabled: true,
        suppressWarnings: process.env.SUPPRESS_WARNING === 'true',
        type: 'module',
      },
      filename: 'sw.ts',
      injectManifest: {
        // The SQLite builds PowerSync's database worker loads (JSPI where the browser has it, else async), or a
        // cold offline start opens no store. Only those: the main-thread and other cipher variants never load here.
        globPatterns: [
          'client/**/*.{js,css,ico,png,svg,webp,woff,woff2}',
          'client/_app/immutable/workers/assets/wa-sqlite-async-*.wasm',
          'client/_app/immutable/workers/assets/mc-wa-sqlite-jspi-*.wasm',
        ],
        // It is 2.3 MB; Workbox skips anything over its 2 MiB default without failing the build.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      kit: {
        includeVersionFile: true,
      },
      manifest: {
        background_color: '#0F0D11',
        description: 'Secure boulder topo and session tracker.',
        display: 'standalone',
        /**
         * 1.0's `start_url` frozen as an identifier, not a path. Never change it.
         *
         * An absent `id` resolves to `start_url`, so 1.0 (`/`) and 2.0 (`/explore`) would compute
         * different identities and every installed home-screen app would be orphaned beside a new
         * one. Matching 1.0's makes this manifest a replacement instead, which also swaps in these
         * icons: 1.0's `android-chrome-*.png` no longer exist here.
         */
        id: '/',
        name: APPLICATION_NAME,
        scope: '/',
        // Icons are injected from pwa-assets.config.ts via the `pwaAssets` option below.
        /**
         * The app in use, not the landing page. These are what an install dialog or a store
         * listing shows, and the spec's own words are "the web app in a common usage scenario":
         * a marketing page is the one thing a person cannot evaluate the app from. The 1.0
         * landing screenshots were a legacy of having nothing else to point at.
         *
         * Order is the carousel order, so the topo viewer leads - it is the screen nothing else
         * in this category has. Every `narrow` entry must share one aspect ratio, which is why
         * they are all 1024x2226 (`brand/capture/still.sh` enforces it).
         *
         * Shot with `brand/capture/still.sh` off the simulator and, for the wide one, a 1638x1024
         * browser. Reshooting means the fixture region has to exist: see brand/capture/README.md.
         */
        screenshots: [
          {
            form_factor: 'narrow',
            label: 'A block’s topo, with every route drawn on the photo and listed by grade',
            sizes: '1024x2226',
            src: '/screenshot-topo.jpg',
            type: 'image/jpeg',
          },
          {
            form_factor: 'narrow',
            label: 'The map of a region, with each sector showing how many routes it holds',
            sizes: '1024x2226',
            src: '/screenshot-map.jpg',
            type: 'image/jpeg',
          },
          {
            form_factor: 'narrow',
            label: 'A climber’s logbook: sends, hardest grade, a year of sessions and a grade pyramid',
            sizes: '1024x2226',
            src: '/screenshot-logbook.jpg',
            type: 'image/jpeg',
          },
          {
            form_factor: 'wide',
            label: 'The desktop map beside a block’s topo and route list',
            sizes: '1638x1024',
            src: '/screenshot-desktop.jpg',
            type: 'image/jpeg',
          },
        ],
        short_name: APPLICATION_NAME,
        start_url: '/explore',
        // The app's own chrome, not the brand purple. iOS paints the status bar of an installed
        // PWA with this, and `app.html` sets the matching `theme-color` meta per resolved theme
        // (`COLORS.dark`), so a brand value here put a purple band above a near-black app -
        // visible the moment a reinstall made iOS re-read the manifest. Light-theme installs get
        // `#fcfaf7` from the meta tag; this is the value the manifest can only state once.
        theme_color: '#19171b',
      },
      pwaAssets: {
        config: true,
      },
      // Picks which branch of `registerSW` runs, and nothing else: under `injectManifest` the plugin
      // never injects `skipWaiting`/`clientsClaim`, so no worker behaviour changes here. It has to
      // match `src/sw.ts` skipping waiting, and `src/lib/ui/pwa/worker/serviceWorker.ts` says why.
      // `sw.size.test.ts` fails if the two drift apart.
      registerType: 'autoUpdate',
      scope: '/',
      srcDir: './src',
      strategies: 'injectManifest',
      useCredentials: true,
      workbox: {
        globPatterns: ['client/**/*.{js,css,ico,png,svg,webp,woff,woff2}'],
      },
    }).map(unmaskBuildFailure),
    trackServiceWorkerEmit,
  ],
  // Tailscale fronts the preview build with a real cert on a *.ts.net name, so a phone gets a
  // secure context (geolocation, push, the service worker). Vite rejects an unknown Host header.
  preview: {
    allowedHosts: ['.ts.net', ...NGROK_HOSTS],
    // Kit reads the preview origin's protocol off this flag alone and ignores X-Forwarded-Proto,
    // so behind a TLS proxy every remote function 403s on the origin mismatch. The cert is only
    // for the proxy hop (`tailscale serve https+insecure://`), which does not verify it.
    // Regenerate: openssl req -x509 -newkey rsa:2048 -nodes -days 3650 \
    //   -keyout .certs/preview.key -out .certs/preview.crt -subj /CN=localhost
    https:
      process.env.PREVIEW_HTTPS == null
        ? undefined
        : {
            cert: readFileSync('.certs/preview.crt'),
            key: readFileSync('.certs/preview.key'),
          },
  },
  server: {
    // Same reason as preview: Vite rejects a Host header it does not know, and a phone reaches the
    // dev server through a *.ts.net name. `vite dev` skips Kit's origin check, so no TLS is needed.
    allowedHosts: ['.ts.net', ...NGROK_HOSTS],
    host: true,
    port: 3000,
  },
  // Left external, the adapter resolves it from here and finds a build tool's version 8, which lacks newer emoji.
  ssr: { noExternal: ['emoji-regex'] },
  test: {
    // Date/Intl assertions must not depend on the machine's timezone (a UTC+13
    // runner would format 2026-04-21T12:00Z as Apr 22 and fail). The other two are for
    // `$lib/infra/email/templates/brand.cli`, reached through `templates.ts`, which throws without them. Pinned so
    // the suite does not depend on a developer's .env.
    env: { PUBLIC_ORIGIN: 'https://grnyte.rocks', PUBLIC_TOPO_EMAIL: 'info@grnyte.rocks', TZ: 'UTC' },
    // Vitest picks up `**/*.spec.ts` by default, which would otherwise try to run the Playwright
    // spec (`npm run test:e2e` owns that one). `.claude/` holds agent worktrees - whole checkouts
    // of this repo, whose tests would run again against a stale copy of the source, and
    // `.stryker-tmp/` holds one such copy per mutation-testing worker.
    exclude: [...configDefaults.exclude, '**/.claude/**', '**/.stryker-tmp/**', 'e2e/**'],
    // One run at a time per database: the DB-backed suites tear down by fixture name, so a second
    // concurrent run deletes the first one's rows mid-suite. See the file for why a file lock.
    globalSetup: ['./vitest-global-setup.ts'],
    // Two projects, because `environment` is resolved per PROJECT and not per file.
    //
    // `environment: 'jsdom'` puts `browser` into Vite's resolve conditions for the whole project,
    // and SvelteKit's `$app/*` packages are exports-mapped on that condition: `$app/paths` then
    // resolves to `paths/client.js`, which touches `window` at import time. A `.remote.ts` module
    // pulls that in transitively, so importing one from a jsdom test dies with
    // `ReferenceError: window is not defined` before a single assertion runs. A per-file
    // `// @vitest-environment node` pragma cannot fix it: the pragma switches the test environment,
    // not the resolve conditions, which are decided once when the project is configured.
    //
    // So remote-function tests get a project whose environment is `node` from the start. Everything
    // else keeps the jsdom project it has always had, unchanged.
    projects: [
      {
        extends: true,
        test: {
          environment: 'jsdom',
          exclude: [
            ...configDefaults.exclude,
            '**/.claude/**',
            '**/.stryker-tmp/**',
            'e2e/**',
            'src/**/*.remote.test.ts',
            'src/**/*.server.test.ts',
            ...NODE_ENVIRONMENT_TESTS,
          ],
          name: 'browser',
          setupFiles: ['./vitest-setup.js'],
        },
      },
      {
        extends: true,
        // The actual fix, and it is not `environment` alone. SvelteKit resolves `$app/paths` through
        // its own package `imports` map:
        //     "#app/paths": { "browser": "...paths/client.js", "default": "...paths/server.js" }
        // so whether a test gets the client build (which reads `window` at import time) is decided
        // by the `browser` RESOLVE CONDITION, not by the test environment. Listing conditions
        // without `browser` is what routes it to `server.js`.
        resolve: {
          conditions: ['node', 'svelte', 'module', 'import', 'default'],
        },
        test: {
          environment: 'node',
          exclude: [...configDefaults.exclude, '**/.claude/**', '**/.stryker-tmp/**', 'e2e/**', ...SERIAL_TESTS],
          include: ['src/**/*.remote.test.ts', 'src/**/*.server.test.ts', ...NODE_ENVIRONMENT_TESTS],
          name: 'server',
          // No `vitest-setup.js`: it only registers jest-dom's DOM matchers, which need a document.
        },
      },
      {
        extends: true,
        resolve: {
          conditions: ['node', 'svelte', 'module', 'import', 'default'],
        },
        // Tests that read a table-wide count, which a parallel file writing the same rows would skew:
        // after every other project, one file at a time.
        test: {
          environment: 'node',
          fileParallelism: false,
          include: SERIAL_TESTS,
          name: 'server-serial',
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
  // The worker bundle gets only these plugins, and the SQLite build is chosen inside the worker.
  worker: { format: 'es' as const, plugins: () => [powerSyncJspi()] },
})
