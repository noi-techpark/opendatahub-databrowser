// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  advanceOnElement,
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
  encodeAddSeries,
  emptyAddSeries,
  ownsAddSeriesKey,
  type AddSeriesState,
} from '../timeseries/charts/addSeries/addSeriesUrlState';
import { chartKey } from '../timeseries/chartKey';
import {
  decodeChartsState,
  encodeChartsState,
} from '../timeseries/chartsUrlState';
import { seriesKey, type SeriesRef } from '../timeseries/seriesKey';
import { whatsNewEntry } from './entry';
import {
  altText,
  firstRow,
  firstRowAddress,
  inPage,
  openerText,
  rowLink,
  stepText,
} from './stepParts';

// The Databrowser's parts (9 to 14) of the cross-app "What's new" tour
// (opendatahub-platform docs/tour-whats-new.html). The stations, data types and
// values are those of the test data: route 110, station 105, SBB:07003, the
// Neogy plug. Timetable records change ids with each timetable version, so
// they are taken from the page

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

const SBB_TABLE = '/catalog/datasets/parking-stations.sbb.static';
const SBB_STATION_ID = 'SBB:07003';
const SBB_STATION = `${SBB_TABLE}/records/${SBB_STATION_ID}`;
const SBB_SERIES = 'parking-stations.sbb.timeseries';
const FORECAST_REF: SeriesRef = {
  stype: 'ParkingStation',
  scode: SBB_STATION_ID,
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

const STA_TABLE = '/catalog/datasets/parking-stations.sta.static';
const STA_STATION = `${STA_TABLE}/records/105`;
const FREE_REF: SeriesRef = {
  stype: 'ParkingStation',
  scode: '105',
  tname: 'free',
  mperiod: 600,
};
const PLUG_REF: SeriesRef = {
  stype: 'EChargingPlug',
  scode: 'Neogy-AMPECO:254970',
  tname: 'echarging-plug-status-ocpi',
  mperiod: 1,
};
const FREE_CHART = chartKey('parking-stations.sta.timeseries', FREE_REF);
const PLUG_CHART = chartKey(
  'e-charging-stations.neogy-ampeco.plugs-timeseries',
  PLUG_REF
);
const FORECAST_CHART = chartKey(SBB_SERIES, FORECAST_REF);
const LEAF_CHART = chartKey(SBB_SERIES, LEAF_REF);

const CHARTS = '/charts';
const chartOfFree = encodeChartsState({
  panels: [{ id: 'a', keys: [FREE_CHART] }],
});
const CHART_OF_FREE = withQuery(CHARTS, chartOfFree);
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
      ...encodeAddSeries({ ...emptyAddSeries(), tab: 'timeseries', ...state }),
    });
  };
const inAddPanel = onAddress(CHARTS, { query: { tb: 'add' } });
const chartsIn = (url: URL) =>
  decodeChartsState(
    Object.fromEntries(
      [...new Set(url.searchParams.keys())].map((key) => [
        key,
        url.searchParams.getAll(key),
      ])
    )
  ).panels;

const PICKER = '/catalog/datasets';
const VEHICLES =
  '/catalog/datasets/sta-public-transport.gtfs-rt-vehicle-positions-json';
const vehicleRecord = underPath(`${VEHICLES}/records`);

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
    // Its select opens a list outside the highlight, which a curtain would block
    curtain: false,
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
    ...stepText('gtfs-trip-explore'),
    skipIf: timetableUnavailable,
  },
];

// The timetable service fails now and then, mid-step too; its "Try again"
// must stay usable, so the GTFS steps leave the page uncurtained
const gtfsSteps = gtfs.map((step): TourStep => ({ ...step, curtain: false }));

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
    // Its select opens a list outside the highlight, which a curtain would block
    curtain: false,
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

