// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Readers of a decoded feed as plain data. They take JSON, protobuf turned
// into objects and XML turned into objects alike: a SIRI value may be text or
// `{ value }`, and one child or a list of them, depending on the encoding.

export type FeedObject = Record<string, unknown>;

export const isObject = (value: unknown): value is FeedObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const obj = (value: unknown): FeedObject =>
  isObject(value) ? value : {};

export const list = (value: unknown): unknown[] =>
  Array.isArray(value) ? value : value == null ? [] : [value];

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value);

/** The node at a path of keys, taking the first of every list on the way. */
export const at = (node: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>((current, key) => first(obj(current)[key]), node);

/** Text of a scalar, or of the `value` of an object, at a path. */
export const text = (node: unknown, ...path: string[]): string | undefined => {
  const found = at(node, ...path);
  const value = isObject(found) ? found.value : found;
  if (typeof value === 'string') return value.trim() === '' ? undefined : value;
  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  return undefined;
};

/** A number, or a numeric text such as the 64-bit fields JSON feeds write as text. */
export const num = (node: unknown, ...path: string[]): number | undefined => {
  const value = text(node, ...path);
  if (value == null) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** Every node under a key at any depth, lists flattened, in document order. */
export const collect = (node: unknown, key: string): unknown[] => {
  if (Array.isArray(node)) return node.flatMap((child) => collect(child, key));
  if (!isObject(node)) return [];
  return Object.entries(node).flatMap(([name, child]) =>
    name === key ? list(child) : collect(child, key)
  );
};

/**
 * Every scalar of a node with the path that reaches it (`vehicle.position.latitude`,
 * `Item[1].Name`), in document order: the fields of an entity as a record lists them.
 */
export const leaves = (node: unknown, path = ''): [string, string][] => {
  if (Array.isArray(node))
    return node.flatMap((child, i) => leaves(child, `${path}[${i}]`));
  if (isObject(node))
    return Object.entries(node).flatMap(([key, child]) =>
      leaves(child, path === '' ? key : `${path}.${key}`)
    );
  return node == null ? [] : [[path, String(node)]];
};
