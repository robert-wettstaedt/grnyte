/** A fetch that never answers: it fails only once its request is aborted. */
export const hung = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))))
