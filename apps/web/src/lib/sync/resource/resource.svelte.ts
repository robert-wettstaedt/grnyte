import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { holdsPill, pillSurface, type PillSurface } from '$lib/ui/connectivity/pill.svelte'
import type { HumanReadable, QueryOrQueryRequest, ReadonlyJSONValue } from '@rocicorp/zero'
import type { Schema } from '../zero/zql-schema'
import { defaultSource } from './source.svelte'

/**
 * What a screen may say about a query, decided once. `answered` alone may state an absence;
 * `arriving` may summarise its rows (`summaryOf`); `partial` is offline rows never confirmed.
 */
export type QueryPhase =
  | { empty: boolean; kind: 'answered' }
  | { excluded: boolean; kind: 'unavailable' }
  | { kind: 'arriving' }
  | { kind: 'error' }
  | { kind: 'loading' }
  | { kind: 'partial' }

/** What pages and components see: the DTO-mapped rows, and the one answer about them. */
export interface QueryResource<TOut> {
  readonly data: TOut
  /** What a screen may say about this query: read this, never the transport's flags. */
  readonly phase: QueryPhase
}

/** The one thing a resource needs from the read source, injectable so a test can build one. */
export interface QuerySource {
  createQuery(
    request: QueryRequest,
    enabled: boolean,
  ): {
    readonly data: unknown
    readonly details: { readonly type: 'complete' | 'error' | 'unknown' }
    readonly view?: { ensureSubscribed(): void }
  }
}

export type ResourceStatus = 'error' | 'loading' | 'ready'

// The registry's requests share no argument or row types, and only their names and hashes are read.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type QueryRequest = QueryOrQueryRequest<any, any, any, Schema, any, any>

class Resource<
  TTable extends keyof Schema['tables'] & string,
  TInput extends ReadonlyJSONValue | undefined,
  TOutput extends ReadonlyJSONValue | undefined,
  TContext,
  TReturn,
  TOut,
> implements QueryResource<TOut> {
  get data(): TOut {
    return this.#data
  }
  get isComplete(): boolean {
    return this.#query.details.type === 'complete'
  }

  get phase(): QueryPhase {
    return resolvePhase({
      excluded: this.#excluded,
      online: isOnline(),
      rawEmpty: this.#rawEmpty,
      settled: this.#settled,
      status: this.#status,
    })
  }

  #enabled: () => boolean

  #request: () => QueryOrQueryRequest<TTable, TInput, TOutput, Schema, TReturn, TContext>

  #source: QuerySource

  // Recreated whenever the request getter's dependencies change (route params, filters, the signed-in user).
  #query = $derived.by(() => {
    const query = this.#source.createQuery(this.#request(), this.#enabled())

    // Subscribed here, so the view lives exactly as long as this resource.
    query.view?.ensureSubscribed()

    return query
  })

  #select: (data: HumanReadable<TReturn>) => TOut

  #data = $derived.by(() => this.#select(this.#query.data as HumanReadable<TReturn>))

  #excluded: boolean
  #rawEmpty = $derived.by(() => {
    const raw = this.#query.data
    return raw === undefined || (Array.isArray(raw) && raw.length === 0)
  })

  #settledLatch = false

  // Latched here rather than in each form, and keyed on the VIEW, not the `Query`: `createQuery`
  // returns a new `Query` on every re-run of the derived above, while `ViewStore` hash-keys the
  // view on the request, so two `Query` wrappers for one request share a view that may already be
  // complete. Derived, never an effect: a trailing reset would leave `settled` true for one flush
  // over the next request's rows.
  #settledViews: unknown[] = []

  #settled = $derived.by(() => {
    const views = [this.#query.view]
    const next = resolveSettled({
      complete: this.isComplete,
      latched: this.#settledLatch,
      sameView: sameViews(views, this.#settledViews),
    })
    this.#settledViews = views
    this.#settledLatch = next
    return next
  })

  #status: ResourceStatus = $derived.by(() => {
    return resolveStatus({
      complete: this.isComplete,
      errored: this.#query.details.type === 'error',
      rawEmpty: this.#rawEmpty,
    })
  })

  constructor(
    request: () => QueryOrQueryRequest<TTable, TInput, TOutput, Schema, TReturn, TContext>,
    select: (data: HumanReadable<TReturn>) => TOut,
    enabled: () => boolean,
    excluded: boolean,
    source: QuerySource,
    surface: PillSurface | undefined,
  ) {
    this.#source = source
    this.#request = request
    this.#select = select
    this.#enabled = enabled
    this.#excluded = excluded

    // Resolved now, during component init, so it is the surface this resource renders on. Built
    // outside a component there is none, and it holds no pill rather than throwing.
    const pill = holdsPill() ? (surface ?? pillSurface()) : undefined
    if (pill != null) {
      try {
        $effect(() => {
          if (this.phase.kind === 'arriving') {
            return pill.hold(this)
          }
        })
      } catch {
        // effect_orphan: no component or effect root owns this resource.
      }
    }
  }
}