const nestedValues: TourStep[] = [
  {
    id: 'table-open',
    part: 11,
    url: '/',
    ...stepText('table-open'),
    target: tourTarget('view-switch-table'),
    advanceOn: pathIs(PICKER),
  },
  {
    id: 'picker-search-sbb',
    part: 11,
    url: PICKER,
    ...stepText('picker-search-sbb'),
    target: tourTarget('picker-search'),
  },
  {
    id: 'picker-pick-sbb',
    part: 11,
    url: withQuery(PICKER, { q: 'by SBB' }),
    route: onPath(PICKER),
    ...stepText('picker-pick-sbb'),
    target: tourTarget('dataset-option-parking-stations.sbb.static'),
    advanceOn: pathIs(SBB_TABLE),
  },
  {
    id: 'sbb-station-search',
    part: 11,
    url: SBB_TABLE,
    ...stepText('sbb-station-search'),
    target: tourTarget('dataset-search'),
    ...stationSearch,
  },
  {
    id: 'sbb-station-open',
    part: 11,
    url: SBB_TABLE,
    ...stepText('sbb-station-open'),
    // Without a search the station is rarely on the first page
    ...altText('sbb-station-open'),
    target: rowLink(rowWithKey(SBB_STATION_ID)),
    advanceOn: pathIs(SBB_STATION),
  },
  {
    id: 'sbb-measurements',
    part: 11,
    url: SBB_STATION,
    ...stepText('sbb-measurements'),
    target: categoryTarget('measurements'),
    advanceOn: hashIs('#measurements'),
  },
  {
    id: 'sbb-leaves-toggle',
    part: 11,
    url: `${SBB_STATION}#measurements`,
    route: onAddress(SBB_STATION, { hash: '#measurements' }),
    ...stepText('sbb-leaves-toggle'),
    target: `${rowWithKey(FORECAST)} ${tourTarget('series-leaves-toggle')}`,
    advanceOn: advanceOnElement(
      `${rowWithKey(FORECAST)} ${tourTarget('series-leaves-toggle')}`,
      ariaIs('aria-expanded')
    ),
  },
  {
    id: 'sbb-leaf-open',
    part: 11,
    url: withQuery(SBB_STATION, { ex: FORECAST }, '#measurements'),
    route: onAddress(SBB_STATION, { hash: '#measurements' }),
    ...stepText('sbb-leaf-open'),
    target: rowLink(rowWithKey(seriesKey(LEAF_REF))),
    advanceOn: pathIs(LEAF_PAGE),
  },
  {
    id: 'sbb-leaf-view',
    part: 11,
    url: LEAF_PAGE,
    explore: true,
    ...stepText('sbb-leaf-view'),
  },
];

const stationToChart: TourStep[] = [
  {
    id: 'selector-open',
    part: 12,
    url: LEAF_PAGE,
    ...stepText('selector-open'),
    target: tourTarget('dataset-selector'),
    advanceOn: advanceOnElement(tourTarget('picker-search')),
  },
  {
    id: 'picker-search-parking',
    part: 12,
    url: LEAF_PAGE,
    ...stepText('picker-search-parking'),
    target: tourTarget('picker-search'),
    opener: tourTarget('dataset-selector'),
  },
  {
    id: 'picker-pick-parking',
    part: 12,
    url: LEAF_PAGE,
    // The option can sit below the window in the header popover, where the
    // curtain's hole does not follow it as it scrolls into view
    curtain: false,
    ...stepText('picker-pick-parking'),
    target: tourTarget('dataset-option-parking-stations.sta.static'),
    opener: tourTarget('dataset-selector'),
    advanceOn: pathIs(STA_TABLE),
  },
  {
    id: 'parking-station-search',
    part: 12,
    url: STA_TABLE,
    ...stepText('parking-station-search'),
    target: tourTarget('dataset-search'),
    ...stationSearch,
  },
  {
    id: 'parking-station-open',
    part: 12,
    url: STA_TABLE,
    ...stepText('parking-station-open'),
    ...altText('parking-station-open'),
    target: rowLink(rowWithKey('105')),
    advanceOn: pathIs(STA_STATION),
  },
  {
    id: 'parking-measurements',
    part: 12,
    url: STA_STATION,
    ...stepText('parking-measurements'),
    target: categoryTarget('measurements'),
    advanceOn: hashIs('#measurements'),
  },
  {
    id: 'parking-select-free',
    part: 12,
    url: `${STA_STATION}#measurements`,
    route: onAddress(STA_STATION, { hash: '#measurements' }),
    ...stepText('parking-select-free'),
    // The live row is told from a stale one of the same label by its period
    target: `${rowWithKey(seriesKey(FREE_REF))} ${tourTarget('series-select')}`,
    advanceOn: advanceOnElement(tourTarget('series-selection-bar')),
  },
  {
    id: 'parking-add-to-chart',
    part: 12,
    url: `${STA_STATION}#measurements`,
    route: onAddress(STA_STATION, { hash: '#measurements' }),
    ...stepText('parking-add-to-chart'),
    target: tourTarget('series-add-to-chart'),
    advanceOn: pathIs(CHARTS),
  },
];

