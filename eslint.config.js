import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import drizzle from 'eslint-plugin-drizzle'
import perfectionist from 'eslint-plugin-perfectionist'
import reactHooks from 'eslint-plugin-react-hooks'
import storybook from 'eslint-plugin-storybook'
import svelte from 'eslint-plugin-svelte'
import { defineConfig, includeIgnoreFile } from 'eslint/config'
import globals from 'globals'
import path from 'node:path'
import ts from 'typescript-eslint'
import oneComponentPerModule from './scripts/eslint/oneComponentPerModule.js'

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore')

/**
 * no-raw-error-message: a thrown message is user-facing copy, so it has to be a `formError('<key>')`.
 * `FormMessage` brands the `requireRow` slots; `error()`/`invalid()` come from SvelteKit and cannot be.
 *
 * Not endpoints or hooks: those render through `src/error.html`, which substitutes the message
 * verbatim with no paraglide. `invalid` takes the message first, `error` second, hence two indices.
 */
const noRawErrorMessage = [
  ...['error', 'httpError'].flatMap((fn) =>
    ['Literal', 'TemplateLiteral'].map((node) => ({
      message: `Wrap the message in formError('<key>') so it is translated. Raw strings render in English for every reader.`,
      selector: `CallExpression[callee.name='${fn}'][arguments.1.type='${node}']`,
    })),
  ),
  ...['Literal', 'TemplateLiteral'].map((node) => ({
    message: `Wrap the message in formError('<key>') so it is translated. Raw strings render in English for every reader.`,
    selector: `CallExpression[callee.name='invalid'][arguments.0.type='${node}']`,
  })),
]

/**
 * no-drizzle-mass-assignment
 *
 * Spreading a payload into a write means the columns that move are whichever ones the caller chose
 * to send, and the columns a schema carries are not the columns a given handler may change. Zod
 * validates the SHAPE of each field, never whether this caller may touch it, and the permission gate
 * runs against the STORED row, so nothing compares the two.
 *
 * `updateArea` is the worked example. `areaActionSchema` is shared with `createArea`, so it carries
 * `regionFk` and `parentFk` as well as the two fields an edit means, and `.set({ ...value })` wrote
 * all four: a plain rename could move an area and its whole subtree into another region, long after
 * `requireEditableArea` had passed on the old row. No policy covered `parentFk` at all.
 *
 * So name the columns. It is longer, and it is the only form where reading the line tells you what
 * the statement can do. `src/lib/entities/guidebook/area/lifecycle/areas.server.test.ts` is the proof.
 *
 * DESCENDANT selectors, not direct children, so the array and mapped forms are covered too:
 * `.values([{ ...v }])` and `.values(list.map((v) => ({ ...v })))` are the same bug written with one
 * more layer. And a bare identifier argument is flagged on its own, because there the columns are
 * not visible at the call site at all: on all three writes, not just `.set(payload)`, since
 * `.values(payload)` and `onConflictDoUpdate({ set: payload })` hand over exactly the same thing.
 *
 * Spreading the result of a CALL stays legal: that value was built here rather than handed over,
 * which is why `:matches(Identifier, MemberExpression)` and not a bare `SpreadElement`.
 *
 * Exported as a shared const because flat config REPLACES a rule's options rather than merging them:
 * any later block that also sets `no-restricted-syntax` (the barrel-file one does) silently turns
 * these off for the files it matches unless it spreads them back in.
 */
