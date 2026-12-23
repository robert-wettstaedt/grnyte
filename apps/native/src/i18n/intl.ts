// Hermes lacks these four `Intl` APIs on both platforms. Each import adds its API only where it is missing, and
// the relative times count with the plural rules, so those load first. English and German only.
import '@formatjs/intl-locale/polyfill.js'
import '@formatjs/intl-pluralrules/polyfill.js'
import '@formatjs/intl-pluralrules/locale-data/de.js'
import '@formatjs/intl-pluralrules/locale-data/en.js'
import '@formatjs/intl-listformat/polyfill.js'
import '@formatjs/intl-listformat/locale-data/de.js'
import '@formatjs/intl-listformat/locale-data/en.js'
import '@formatjs/intl-relativetimeformat/polyfill.js'
import '@formatjs/intl-relativetimeformat/locale-data/de.js'
import '@formatjs/intl-relativetimeformat/locale-data/en.js'
