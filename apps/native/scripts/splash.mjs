// Draws the splash's logo: `node apps/native/scripts/splash.mjs` from the repo root.
// The system shows the splash before the app runs, so it takes a PNG: four times the 132 dp it stands at.
import sharp from 'sharp'

const logo = new URL('../../web/static/logo.svg', import.meta.url).pathname
await sharp(logo, { density: 300 })
  .resize(528)
  .png()
  .toFile(new URL('../assets/splash.png', import.meta.url).pathname)
