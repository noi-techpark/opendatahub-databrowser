// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import type { TourText } from 'opendatahub-vue-design';
import { messagesFor, tourLanguages } from './messages';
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

  const idsOf = (part: number) =>
    whatsNew.steps.filter((step) => step.part === part).map((step) => step.id);

  it('filters the routes of the timetable, then ends on the departures of a stop', () => {
    expect(idsOf(9)).toEqual([
      'gtfs-routes-tab',
      'gtfs-filter-open',
      'gtfs-filter-add',
      'gtfs-filter-fill',
      'gtfs-routes-explore',
      'gtfs-stops-tab',
      'gtfs-stop-open',
      'gtfs-stop-departures',
      'gtfs-departures-explore',
    ]);
  });

  it('ends the live vehicles on their list, without opening one', () => {
    expect(idsOf(11)).toEqual([
      'table-open',
      'picker-search-vehicle',
      'picker-pick-vehicle',
      'vehicle-list',
    ]);
  });

  it('has a text for every step and no text without a step', () => {
    const ids = whatsNew.steps.map((step) => step.id).sort();
    for (const language of tourLanguages) {
      expect(Object.keys(messagesFor(language).steps).sort()).toEqual(ids);
    }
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

  it('watches every action and leaves only the info steps to Next', () => {
    const steps = whatsNew.steps.filter((step) => !step.explore);
    expect(
      steps
        .filter((step) => Boolean(step.action) !== Boolean(step.advanceOn))
        .map((step) => step.id)
    ).toEqual([]);
  });

  it('has the guard words in every language', () => {
    for (const language of tourLanguages) {
      const chrome = messagesFor(language).chrome;
      for (const key of [
        'guardTitle',
        'guardBody',
        'stayInTour',
        'leaveAndGo',
        'backToTour',
        'leaveTour',
      ] as const) {
        expect(chrome[key], `${key} in ${language}`).toMatch(/\S/);
      }
    }
  });
});