const charts: TourStep[] = [
  {
    id: 'charts-add-series',
    part: 13,
    // Where Add to chart lands; later steps keep the charts the person built
    url: CHART_OF_FREE,
    route: onPath(CHARTS),
    ...stepText('charts-add-series'),
    target: tourTarget('charts-add-series'),
    opener: tourTarget('charts-rail-toggle'),
    openerText: openerText('charts-rail-toggle'),
    advanceOn: advanceOnElement(tourTarget('add-series')),
  },
  {
    id: 'charts-tab-timeseries',
    part: 13,
    url: addPanel({ tab: 'station' }),
    route: inAddPanel,
    ...stepText('charts-tab-timeseries'),
    target: tourTarget('add-series-tab-timeseries'),
    advanceOn: advanceOnElement(
      tourTarget('add-series-tab-timeseries'),
      ariaIs('aria-selected')
    ),
    skipIf: ({ url }) => url.searchParams.get('a.tab') === 'ts',
  },
  {
    id: 'charts-type-search',
    part: 13,
    url: addPanel(),
    route: inAddPanel,
    ...stepText('charts-type-search'),
    target: tourTarget('type-search'),
  },
  {
    id: 'charts-type-open',
    part: 13,
    url: addPanel({ typeQuery: PLUG_REF.tname }),
    route: inAddPanel,
    ...stepText('charts-type-open'),
    target: tourTargetKey('type-item', PLUG_REF.tname),
    advanceOn: advanceOnUrl(
      (url) => url.searchParams.get('a.t') === PLUG_REF.tname
    ),
  },
  {
    id: 'charts-station-filter',
    part: 13,
    url: addPanel({ dataType: PLUG_REF.tname }),
    route: inAddPanel,
    ...stepText('charts-station-filter'),
    target: tourTarget('type-station-filter'),
  },
  {
    id: 'charts-plug-select',
    part: 13,
    url: addPanel({ dataType: PLUG_REF.tname, stationFilter: '254970' }),
    route: inAddPanel,
    ...stepText('charts-plug-select'),
    target: `${addRow(PLUG_CHART)} ${tourTarget('series-row-checkbox')}`,
    advanceOn: advanceOnElement(
      `${addRow(PLUG_CHART)} ${tourTarget('series-row-checkbox')}`,
      checked
    ),
  },
  {
    id: 'charts-tray-add',
    part: 13,
    url: addPanel({ dataType: PLUG_REF.tname, stationFilter: '254970' }),
    route: inAddPanel,
    ...stepText('charts-tray-add'),
    target: tourTarget('tray-add'),
    advanceOn: advanceOnUrl(
      (url) => chartsIn(url)[0]?.keys.includes(PLUG_CHART) ?? false
    ),
  },
  {
    id: 'charts-add-chart',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-add-chart'),
    target: tourTarget('charts-add-chart'),
    // On a phone the add panel covers the toolbar until it is closed
    opener: tourTarget('add-series-close'),
    openerText: openerText('add-series-close'),
    advanceOn: advanceOnUrl((url) => chartsIn(url).length >= 2),
  },
  {
    id: 'charts-parts-search',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-parts-search'),
    target: tourTarget('type-search'),
    // The panel stays on the plug, or reopens on the tab it was left on; the
    // add button reopens it. The phone opener text would fit none of them
    opener: [
      tourTarget('drill-back'),
      tourTarget('add-series-tab-timeseries'),
      tourTarget('charts-add-series'),
      tourTarget('charts-rail-toggle'),
    ],
  },
  {
    id: 'charts-parts-open',
    part: 13,
    url: addPanel({ typeQuery: FORECAST_REF.tname }),
    route: inAddPanel,
    ...stepText('charts-parts-open'),
    target: tourTargetKey('type-item', FORECAST_REF.tname),
    advanceOn: advanceOnUrl(
      (url) => url.searchParams.get('a.t') === FORECAST_REF.tname
    ),
  },
  {
    id: 'charts-parts-station',
    part: 13,
    url: addPanel({ dataType: FORECAST_REF.tname }),
    route: inAddPanel,
    ...stepText('charts-parts-station'),
    target: tourTarget('type-station-filter'),
  },
  {
    id: 'charts-parts-choose',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-parts-choose'),
    target: `${addRow(FORECAST_CHART)} ${tourTarget('series-row-parts')}`,
    advanceOn: advanceOnElement(addRow(LEAF_CHART)),
  },
  {
    id: 'charts-parts-leaf',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-parts-leaf'),
    target: `${addRow(LEAF_CHART)} ${tourTarget('series-row-checkbox')}`,
    advanceOn: advanceOnElement(
      `${addRow(LEAF_CHART)} ${tourTarget('series-row-checkbox')}`,
      checked
    ),
  },
  {
    id: 'charts-tray-add-2',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    // Its select opens a list outside the highlight, which a curtain would block
    curtain: false,
    ...stepText('charts-tray-add-2'),
    target: tourTarget('selection-tray'),
    advanceOn: advanceOnUrl(
      (url) => chartsIn(url)[1]?.keys.includes(LEAF_CHART) ?? false
    ),
  },
  {
    id: 'charts-result',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    explore: true,
    ...stepText('charts-result'),
  },
];

