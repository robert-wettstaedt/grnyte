import type { ExpoConfig } from 'expo/config'
import { AndroidConfig, withAndroidManifest, withAppDelegate, withDangerousMod } from 'expo/config-plugins'
import { mkdir, writeFile } from 'node:fs/promises'
import { userInfo } from 'node:os'
import path from 'node:path'

type Env = Record<string, string | undefined>

const PROD_ORIGIN = 'https://grnyte.rocks'

/**
 * Both install side by side. The development app is never distributed, and prod refuses its ID.
 * `apns` is Apple's push service for the variant's signing: a distributed build's tokens are production's.
 */
const VARIANTS = {
  development: { apns: 'development', icon: './assets/icon-dev.png', id: 'rocks.grnyte.dev', name: 'grnyte dev' },
  production: { apns: 'production', icon: './assets/icon.png', id: 'rocks.grnyte', name: 'grnyte' },
} as const

const WORKSPACE_SETTINGS = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>BuildLocationStyle</key>
  <string>UseAppPreferences</string>
  <key>DerivedDataCustomLocation</key>
  <string>build/DerivedData</string>
  <key>DerivedDataLocationStyle</key>
  <string>WorkspaceRelativePath</string>
</dict>
</plist>
`

export function appConfig(env: Env): ExpoConfig {
  const { apns, icon, id, name } = variantOf(env)
  const build = buildOf(env.APP_BUILD_NUMBER)
  const config: ExpoConfig = {
    android: {
      // No device backup: the account's database must not come back after a sign-out.
      allowBackup: false,
      // Firebase's file for this package; without it the app gets no push token and says so.
      googleServicesFile: env.GOOGLE_SERVICES_JSON || undefined,
      package: id,
      // With it on, back leaves the app from inside the map sheet.
      predictiveBackGestureEnabled: false,
      versionCode: Number(build),
    },
    experiments: { reactCompiler: true },
    // What a registration reports as `apnsEnvironment`, in the server's words.
    extra: { apnsEnvironment: apns === 'production' ? 'production' : 'sandbox' },
    icon,
    // The signing team comes from the environment, never from this file.
    ios: {
      appleTeamId: env.APPLE_TEAM_ID,
      buildNumber: build,
      bundleIdentifier: id,
      deploymentTarget: '26.0',
      // The app's page in Settings offers its language also on a phone with one language.
      infoPlist: { UIPrefersShowingLanguageSettings: true },
      supportsTablet: true,
    },
    // What the system's prompts say in German. English is in the plugins' own options.
    // Under `ios`: a loose key would also become an Android string without a default.
    locales: {
      de: {
        ios: {
          NSCameraUsageDescription: 'grnyte nutzt die Kamera für Fotos und Videos, die du hinzufügst.',
          NSLocationWhenInUseUsageDescription: 'grnyte zeigt dir auf der Karte, wo du bist.',
          NSMicrophoneUsageDescription: 'grnyte nimmt den Ton zu den Videos auf, die du aufnimmst.',
        },
      },
    },
    name,
    orientation: 'default',
    plugins: [
      'expo-router',
      '@maplibre/maplibre-react-native',
      ['expo-notifications', { mode: apns }],
      'expo-background-task',
      ['expo-localization', { supportedLocales: ['en', 'de'] }],
      // While the app is in use only: no always sentence, and no motion one, which the heading does not need.
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission: false,
          locationAlwaysPermission: false,
          // No second prompt for the precise location after the reader chose an approximate one.
          locationFullAccuracyPermission: false,
          locationWhenInUsePermission: 'grnyte shows where you are on the map.',
          motionUsagePermission: false,
        },
      ],
      // The systems' own pickers need no access to the photo library, so the app never asks for it.
      [
        'expo-image-picker',
        {
          cameraPermission: 'grnyte uses the camera for photos and videos you add.',
          microphonePermission: 'grnyte records the sound of the videos you take.',
          photosPermission: false,
        },
      ],
      // The logo where the welcome page's landing starts, on the page's background. Android's is Material's surface for
      // our violet, read from a screenshot: the app itself knows it only at runtime.
      [
        'expo-splash-screen',
        {
          android: { backgroundColor: '#fff7fc', dark: { backgroundColor: '#161217' } },
          image: './assets/splash.png',
          imageWidth: 132,
          ios: { backgroundColor: '#ffffff', dark: { backgroundColor: '#000000' } },
        },
      ],
      // WorkManager creates its database by reflection at launch, and R8 removes the constructor it calls.
      [
        'expo-build-properties',
        {
          android: {
            extraProguardRules: '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
            minSdkVersion: 33,
          },
        },
      ],
    ],
    // An update fits only the builds whose native code hashes the same.
    runtimeVersion: { policy: 'fingerprint' },
    scheme: id,
    slug: 'grnyte-native',
    updates: {
      checkAutomatically: 'ON_LOAD',
      codeSigningCertificate: './certs/code-signing.crt',
      codeSigningMetadata: { alg: 'rsa-v1_5-sha256', keyid: 'main' },
      // A start never waits for the check.
      fallbackToCacheTimeout: 0,
      url: env.EXPO_PUBLIC_API_ORIGIN && `${env.EXPO_PUBLIC_API_ORIGIN}/api/updates`,
    },
    // The app follows the phone's appearance and has no theme switch of its own.
    userInterfaceStyle: 'automatic',
    version: versionOf(env.APP_VERSION_TAG),
  }
  return withAppDelegate(config, (delegate) => {
    delegate.modResults.contents = placeSplash(noWebCache(delegate.modResults.contents))
    return delegate
  })
}

const LAUNCH = '    let delegate = ReactNativeDelegate()'
const OFF = '    URLCache.shared = URLCache(memoryCapacity: 0, diskCapacity: 0)'

/** Android restarts an activity, and React with it, for every change its manifest does not list. */
export function keepRunning(activity: { $: Record<string, string | undefined> }) {
  const listed = activity.$['android:configChanges']?.split('|') ?? []
  activity.$['android:configChanges'] = [...new Set([...listed, 'density', 'fontScale'])].join('|')
}

/**
 * iOS keeps every answer the app fetches in a file, a sign-in's included. The launch code empties that file and
 * switches the cache off. Map tiles have a cache of their own; a remote image shown with `Image` then has none.
 */
export function noWebCache(appDelegate: string) {
  if (appDelegate.includes(OFF)) return appDelegate
  if (!appDelegate.includes(LAUNCH)) throw new Error('The iOS launch code changed: noWebCache finds no place')
  return appDelegate.replace(LAUNCH, `    URLCache.shared.removeAllCachedResponses()\n${OFF}\n${LAUNCH}`)
}

const HOOK = '  // Extension point for config-plugins\n'
const PLACED = `
  override func customize(_ rootView: UIView) {
    super.customize(rootView)
    guard let window = UIApplication.shared.delegate?.window ?? nil else { return }
    UIView.performWithoutAnimation {
      rootView.frame = window.bounds
      rootView.layoutIfNeeded()
    }
  }
