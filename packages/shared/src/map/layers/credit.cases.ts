import type { CreditPart } from '#map/layers/credit'

/** What a stored credit reads as, for every HTML parser that feeds `creditParts`: the browser's and the app's. */
export const CREDIT_CASES: { html: string; name: string; parts: CreditPart[] }[] = [
  {
    // The shape actually stored in `regions.settings.mapLayers[].attributions`, which is what
    // OpenLayers' attribution control used to consume.
    html: '© <a href="https://geodaten.bayern.de/" target="_blank">Bayerische Vermessungsverwaltung</a>',
    name: 'keeps the link in a real region credit',
    parts: [{ text: '© ' }, { href: 'https://geodaten.bayern.de/', text: 'Bayerische Vermessungsverwaltung' }],
  },
  {
    html: 'Data: Survey Office',
    name: 'passes plain text through untouched',
    parts: [{ text: 'Data: Survey Office' }],
  },
  {
    html: '&copy; L&auml;nder &amp; Gemeinden',
    name: 'decodes entities',
    parts: [{ text: '© Länder & Gemeinden' }],
  },
  {
    html: '<a href="https://a.test/">A</a> and <a href="https://b.test/">B</a>',
    name: 'handles several links in one credit',
    parts: [{ href: 'https://a.test/', text: 'A' }, { text: ' and ' }, { href: 'https://b.test/', text: 'B' }],
  },
  {
    // The reason this is a parser and not `{@html}`: a region admin authors these, and every
    // member of their region renders them.
    html: '© Survey<script>alert(1)</script>',
    name: 'drops a script rather than executing it',
    parts: [{ text: '© Survey' }],
  },
  {
    html: '<b onmouseover="alert(1)">Hover me</b>',
    name: 'strips an event handler down to its text',
    parts: [{ text: 'Hover me' }],
  },
  {
    html: '<a href="javascript:alert(1)">Click</a>',
    name: 'refuses a javascript: link, keeping only its text',
    parts: [{ text: 'Click' }],
  },
  {
    html: '<a href="http://www.bkg.bund.de/">BKG</a>',
    name: 'keeps an http: link, which some providers still ask for',
    parts: [{ href: 'http://www.bkg.bund.de/', text: 'BKG' }],
  },
  {
    html: '<a href="data:text/html,<h1>x</h1>">Click</a>',
    name: 'refuses a data: link',
    parts: [{ text: 'Click' }],
  },
  {
    html: '<span>Bundesamt für Kartographie</span>',
    name: 'keeps the text of an unknown element, so the credit stays readable',
    parts: [{ text: 'Bundesamt für Kartographie' }],
  },
  {
    // A credit pasted from a provider's page routinely wraps its link in a span or a p, and a
    // link one level down is still the link the licence requires.
    html: '<span><a href="https://example.test/req">X</a></span>',
    name: 'finds a link nested inside a wrapper',
    parts: [{ href: 'https://example.test/req', text: 'X' }],
  },
  {
    html: '<p><em><a href="https://example.test/deep">Deep</a></em></p>',
    name: 'finds a link several levels down',
    parts: [{ href: 'https://example.test/deep', text: 'Deep' }],
  },
  {
    // `anchor.href` resolves these against the app's own page, so trusting it would present a
    // link back into grnyte as somebody's attribution.
    html: '<a>Click</a>',
    name: 'refuses an anchor with no href',
    parts: [{ text: 'Click' }],
  },
  { html: '<a href="">Click</a>', name: 'refuses an empty href', parts: [{ text: 'Click' }] },
  {
    // Providers write these, and dropping one leaves a required link as plain text.
    html: '<a href="//www.bkg.bund.de/">BKG</a>',
    name: 'accepts a protocol-relative href',
    parts: [{ href: 'https://www.bkg.bund.de/', text: 'BKG' }],
  },
  { html: '<a href="/explore">Click</a>', name: 'refuses a relative href', parts: [{ text: 'Click' }] },
  {
    // An anchor inside <svg> is an SVGAElement, so an instanceof test would drop its href.
    html: '<svg><a href="https://www.bkg.bund.de/">BKG</a></svg>',
    name: 'keeps a link inside foreign content',
    parts: [{ href: 'https://www.bkg.bund.de/', text: 'BKG' }],
  },
  {
    // `textContent` on the anchor would sweep these into the link label.
    html: '<a href="https://a.example/"><style>.a{fill:red}</style>Name</a>',
    name: 'keeps a stylesheet out of a link label',
    parts: [{ href: 'https://a.example/', text: 'Name' }],
  },
  {
    html: '<a href="https://a.example/"><svg><title>tip</title></svg>BKG</a>',
    name: 'keeps SVG tooltip text out of a link label',
    parts: [{ href: 'https://a.example/', text: 'BKG' }],
  },
  {
    // A logo-only credit: filtering the label out of the anchor must not take the link with it.
    html: '<a href="https://www.bkg.bund.de/legal"><svg><title>BKG</title></svg></a>',
    name: 'falls back to the host when a link has no text of its own',
    parts: [{ href: 'https://www.bkg.bund.de/legal', text: 'www.bkg.bund.de' }],
  },
  {
    html: '<a><style>.a{fill:red}</style> </a>',
    name: 'drops a link whose label is only whitespace once filtered',
    parts: [],
  },
  {
    html: '<svg><a href="" xlink:href="https://www.bkg.bund.de/">BKG</a></svg>',
    name: 'reaches the xlink spelling past an empty href attribute',
    parts: [{ href: 'https://www.bkg.bund.de/', text: 'BKG' }],
  },
  {
    html: '<frameset></frameset>',
    name: 'reads nothing from a frameset, which leaves the page without a body',
    parts: [],
  },
  {
    html: '<svg><a xlink:href="https://old.bkg.bund.de/" href="https://www.bkg.bund.de/">BKG</a></svg>',
    name: 'prefers the href attribute to an xlink spelling before it',
    parts: [{ href: 'https://www.bkg.bund.de/', text: 'BKG' }],
  },
  {
    html: '<svg><a xlink:href="https://www.bkg.bund.de/">BKG</a></svg>',
    name: 'reads the legacy SVG xlink:href spelling',
    parts: [{ href: 'https://www.bkg.bund.de/', text: 'BKG' }],
  },
  {
    html: '© Survey<svg><title>chart</title><desc>a chart</desc></svg>',
    name: 'drops SVG tooltip and a11y text, which is not a credit',
    parts: [{ text: '© Survey' }],
  },
  {
    // SVG and MathML keep their tag case, so an uppercased comparison is what keeps them out.
    html: '© Survey<svg><style>.a{fill:red}</style></svg>',
    name: 'drops a stylesheet inside foreign content',
    parts: [{ text: '© Survey' }],
  },
  {
    // Copied markup carries build and tracking comments; their contents are not a credit.
    html: '© Survey<!-- internal note -->',
    name: 'drops comment nodes rather than rendering them',
    parts: [{ text: '© Survey' }],
  },
  { html: '', name: 'returns nothing for an empty credit', parts: [] },
  { html: '<span></span>', name: 'returns nothing for an empty element', parts: [] },
  {
    // A browser splits these; a parser that nests them would lose the second link.
    html: '<a href="https://a.test/">A<a href="https://b.test/">B</a></a>',
    name: 'keeps both links when one is written inside the other',
    parts: [
      { href: 'https://a.test/', text: 'A' },
      { href: 'https://b.test/', text: 'B' },
    ],
  },
]
