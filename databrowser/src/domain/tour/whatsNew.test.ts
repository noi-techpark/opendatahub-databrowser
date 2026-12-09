// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { TourText } from 'opendatahub-vue-design';
import { tourLanguages } from './messages';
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
        step.action,
        step.nextHint,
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

  it('leaves the info steps and the typing steps to Next', () => {
    const watched = whatsNew.steps.filter((step) => step.advanceOn);
    expect(watched.every((step) => step.action)).toBe(true);
    const typing = whatsNew.steps.filter(
      (step) => step.action && !step.advanceOn
    );
    expect(typing.map((step) => step.id)).toEqual([
      'picker-search-sbb',
      'sbb-station-search',
      'picker-search-parking',
      'parking-station-search',
      'charts-type-search',
      'charts-station-filter',
      'charts-parts-search',
      'charts-parts-station',
      'picker-search-vehicle',
    ]);
  });
});
