// Refuses a production release of the native app while an entry leads to a screen that is not built yet.
// Usage: node scripts/ci/native-gaps.mjs, for a production release only: tester builds go out with gaps.
import { GAPS } from '../../apps/native/src/ui/gaps.ts'

if (GAPS.length > 0) {
  console.error(`No production release: these screens are not built yet: ${GAPS.join(', ')}`)
  process.exit(1)
}
console.log('Every entry leads to a screen')
