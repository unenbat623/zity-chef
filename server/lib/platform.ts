/**
 * What the host offers beyond plain Node. Empty on Node; `worker/index.ts`
 * fills it in before the app is built.
 */
export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export const platform: {
  isWorker: boolean;
  /** Rate limiters by the prefix `makeLimiter` is called with. */
  limiters: Record<string, RateLimitBinding | undefined>;
  waitUntil?: (promise: Promise<unknown>) => void;
} = { isWorker: false, limiters: {} };

/**
 * Work that outlives the response. Workers cancels whatever is still pending
 * once the response is sent, unless it is handed to waitUntil.
 */
export function runInBackground(promise: Promise<unknown>): void {
  const settled = promise.catch((err) => console.error('[background]', err));
  platform.waitUntil?.(settled);
}
