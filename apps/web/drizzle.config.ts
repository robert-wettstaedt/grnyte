import 'dotenv/config'
import type { Config } from 'drizzle-kit'

export default {
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  dialect: 'postgresql',
  out: './drizzle',
  schema: ['./src/lib/infra/db/schema.ts', './src/lib/infra/db/retired.ts', './src/lib/infra/db/serverOnly.ts'],
  verbose: true,
} satisfies Config
