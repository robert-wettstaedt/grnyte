/** One distinct error, however many times it has happened. */
export interface ErrorLogGroup {
  count: number
  error: string
  /** Millis, so the caller can format it against `Date.now()`. */
  lastSeen: number
  paths: string[]
  source: string
}