/**
 * Binds a query from the registry in `$lib/sync/zero/query/queries.ts` to a DTO mapper as
 * a reactive resource. Entity modules wrap this in page-facing factories
 * (src/lib/entities/&lt;name&gt;/resources.svelte.ts); pages never call it directly.
 *
 * @param request reactive getter producing the query request: referenced
 *   state (route params, filters) re-targets the underlying query when it
 *   changes.
 * @param select maps the raw rows to DTOs; runs memoized inside `$derived`.
 * @param opts.enabled gate for dependent queries that aren't ready to run yet.
 * @param opts.offline `'excluded'` for data this device never keeps: offline it is unavailable, never empty.
 * @param opts.source the read's source; tests pass a fake.
 * @param opts.surface the pill to hold while arriving; tests pass one, components read context.
 */
export function createResource<
  TTable extends keyof Schema['tables'] & string,
  TInput extends ReadonlyJSONValue | undefined,
  TOutput extends ReadonlyJSONValue | undefined,
  TContext,
  TReturn,
  TOut,
>(
  request: () => QueryOrQueryRequest<TTable, TInput, TOutput, Schema, TReturn, TContext>,
  select: (data: HumanReadable<TReturn>) => TOut,
  opts?: {
    enabled?: () => boolean
    offline?: 'excluded'
    source?: QuerySource
    surface?: PillSurface
  },
): QueryResource<TOut> {
  return new Resource(
    request,
    select,
    opts?.enabled ?? (() => true),
    opts?.offline === 'excluded',
    opts?.source ?? defaultSource,
    opts?.surface,
  )
}

/** More rows may still come, the first included: a held space is worth keeping. */
export function expectingMore(phase: QueryPhase): boolean {
  return phase.kind === 'loading' || phase.kind === 'arriving'
}

/**
 * Holds the nearest pill while `resource` arrives. Call during component init, so it is the surface the
 * resource renders on; built outside a component, or `quietly`, it holds none rather than throwing.
 */
export function holdWhileArriving(resource: QueryResource<unknown>, surface = pillSurface()): void {
  if (!holdsPill() || surface == null) return
  try {
    $effect(() => {
      if (resource.phase.kind === 'arriving') return surface.hold(resource)
    })
  } catch {
    // effect_orphan: no component or effect root owns this resource.
  }
}

/** What a screen may say. Order is load-bearing: `loading` implies no rows, so it needs no offline check. */
export function resolvePhase({
  excluded,
  online,
  rawEmpty,
  settled,
  status,
}: {
  excluded: boolean
  online: boolean
  rawEmpty: boolean
  settled: boolean
  status: ResourceStatus
}): QueryPhase {
  if (status === 'error') return { kind: 'error' }
  if (settled) return { empty: rawEmpty, kind: 'answered' }
  if (!online && (excluded || status === 'loading')) return { excluded, kind: 'unavailable' }
  if (status === 'loading') return { kind: 'loading' }
  return online ? { kind: 'arriving' } : { kind: 'partial' }
}

/**
 * The settled latch, as a function of its inputs and nothing else, so a truth table can assert it.
 *
 * A new view means a different request, so the answer starts over from what that view already
 * knows. Otherwise the latch only ever goes up, which is the whole point: `complete` drops when a
 * backgrounded tab loses its socket, and a form must not tear down mid-edit.
 */
export function resolveSettled({
  complete,
  latched,
  sameView,
}: {
  complete: boolean
  latched: boolean
  sameView: boolean
}): boolean {
  return sameView ? latched || complete : complete
}

/**
 * What the read's result says, mapped. Stale-while-revalidate: rows already held render before the server confirms, so only an EMPTY unconfirmed result is loading.
 */
export function resolveStatus({
  complete,
  errored,
  rawEmpty,
}: {
  complete: boolean
  errored: boolean
  rawEmpty: boolean
}): ResourceStatus {
  if (errored) return 'error'
  return !complete && rawEmpty ? 'loading' : 'ready'
}

/** Whether a composite still watches the same views, in order. Any change is a new request. */
export function sameViews(next: unknown[], previous: unknown[]): boolean {
  return next.length === previous.length && next.every((view, i) => view === previous[i])
}

/** A summary of a collection (a count, tallies, a sibling list) once it may show: answered, or
 *  arriving and not zero, since a zero claims absence. Offline fragments never summarise. */
export function summaryOf<T extends number | { readonly length: number } | { readonly size: number }>(
  phase: QueryPhase,
  value: T,
): T | undefined {
  if (phase.kind === 'answered') {
    return value
  }
  const counted: number | { readonly length: number } | { readonly size: number } = value
  const size = typeof counted === 'number' ? counted : 'size' in counted ? counted.size : counted.length
  return phase.kind === 'arriving' && size > 0 ? value : undefined
}