const noDrizzleMassAssignment = [
  {
    message:
      'Do not spread a value into a drizzle update. Name the columns this handler may change (no-drizzle-mass-assignment).',
    selector:
      "CallExpression[callee.property.name='set'][callee.object.callee.property.name='update'] ObjectExpression > SpreadElement > :matches(Identifier, MemberExpression)",
  },
  {
    message:
      'Do not spread a value into a drizzle insert. Name the columns this handler may write (no-drizzle-mass-assignment).',
    selector:
      "CallExpression[callee.property.name='values'][callee.object.callee.property.name='insert'] ObjectExpression > SpreadElement > :matches(Identifier, MemberExpression)",
  },
  {
    message:
      'Do not spread a value into an upsert. Name the columns the conflict path may change (no-drizzle-mass-assignment).',
    selector:
      "CallExpression[callee.property.name='onConflictDoUpdate'] ObjectExpression > SpreadElement > :matches(Identifier, MemberExpression)",
  },
  {
    message:
      'Pass an object literal naming the columns, not a prebuilt value: the columns this write can move must be readable at the call site (no-drizzle-mass-assignment).',
    // Anchored on `arguments.0`, not a child selector: a CallExpression's direct children include
    // its own callee, so `> MemberExpression` matches `db.update(x).set` itself on every call.
    selector:
      "CallExpression[callee.property.name='set'][callee.object.callee.property.name='update'][arguments.0.type='Identifier']",
  },
  {
    message:
      'Pass an object literal naming the columns, not a prebuilt value: the columns this write can move must be readable at the call site (no-drizzle-mass-assignment).',
    selector:
      "CallExpression[callee.property.name='values'][callee.object.callee.property.name='insert'][arguments.0.type='Identifier']",
  },
  {
    message:
      'Pass an object literal naming the columns, not a prebuilt value: the columns the conflict path can move must be readable at the call site (no-drizzle-mass-assignment).',
    // `[value.type=...]`, because `Property > Identifier` also matches the key `set` itself.
    selector:
      "CallExpression[callee.property.name='onConflictDoUpdate'] ObjectExpression > Property[key.name='set'][value.type=/^(Identifier|MemberExpression)$/]",
  },
]

const noBarrel = [
  {
    message: "Avoid barrel files: don't re-export a folder's modules from index.ts. Import the modules directly.",
    selector: 'ExportAllDeclaration',
  },
  {
    message: "Avoid barrel files: don't re-export a folder's modules from index.ts. Import the modules directly.",
    selector: 'ExportNamedDeclaration[source]',
  },
]

const noMessageAtLoad = [
  {
    message:
      'Runs once, when the file loads, so the text keeps that language. Store `m.key` and call it where it shows.',
    selector: 'CallExpression[callee.object.name="m"]:not(:function *)',
  },
]

const OLD_LIST_MESSAGE =
  'Use FlashList, which builds only the rows in reach. See apps/native/src/map/place/list/ for an example.'
/** The native app's lists from before FlashList. A type import builds no list and stays allowed. */
const noOldList = [
  {
    message: OLD_LIST_MESSAGE,
    selector:
      "ImportDeclaration[importKind!='type'] > ImportSpecifier[importKind!='type'][imported.name=/^(Flat|Section)List$/]",
  },
  {
    message: OLD_LIST_MESSAGE,
    selector: ':matches(JSXMemberExpression, MemberExpression)[property.name=/^(Flat|Section)List$/]',
  },
]
const OLD_LISTS = [
  'apps/native/src/ascents/list/AscentList.tsx',
  'apps/native/src/feed/emoji/grid/EmojiList.tsx',
  'apps/native/src/feed/page/FeedList.tsx',
  'apps/native/src/feed/reaction/Reactors.tsx',
  'apps/native/src/media/grid/MediaGrid.tsx',
  'apps/native/src/media/viewer/PageList.tsx',
]

/** The global import restrictions minus the secret key, so the files allowed that key keep the rest. */
const restrictedImports = {
  paths: [
    {
      // Classic zod keeps every method on a prototype, so one `z.string()` pulls the whole
      // library: 225 KB minified into the chunk every app route imports. And `zod/mini`
      // direct is the subtler half of the same rule - it ships no locale, so a schema built
      // from it says `Invalid input` and nothing else. `$lib/components/forms/validation/zod` (`#forms/zod` in
      // packages/shared) is the only spelling that is both small and legible. See the doc comment there.
      message:
        "Import from '$lib/components/forms/validation/zod' ('#forms/zod' in packages/shared). Classic zod is not tree-shakeable.",
      name: 'zod',
    },
    {
      message:
        "Import from '$lib/components/forms/validation/zod' ('#forms/zod' in packages/shared), which registers the locale `zod/mini` omits.",
      name: 'zod/mini',
    },
    {
      // Every navigation is one of three things and the difference is the back button:
      // `push` adds an entry, `replaceUrl` swaps it, `exit` retires a finished screen.
      // A raw `goto` is a push by default, which is how a saved form stayed reachable by
      // back. The doc comment that used to say this was ignored in four places.
      importNames: ['goto'],
      message: "Use `push`, `replaceUrl` or `exit` from '$lib/ui/navigation/navigation.svelte'.",
      name: '$app/navigation',
    },
  ],
  patterns: [
    {
      message: "Use the '$lib' alias instead of a relative path into the lib folder.",
      regex: '^(\\.\\./)+lib/',
    },
  ],
}

