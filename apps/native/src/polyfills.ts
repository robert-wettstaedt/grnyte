import '@azure/core-asynciterator-polyfill'
import { getRandomValues, randomUUID } from 'expo-crypto'

// Hermes has no `crypto`: TanStack DB makes its collection ids with `randomUUID` and throws without it.
const target = (globalThis.crypto ??= {} as Crypto) as { getRandomValues?: unknown; randomUUID?: unknown }
target.randomUUID ??= randomUUID
target.getRandomValues ??= getRandomValues