`

/**
 * The splash's logo stands where its storyboard drew it until the first layout, which iOS may run while the launch image
 * fades: on a foldable a second logo then slides in. So it is laid out before that, at the window's size.
 */
export function placeSplash(appDelegate: string) {
  if (appDelegate.includes(PLACED)) return appDelegate
  if (!appDelegate.includes(HOOK)) throw new Error('The iOS launch code changed: placeSplash finds no place')
  return appDelegate.replace(HOOK, `${HOOK}${PLACED}`)
}

/** The stores refuse a build number they have seen, so the release workflow passes one that only grows. */
function buildOf(value = '1') {
  if (!/^[1-9]\d*$/.test(value)) throw new Error(`APP_BUILD_NUMBER is "${value}": expected a positive integer`)
  return value
}

function variantOf(env: Env) {
  const name = env.APP_VARIANT ?? 'development'
  if (name !== 'development' && name !== 'production') {
    throw new Error(`APP_VARIANT is "${name}": use production or development`)
  }
  // The server comes from the environment, so a variant only checks that it got its own.
  if ((name === 'production') !== (env.EXPO_PUBLIC_API_ORIGIN === PROD_ORIGIN)) {
    throw new Error(`EXPO_PUBLIC_API_ORIGIN is "${env.EXPO_PUBLIC_API_ORIGIN}": only production uses ${PROD_ORIGIN}`)
  }
  // Without it no video has a picture, which a local build may live with.
  if (name === 'production' && !env.EXPO_PUBLIC_BUNNY_STREAM_HOSTNAME) {
    throw new Error('EXPO_PUBLIC_BUNNY_STREAM_HOSTNAME is not set')
  }
  return VARIANTS[name]
}

/** The version from the release tag `app-v<major>.<minor>.<patch>`; a local build has none. */
function versionOf(tag: string | undefined) {
  if (tag == null) return '0.1.0'
  const version = /^app-v(\d+\.\d+\.\d+)$/.exec(tag)?.[1]
  if (version == null) throw new Error(`APP_VERSION_TAG is "${tag}": expected app-v<major>.<minor>.<patch>`)
  return version
}

/** Xcode builds into `ios/build/DerivedData`, so a worktree's build goes with the worktree. */
function withBuildInside(config: ExpoConfig): ExpoConfig {
  return withDangerousMod(config, [
    'ios',
    async (mod) => {
      const { platformProjectRoot, projectName } = mod.modRequest
      // Xcode reads the build location from the per-user file only, not from `xcshareddata`.
      const folder = path.join(
        platformProjectRoot,
        `${projectName}.xcworkspace/xcuserdata/${userInfo().username}.xcuserdatad`,
      )
      await mkdir(folder, { recursive: true })
      await writeFile(path.join(folder, 'WorkspaceSettings.xcsettings'), WORKSPACE_SETTINGS)
      return mod
    },
  ])
}

export default () =>
  withAndroidManifest(withBuildInside(appConfig(process.env)), (config) => {
    keepRunning(AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults))
    return config
  })
