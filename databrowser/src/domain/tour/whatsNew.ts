// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  advanceOnElement,
  advanceOnInput,
  advanceOnUrl,
  defineTour,
  onAddress,
  onPath,
  tourTarget,
  tourTargetKey,
  underPath,
  type TourAddress,
  type TourStep,
} from 'opendatahub-vue-design';
import {
  decodeAddSeries,
  encodeAddSeries,
  emptyAddSeries,
  ownsAddSeriesKey,
  stationTargetKey,
  type AddSeriesState,
  type StationTarget,
} from '../timeseries/charts/addSeries/addSeriesUrlState';
import { chartKey } from '../timeseries/chartKey';
import { decodeChartsState } from '../timeseries/chartsUrlState';
import { seriesKey, type SeriesRef } from '../timeseries/seriesKey';
import {
  decodeSeriesTable,
  encodeSeriesTable,
} from '../viewers/timeseries/urlState';
import { whatsNewEntry } from './entry';
import {
  altText,
  firstRow,
  firstRowAddress,
  firstRowKeys,
  inPage,
  openerText,
  rowAt,
  rowLink,
  stepText,
} from './stepParts';

// The Databrowser's parts (9 to 14) of the cross-app "What's new" tour
// (opendatahub-platform docs/tour-whats-new.html). The routes, stations and
// series are those of the test data: route 110, the SBB car park of Eglisau,
// the bike parking locations of STA. Timetable records and vehicles change
// ids, so they are taken from the page

type Query = Record<string, string | string[]>;

const withQuery = (path: string, query: Query, hash = ''): string => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of typeof value === 'string' ? [value] : value)
      params.append(key, item);
  }
  return `${path}?${params}${hash}`;
};

const GTFS = '/catalog/datasets/sta-public-transport.gtfs-static';
const ROUTE_FILTER = 'route_short_name.eq.110';
const ROUTES_OF_110: Query = { tab: 'routes', f: ROUTE_FILTER };
const routeRecord = `${GTFS}/records/routes:`;
const tripRecord = `${GTFS}/records/trips:`;
const isRecordOf = (prefix: string) => (url: URL) =>
  url.pathname.startsWith(prefix);
const routeIdOf = (url: URL) =>
  isRecordOf(routeRecord)(url)
    ? decodeURIComponent(url.pathname.slice(routeRecord.length))
    : undefined;
const recordHere =
  (prefix: string, fallback: string, hash = ''): TourAddress =>
  ({ url }) =>
    isRecordOf(prefix)(url)
      ? `${url.pathname}${hash}`
      : (firstRowAddress() ?? fallback);

const PICKER = '/catalog/datasets';
const VEHICLES =
  '/catalog/datasets/sta-public-transport.gtfs-rt-vehicle-positions-json';
const vehicleRecord = underPath(`${VEHICLES}/records`);
const VEHICLE_OPTION =
  'dataset-option-sta-public-transport.gtfs-rt-vehicle-positions-json';

const SBB_TABLE = '/catalog/datasets/parking-stations.sbb.static';
const SBB_STATION: StationTarget = {
  stype: 'ParkingStation',
  scode: 'SBB:03402',
};
const SBB_OPTION = 'dataset-option-parking-stations.sbb.static';
const SBB_STATION_ITEM = tourTargetKey(
  'station-item',
  stationTargetKey(SBB_STATION)
);
const SBB_RECORD = `${SBB_TABLE}/records/${SBB_STATION.scode}`;
const SBB_SERIES = 'parking-stations.sbb.timeseries';
const FORECAST_REF: SeriesRef = {
  ...SBB_STATION,
  tname: 'predictedForecastedOccupancy',
  mperiod: 1800,
};
const LEAF_REF: SeriesRef = {
  ...FORECAST_REF,
  leaf: 'predictions.0.hourlyOccupancyPrediction.0.occupancyRate',
};
const FORECAST = seriesKey(FORECAST_REF);
// A series key holds escapes of its own, escaped again in the record path
const LEAF_PAGE = `/catalog/datasets/${SBB_SERIES}/records/${encodeURIComponent(seriesKey(LEAF_REF))}`;
const LEAF_CHART = chartKey(SBB_SERIES, LEAF_REF);

