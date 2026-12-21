// The only web global the library may use: Node, browsers and Expo's runtime all have it. Declared here
// because the DOM types would also let in `document` and `DOMParser`, which React Native lacks.
declare class URL {
  readonly host: string
  readonly hostname: string
  readonly href: string
  readonly protocol: string
  constructor(url: string, base?: string)
}
