// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { UrlParams } from '../../chartsUrlState';
import type { PlacementTarget } from '../../placement';

// The Add series panel of the charts page, beside the charts state:
//   tb=add&a.tab=ts&a.q=<station search>&a.tq=<timeseries search>
//   &a.s=<station type>:<station code>&a.t=<data type>&a.sq=<station filter>
//   &a.type=<station type>&a.d=<dataset>(repeated)&a.fresh=1&a.inactive=1
//   &a.to=<chart>|new
// a.s and a.t are the drill-in of each tab, kept apart so a tab switch comes
// back to where it was. The ticks before Add are not kept: they are a choice,
// not a view. Older links carry a.d (then the one dataset listed, now a
// filter), a.active and a.o, which are read as far as they still mean anything
export type AddSeriesTab = 'station' | 'timeseries';

export interface StationTarget {
  stype: string;
  scode: string;
}

/** A station as the address and the lists key it. */
export const stationTargetKey = (station: StationTarget): string =>
  `${station.stype}:${station.scode}`;

export interface BrowseFilters {
  stype?: string;
  catalogDatasets: string[];
  freshOnly: boolean;
  showInactive: boolean;
}

export interface AddSeriesState {
  tab: AddSeriesTab;
  stationQuery?: string;
  typeQuery?: string;
  station?: StationTarget;
  dataType?: string;
  // Narrows the stations of the opened data type by name
  stationFilter?: string;
  filters: BrowseFilters;
  target: PlacementTarget;
}

export const emptyAddSeries = (): AddSeriesState => ({
  tab: 'station',
  filters: { catalogDatasets: [], freshOnly: false, showInactive: false },
  target: 'auto',
});

const values = (params: UrlParams, name: string): string[] => {
  const raw = params[name];
  return (Array.isArray(raw) ? raw : [raw]).filter(
    (v): v is string => typeof v === 'string' && v !== ''
  );
};

const first = (params: UrlParams, name: string) => values(params, name)[0];

// Station codes may hold a colon, station types do not
const decodeStation = (text: string | undefined): StationTarget | undefined => {
  const at = text?.indexOf(':') ?? -1;
  if (text == null || at <= 0 || at === text.length - 1) return undefined;
  return { stype: text.slice(0, at), scode: text.slice(at + 1) };
};

const decodeTarget = (to: string | undefined): PlacementTarget =>
  to == null ? 'auto' : to === 'new' ? 'new' : { panel: to };

// The panel is open when the state is defined
export const decodeAddSeries = (
  params: UrlParams
): AddSeriesState | undefined => {
  if (first(params, 'tb') !== 'add') return undefined;
  return {
    tab: first(params, 'a.tab') === 'ts' ? 'timeseries' : 'station',
    stationQuery: first(params, 'a.q'),
    typeQuery: first(params, 'a.tq'),
    station: decodeStation(first(params, 'a.s')),
    dataType: first(params, 'a.t'),
    stationFilter: first(params, 'a.sq'),
    filters: {
      stype: first(params, 'a.type'),
      catalogDatasets: [...new Set(values(params, 'a.d'))],
      freshOnly: first(params, 'a.fresh') === '1',
      showInactive: first(params, 'a.inactive') === '1',
    },
    target: decodeTarget(first(params, 'a.to')),
  };
};

// Older keys included, every `a.` key is the panel's
export const ownsAddSeriesKey = (key: string): boolean =>
  key === 'tb' || key.startsWith('a.');

export const encodeAddSeries = (
  state: AddSeriesState | undefined
): Record<string, string | string[]> => {
  if (state == null) return {};
  const { filters, target } = state;
  const out: Record<string, string | string[]> = { tb: 'add' };
  const set = (key: string, value: string | undefined) => {
    if (value) out[key] = value;
  };
  if (state.tab === 'timeseries') out['a.tab'] = 'ts';
  set('a.q', state.stationQuery);
  set('a.tq', state.typeQuery);
  set('a.s', state.station && stationTargetKey(state.station));
  set('a.t', state.dataType);
  set('a.sq', state.stationFilter);
  set('a.type', filters.stype);
  if (filters.catalogDatasets.length > 0) out['a.d'] = filters.catalogDatasets;
  if (filters.freshOnly) out['a.fresh'] = '1';
  if (filters.showInactive) out['a.inactive'] = '1';
  set(
    'a.to',
    typeof target === 'string'
      ? target === 'new'
        ? 'new'
        : undefined
      : target.panel
  );
  return out;
};
