import { describe, expect, it } from 'vitest'
import { stringifyError } from './stringify'

describe('stringifyError', () => {
  it('keeps an Error name, message and stack', () => {
    const result = stringifyError(new TypeError('boom'))

    expect(result).toContain('TypeError')
    expect(result).toContain('boom')
  })

  // Structure, never values: a thrown payload can carry a request body, an entity mid-edit or a
  // route's coordinates, and none of that belongs in an error log.
  it('names a thrown object and its keys, without serialising what is in them', () => {
    const result = stringifyError({ lat: 47.123456, lng: 11.654321, routeName: 'Secret Project' })

    expect(result).toContain('keys: lat, lng, routeName')
    expect(result).not.toContain('47.12')
    expect(result).not.toContain('Secret Project')
  })

  it('handles null, which shares a typeof with an object', () => {
    expect(stringifyError(null)).toBe('object thrown: null')
  })

  // Callers slice the result, so a non-string would throw inside the reporter rather than report.
  it.each([
    ['undefined', undefined],
    ['a function', () => undefined],
    ['a symbol', Symbol('nope')],
  ])('returns a string for %s, which JSON.stringify does not', (_label, value) => {
    const result = stringifyError(value)

    expect(typeof result).toBe('string')
    expect(() => result.slice(0, 10)).not.toThrow()
  })

  // The prod log that prompted this: drizzle wraps every driver failure in a DrizzleQueryError
  // whose message is only the SQL, so without the chain the actual failure is unrecoverable.
  it('keeps the cause chain and a driver code', () => {
    const driver = Object.assign(new Error('write CONNECTION_CLOSED db:5432'), { code: 'CONNECTION_CLOSED' })
    const result = stringifyError(new Error('Failed query: select 1', { cause: driver }))

    expect(result).toContain('Failed query')
    expect(result).toContain('Caused by:')
    expect(result).toContain('CONNECTION_CLOSED')
    expect(result).toContain('code: CONNECTION_CLOSED')
  })

  it('shortens a failed ZQL statement to its head and root table, dropping the parameters', () => {
    const statement = `SELECT\n    COALESCE(json_agg(row_to_json("zql_root")), '[]'::json)::text AS "zql_result"\n    FROM (SELECT ${'x, '.repeat(5000)}\n    FROM "events" AS "events_0" WHERE "events_0"."region_fk" = $1)`
    const query = new Error(`Failed query: ${statement}\nparams: [32,33],953a9108-user-id`, {
      cause: Object.assign(new Error('canceling statement due to statement timeout'), { code: '57014' }),
    })
    const result = stringifyError(query)

    expect(result.length).toBeLessThan(5000)
    expect(result).toContain('Failed query: SELECT COALESCE(json_agg')
    expect(result).toContain('[root: events]')
    expect(result).toContain('code: 57014')
    expect(result).not.toContain('953a9108')
    // Neither the message nor the stack, which repeats it, carries the statement whole.
    expect(result.split('x, ').length).toBeLessThan(100)
    expect(result).toMatch(/\n\s+at /)
  })

  it('stops on a cyclic cause chain', () => {
    const a = new Error('a')
    const b = new Error('b', { cause: a })
    a.cause = b

    expect(() => stringifyError(a)).not.toThrow()
  })
})
