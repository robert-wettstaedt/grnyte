/** A runner reads `##[...]` in a public CI log as a command, so only what looks like a ray is printed. */
const RAY = /^[\da-f]+-[A-Z]{3}$/

/** Names an unusable answer for a log. The API answers in JSON, so anything else came from what stands in front of
 *  it, and the ray is how its operator finds the request. */
export function refusalOf({ headers, status }: Response): string {
  const fromApi = headers.get('content-type')?.startsWith('application/json') ?? false
  const ray = headers.get('cf-ray') ?? ''
  return `${status} ${fromApi ? 'from' : 'not from'} the API, ray ${RAY.test(ray) ? ray : 'none'}`
}
