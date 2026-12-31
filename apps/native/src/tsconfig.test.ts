import { expect, test } from 'vitest'
import tsconfig from '../tsconfig.json'

// `expo start` rewrites tsconfig.json without these entries; keep them and let this fail if it happens.
test('tsconfig include keeps the generated Expo type entries', () => {
  expect(tsconfig.include).toEqual(expect.arrayContaining(['.expo/types/**/*.ts', 'expo-env.d.ts']))
})
