// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { isObject, type FeedObject } from './feedTree';
import { FeedError } from './liveFeed';

// A feed is read as it arrives and its repeated elements (the entities) are
// decoded one by one, so the raw text held at any time is one element and
// the document around them, never the whole body.

async function eachText(
  body: ReadableStream<Uint8Array>,
  onText: (text: string) => void
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      onText(decoder.decode(value, { stream: true }));
    }
    onText(decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

/** Put each group of split elements back in the place it was cut from, in document order. */
function refill(
  node: unknown,
  split: ReadonlySet<string>,
  take: (key: string, kept: unknown) => unknown
): void {
  if (Array.isArray(node)) {
    node.forEach((child) => refill(child, split, take));
    return;
  }
  if (!isObject(node)) return;
  for (const [key, child] of Object.entries(node)) {
    if (split.has(key)) node[key] = take(key, child);
    else refill(child, split, take);
  }
}

const parseJson = (text: string) => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new FeedError('format');
  }
};

interface JsonFrame {
  array: boolean;
  key?: string;
  split: boolean;
}

const space = /\s/;

/**
 * A JSON document whose arrays under the keys in `split` are parsed element
 * by element as each element ends, whatever the element is.
 */
export async function readJsonStream(
  body: ReadableStream<Uint8Array>,
  split: readonly string[]
): Promise<unknown> {
  const keys = new Set(split);
  const stack: JsonFrame[] = [];
  const groups: unknown[][] = [];
  let outer = '';
  let item = '';
  // What the element being read is; undefined between elements
  let kind: 'container' | 'string' | 'scalar' | undefined;
  // The depth a container element began at
  let itemDepth = -1;
  let inString = false;
  let escaped = false;
  // A string cut by the end of a chunk, and the last string read whole
  let partial = '';
  let lastString = '';

  await eachText(body, (text) => {
    let mark = 0;
    let stringStart = 0;
    const finish = (end: number) => {
      item += text.slice(mark, end);
      mark = end;
      groups.at(-1)!.push(parseJson(item));
      item = '';
      kind = undefined;
      itemDepth = -1;
    };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === '\\') escaped = true;
        else if (c === '"') {
          inString = false;
          if (kind === undefined)
            lastString = partial + text.slice(stringStart, i);
          else if (kind === 'string') finish(i + 1);
        }
        continue;
      }
      if (kind === 'scalar') {
        if (c !== ',' && c !== ']' && !space.test(c)) continue;
        finish(i);
      }
      const top = stack.at(-1);
      // An element of a split array begins
      if (
        kind === undefined &&
        top?.split &&
        !space.test(c) &&
        c !== ',' &&
        c !== ']'
      ) {
        outer += text.slice(mark, i);
        mark = i;
        if (c === '"') {
          kind = 'string';
          inString = true;
          continue;
        }
        if (c !== '{' && c !== '[') {
          kind = 'scalar';
          continue;
        }
        kind = 'container';
        itemDepth = stack.length;
      }
      if (c === '"') {
        inString = true;
        partial = '';
        stringStart = i + 1;
      } else if (c === ':' && kind === undefined) {
        if (top && !top.array) top.key = lastString;
      } else if (c === '{' || c === '[') {
        const splits =
          kind === undefined &&
          c === '[' &&
          top != null &&
          !top.array &&
          keys.has(top.key ?? '');
        if (splits) groups.push([]);
        stack.push({ array: c === '[', split: splits });
      } else if (c === '}' || c === ']') {
        stack.pop();
        if (kind === 'container' && stack.length === itemDepth) finish(i + 1);
      } else if (c === ',' && kind === undefined && top?.split) {
        outer += text.slice(mark, i);
        mark = i + 1;
      }
    }
    if (kind === undefined) outer += text.slice(mark);
    else item += text.slice(mark);
    if (inString && kind === undefined) partial += text.slice(stringStart);
  });

  if (kind !== undefined || stack.length > 0) throw new FeedError('format');
  const document = parseJson(outer);
  refill(document, keys, (_, kept) =>
    Array.isArray(kept) && kept.length === 0 ? (groups.shift() ?? []) : kept
  );
  return document;
}

/**
 * An XML element as plain data: its children by local name, a repeated one
 * as a list, its attributes by local name (`xml:lang` is `lang`) and its text
 * as `value`; an element with text alone is that text.
 */
function xmlTree(element: Element): unknown {
  const attributes: FeedObject = {};
  for (const { name, value } of element.attributes) {
    if (name === 'xmlns' || name.startsWith('xmlns:')) continue;
    attributes[name.slice(name.indexOf(':') + 1)] = value;
  }
  if (element.children.length === 0) {
    const value = element.textContent?.trim() ?? '';
    return Object.keys(attributes).length === 0
      ? value
      : { value, ...attributes };
  }
  const tree: FeedObject = attributes;
  for (const child of element.children) {
    const value = xmlTree(child);
    const name = child.localName;
    const kept = tree[name];
    tree[name] =
      kept === undefined
        ? value
        : Array.isArray(kept)
          ? [...kept, value]
          : [kept, value];
  }
  return tree;
}

