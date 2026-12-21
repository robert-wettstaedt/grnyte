// The only web globals the library may use: Node, browsers and Expo's runtime all have them. Declared here
// because the DOM types would also let in `document` and `DOMParser`, which React Native lacks.
declare class AbortSignal {
  readonly aborted: boolean
  addEventListener(type: 'abort', listener: () => void): void
}
declare class AbortController {
  readonly signal: AbortSignal
  abort(): void
}
declare class URL {
  readonly host: string
  readonly hostname: string
  readonly href: string
  readonly protocol: string
  constructor(url: string, base?: string)
}
declare function clearTimeout(timer: unknown): void
declare function setTimeout(run: () => void, ms: number): unknown
