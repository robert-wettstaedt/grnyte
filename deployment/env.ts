// Loads the web app's `.env` for scripts run from the repo root; import it first, as `dotenv/config`.
import { config } from 'dotenv'
import { fileURLToPath } from 'node:url'

config({ path: fileURLToPath(new URL('../apps/web/.env', import.meta.url)), quiet: true })
