// Photographs one story or path of the app in each language, orientation and appearance, on one labelled sheet:
// node apps/native/scripts/check-sheet.mjs <story id or path> --words <en>,<de> --metro <port> --out <folder>
//   [--ios <udid>] [--android <serial>] [--crop <0..1>]
// For a path, pick words that only its page holds. Metro runs with EXPO_PUBLIC_STORYBOOK_ENABLED=true for a story. Take the phone with `phone.sh take` first.
import { execFile, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs, promisify } from 'node:util'
import sharp from 'sharp'

const APP = 'rocks.grnyte.dev'
const ADB = process.env.ADB ?? `${process.env.ANDROID_HOME ?? `${homedir()}/Library/Android/sdk`}/platform-tools/adb`
const CHECKOUT = fileURLToPath(new URL('../../..', import.meta.url)).replace(/\/$/, '')
const WIDTH = 2000
const GAP = 12
const LABEL = 28
const exec = promisify(execFile)

// A stopped run ends its next wait with an error, so the devices are still put back.
const stop = new AbortController()
const sleep = (ms) => setTimeout(ms, undefined, { signal: stop.signal })

export const VARIANTS = ['en', 'de'].flatMap((language) =>
  ['portrait', 'landscape'].flatMap((orientation) =>
    ['light', 'dark'].map((appearance) => ({ appearance, language, orientation })),
  ),
)

/** One row per platform and language. `crop` keeps that much of a portrait picture, from its top. */
export async function sheet(pictures, crop = 1) {
  const layers = []
  const tiles = []
  let top = 0
  for (let start = 0; start < pictures.length; start += 4) {
    const row = await Promise.all(
      pictures.slice(start, start + 4).map(async (p) => ({ ...p, ...(await size(p.image)) })),
    )
    const scale = (WIDTH - GAP * (row.length + 1)) / row.reduce((sum, p) => sum + p.width, 0)
    let left = GAP
    let bottom = 0
    top += LABEL
    for (const p of row) {
      const kept = p.orientation === 'portrait' ? Math.round(p.height * crop) : p.height
      const width = Math.floor(p.width * scale)
      const height = Math.floor(kept * scale)
      const label = [p.platform, p.language, p.orientation, p.appearance, p.note].filter(Boolean).join(' ')
      const input = await sharp(p.image)
        .extract({ height: kept, left: 0, top: 0, width: p.width })
        .resize(width, height, { fit: 'fill' })
        .toBuffer()
      const text = `<svg width="${width}" height="${LABEL}"><text y="20" font-family="Helvetica, Arial" font-size="17" fill="#fff">${label}</text></svg>`
      layers.push({ input, left, top }, { input: Buffer.from(text), left, top: top - LABEL })
      tiles.push({ height, label, left, top, width })
      left += width + GAP
      bottom = Math.max(bottom, height)
    }
    top += bottom + GAP
  }
  const canvas = { background: '#444', channels: 3, height: top, width: WIDTH }
  return { image: await sharp({ create: canvas }).composite(layers).png().toBuffer(), tiles }
}