// Every bike parking location reports every 10 minutes, so whichever rows
// the list shows first have values in the charts' last 24 hours
const BIKE_SERIES = '/catalog/datasets/bike-parking.sta.locations-timeseries';
const BIKE_OPTION = 'dataset-option-bike-parking.sta.locations-timeseries';
const searchParamsOf = (url: URL) =>
  Object.fromEntries(
    [...new Set(url.searchParams.keys())].map((key) => [
      key,
      url.searchParams.getAll(key),
    ])
  );
const ticked = (url: URL) => decodeSeriesTable(searchParamsOf(url)).selected;
const rowTick = (index: number) =>
  `${rowAt(index)} ${tourTarget('series-select')}`;

const CHARTS = '/charts';
// The Add series panel over the charts the person has: Next opens it with
// this state and keeps every chart in the address
const addPanel =
  (state: Partial<AddSeriesState> = {}): TourAddress =>
  ({ url }) => {
    const query: Query = {};
    for (const key of new Set(url.searchParams.keys())) {
      if (!ownsAddSeriesKey(key)) query[key] = url.searchParams.getAll(key);
    }
    return withQuery(CHARTS, {
      ...query,
      ...encodeAddSeries({ ...emptyAddSeries(), ...state }),
    });
  };
const inAddPanel = onAddress(CHARTS, { query: { tb: 'add' } });
const addSeriesIn = (url: URL) => decodeAddSeries(searchParamsOf(url));
const stationOpenIn = (url: URL) => {
  const station = addSeriesIn(url)?.station;
  return station && stationTargetKey(station);
};
const toNewChart = (url: URL) =>
  inAddPanel(url) && addSeriesIn(url)?.target === 'new';
const chartsIn = (url: URL) => decodeChartsState(searchParamsOf(url)).panels;

const timetableUnavailable = () =>
  inPage(
    [
      tourTarget('transit-failure'),
      tourTarget('transit-no-graph'),
      tourTarget('transit-record-missing'),
    ].join(',')
  );

const addRow = (key: string) => tourTargetKey('add-row', key);
const checked = (element: Element) =>
  element instanceof HTMLInputElement && element.checked;
const ariaIs = (name: string) => (element: Element) =>
  element.getAttribute(name) === 'true';
const hashIs = (hash: string) => advanceOnUrl((url) => url.hash === hash);
const pathIs = (path: string) => advanceOnUrl(onPath(path));
const categoryTarget = (slug: string) => [
  tourTarget(`category-${slug}`),
  tourTarget('category-select'),
];
const rowWithKey = (key: string) => tourTargetKey('row', key);
const stationSearch = {
  opener: tourTarget('dataset-search-open'),
  openerText: openerText('dataset-search-open'),
};

