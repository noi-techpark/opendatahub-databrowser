// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';

const sources = import.meta.glob<string>(
  ['./**/*.vue', './**/*.ts', '!./**/*.test.ts'],
  { query: '?raw', import: 'default', eager: true }
);

// An opening tag up to its closing bracket, which may sit inside a quoted value
const usage =
  /<(SeriesChart|SeriesSparkline)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;

// Without gaps a chart or sparkline falls back to the library's break, where
// the databrowser holds each value until the next one
it('passes gaps to every SeriesChart and SeriesSparkline', () => {
  const offenders = Object.entries(sources).flatMap(([path, text]) =>
    [...text.matchAll(usage)]
      .filter(([, , attributes]) => !/:gaps=/.test(attributes!))
      .map(([, name]) => `${path}: ${name}`)
  );
  expect(offenders).toEqual([]);
});

it('finds the usages it guards', () => {
  const found = Object.values(sources).flatMap((text) => [
    ...text.matchAll(usage),
  ]);
  expect(found.length).toBeGreaterThan(0);
});