async function android(serial) {
  const adb = async (...args) =>
    (await exec(ADB, ['-s', serial, ...args], { encoding: 'buffer', maxBuffer: 1e8, timeout: 30_000 })).stdout
  const shell = async (command) => (await adb('shell', command)).toString()
  const state = await shell('cat /data/local/tmp/grnyte-phone.state 2>/dev/null || true')
  const owner = /^owner=(.*)$/m.exec(state)?.[1].trim()
  if (owner !== basename(CHECKOUT)) throw new Error(`Android: held by ${owner ?? 'nobody'}, run phone.sh take`)
  const front = async () => {
    const focus = /mCurrentFocus=.*/.exec(await shell('dumpsys window'))?.[0] ?? 'nothing'
    if (!focus.includes(`${APP}/`)) throw new Error(`Android: the app is not in front: ${focus}`)
  }
  // Storybook does not follow a language that changes while it runs, so the app starts anew.
  // Not with `monkey`: it releases the rotation lock.
  const language = (value) =>
    shell(
      `am force-stop ${APP}; cmd locale set-app-locales ${APP} --locales '${value}'; am start -n ${APP}/.MainActivity`,
    )
  const before = /\[([^\]]*)\]/.exec(await shell(`cmd locale get-app-locales ${APP}`))?.[1] ?? ''
  const appearance = (value) => shell(`cmd uimode night ${value === 'dark' ? 'yes' : 'no'}`)
  const rotate = (orientation) => shell(`wm user-rotation lock ${orientation === 'portrait' ? 0 : 1}`)
  return {
    appearance,
    language,
    name: 'Android',
    open: (url) => shell(`am start -a android.intent.action.VIEW -d '${url}' ${APP}`),
    async picture(file) {
      await front()
      const image = await adb('exec-out', 'screencap', '-p')
      await writeFile(file, image)
      return image
    },
    restore: [() => rotate('portrait'), () => appearance('light'), () => language(before)],
    rotate,
    async texts() {
      await front()
      // shortcut: `&` and quotes stay escaped, decode them when a word for --words holds one.
      const xml = (await adb('exec-out', 'uiautomator', 'dump', '/dev/tty')).toString()
      return [...xml.matchAll(/ (?:text|content-desc)="([^"]+)"/g)].map(([, text]) => text)
    },
  }
}