const gtfs: TourStep[] = [
  {
    id: 'gtfs-routes-tab',
    part: 9,
    url: GTFS,
    ...stepText('gtfs-routes-tab'),
    ...altText('gtfs-routes-tab'),
    target: tourTarget('transit-tab-routes'),
    opener: tourTarget('transit-type-jump'),
    advanceOn: advanceOnUrl((url) => url.searchParams.get('tab') === 'routes'),
    waitFor: 10_000,
    previous: {
      app: 'discovery',
      step: 'gtfs-open-databrowser',
      url: '/datasets/sta-public-transport.gtfs-static',
    },
  },
  {
    id: 'gtfs-filter-open',
    part: 9,
    url: withQuery(GTFS, { tab: 'routes' }),
    route: onAddress(GTFS, { query: { tab: 'routes' } }),
    ...stepText('gtfs-filter-open'),
    target: tourTarget('dataset-filters'),
    advanceOn: advanceOnElement(tourTarget('transit-filters')),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-filter-add',
    part: 9,
    url: withQuery(GTFS, { tab: 'routes' }),
    route: onAddress(GTFS, { query: { tab: 'routes' } }),
    ...stepText('gtfs-filter-add'),
    target: tourTarget('transit-filter-add'),
    opener: tourTarget('dataset-filters'),
    advanceOn: advanceOnElement(tourTarget('transit-filter')),
    skipIf: () =>
      timetableUnavailable() || inPage(tourTarget('transit-filter')),
  },
  {
    id: 'gtfs-filter-fill',
    part: 9,
    url: withQuery(GTFS, { tab: 'routes' }),
    route: onAddress(GTFS, { query: { tab: 'routes' } }),
    ...stepText('gtfs-filter-fill'),
    target: tourTarget('transit-filters'),
    opener: tourTarget('dataset-filters'),
    advanceOn: advanceOnUrl((url) =>
      url.searchParams
        .getAll('f')
        .some((f) => f === ROUTE_FILTER || f === 'route_short_name.like.110')
    ),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-filter-result',
    part: 9,
    url: withQuery(GTFS, ROUTES_OF_110),
    route: onAddress(GTFS, { query: { tab: 'routes' } }),
    ...stepText('gtfs-filter-result'),
    target: tourTarget('transit-matched'),
    opener: tourTarget('dataset-filters'),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-route-open',
    part: 9,
    url: withQuery(GTFS, ROUTES_OF_110),
    route: onAddress(GTFS, { query: ROUTES_OF_110 }),
    ...stepText('gtfs-route-open'),
    // The filter leaves route 110 first; its id changes with the timetable
    target: rowLink(firstRow),
    opener: tourTarget('toolbox-close'),
    openerText: openerText('toolbox-close'),
    advanceOn: advanceOnUrl(isRecordOf(routeRecord)),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-route-referenced-by',
    part: 9,
    url: recordHere(routeRecord, withQuery(GTFS, ROUTES_OF_110)),
    route: isRecordOf(routeRecord),
    ...stepText('gtfs-route-referenced-by'),
    target: categoryTarget('referenced-by'),
    advanceOn: hashIs('#referenced-by'),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-route-trips-link',
    part: 9,
    url: recordHere(
      routeRecord,
      withQuery(GTFS, ROUTES_OF_110),
      '#referenced-by'
    ),
    route: (url) =>
      isRecordOf(routeRecord)(url) && url.hash === '#referenced-by',
    ...stepText('gtfs-route-trips-link'),
    target: tourTargetKey('transit-link', 'trips'),
    advanceOn: advanceOnUrl(
      (url) =>
        onPath(GTFS)(url) &&
        url.searchParams.get('tab') === 'trips' &&
        url.searchParams.getAll('f').some((f) => f.startsWith('route_id.eq.'))
    ),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-trip-open',
    part: 9,
    url: ({ url }) => {
      const route = routeIdOf(url);
      return withQuery(
        GTFS,
        route ? { tab: 'trips', f: `route_id.eq.${route}` } : { tab: 'trips' }
      );
    },
    route: onAddress(GTFS, { query: { tab: 'trips' } }),
    ...stepText('gtfs-trip-open'),
    target: rowLink(firstRow),
    opener: tourTarget('toolbox-close'),
    openerText: openerText('toolbox-close'),
    advanceOn: advanceOnUrl(isRecordOf(tripRecord)),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-trip-references',
    part: 9,
    url: recordHere(tripRecord, withQuery(GTFS, { tab: 'trips' })),
    route: isRecordOf(tripRecord),
    ...stepText('gtfs-trip-references'),
    target: categoryTarget('references'),
    advanceOn: hashIs('#references'),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-trip-stops',
    part: 9,
    url: recordHere(
      tripRecord,
      withQuery(GTFS, { tab: 'trips' }),
      '#references'
    ),
    route: isRecordOf(tripRecord),
    ...stepText('gtfs-trip-stops'),
    target: categoryTarget('stop-sequence'),
    advanceOn: hashIs('#stop-sequence'),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-trip-explore',
    part: 9,
    url: recordHere(
      tripRecord,
      withQuery(GTFS, { tab: 'trips' }),
      '#stop-sequence'
    ),
    route: isRecordOf(tripRecord),
    explore: true,
    // The trip's own tabs and the records it links to
    allow: underPath(GTFS),
    ...stepText('gtfs-trip-explore'),
    skipIf: timetableUnavailable,
  },
];

// The timetable service fails now and then, mid-step too: its message and
// "Try again" stay usable through the curtain, and the popover keeps off them
const timetableFailure = tourTarget('transit-failure');
const gtfsSteps = gtfs.map((step): TourStep => ({
  ...step,
  holes: [timetableFailure],
  avoid: [timetableFailure],
}));