function parseXml(xml: string) {
  const document = new DOMParser().parseFromString(xml, 'text/xml');
  if (document.getElementsByTagName('parsererror').length > 0)
    throw new FeedError('format');
  return document.documentElement;
}

const namespacesOf = (markup: string) =>
  new Map(
    [...markup.matchAll(/\s(xmlns(?::[\w.-]+)?)\s*=\s*("[^"]*"|'[^']*')/g)].map(
      ([attribute, name]) => [name, attribute]
    )
  );

// The text is decoded as UTF-8; a document that declares another encoding
// would read wrong, so it is refused by name
function declaration(markup: string) {
  const encoding = /\sencoding\s*=\s*["']([^"']+)["']/.exec(markup)?.[1];
  if (encoding != null && !/^utf-?8$/i.test(encoding))
    throw new FeedError('encoding');
}

// Where the markup at `start` ends, or -1 when the text so far holds only part of it
function markupEnd(text: string, start: number) {
  const until = (end: string) => {
    const found = text.indexOf(end, start);
    return found < 0 ? -1 : found + end.length;
  };
  if (text.startsWith('<!--', start)) return until('-->');
  if (text.startsWith('<![CDATA[', start)) return until(']]>');
  if (text.startsWith('<?', start)) return until('?>');
  // A browser expands the entities a document type declares, which is how a
  // small answer becomes a large one, so such an answer is refused unread
  if (text.startsWith('<!', start)) {
    if (text.length - start < 9) return -1;
    throw new FeedError('format');
  }
  let quote = '';
  for (let i = start + 1; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '>') return i + 1;
  }
  return -1;
}

/**
 * An XML document as plain data (`xmlTree`) under its root's local name,
 * whose elements named in `split` are parsed one by one as each ends.
 */
export async function readXmlStream(
  body: ReadableStream<Uint8Array>,
  split: readonly string[]
): Promise<FeedObject> {
  const names = new Set(split);
  const items = new Map<string, unknown[]>();
  let rest = '';
  let outer = '';
  let item = '';
  let itemName = '';
  let depth = 0;
  // The namespace declarations of each open element around the split ones,
  // so an element parsed alone resolves the prefixes it inherits
  const scopes: Map<string, string>[] = [];

  const take = (markup: string) => {
    if (depth > 0) item += markup;
    else outer += markup;
  };

  const finish = () => {
    const declared = new Map(scopes.flatMap((scope) => [...scope]));
    const element = parseXml(
      `<feed${[...declared.values()].join('')}>${item}</feed>`
    ).firstElementChild;
    if (element == null) throw new FeedError('format');
    const kept = items.get(itemName);
    if (kept) kept.push(xmlTree(element));
    else items.set(itemName, [xmlTree(element)]);
    item = '';
  };

  const tag = (markup: string) => {
    if (markup.startsWith('<?')) return declaration(markup);
    if (markup.startsWith('<!')) return take(markup);
    const closing = markup.startsWith('</');
    const selfClosing = markup.endsWith('/>');
    const name = /^<\/?([^\s/>]+)/.exec(markup)?.[1] ?? '';
    const local = name.slice(name.indexOf(':') + 1);
    if (depth === 0) {
      if (closing) scopes.pop();
      if (closing || !names.has(local) || scopes.length === 0) {
        if (!closing && !selfClosing) scopes.push(namespacesOf(markup));
        return take(markup);
      }
      outer += `<${name}/>`;
      itemName = local;
      item = markup;
      if (selfClosing) finish();
      else depth = 1;
      return;
    }
    item += markup;
    if (closing) depth -= 1;
    else if (!selfClosing) depth += 1;
    if (depth === 0) finish();
  };

  await eachText(body, (text) => {
    rest += text;
    let position = 0;
    for (;;) {
      const start = rest.indexOf('<', position);
      if (start < 0) {
        take(rest.slice(position));
        position = rest.length;
        break;
      }
      take(rest.slice(position, start));
      const end = markupEnd(rest, start);
      position = start;
      if (end < 0) break;
      tag(rest.slice(start, end));
      position = end;
    }
    rest = rest.slice(position);
  });

  if (rest.trim() !== '' || depth > 0) throw new FeedError('format');
  const root = parseXml(outer);
  const tree = xmlTree(root);
  refill(tree, names, (name, kept) => {
    const queue = items.get(name) ?? [];
    return Array.isArray(kept)
      ? kept.map((placeholder) =>
          placeholder === '' ? queue.shift() : placeholder
        )
      : kept === ''
        ? queue.shift()
        : kept;
  });
  return { [root.localName]: tree };
}