// The secret key bypasses RLS: only the admin client, the auth-only client and labelledKey read it.
const SECRET_KEY_MESSAGE =
  'SUPABASE_SECRET_KEY bypasses RLS. Use supabaseAdmin(), supabaseAuthServer() or labelledKey() instead.'
const noSecretKeyImport = {
  importNames: ['SUPABASE_SECRET_KEY'],
  message: SECRET_KEY_MESSAGE,
  name: '$env/static/private',
}
// The pure formatters take a clock, and a captured `Date.now()` froze eight screens' labels.
const noFrozenClockImport = {
  importNames: ['formatDay', 'formatDayDate', 'formatMomentDate', 'formatUploadedAt'],
  message: "Use the helper from '$lib/ui/i18n/ago.svelte' (native: 'i18n/ago'), which redraws as the clock ticks.",
  regex: '(^|/)relativeTime$',
}
const noDynamicPrivateEnv = [
  {
    message: SECRET_KEY_MESSAGE,
    selector: "ImportExpression[source.value='$env/static/private']",
  },
]
/** A phone's region says nothing about the units a person chose: `useReader()` knows both. */
const noPhoneUnits = {
  message: 'Take `imperial` from `useReader()`, which follows the units setting.',
  selector:
    ":matches(ImportSpecifier[imported.name='isImperialRegion'], MemberExpression[property.name='isImperialRegion'])",
}
/** What every block of the native app keeps, because a later block replaces the options of an earlier one. */
const nativeSyntax = [...noDrizzleMassAssignment, ...noDynamicPrivateEnv, ...noMessageAtLoad, noPhoneUnits]
const SECRET_KEY_READERS = [
  'apps/web/src/lib/auth/session/authServer.server.ts',
  'apps/web/src/lib/infra/db/connection/supabaseAdmin.server.ts',
  'apps/web/src/lib/auth/session/gotrue/keys.server.ts',
  'apps/web/e2e/**',
]

