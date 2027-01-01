import type { ExportedConfig } from 'expo/config-plugins'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { appConfig, keepRunning, noWebCache, placeSplash } from './app.config'
import { LOGO_SIDE } from './src/auth/screens/welcome/place'
import { IOS_ROLES } from './src/theme/roles'

const PROD = {
  APP_VARIANT: 'production',
  EXPO_PUBLIC_API_ORIGIN: 'https://grnyte.rocks',
  EXPO_PUBLIC_BUNNY_STREAM_HOSTNAME: 'videos.example',
}
const ids = (env: Record<string, string | undefined>) => {
  const { android, ios, name, scheme } = appConfig(env)
  return { bundle: ios?.bundleIdentifier, name, package: android?.package, scheme }
}

describe('the app variant', () => {
  it('is the development app unless APP_VARIANT says production', () => {
    const dev = {
      bundle: 'rocks.grnyte.dev',
      name: 'grnyte dev',
      package: 'rocks.grnyte.dev',
      scheme: 'rocks.grnyte.dev',
    }

    expect(ids({})).toEqual(dev)
    expect(ids({ APP_VARIANT: 'development' })).toEqual(dev)
    expect(ids(PROD)).toEqual({
      bundle: 'rocks.grnyte',
      name: 'grnyte',
      package: 'rocks.grnyte',
      scheme: 'rocks.grnyte',
    })
  })

  it('offers English and German in the system settings of both platforms', () => {
    expect(appConfig({}).plugins).toContainEqual(['expo-localization', { supportedLocales: ['en', 'de'] }])
  })

  it('gives each variant its own icon', () => {
    expect(appConfig({}).icon).not.toBe(appConfig(PROD).icon)
  })

  it('refuses a variant it does not know', () => {
    expect(() => appConfig({ APP_VARIANT: 'staging' })).toThrow('APP_VARIANT')
  })

  it('ties production to the prod server and keeps the development app off it', () => {
    expect(() => appConfig({ ...PROD, EXPO_PUBLIC_API_ORIGIN: 'https://dev.example.com' })).toThrow('API_ORIGIN')
    expect(() => appConfig({ APP_VARIANT: 'production' })).toThrow('API_ORIGIN')
    expect(() => appConfig({ EXPO_PUBLIC_API_ORIGIN: 'https://grnyte.rocks' })).toThrow('API_ORIGIN')
  })
})
it('refuses a production build without the video host', () => {
  const env = { ...PROD, EXPO_PUBLIC_BUNNY_STREAM_HOSTNAME: '' }

  expect(() => appConfig(env)).toThrow('EXPO_PUBLIC_BUNNY_STREAM_HOSTNAME')
})

describe('push', () => {
  const push = (env: Record<string, string | undefined>) => {
    const { android, extra, plugins } = appConfig(env)
    const plugin = plugins?.find((entry) => Array.isArray(entry) && entry[0] === 'expo-notifications')
    return { entitlement: plugin?.[1], file: android?.googleServicesFile, reported: extra?.apnsEnvironment }
  }

  it("registers with Apple's sandbox unless the build is the production app", () => {
    expect(push({})).toMatchObject({ entitlement: { mode: 'development' }, reported: 'sandbox' })
    expect(push(PROD)).toMatchObject({ entitlement: { mode: 'production' }, reported: 'production' })
  })

  it('takes the Firebase file from the environment only', () => {
    expect(push({}).file).toBeUndefined()
    expect(push({ GOOGLE_SERVICES_JSON: '' }).file).toBeUndefined()
    expect(push({ GOOGLE_SERVICES_JSON: './google-services.json' }).file).toBe('./google-services.json')
  })
})

describe('version numbers', () => {
  const numbers = (env: Record<string, string | undefined>) => {
    const { android, ios, version } = appConfig({ ...PROD, ...env })
    return { buildNumber: ios?.buildNumber, version, versionCode: android?.versionCode }
  }

  it('come from the release tag and the build number', () => {
    expect(numbers({ APP_BUILD_NUMBER: '42', APP_VERSION_TAG: 'app-v1.2.3' })).toEqual({
      buildNumber: '42',
      version: '1.2.3',
      versionCode: 42,
    })
  })

  it('fall back to a local build without them', () => {
    expect(numbers({})).toEqual({ buildNumber: '1', version: '0.1.0', versionCode: 1 })
  })

  it.each(['v1.2.3', 'app-v1.2', 'app-v1.2.3-rc1', 'app-v1.2.3.4'])('refuse the tag %s', (tag) => {
    expect(() => appConfig({ ...PROD, APP_VERSION_TAG: tag })).toThrow('APP_VERSION_TAG')
  })

  it.each(['0', '1.5', '-3', 'abc'])('refuse the build number %s', (build) => {
    expect(() => appConfig({ ...PROD, APP_BUILD_NUMBER: build })).toThrow('APP_BUILD_NUMBER')
  })
})

describe('the splash', () => {
  const splash = () => appConfig({}).plugins?.find((entry) => entry[0] === 'expo-splash-screen')?.[1]

  it("is the welcome page's logo on the page's own background", () => {
    expect(splash()).toMatchObject({
      imageWidth: LOGO_SIDE,
      ios: {
        backgroundColor: IOS_ROLES.light.background,
        dark: { backgroundColor: IOS_ROLES.dark.background },
      },
    })
  })

  it('has an image that is sharp on every phone, and nothing in the corners of its tile', async () => {
    const { data, info } = await sharp(splash().image).raw().toBuffer({ resolveWithObject: true })
    expect(info).toMatchObject({ channels: 4, height: 528, width: 528 })
    expect([data[3], data[(264 * 528 + 264) * 4 + 3]]).toEqual([0, 255])
  })
})

