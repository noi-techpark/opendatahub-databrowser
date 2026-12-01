// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// The fields of a station row a fixed query of the catalog can name
export type StationFields = Readonly<
  Record<string, string | boolean | undefined>
>;

export type RowMatcher = (row: StationFields) => boolean;

type Node =
  | { op: 'and' | 'or'; items: Node[] }
  | { op: 'eq' | 'neq'; field: string; value: string }
  | { op: 'in'; field: string; values: string[] };

// A cursor over the expression; every read either moves it or throws
class Reader {
  private at = 0;

  constructor(private readonly text: string) {}

  done() {
    return this.at >= this.text.length;
  }

  peek() {
    return this.text[this.at];
  }

  expect(char: string) {
    if (this.text[this.at] !== char) throw new SyntaxError(this.text);
    this.at += 1;
  }

  // Up to the next dot, comma or parenthesis
  word(): string {
    const start = this.at;
    while (!this.done() && !'.,()'.includes(this.text[this.at])) this.at += 1;
    if (this.at === start) throw new SyntaxError(this.text);
    return this.text.slice(start, this.at);
  }

  // A quoted value with backslash escapes, or a bare one up to , or )
  value(): string {
    if (this.peek() !== '"') {
      const start = this.at;
      while (!this.done() && !',)'.includes(this.text[this.at])) this.at += 1;
      return this.text.slice(start, this.at);
    }
    this.at += 1;
    let out = '';
    while (!this.done() && this.text[this.at] !== '"') {
      if (this.text[this.at] === '\\') this.at += 1;
      out += this.text[this.at];
      this.at += 1;
    }
    this.expect('"');
    return out;
  }
}

const readList = <T>(reader: Reader, item: () => T): T[] => {
  reader.expect('(');
  const items = [item()];
  while (reader.peek() === ',') {
    reader.expect(',');
    items.push(item());
  }
  reader.expect(')');
  return items;
};

const readNode = (reader: Reader): Node => {
  const head = reader.word();
  if ((head === 'and' || head === 'or') && reader.peek() === '(') {
    return { op: head, items: readList(reader, () => readNode(reader)) };
  }
  reader.expect('.');
  const op = reader.word();
  reader.expect('.');
  if (op === 'in') {
    return {
      op,
      field: head,
      values: readList(reader, () => reader.value()),
    };
  }
  if (op === 'eq' || op === 'neq') {
    return { op, field: head, value: reader.value() };
  }
  throw new SyntaxError(op);
};

const holds = (node: Node, row: StationFields): boolean => {
  switch (node.op) {
    case 'and':
      return node.items.every((item) => holds(item, row));
    case 'or':
      return node.items.some((item) => holds(item, row));
    case 'in':
      return (
        row[node.field] != null && node.values.includes(String(row[node.field]))
      );
    case 'eq':
      return row[node.field] != null && String(row[node.field]) === node.value;
    case 'neq':
      return row[node.field] != null && String(row[node.field]) !== node.value;
  }
};

/**
 * Whether a station row lies within a fixed `where` of the timeseries API, as
 * the catalog writes them into access URLs (`sorigin.eq.SBB`,
 * `sorigin.in.(FAMAS,"Municipality Bolzano")`, and() and or() of those).
 * Undefined for an expression outside that part of the language: such a
 * distribution is then never resolved in the browser rather than resolved
 * wrongly. A field the row does not carry never matches.
 */
export const fixedWhereMatcher = (where: string): RowMatcher | undefined => {
  const reader = new Reader(where.trim());
  try {
    const node = readNode(reader);
    if (!reader.done()) return undefined;
    return (row) => holds(node, row);
  } catch {
    return undefined;
  }
};