async function iphone(udid, metro) {
  const run = (file, ...args) => exec(file, args, { maxBuffer: 1e8, timeout: 60_000 })
  const simctl = (...args) => run('xcrun', 'simctl', ...args)
  // Its own companion on a port: the one `idb` starts by itself wants a socket that the agents' sandbox refuses.
  const companion = spawn('idb_companion', ['--udid', udid, '--only', 'simulator', '--grpc-port', '0'], {
    // Ctrl-C would end it before the simulator is put back.
    detached: true,
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  const [report] = await Promise.race([once(companion.stdout, 'data'), once(companion, 'exit')])
  const port = /"grpc_port":(\d+)/.exec(String(report))?.[1]
  if (!port) throw new Error(`iPhone: idb_companion gave no port: ${report}`)
  const ui = (...args) => run('idb', '--companion', `localhost:${port}`, 'ui', ...args)
  const start = (...args) =>
    simctl('launch', '--terminate-running-process', udid, APP, '-RCT_jsLocation', `localhost:${metro}`, ...args)
  const rotate = (orientation) => ui('rotate', orientation === 'portrait' ? 'PORTRAIT' : 'LANDSCAPE_LEFT')
  const appearance = (value) => simctl('ui', udid, 'appearance', value)
  return {
    appearance,
    language: (value) => start('-AppleLanguages', `(${value})`, '-AppleLocale', value === 'de' ? 'de_DE' : 'en_US'),
    name: 'iPhone',
    open: (url) => simctl('openurl', udid, url),
    async picture(file) {
      await simctl('io', udid, 'screenshot', file)
      return readFile(file)
    },
    restore: [() => rotate('portrait'), () => appearance('light'), () => start(), async () => companion.kill()],
    rotate,
    async texts() {
      const { stdout } = await ui('describe-all')
      return JSON.parse(stdout).flatMap((e) => [e.AXLabel, e.AXValue].filter((t) => typeof t === 'string'))
    },
  }
}

function same(a, b) {
  if (!a || a.pixels.length !== b.pixels.length) return false
  let changed = 0
  for (let i = 0; i < a.pixels.length; i++) if (Math.abs(a.pixels[i] - b.pixels[i]) > 6) changed++
  return changed / a.pixels.length < 0.0002
}

async function size(image) {
  const { height, width } = await sharp(image).metadata()
  return { height, width }
}

/** The picture without its status bar, whose clock moves, small enough to compare. */
async function trace(image) {
  const { height, width } = await size(image)
  const top = Math.round(height * 0.07)
  const pixels = await sharp(image)
    .extract({ height: height - top, left: 0, top, width })
    .resize(300)
    .raw()
    .toBuffer()
  return { pixels, shape: width > height ? 'landscape' : 'portrait' }
}

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Waits until the picture differs from the one before the change and stands still. */
async function capture(device, file, orientation, shown) {
  const end = Date.now() + 20_000
  let image, last, next
  do {
    last = next
    image = await device.picture(file)
    next = await trace(image)
    await sleep(400)
  } while (Date.now() < end && (!same(last, next) || same(shown, next) || next.shape !== orientation))
  if (next.shape !== orientation) throw new Error(`${file}: not ${orientation}`)
  const note = same(shown, next) ? 'UNCHANGED' : same(last, next) ? '' : 'MOVING'
  return { image, next, note }
}

/** Opens the link until the screen holds the word, and for a story its name in Storybook's bar. */
async function open(device, target, word) {
  const story = target.startsWith('/') ? undefined : slug(target)
  const url = story ? `${APP}://?STORYBOOK_STORY_ID=${target}` : `${APP}:/${target}`
  let texts = []
  // The link first: the screen the app starts on may hold the word too.
  for (const end = Date.now() + 90_000; Date.now() < end;) {
    await device.open(url)
    await sleep(4000)
    // A start that is still under way has no screen to read yet.
    texts = await device.texts().catch(() => [])
    if (texts.some((t) => t.includes(word)) && (!story || texts.some((t) => slug(t) === story))) return
  }
  throw new Error(`${device.name}: no "${word}" in ${target} after 90 s. On screen: ${texts.slice(0, 20).join(' | ')}`)
}

async function photograph(device, { out, target, words }) {
  const pictures = []
  let shown
  try {
    for (const variant of VARIANTS) {
      const { appearance, language, orientation } = variant
      const last = pictures.at(-1)
      const file = join(out, `${[device.name, language, orientation, appearance].join('-').toLowerCase()}.png`)
      await device.appearance(appearance)
      // Settled before a turn: the turn alone makes a new picture, and Android takes it back while it changes the appearance.
      if (last && orientation !== last.orientation) shown = (await capture(device, file, last.orientation, shown)).next
      await device.rotate(orientation)
      if (language !== last?.language) {
        await device.language(language)
        await open(device, target, words[language])
      }
      const { image, next, note } = await capture(device, file, orientation, shown)
      shown = next
      pictures.push({ ...variant, image, note, platform: device.name })
    }
  } finally {
    for (const step of device.restore) await step().catch(report)
  }
  return pictures
}

/** A failed command writes pages: its first line says which, its last one why. */
function report({ message }) {
  const [first, ...rest] = message.trim().split('\n')
  console.error([first, ...rest.slice(-1)].join('\n'))
  process.exitCode = 1
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = { type: 'string' }
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { android: text, crop: text, ios: text, metro: text, out: text, words: text },
  })
  const [target] = positionals
  const [en, de] = values.words?.split(',') ?? []
  const crop = Number(values.crop ?? 1)
  if (!target || !de || !(crop > 0 && crop <= 1) || !values.out || !values.metro || !(values.ios || values.android))
    throw new Error(
      'usage: check-sheet.mjs <story id or path> --words <en>,<de> --metro <port> --out <folder> [--ios <udid>] [--android <serial>] [--crop <0..1>]',
    )
  // Metro names its project in this header: another checkout's would show its code.
  const served = (await fetch(`http://localhost:${values.metro}/status`)).headers.get('x-react-native-project-root')
  if (served !== join(CHECKOUT, 'apps/native')) throw new Error(`port ${values.metro} serves ${served}`)
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => stop.abort())
  await mkdir(values.out, { recursive: true })
  // The phone first: it refuses when it is not taken, and then no companion is left running.
  const devices = [values.android && (await android(values.android))]
  if (values.ios) devices.unshift(await iphone(values.ios, values.metro))
  const runs = await Promise.allSettled(
    devices.filter(Boolean).map((device) => photograph(device, { out: values.out, target, words: { de, en } })),
  )
  const pictures = runs.flatMap((run) => run.value ?? [])
  if (pictures.length > 0) {
    const { image, tiles } = await sheet(pictures, crop)
    const file = join(values.out, 'sheet.png')
    await writeFile(file, image)
    console.log([file, ...tiles.map((t) => t.label)].join('\n'))
  }
  for (const run of runs) if (run.status === 'rejected') report(run.reason)
}
