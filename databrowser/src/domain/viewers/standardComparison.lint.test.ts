// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// @vitest-environment node

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

const standardErrors = async (code: string, filePath: string) =>
  (await eslint.lintText(code, { filePath }))[0].messages.filter(
    ({ ruleId }) => ruleId === 'no-restricted-syntax'
  ).length;

const comparison = `
declare const d: { standard: { name: string } };
export const isFeed = d.standard.name === 'gtfs-rt';
export const isSiri = ['siri'].includes(d.standard.name);
export const transit = (name: string) => {
  switch (name) {
    case 'netex':
      return true;
  }
  return ['a'].includes('gbfs');
};
`;

describe('the rule against standard comparisons', () => {
  it.each([
    'src/domain/live/feed.ts',
    'src/domain/home/feed.ts',
    'src/domain/viewers/realtime/feed.ts',
    'src/domain/viewers/registry.ts',
    'src/pages/feed.ts',
  ])('flags every comparison in %s', async (filePath) => {
    expect(await standardErrors(comparison, filePath)).toBe(4);
  });

  it('lets the registry rows name a standard', async () => {
    const rows = `export const rows = [{ standard: 'gtfs-rt', nature: 'realtime' }];\n`;
    expect(await standardErrors(rows, 'src/domain/viewers/registry.ts')).toBe(
      0
    );
  });

  it('lets a test pick its fixtures by standard', async () => {
    expect(
      await standardErrors(comparison, 'src/domain/home/feed.test.ts')
    ).toBe(0);
  });
});
