// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// @vitest-environment node

import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { TourText } from 'opendatahub-vue-design';
import { tourLanguages } from './messages';
import { tourSelectors } from './__fixtures__/tourTargets';
import { whatsNew } from './whatsNew';

const textIn = (text: TourText | undefined, language: string) =>
  typeof text === 'function' ? text(language) : text;

describe("the What's new tour of the Databrowser", () => {
  it('covers parts 9 to 14 of the 14 of the journey, from the GTFS dataset to the end card', () => {
    expect(whatsNew.parts).toBe(14);
    expect(whatsNew.steps[0].id).toBe('gtfs-routes-tab');
    expect(whatsNew.steps.at(-1)?.id).toBe('end');
    expect(new Set(whatsNew.steps.map((step) => step.part))).toEqual(
      new Set([9, 10, 11, 12, 13, 14])
    );
  });

  it('goes back to the last step of discovery from its first step', () => {
    expect(whatsNew.steps[0].previous).toEqual({
      app: 'discovery',
      step: 'gtfs-open-databrowser',
      url: '/datasets/sta-public-transport.gtfs-static',
    });
  });

  it.each(tourLanguages)('has every text of every step in %s', (language) => {
    for (const step of whatsNew.steps) {
      for (const text of [
        step.title,
        step.body,
        step.openerText,
        step.altTitle,
        step.altBody,
      ]) {
        if (text === undefined) continue;
        expect(textIn(text, language), `${step.id} in ${language}`).toMatch(
          /\S/
        );
      }
    }
  });

  it('points only at hooks the app or the design system renders', () => {
    const sources = [
      ...globSync('src/**/*.vue').map((file) => readFileSync(file, 'utf8')),
      ...globSync(
        'node_modules/opendatahub-vue-design/dist/components/**/*.js'
      ).map((file) => readFileSync(file, 'utf8')),
    ].join('\n');
    const hooks = whatsNew.steps
      .flatMap((step) => tourSelectors(step.id))
      // Exact names and prefixes; a `*=` or `$=` part is data, not a hook name
      .flatMap((selector) => [...selector.matchAll(/data-tour\^?="([^"]+)"/g)])
      .map(([, name]) => name);
    const declared = (name: string) =>
      sources.includes(`data-tour="${name}"`) ||
      sources.includes(`"data-tour": "${name}"`) ||
      [...sources.matchAll(/data-tour="`([^$`]+)\$\{/g)].some(([, prefix]) =>
        name.startsWith(prefix)
      );
    expect(hooks.filter((name) => !declared(name))).toEqual([]);
  });
});
