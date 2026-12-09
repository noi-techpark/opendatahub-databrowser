// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RouteLocationRaw } from 'vue-router';
import type { Translate } from '../../datasets/ui/common/generatedDetail';
import type { ColumnDescriptor } from './api/types';

export type { Translate };
// What TransitValueCell shows: a text, a link when the value names an entity
// of the graph, a quieter hint beside it
export interface CellValue {
  text: string;
  hint?: string;
  to?: RouteLocationRaw;
  mono?: boolean;
  // Where else it may lead, as the candidates of an ambiguous reference
  links?: { text: string; to: RouteLocationRaw }[];
  // Names the link for a guided tour, as the type of the records it lists
  tourKey?: string;
}

// A count the service took too long to make exact is its planner's estimate
export const countText = (
  t: Translate,
  locale: string,
  count: number,
  estimated: boolean
) =>
  estimated
    ? t('viewers.transit.count.estimated', {
        count: count.toLocaleString(locale),
      })
    : count.toLocaleString(locale);

// A headway in whole minutes, else in minutes and seconds
export const headwayText = (t: Translate, seconds: number) =>
  seconds % 60 === 0
    ? t('viewers.transit.value.minutes', { minutes: seconds / 60 })
    : t('viewers.transit.value.minutesSeconds', {
        minutes: Math.floor(seconds / 60),
        seconds: seconds % 60,
      });

const pad = (n: number) => String(n).padStart(2, '0');

// A service time past 24:00 falls on a later calendar day
export const clockOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return { clock: `${pad(h % 24)}:${pad(m)}`, dayOffset: Math.floor(h / 24) };
};

const gtfsDate = (value: string) =>
  /^\d{8}$/.test(value)
    ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`
    : value;

const excerptLength = 90;

// The text inside an element, for a table cell
const xmlExcerpt = (xml: string) => {
  const inner = xml
    .slice(xml.indexOf('>') + 1)
    .replace(/<\/[^>]+>\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return inner.length > excerptLength
    ? `${inner.slice(0, excerptLength)}…`
    : inner;
};

const geometryText = (t: Translate, raw: string) => {
  try {
    const { type, coordinates } = JSON.parse(raw);
    return t('viewers.transit.value.geometry', {
      type,
      count: coordinates.length,
    });
  } catch {
    return raw;
  }
};

// The text of a typed value; an empty value is undefined, which the string
// cell leaves out as content details do
export const displayOf = (
  t: Translate,
  column: ColumnDescriptor,
  raw: string | null
): string | undefined => {
  if (raw == null || raw === '') return undefined;
  switch (column.type) {
    case 'enum': {
      const label = column.values?.[raw];
      return label == null ? raw : `${label} (${raw})`;
    }
    case 'boolean':
      return t(
        raw === '1' ? 'viewers.transit.value.yes' : 'viewers.transit.value.no'
      );
    case 'date':
      return gtfsDate(raw);
    case 'datetime':
      return raw.replace('T', ' ');
    case 'time': {
      const { clock, dayOffset } = clockOf(raw);
      return dayOffset > 0
        ? t('viewers.transit.value.pastMidnight', {
            time: raw,
            clock,
            days: dayOffset,
          })
        : raw;
    }
    case 'geometry':
      return geometryText(t, raw);
    case 'xml':
      return xmlExcerpt(raw);
    default:
      return raw;
  }
};