const liveVehicle: TourStep[] = [
  {
    id: 'charts-to-map',
    part: 14,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-to-map'),
    target: tourTarget('view-switch-map'),
    advanceOn: pathIs('/'),
  },
  {
    id: 'home-to-table',
    part: 14,
    url: '/',
    ...stepText('home-to-table'),
    target: tourTarget('view-switch-table'),
    advanceOn: pathIs(PICKER),
  },
  {
    id: 'picker-search-vehicle',
    part: 14,
    url: PICKER,
    ...stepText('picker-search-vehicle'),
    target: tourTarget('picker-search'),
  },
  {
    id: 'picker-pick-vehicle',
    part: 14,
    url: withQuery(PICKER, { q: 'vehicle position' }),
    route: onPath(PICKER),
    ...stepText('picker-pick-vehicle'),
    target: tourTarget(
      'dataset-option-sta-public-transport.gtfs-rt-vehicle-positions-json'
    ),
    advanceOn: pathIs(VEHICLES),
  },
  {
    id: 'vehicle-open',
    part: 14,
    url: VEHICLES,
    ...stepText('vehicle-open'),
    // Vehicle ids come and go: the first row of the moment
    target: rowLink(firstRow),
    opener: tourTarget('live-mode'),
    openerText: openerText('live-mode'),
    advanceOn: advanceOnUrl(vehicleRecord),
    // An empty or unreachable feed has no row: the tour goes on to its end
    onMissing: 'skip',
  },
  {
    id: 'vehicle-detail',
    part: 14,
    url: () => firstRowAddress() ?? VEHICLES,
    route: vehicleRecord,
    skipIf: ({ url }) =>
      !vehicleRecord(url) &&
      !rowLink(firstRow).some((selector) => inPage(selector)),
    explore: true,
    ...stepText('vehicle-detail'),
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
    ...nestedValues,
    ...stationToChart,
    ...charts,
    ...liveVehicle,
  ],
});