export default defineConfig(
  includeIgnoreFile(gitignorePath),
  {
    ignores: [
      'build/',
      // Generated by `expo prebuild` and Metro.
      'apps/native/ios/',
      'apps/native/android/',
      'apps/native/.expo/',
      'apps/native/src/paraglide/',
      'apps/web/drizzle/',
      'prototypes/',
      'apps/web/src/lib/paraglide/',
      'apps/web/src/lib/sync/zero/zql-schema.gen.ts',
    ],
  },
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  perfectionist.configs['recommended-natural'],
  prettier,
  svelte.configs.prettier,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Allow underscore-prefixed args to mark deliberately unused parameters.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-imports': [
        'error',
        {
          paths: [...restrictedImports.paths, noSecretKeyImport],
          patterns: [...restrictedImports.patterns, noFrozenClockImport],
        },
      ],
      // Property-only, so `env.`, `process.env.` and a namespace import's read are all caught.
      'no-restricted-properties': ['error', { message: SECRET_KEY_MESSAGE, property: 'SUPABASE_SECRET_KEY' }],
      // typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
      // see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
      'no-undef': 'off',
    },
  },
  {
    // The clock-reading wrappers themselves, and tests and the native story that pin a clock.
    files: [
      'apps/web/src/lib/ui/i18n/ago.svelte.ts',
      'apps/native/src/i18n/ago.ts',
      'apps/native/src/i18n/formats.stories.tsx',
      '**/*.test.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        { ...restrictedImports, paths: [...restrictedImports.paths, noSecretKeyImport] },
      ],
    },
  },
  {
    // The one file allowed to reach `zod/mini`: it is what the rule above points everybody else at.
    files: ['packages/shared/src/forms/zod.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // The one file allowed to reach `goto`: it is what the rule above points everybody else at.
    files: ['apps/web/src/lib/ui/navigation/navigation.svelte.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // memlab `require()`s its scenarios, and this package is `type: module`, so they are CommonJS.
    files: ['apps/web/memlab/**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: {
      parserOptions: {
        extraFileExtensions: ['.svelte'],
        parser: ts.parser,
        projectService: {
          allowDefaultProject: ['apps/web/.storybook/*.svelte'],
        },
        // Pin the root so a nested worktree (.claude/worktrees/*) isn't a second candidate.
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    plugins: { drizzle },
    rules: {
      'drizzle/enforce-delete-with-where': ['error', { drizzleObjectName: ['db', 'tx'] }],
      'drizzle/enforce-update-with-where': ['error', { drizzleObjectName: ['db', 'tx'] }],
    },
  },
  {
    rules: {
      'no-restricted-syntax': ['error', ...noDrizzleMassAssignment, ...noDynamicPrivateEnv],
    },
  },
  {
    // Remote functions and the helpers they throw from. Mass-assignment comes along because flat
    // config replaces a rule's options wholesale rather than merging them.
    files: ['**/*.remote.ts', 'apps/web/src/lib/entities/**/*.ts', 'apps/web/src/lib/infra/remote/**/*.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...noDrizzleMassAssignment, ...noRawErrorMessage, ...noDynamicPrivateEnv],
    },
  },
  {
    // Avoid barrel files: index.ts that re-exports a folder's modules.
    files: ['**/index.ts'],
    rules: {
      // Both earlier sets come along: flat config replaces a rule's options wholesale, and this
      // block is later, so it wins for an index.ts the remote block also matches.
      'no-restricted-syntax': [
        'error',
        ...noDrizzleMassAssignment,
        ...noRawErrorMessage,
        ...noDynamicPrivateEnv,
        ...noBarrel,
      ],
    },
  },
  {
    // The modules allowed the secret key. Each rule is re-listed without the key, because a later
    // flat-config block replaces an earlier one's options.
    files: SECRET_KEY_READERS,
    rules: {
      'no-restricted-imports': ['error', restrictedImports],
      'no-restricted-properties': 'off',
      'no-restricted-syntax': ['error', ...noDrizzleMassAssignment],
    },
  },
  {
    rules: {
      // Match TypeScript's "Organize Imports" (organize-imports-cli) style: one flat block, no blank
      // lines, sorted by code-point path ($ before @ before bare packages, relative last), and `type`
      // specifiers after values. $-imports get their own leading group because perfectionist's
      // alphabetical comparator otherwise orders '@' before '$' (TS uses raw code points: $ < @).
      'perfectionist/sort-imports': [
        'error',
        {
          customGroups: [
            { elementNamePattern: '^\\$', groupName: 'dollar' },
            { elementNamePattern: '^\\.', groupName: 'relative' },
          ],
          groups: ['dollar', 'unknown', 'relative'],
          newlinesBetween: 0,
          type: 'alphabetical',
        },
      ],
      'perfectionist/sort-named-imports': ['error', { groups: ['value-import', 'type-import'], type: 'alphabetical' }],
      // Off: it reorders executable switch cases for cosmetic gain and can break fallthrough semantics
      // (it left a switch here tripping no-fallthrough). Not worth the control-flow risk.
      'perfectionist/sort-switch-case': 'off',
    },
  },
  {
    files: ['**/*.tsx'],
    plugins: { grnyte: { rules: { 'one-component-per-module': oneComponentPerModule } } },
    rules: { 'grnyte/one-component-per-module': 'error' },
  },
  {
    files: ['apps/native/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    // The preset carries the React Compiler's rules (purity, refs, set-state-in-effect).
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': ['error', ...nativeSyntax, ...noOldList],
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    // The block above without `noOldList`.
    files: OLD_LISTS,
    rules: {
      'no-restricted-syntax': ['error', ...nativeSyntax],
    },
  },
  {
    // The one file allowed to ask for the region's units: it is what `noPhoneUnits` points everybody else at.
    files: ['apps/native/src/account/reader.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...nativeSyntax.filter((rule) => rule !== noPhoneUnits), ...noOldList],
    },
  },
  {
    // Again for the native app, whose block above replaced the barrel rule's options.
    files: ['apps/native/**/index.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...nativeSyntax, ...noOldList, ...noBarrel],
    },
  },
  // eslint-plugin-storybook came with the Storybook install and was never registered, so none of
  // its rules ran. Its story rules only parse CSF `.stories.ts` and every story here is Svelte
  // CSF, which leaves the one check that does apply: an addon listed in main.ts but not installed.
  {
    files: ['apps/web/.storybook/main.ts'],
    plugins: { storybook },
    rules: { 'storybook/no-uninstalled-addons': ['error', { packageJsonLocation: './apps/web/package.json' }] },
  },
)
