// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// The API has no field for the kind of a value (ttype is the aggregation
// type), so it is read from the values themselves
export type ValueKind = 'number' | 'string' | 'json';

export type LeafKind = Exclude<ValueKind, 'json'>;

export interface Leaf {
  path: string;
  kind: LeafKind;
  // Latest value of the leaf; a boolean is kept as the text "true" or "false"
  value: number | string;
}

export interface LeafLimits {
  maxDepth: number;
  maxLeaves: number;
  // Elements of one array or keys of one object that are looked at
  maxChildren: number;
}

export const defaultLeafLimits: LeafLimits = {
  maxDepth: 8,
  maxLeaves: 200,
  maxChildren: 500,
};

export interface LeafListing {
  leaves: Leaf[];
  // The limits cut the listing short
  truncated: boolean;
}

const isObject = (value: unknown): value is object =>
  value != null && typeof value === 'object';

export const detectValueKind = (value: unknown): ValueKind | undefined => {
  if (typeof value === 'number')
    return Number.isFinite(value) ? 'number' : undefined;
  if (typeof value === 'string' || typeof value === 'boolean') return 'string';
  return isObject(value) ? 'json' : undefined;
};

// A segment of the select path: the API answers 500 to any other character
// and reads ',' and '.' as separators
export const isAddressableKey = (key: string) => /^[A-Za-z0-9_-]+$/.test(key);

// At most max children, and whether there were more
const childrenOf = (
  value: object,
  max: number
): { children: [string, unknown][]; more: boolean } => {
  if (Array.isArray(value)) {
    const count = Math.min(value.length, max);
    return {
      children: Array.from({ length: count }, (_, i) => [String(i), value[i]]),
      more: value.length > max,
    };
  }
  const children: [string, unknown][] = [];
  for (const key in value) {
    if (!Object.hasOwn(value, key)) continue;
    if (children.length >= max) return { children, more: true };
    children.push([key, (value as Record<string, unknown>)[key]]);
  }
  return { children, more: false };
};

export const valueAtPath = (value: unknown, path: string): unknown => {
  let current = value;
  for (const segment of path.split('.')) {
    if (!isObject(current) || !Object.hasOwn(current, segment)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
};

// Leaves of JSON samples in chronological order, oldest first: a path keeps
// the position it first showed up in, and its value comes from the last
// sample that has it. A path that is a number in some samples and text in
// others is text. Depth and counts are capped so a huge object stays safe
export const listLeaves = (
  samples: readonly unknown[],
  limits: Partial<LeafLimits> = {}
): LeafListing => {
  const { maxDepth, maxLeaves, maxChildren } = {
    ...defaultLeafLimits,
    ...limits,
  };
  const found = new Map<string, Leaf>();
  let truncated = false;

  const visit = (value: unknown, path: string, depth: number) => {
    const kind = detectValueKind(value);
    if (kind == null) return;
    if (kind !== 'json') {
      const leaf = found.get(path);
      if (leaf == null && found.size >= maxLeaves) {
        truncated = true;
        return;
      }
      const asText = leaf?.kind === 'string' || kind === 'string';
      found.set(
        path,
        asText
          ? { path, kind: 'string', value: String(value) }
          : { path, kind: 'number', value: value as number }
      );
      return;
    }
    if (depth >= maxDepth) {
      truncated = true;
      return;
    }
    const { children, more } = childrenOf(value as object, maxChildren);
    if (more) truncated = true;
    for (const [key, child] of children) {
      if (!isAddressableKey(key)) continue;
      visit(child, path === '' ? key : `${path}.${key}`, depth + 1);
    }
  };

  for (const sample of samples) {
    if (isObject(sample)) {
      visit(sample, '', 0);
    }
  }
  return { leaves: [...found.values()], truncated };
};

// Same test as the forecast filter of the latest request: names say nothing,
// predictedForecastedOccupancy is an Instantaneous series
export const isForecast = (row: { ttype?: string }): boolean =>
  row.ttype === 'Forecast';