const homeMap: TourStep[] = [
  {
    id: 'home-open',
    part: 10,
    // Shown on whichever page the person is; the logo is the action, so Next
    // must not go home for them
    url: ({ url }) => `${url.pathname}${url.search}${url.hash}`,
    route: () => true,
    ...stepText('home-open'),
    target: tourTarget('header-home'),
    advanceOn: pathIs('/'),
  },
  {
    id: 'home-category-all',
    part: 10,
    url: '/',
    ...stepText('home-category-all'),
    target: tourTarget('home-category'),
    opener: tourTarget('home-sheet-toggle'),
    openerText: openerText('home-sheet-toggle'),
    advanceOn: advanceOnUrl((url) => !url.searchParams.has('category')),
    skipIf: ({ url }) => !url.searchParams.has('category'),
  },
  {
    id: 'home-layer-accommodation',
    part: 10,
    url: '/',
    ...stepText('home-layer-accommodation'),
    target: tourTarget('home-toggle-collection-accommodation'),
    opener: tourTarget('home-sheet-toggle'),
    openerText: openerText('home-sheet-toggle'),
    advanceOn: advanceOnElement(
      tourTarget('home-toggle-collection-accommodation'),
      ariaIs('aria-checked')
    ),
  },
  {
    id: 'home-layer-transit',
    part: 10,
    url: '/',
    ...stepText('home-layer-transit'),
    target: [
      tourTarget('home-toggle-collection-sta-public-transport'),
      tourTarget('home-toggle-sta-public-transport.gtfs-static'),
    ],
    opener: tourTarget('home-sheet-toggle'),
    openerText: openerText('home-sheet-toggle'),
    advanceOn: advanceOnElement(
      [
        tourTarget('home-toggle-collection-sta-public-transport'),
        tourTarget('home-toggle-sta-public-transport.gtfs-static'),
      ].join(','),
      ariaIs('aria-checked')
    ),
  },
  {
    id: 'home-map-explore',
    part: 10,
    url: '/',
    explore: true,
    ...stepText('home-map-explore'),
  },
];

const liveVehicle: TourStep[] = [
  {
    id: 'table-open',
    part: 11,
    url: '/',
    ...stepText('table-open'),
    target: tourTarget('view-switch-table'),
    advanceOn: pathIs(PICKER),
  },
  {
    id: 'picker-search-vehicle',
    part: 11,
    url: PICKER,
    ...stepText('picker-search-vehicle'),
    target: tourTarget('picker-search'),
    advanceOn: advanceOnInput(tourTarget('picker-search'), {
      expect: 'vehicle position',
      result: tourTarget(VEHICLE_OPTION),
    }),
  },
  {
    id: 'picker-pick-vehicle',
    part: 11,
    url: withQuery(PICKER, { q: 'vehicle position' }),
    route: onPath(PICKER),
    ...stepText('picker-pick-vehicle'),
    target: tourTarget(VEHICLE_OPTION),
    advanceOn: pathIs(VEHICLES),
  },
  {
    id: 'vehicle-open',
    part: 11,
    url: VEHICLES,
    ...stepText('vehicle-open'),
    // Vehicle ids come and go: the first row of the moment
    target: rowLink(firstRow),
    opener: tourTarget('live-mode'),
    openerText: openerText('live-mode'),
    advanceOn: advanceOnUrl(vehicleRecord),
    // An empty or unreachable feed has no row: the tour goes on without it
    onMissing: 'skip',
  },
  {
    id: 'vehicle-detail',
    part: 11,
    url: () => firstRowAddress() ?? VEHICLES,
    route: vehicleRecord,
    skipIf: ({ url }) =>
      !vehicleRecord(url) &&
      !rowLink(firstRow).some((selector) => inPage(selector)),
    explore: true,
    allow: underPath(VEHICLES),
    ...stepText('vehicle-detail'),
  },
];
// The selector is in the header of the vehicles, a vehicle or a leaf
const hereOr =
  (route: (url: URL) => boolean, fallback: string): TourAddress =>
  ({ url }) =>
    route(url) ? `${url.pathname}${url.search}${url.hash}` : fallback;
