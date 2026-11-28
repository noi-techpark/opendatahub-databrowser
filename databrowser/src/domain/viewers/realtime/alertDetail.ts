// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  dash,
  detailCategory,
  detailSection,
  detailView,
  textProperty,
  type Translate,
} from '../../datasets/ui/common/generatedDetail';
import { enumText } from '../../live/liveText';
import { isActive, type Alert } from './model';
import type { useRealtimeText } from './realtimeText';

export interface AlertDetailInput {
  t: Translate;
  // The words of the feed's format for a cause, an effect or the affected ids
  term: Translate;
  text: ReturnType<typeof useRealtimeText>;
  alert: Alert;
  // The feed's time of the read, which says whether the alert is in force
  at: number;
}

const languagesOf = ({ header, description }: Alert) => [
  ...new Set([...Object.keys(header), ...Object.keys(description)]),
];

/**
 * An alert as the content detail draws a record: its facts, its texts one
 * section per language and what it affects, on the rail of categories.
 */
export const alertDetail = ({ t, term, text, alert, at }: AlertDetailInput) => {
  const languages = languagesOf(alert);
  const label = (language: string) =>
    language || t('viewers.realtime.record.noLanguage');

  const view = detailView([
    detailCategory(t('viewers.realtime.record.detail.alert'), 'alert', [
      detailSection(t('viewers.realtime.record.detail.facts'), [
        textProperty(term('effect'), 'facts.effect'),
        textProperty(term('cause'), 'facts.cause'),
        textProperty(t('viewers.realtime.record.severity'), 'facts.severity'),
        textProperty(
          t('viewers.realtime.record.detail.status'),
          'facts.status'
        ),
        textProperty(t('viewers.realtime.record.periods'), 'facts.periods'),
        textProperty(t('viewers.realtime.record.id'), 'facts.id', {
          mono: true,
        }),
      ]),
    ]),
    detailCategory(
      t('viewers.realtime.record.texts'),
      'texts',
      languages.map((language, i) =>
        detailSection(label(language), [
          textProperty(
            t('viewers.realtime.record.detail.header'),
            `texts.l${i}.header`
          ),
          textProperty(
            t('viewers.realtime.record.detail.description'),
            `texts.l${i}.description`
          ),
        ])
      )
    ),
    detailCategory(t('viewers.realtime.record.affected'), 'affected', [
      detailSection(t('viewers.realtime.record.detail.ids'), [
        textProperty(term('affectedRoutes'), 'affected.routes', { mono: true }),
        textProperty(term('affectedStops'), 'affected.stops', { mono: true }),
        textProperty(term('affectedTrips'), 'affected.trips', { mono: true }),
      ]),
    ]),
  ]);

  const data = {
    facts: {
      effect: dash(enumText(alert.effect)),
      cause: dash(enumText(alert.cause)),
      severity: dash(enumText(alert.severity)),
      status: isActive(alert, at)
        ? t('viewers.realtime.period.active')
        : t('viewers.realtime.period.inactive'),
      periods:
        alert.periods.length === 0
          ? t('viewers.realtime.period.always')
          : alert.periods.map(text.period).join('; '),
      id: alert.id,
    },
    texts: Object.fromEntries(
      languages.map((language, i) => [
        `l${i}`,
        {
          header: dash(alert.header[language]),
          description: dash(alert.description[language]),
        },
      ])
    ),
    affected: {
      routes: dash(alert.routes.join(', ')),
      stops: dash(alert.stops.join(', ')),
      trips: dash(alert.trips.join(', ')),
    },
  };

  return { view, data };
};
