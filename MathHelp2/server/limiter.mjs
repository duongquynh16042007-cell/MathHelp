import { ApiError } from './errors.mjs';

/** Giới hạn tần suất trong bộ nhớ, đủ cho một máy chủ; khởi động lại sẽ đếm từ đầu. */
export function createLimiter(now) {
  const hits = new Map();
  let lastSweep = now();
  return {
    take(key, { max, windowMs }) {
      const t = now();
      if (t - lastSweep > 60_000) {
        for (const [k, h] of hits) if (h.until <= t) hits.delete(k);
        lastSweep = t;
      }
      let h = hits.get(key);
      if (!h || h.until <= t) { h = { count: 0, until: t + windowMs }; hits.set(key, h); }
      if (++h.count > max) {
        const retryAfter = Math.ceil((h.until - t) / 1000);
        throw new ApiError(429, 'TOO_MANY_REQUESTS', `Bạn thao tác quá nhanh. Hãy thử lại sau ${retryAfter < 90 ? retryAfter + ' giây' : Math.ceil(retryAfter / 60) + ' phút'}.`, { retryAfter });
      }
    },
    reset(key) { hits.delete(key); }
  };
}