describe('the devices it runs on', () => {
  it('turns with the device, runs on iPad and needs iOS 26 and Android 13', () => {
    const { android, ios, orientation, plugins } = appConfig({})

    expect(orientation).toBe('default')
    expect(ios).toMatchObject({ deploymentTarget: '26.0', supportsTablet: true })
    expect(android?.predictiveBackGestureEnabled).toBe(false)
    expect(plugins).toContainEqual([
      'expo-build-properties',
      { android: expect.objectContaining({ minSdkVersion: 33 }) },
    ])
  })

  it('keeps the activity through a change of density or text size, beside what Expo lists', () => {
    const activity = { $: { 'android:configChanges': 'orientation|density', 'android:name': '.MainActivity' } }

    keepRunning(activity)

    expect(activity.$['android:configChanges']).toBe('orientation|density|fontScale')
  })
})

describe('picking photos and videos', () => {
  it('says in both languages why it uses the camera and the microphone, and never asks for the library', () => {
    const { locales, plugins } = appConfig({})
    const options = plugins?.find((entry) => Array.isArray(entry) && entry[0] === 'expo-image-picker')?.[1]

    expect(options).toEqual({
      cameraPermission: expect.stringContaining('camera'),
      microphonePermission: expect.stringContaining('sound'),
      photosPermission: false,
    })
    expect(locales?.de).toMatchObject({
      ios: {
        NSCameraUsageDescription: expect.stringContaining('Kamera'),
        NSMicrophoneUsageDescription: expect.stringContaining('Ton'),
      },
    })
  })
})

describe('the Android Release build', () => {
  it('keeps the constructor WorkManager creates its database with, which R8 removes', () => {
    const extraProguardRules = '-keep class * extends androidx.room.RoomDatabase { <init>(); }'

    expect(appConfig({}).plugins).toContainEqual([
      'expo-build-properties',
      { android: expect.objectContaining({ extraProguardRules }) },
    ])
  })
})

describe('the web cache', () => {
  const launch = '  ) -> Bool {\n    let delegate = ReactNativeDelegate()\n    return true\n  }\n'

  it('is emptied and switched off before anything is loaded at launch', () => {
    const lines = noWebCache(launch).split('\n')
    const at = (text: string) => lines.findIndex((line) => line.includes(text))

    expect(at('URLCache.shared.removeAllCachedResponses()')).toBeGreaterThan(0)
    expect(at('URLCache.shared = URLCache(memoryCapacity: 0, diskCapacity: 0)')).toBeGreaterThan(
      at('URLCache.shared.removeAllCachedResponses()'),
    )
    expect(at('let delegate = ReactNativeDelegate()')).toBeGreaterThan(at('URLCache.shared = URLCache('))
  })

  it('changes launch code it has already changed no further', () => {
    expect(noWebCache(noWebCache(launch))).toBe(noWebCache(launch))
  })

  it('fails the build when the launch code is not the one it knows', () => {
    expect(() => noWebCache('func application() {}')).toThrow('launch')
  })
})

describe('the iOS launch code', () => {
  it('gets both changes when a build is generated', async () => {
    const contents = '    let delegate = ReactNativeDelegate()\n  // Extension point for config-plugins\n'
    const config = appConfig({}) as ExportedConfig
    const generate = config.mods?.ios?.appDelegate as unknown as (props: object) => Promise<{
      modResults: { contents: string }
    }>

    const { modResults } = await generate({ ...config, modRequest: {}, modResults: { contents } })

    expect(modResults.contents).toBe(placeSplash(noWebCache(contents)))
    expect(modResults.contents).toContain('URLCache.shared = URLCache(')
    expect(modResults.contents).toContain('override func customize(')
  })
})

describe('the splash on iOS', () => {
  const hook = 'class ReactNativeDelegate {\n  // Extension point for config-plugins\n\n  func bundleURL() {}\n}\n'

  it('is laid out at the size of the window as soon as it is there, without an animation', () => {
    expect(placeSplash(hook)).toContain(`
  override func customize(_ rootView: UIView) {
    super.customize(rootView)
    guard let window = UIApplication.shared.delegate?.window ?? nil else { return }
    UIView.performWithoutAnimation {
      rootView.frame = window.bounds
      rootView.layoutIfNeeded()
    }
  }
`)
  })

  it('changes launch code it has already changed no further', () => {
    expect(placeSplash(placeSplash(hook))).toBe(placeSplash(hook))
  })

  it('fails the build when the launch code is not the one it knows', () => {
    expect(() => placeSplash('class ReactNativeDelegate {}')).toThrow('launch')
  })
})

describe('over-the-air updates', () => {
  it('are asked for on every start, from the server the app talks to, without waiting for the answer', () => {
    expect(appConfig(PROD).updates).toEqual({
      checkAutomatically: 'ON_LOAD',
      codeSigningCertificate: './certs/code-signing.crt',
      codeSigningMetadata: { alg: 'rsa-v1_5-sha256', keyid: 'main' },
      fallbackToCacheTimeout: 0,
      url: 'https://grnyte.rocks/api/updates',
    })
    const answer = JSON.parse(readFileSync('../web/src/routes/api/updates/answer.json', 'utf8'))
    expect(appConfig(PROD).updates?.codeSigningMetadata?.keyid).toBe(answer.keyid)
    expect(appConfig({ EXPO_PUBLIC_API_ORIGIN: 'http://localhost:3000' }).updates?.url).toBe(
      'http://localhost:3000/api/updates',
    )
    expect(appConfig(PROD).runtimeVersion).toEqual({ policy: 'fingerprint' })
  })

  it('are off in a build that names no server', () => {
    expect(appConfig({}).updates?.url).toBeUndefined()
  })
})