const onVehicles = (url: URL) => onPath(VEHICLES)(url) || vehicleRecord(url);
const nestedValues: TourStep[] = [
  {
    id: 'selector-open',
    part: 12,
    url: hereOr(onVehicles, VEHICLES),
    route: onVehicles,
    ...stepText('selector-open'),
    target: tourTarget('dataset-selector'),
    advanceOn: advanceOnElement(tourTarget('picker-search')),
  },
  {
    id: 'picker-search-sbb',
    part: 12,
    url: hereOr(onVehicles, VEHICLES),
    route: onVehicles,
    ...stepText('picker-search-sbb'),
    target: tourTarget('picker-search'),
    opener: tourTarget('dataset-selector'),
    advanceOn: advanceOnInput(tourTarget('picker-search'), {
      expect: 'SBB',
      result: tourTarget(SBB_OPTION),
    }),
  },
  {
    id: 'picker-pick-sbb',
    part: 12,
    url: hereOr(onVehicles, VEHICLES),
    route: onVehicles,
    ...stepText('picker-pick-sbb'),
    target: tourTarget(SBB_OPTION),
    opener: tourTarget('dataset-selector'),
    advanceOn: pathIs(SBB_TABLE),
  },
  {
    id: 'sbb-station-search',
    part: 12,
    url: SBB_TABLE,
    ...stepText('sbb-station-search'),
    target: tourTarget('dataset-search'),
    ...stationSearch,
    // The table searches when Search is pressed: the row is the sign of it
    advanceOn: advanceOnInput(tourTarget('dataset-search'), {
      expect: 'Eglisau',
      result: rowWithKey(SBB_STATION.scode),
    }),
  },
  {
    id: 'sbb-station-open',
    part: 12,
    url: SBB_TABLE,
    ...stepText('sbb-station-open'),
    // Without a search the station is rarely on the first page
    ...altText('sbb-station-open'),
    target: rowLink(rowWithKey(SBB_STATION.scode)),
    advanceOn: pathIs(SBB_RECORD),
  },
  {
    id: 'sbb-measurements',
    part: 12,
    url: SBB_RECORD,
    ...stepText('sbb-measurements'),
    target: categoryTarget('measurements'),
    advanceOn: hashIs('#measurements'),
  },
  {
    id: 'sbb-leaves-toggle',
    part: 12,
    url: `${SBB_RECORD}#measurements`,
    route: onAddress(SBB_RECORD, { hash: '#measurements' }),
    ...stepText('sbb-leaves-toggle'),
    target: `${rowWithKey(FORECAST)} ${tourTarget('series-leaves-toggle')}`,
    advanceOn: advanceOnElement(
      `${rowWithKey(FORECAST)} ${tourTarget('series-leaves-toggle')}`,
      ariaIs('aria-expanded')
    ),
  },
  {
    id: 'sbb-leaf-open',
    part: 12,
    url: withQuery(SBB_RECORD, { ex: FORECAST }, '#measurements'),
    route: onAddress(SBB_RECORD, { hash: '#measurements' }),
    ...stepText('sbb-leaf-open'),
    target: rowLink(rowWithKey(seriesKey(LEAF_REF))),
    advanceOn: pathIs(LEAF_PAGE),
  },
  {
    id: 'sbb-leaf-view',
    part: 12,
    url: LEAF_PAGE,
    explore: true,
    allow: underPath(`/catalog/datasets/${SBB_SERIES}`),
    ...stepText('sbb-leaf-view'),
  },
];
const seriesToChart: TourStep[] = [
  {
    id: 'series-selector-open',
    part: 13,
    url: LEAF_PAGE,
    ...stepText('series-selector-open'),
    target: tourTarget('dataset-selector'),
    advanceOn: advanceOnElement(tourTarget('picker-search')),
  },
  {
    id: 'picker-search-series',
    part: 13,
    url: LEAF_PAGE,
    ...stepText('picker-search-series'),
    target: tourTarget('picker-search'),
    opener: tourTarget('dataset-selector'),
    advanceOn: advanceOnInput(tourTarget('picker-search'), {
      expect: 'bike parking locations',
      result: tourTarget(BIKE_OPTION),
    }),
  },
  {
    id: 'picker-pick-series',
    part: 13,
    url: LEAF_PAGE,
    ...stepText('picker-pick-series'),
    target: tourTarget(BIKE_OPTION),
    opener: tourTarget('dataset-selector'),
    advanceOn: pathIs(BIKE_SERIES),
  },
  {
    id: 'series-select-rows',
    part: 13,
    url: BIKE_SERIES,
    route: onPath(BIKE_SERIES),
    ...stepText('series-select-rows'),
    target: rowTick(0),
    holes: [rowTick(1)],
    avoid: [rowTick(1)],
    advanceOn: advanceOnUrl((url) => ticked(url).length >= 2),
  },
  {
    id: 'series-add-to-chart',
    part: 13,
    // Next without ticks ticks the first two rows for the person
    url: ({ url }) =>
      ticked(url).length > 0
        ? `${url.pathname}${url.search}`
        : withQuery(
            BIKE_SERIES,
            encodeSeriesTable({ selected: firstRowKeys(2), expanded: [] })
          ),
    route: onPath(BIKE_SERIES),
    ...stepText('series-add-to-chart'),
    target: tourTarget('series-add-to-chart'),
    advanceOn: pathIs(CHARTS),
  },
];
const secondChart: TourStep[] = [
  {
    id: 'charts-add-series',
    part: 14,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-add-series'),
    target: tourTarget('charts-add-series'),
    opener: tourTarget('charts-rail-toggle'),
    openerText: openerText('charts-rail-toggle'),
    advanceOn: advanceOnElement(tourTarget('add-series')),
  },
  {
    id: 'charts-station-search',
    part: 14,
    url: addPanel(),
    route: inAddPanel,
    ...stepText('charts-station-search'),
    target: tourTarget('station-search'),
    opener: tourTarget('add-series-tab-station'),
    advanceOn: advanceOnInput(tourTarget('station-search'), {
      expect: 'Eglisau',
      result: SBB_STATION_ITEM,
    }),
  },
  {
    id: 'charts-station-open',
    part: 14,
    url: addPanel({ stationQuery: 'Eglisau' }),
    route: inAddPanel,
    ...stepText('charts-station-open'),
    target: SBB_STATION_ITEM,
    advanceOn: advanceOnUrl(
      (url) => stationOpenIn(url) === stationTargetKey(SBB_STATION)
    ),
  },
  {
    id: 'charts-leaf-select',
    part: 14,
    url: addPanel({ station: SBB_STATION }),
    route: inAddPanel,
    ...stepText('charts-leaf-select'),
    target: `${addRow(LEAF_CHART)} ${tourTarget('series-row-checkbox')}`,
    advanceOn: advanceOnElement(
      `${addRow(LEAF_CHART)} ${tourTarget('series-row-checkbox')}`,
      checked
    ),
  },
  {
    id: 'charts-tray-new',
    part: 14,
    url: addPanel({ station: SBB_STATION }),
    route: inAddPanel,
    ...stepText('charts-tray-new'),
    // The forecast part would join chart 1, the chart of its unit
    target: tourTarget('tray-target'),
    // Its options open upwards, where the card would sit
    placement: 'left',
    advanceOn: advanceOnUrl(toNewChart),
  },
  {
    id: 'charts-tray-add',
    part: 14,
    url: addPanel({ station: SBB_STATION, target: 'new' }),
    route: inAddPanel,
    ...stepText('charts-tray-add'),
    target: tourTarget('tray-add'),
    advanceOn: advanceOnUrl((url) =>
      chartsIn(url).some((panel) => panel.keys.includes(LEAF_CHART))
    ),
  },
  {
    id: 'charts-close-panel',
    part: 14,
    url: addPanel({ station: SBB_STATION, target: 'new' }),
    route: inAddPanel,
    ...stepText('charts-close-panel'),
    target: tourTarget('add-series-close'),
    advanceOn: advanceOnUrl((url) => onPath(CHARTS)(url) && !inAddPanel(url)),
  },
  {
    id: 'charts-result',
    part: 14,
    url: CHARTS,
    route: onPath(CHARTS),
    explore: true,
    ...stepText('charts-result'),
  },
  {
    id: 'end',
    part: 14,
    ...stepText('end'),
  },
];
export const whatsNew = defineTour({
  id: whatsNewEntry.tour,
  parts: 14,
  steps: [
    ...gtfsSteps,
    ...homeMap,
    ...liveVehicle,
    ...nestedValues,
    ...seriesToChart,
    ...secondChart,
  ],
});
