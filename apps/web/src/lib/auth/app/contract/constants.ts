/** The production app's ID: the only one a stack answers to unless `APP_BUNDLE_IDS` lists more. */
export const APP_BUNDLE_ID = 'rocks.grnyte'
/** Where an iOS sign-in started by the native app returns; a permanent URL, installed apps return to it. */
export const APP_RETURN_PATH = '/app-return'
/** The content paths a link may open in the native app, in both link files and Android's intent filters. */
export const APP_LINK_PREFIXES = ['/areas', '/blocks', '/routes', '/feed', '/users', '/parking'] as const
