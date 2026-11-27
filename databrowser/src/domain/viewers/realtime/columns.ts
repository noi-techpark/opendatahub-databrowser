// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CellComponent } from '../../cellComponents/types';
import type { Column } from '../../datasets/ui/tableView/types';
import type { RealtimeFormat } from './format';

type Translate = (key: string) => string;

// The feed is read whole and filtered here, so no column sorts or filters
// through the API's header controls; the Filters panel holds the choices
const column = (
  title: string,
  component: CellComponent,
  objectMapping: Record<string, string>,
  className: string
): Column => ({
  title,
  component,
  objectMapping,
  class: className,
  sortable: false,
  filterable: false,
  firstPropertyPath: undefined,
});

// Titles in the words of the feed's standard: Route or Line, Trip or Journey
const columnTitles = (t: Translate, terms: RealtimeFormat['terms']) => {
  const term = (key: string) => t(`viewers.realtime.terms.${terms}.${key}`);
  const title = (key: string) => t(`viewers.realtime.columns.${key}`);
  return { term, title };
};

export const vehicleColumns = (
  t: Translate,
  terms: RealtimeFormat['terms'],
  withDelay: boolean
): Column[] => {
  const { term, title } = columnTitles(t, terms);
  return [
    column(
      term('vehicle'),
      CellComponent.LiveNameCell,
      { title: 'label', code: 'id', dimmed: 'stale' },
      'w-40'
    ),
    column(
      title('lastReport'),
      CellComponent.LiveAgeCell,
      { at: 'seenAt' },
      'w-36'
    ),
    ...(withDelay
      ? [
          column(
            title('delay'),
            CellComponent.RealtimeDelayCell,
            { seconds: 'delay' },
            'w-28'
          ),
        ]
      : []),
    column(
      term('route'),
      CellComponent.StringCell,
      { text: 'routeId' },
      'w-44'
    ),
    column(term('trip'), CellComponent.StringCell, { text: 'tripId' }, 'w-56'),
  ];
};

export const tripColumns = (
  t: Translate,
  terms: RealtimeFormat['terms']
): Column[] => {
  const { term, title } = columnTitles(t, terms);
  return [
    column(
      term('route'),
      CellComponent.LiveNameCell,
      { title: 'routeId', code: 'directionText' },
      'w-44'
    ),
    column(
      title('largestDelay'),
      CellComponent.RealtimeDelayCell,
      { seconds: 'largestDelay', cancelled: 'cancelled' },
      'w-32'
    ),
    column(
      title('nextStop'),
      CellComponent.LiveNameCell,
      { title: 'nextStopId', code: 'nextStopText' },
      'w-56'
    ),
    column(term('trip'), CellComponent.StringCell, { text: 'tripId' }, 'w-56'),
    column(
      title('stopsListed'),
      CellComponent.StringCell,
      { text: 'stopCount' },
      'w-28'
    ),
  ];
};

export const alertColumns = (
  t: Translate,
  terms: RealtimeFormat['terms']
): Column[] => {
  const { term, title } = columnTitles(t, terms);
  return [
    column(
      term('effect'),
      CellComponent.LiveNameCell,
      { title: 'effectText', code: 'code' },
      'w-44'
    ),
    column(
      title('activePeriod'),
      CellComponent.RealtimePeriodCell,
      { active: 'active', text: 'period' },
      'w-52'
    ),
    column(
      term('header'),
      CellComponent.StringCell,
      { text: 'text', textClasses: 'textClasses' },
      'w-72'
    ),
    column(
      term('affectedRoutes'),
      CellComponent.RealtimeRefsCell,
      { items: 'routes' },
      'w-44'
    ),
    column(
      term('affectedStops'),
      CellComponent.RealtimeRefsCell,
      { items: 'stops' },
      'w-48'
    ),
    column(
      term('cause'),
      CellComponent.StringCell,
      { text: 'causeText' },
      'w-40'
    ),
  ];
};

export const stopColumns = (
  t: Translate,
  terms: RealtimeFormat['terms']
): Column[] => {
  const { term, title } = columnTitles(t, terms);
  return [
    column('#', CellComponent.StringCell, { text: 'order' }, 'w-14'),
    column(term('stop'), CellComponent.StringCell, { text: 'stopId' }, 'w-64'),
    column(
      title('arrivalDelay'),
      CellComponent.RealtimeDelayCell,
      { seconds: 'arrivalDelay', cancelled: 'cancelled' },
      'w-32'
    ),
    column(
      title('departureDelay'),
      CellComponent.RealtimeDelayCell,
      { seconds: 'departureDelay', cancelled: 'cancelled' },
      'w-32'
    ),
    column(
      title('aimed'),
      CellComponent.StringCell,
      { text: 'aimedText' },
      'w-28'
    ),
    column(
      title('expected'),
      CellComponent.StringCell,
      { text: 'expectedText' },
      'w-28'
    ),
  ];
};
