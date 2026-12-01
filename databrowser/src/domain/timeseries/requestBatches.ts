// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export interface BatchLimits {
  // Items of one request, which bounds its response
  maxItems: number;
  // Characters of its address: some proxies refuse one of 8 KB
  maxUrlLength: number;
}

/**
 * Items split, in their order, into the requests that ask for them: each as
 * full as the limits allow. An item whose request alone passes the length
 * is asked on its own.
 */
export const chunkRequests = <T>(
  items: readonly T[],
  urlOf: (part: readonly T[]) => string,
  limits: BatchLimits
): T[][] => {
  const parts: T[][] = [];
  let part: T[] = [];
  for (const item of items) {
    const next = [...part, item];
    const fits =
      next.length <= limits.maxItems &&
      urlOf(next).length <= limits.maxUrlLength;
    if (fits || part.length === 0) {
      part = next;
    } else {
      parts.push(part);
      part = [item];
    }
  }
  if (part.length > 0) parts.push(part);
  return parts;
};

export type Limiter = <T>(task: () => Promise<T>) => Promise<T>;

/**
 * Runs tasks at most `max` at a time, the others waiting in order, so a page
 * of many requests neither floods the API nor the browser's connections.
 */
export const createLimiter = (max: number): Limiter => {
  let running = 0;
  const waiting: (() => void)[] = [];
  const next = () => {
    running -= 1;
    waiting.shift()?.();
  };
  return (task) =>
    new Promise((resolve, reject) => {
      const start = () => {
        running += 1;
        task().then(resolve, reject).finally(next);
      };
      if (running < max) start();
      else waiting.push(start);
    });
};
