// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  advanceOnElement,
  advanceOnInput,
  advanceOnUrl,
  defineTour,
  type TourStep,
} from 'opendatahub-vue-design';
import {
  altText,
  hook,
  inPage,
  onPath,
  openerText,
  readablePath,
  rowLink,
  rowWithKey,
  stepText,
  underPath,
} from './stepParts';

// The Databrowser's parts (9 to 14) of the cross-app "What's new" tour
// (opendatahub-platform docs/tour-whats-new.html). The ids, keys and values
// are those of the test data: route 110, station 105, SBB:07003, the Neogy plug

const GTFS = '/catalog/datasets/sta-public-transport.gtfs-static';
const ROUTE_ID = '1-110-26a-1';
const ROUTE = `${GTFS}/records/routes:${ROUTE_ID}`;
const TRIP_ID = '1000.T0.1-110-26a-1.2.H';
const TRIP = `${GTFS}/records/trips:${TRIP_ID}`;
const ROUTE_FILTER = 'route_short_name.eq.110';
const TRIPS_OF_ROUTE = `${GTFS}?tab=trips&f=route_id.eq.${ROUTE_ID}`;

const SBB_TABLE = '/catalog/datasets/parking-stations.sbb.static';
const SBB_STATION_ID = 'SBB:07003';
const SBB_STATION = `${SBB_TABLE}/records/${SBB_STATION_ID}`;
const FORECAST = 'ParkingStation~SBB%3A07003~predictedForecastedOccupancy~1800';
const LEAF = 'predictions.0.hourlyOccupancyPrediction.0.occupancyRate';
// A series key holds escapes of its own, escaped again in the record path
const LEAF_PAGE = `/catalog/datasets/parking-stations.sbb.timeseries/records/${encodeURIComponent(`${FORECAST}~${LEAF}`)}`;

const STA_TABLE = '/catalog/datasets/parking-stations.sta.static';
const STA_STATION = `${STA_TABLE}/records/105`;
const FREE = 'ParkingStation~105~free~600';
const CHARTS = '/charts';
const CHART_OF_FREE = `${CHARTS}?v=2&p=a:parking-stations.sta.timeseries@${FREE}`;
const ADD_PANEL = `${CHART_OF_FREE}&tb=add&a.tab=ts`;
const PLUG = 'echarging-plug-status-ocpi';
const PLUG_STATION = 'Neogy-AMPECO%3A254970';
const FORECAST_TYPE = 'predictedForecastedOccupancy';

const PICKER = '/catalog/datasets';
const VEHICLES =
  '/catalog/datasets/sta-public-transport.gtfs-rt-vehicle-positions-json';

// Next goes to a step's address only when the page does not match its route:
// these steps need the Routes table, the Add series panel or a category open,
// not only their path
const onRoutes = (url: URL) =>
  onPath(GTFS)(url) && url.searchParams.get('tab') === 'routes';
const inAddPanel = (url: URL) =>
  onPath(CHARTS)(url) && url.searchParams.get('tb') === 'add';

const inCategory = (path: string, hash: string) => (url: URL) =>
  onPath(path)(url) && url.hash === hash;

const timetableUnavailable = () =>
  inPage(
    [
      hook('transit-failure'),
      hook('transit-no-graph'),
      hook('transit-record-missing'),
    ].join(',')
  );

const addRow = (part: string) =>
  `[data-tour^="add-row:"][data-tour*="${part}"]`;
const checked = (element: Element) =>
  element instanceof HTMLInputElement && element.checked;
const ariaIs = (name: string) => (element: Element) =>
  element.getAttribute(name) === 'true';
const hashIs = (hash: string) => advanceOnUrl((url) => url.hash === hash);
const pathIs = (path: string) => advanceOnUrl(onPath(path));
const firstVehicle = rowLink(`${hook('row')}[data-tour-index="0"]`);

const categoryTarget = (slug: string) => [
  hook(`category-${slug}`),
  hook('category-select'),
];

const gtfs: TourStep[] = [
  {
    id: 'gtfs-routes-tab',
    part: 9,
    url: GTFS,
    ...stepText('gtfs-routes-tab'),
    ...altText('gtfs-routes-tab'),
    target: hook('transit-tab-routes'),
    opener: hook('transit-type-jump'),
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
    route: onRoutes,
    url: `${GTFS}?tab=routes`,
    ...stepText('gtfs-filter-open'),
    target: hook('dataset-filters'),
    advanceOn: advanceOnElement(hook('transit-filters')),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-filter-add',
    part: 9,
    route: onRoutes,
    url: `${GTFS}?tab=routes`,
    ...stepText('gtfs-filter-add'),
    target: hook('transit-filter-add'),
    opener: hook('dataset-filters'),
    advanceOn: advanceOnElement(hook('transit-filter')),
    skipIf: () => timetableUnavailable() || inPage(hook('transit-filter')),
  },
  {
    id: 'gtfs-filter-fill',
    part: 9,
    route: onRoutes,
    url: `${GTFS}?tab=routes`,
    ...stepText('gtfs-filter-fill'),
    target: hook('transit-filters'),
    opener: hook('dataset-filters'),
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
    route: onRoutes,
    url: `${GTFS}?tab=routes&f=${ROUTE_FILTER}`,
    ...stepText('gtfs-filter-result'),
    target: hook('transit-matched'),
    opener: hook('dataset-filters'),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-route-open',
    part: 9,
    route: onRoutes,
    url: `${GTFS}?tab=routes&f=${ROUTE_FILTER}`,
    ...stepText('gtfs-route-open'),
    target: rowLink(rowWithKey(ROUTE_ID)),
    opener: hook('toolbox-close'),
    openerText: openerText('toolbox-close'),
    advanceOn: pathIs(ROUTE),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-route-referenced-by',
    part: 9,
    url: ROUTE,
    route: onPath(ROUTE),
    ...stepText('gtfs-route-referenced-by'),
    target: categoryTarget('referenced-by'),
    advanceOn: hashIs('#referenced-by'),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-route-trips-link',
    part: 9,
    url: `${ROUTE}#referenced-by`,
    route: inCategory(ROUTE, '#referenced-by'),
    ...stepText('gtfs-route-trips-link'),
    target: hook('detail-panel'),
    advanceOn: advanceOnUrl(
      (url) =>
        onPath(GTFS)(url) &&
        url.searchParams.get('tab') === 'trips' &&
        url.searchParams.getAll('f').includes(`route_id.eq.${ROUTE_ID}`)
    ),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-trip-open',
    part: 9,
    url: TRIPS_OF_ROUTE,
    ...stepText('gtfs-trip-open'),
    target: rowLink(rowWithKey(TRIP_ID)),
    opener: hook('toolbox-close'),
    openerText: openerText('toolbox-close'),
    advanceOn: pathIs(TRIP),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-trip-references',
    part: 9,
    url: TRIP,
    route: onPath(TRIP),
    ...stepText('gtfs-trip-references'),
    target: categoryTarget('references'),
    advanceOn: hashIs('#references'),
    skipIf: timetableUnavailable,
  },
  {
    id: 'gtfs-trip-stops',
    part: 9,
    url: `${TRIP}#references`,
    route: onPath(TRIP),
    ...stepText('gtfs-trip-stops'),
    // The lens once it is open, its category until then
    target: [hook('transit-stop-sequence'), ...categoryTarget('stop-sequence')],
    skipIf: timetableUnavailable,
  },
];

const homeMap: TourStep[] = [
  {
    id: 'home-open',
    part: 10,
    url: '/',
    route: () => true,
    ...stepText('home-open'),
    target: hook('header-home'),
    advanceOn: pathIs('/'),
  },
  {
    id: 'home-category-all',
    part: 10,
    url: '/',
    ...stepText('home-category-all'),
    target: hook('home-category'),
    opener: hook('home-sheet-toggle'),
    openerText: openerText('home-sheet-toggle'),
    advanceOn: advanceOnUrl((url) => !url.searchParams.has('category')),
    skipIf: ({ url }) => !url.searchParams.has('category'),
  },
  {
    id: 'home-layer-accommodation',
    part: 10,
    url: '/',
    ...stepText('home-layer-accommodation'),
    target: hook('home-toggle-collection-accommodation'),
    opener: hook('home-sheet-toggle'),
    openerText: openerText('home-sheet-toggle'),
    advanceOn: advanceOnElement(
      hook('home-toggle-collection-accommodation'),
      ariaIs('aria-checked')
    ),
  },
  {
    id: 'home-layer-transit',
    part: 10,
    url: '/',
    ...stepText('home-layer-transit'),
    target: [
      hook('home-toggle-collection-sta-public-transport'),
      hook('home-toggle-sta-public-transport.gtfs-static'),
    ],
    opener: hook('home-sheet-toggle'),
    openerText: openerText('home-sheet-toggle'),
    advanceOn: advanceOnElement(
      [
        hook('home-toggle-collection-sta-public-transport'),
        hook('home-toggle-sta-public-transport.gtfs-static'),
      ].join(','),
      ariaIs('aria-checked')
    ),
  },
  {
    id: 'home-map',
    part: 10,
    url: '/',
    ...stepText('home-map'),
    target: hook('home-map'),
  },
];

const nestedValues: TourStep[] = [
  {
    id: 'table-open',
    part: 11,
    url: '/',
    ...stepText('table-open'),
    target: hook('view-switch-table'),
    advanceOn: pathIs(PICKER),
  },
  {
    id: 'picker-search-sbb',
    part: 11,
    url: PICKER,
    ...stepText('picker-search-sbb'),
    target: hook('picker-search'),
    advanceOn: advanceOnUrl((url) =>
      (url.searchParams.get('q') ?? '').toLowerCase().includes('sbb')
    ),
  },
  {
    id: 'picker-pick-sbb',
    part: 11,
    url: `${PICKER}?q=by+SBB`,
    ...stepText('picker-pick-sbb'),
    target: hook('dataset-option-parking-stations.sbb.static'),
    advanceOn: pathIs(SBB_TABLE),
  },
  {
    id: 'sbb-station-open',
    part: 11,
    url: SBB_TABLE,
    route: onPath(SBB_TABLE),
    ...stepText('sbb-station-open'),
    // The station is rarely on the first page: the card asks for a search,
    // and the step moves to the row once the search found it
    ...altText('sbb-station-open'),
    target: rowLink(rowWithKey(SBB_STATION_ID)),
    advanceOn: pathIs(SBB_STATION),
  },
  {
    id: 'sbb-measurements',
    part: 11,
    url: SBB_STATION,
    route: onPath(SBB_STATION),
    ...stepText('sbb-measurements'),
    target: categoryTarget('measurements'),
    advanceOn: hashIs('#measurements'),
  },
  {
    id: 'sbb-leaves-toggle',
    part: 11,
    url: `${SBB_STATION}#measurements`,
    route: inCategory(SBB_STATION, '#measurements'),
    ...stepText('sbb-leaves-toggle'),
    target: `${rowWithKey(FORECAST)} ${hook('series-leaves-toggle')}`,
    advanceOn: advanceOnElement(
      `${rowWithKey(FORECAST)} ${hook('series-leaves-toggle')}`,
      ariaIs('aria-expanded')
    ),
  },
  {
    id: 'sbb-leaf-open',
    part: 11,
    url: `${SBB_STATION}?ex=${FORECAST}#measurements`,
    route: inCategory(SBB_STATION, '#measurements'),
    ...stepText('sbb-leaf-open'),
    target: rowLink(`${hook('row')}[data-tour-key$="~${LEAF}"]`),
    advanceOn: pathIs(LEAF_PAGE),
  },
  {
    id: 'sbb-leaf-view',
    part: 11,
    url: LEAF_PAGE,
    route: onPath(LEAF_PAGE),
    ...stepText('sbb-leaf-view'),
    target: hook('series-chart'),
  },
];

const stationToChart: TourStep[] = [
  {
    id: 'selector-open',
    part: 12,
    url: LEAF_PAGE,
    route: onPath(LEAF_PAGE),
    ...stepText('selector-open'),
    target: hook('dataset-selector'),
    advanceOn: advanceOnElement(hook('picker-search')),
  },
  {
    id: 'picker-search-parking',
    part: 12,
    url: LEAF_PAGE,
    route: onPath(LEAF_PAGE),
    ...stepText('picker-search-parking'),
    target: hook('picker-search'),
    opener: hook('dataset-selector'),
    advanceOn: advanceOnInput(hook('picker-search'), (text) =>
      text.toLowerCase().includes('sta')
    ),
  },
  {
    id: 'picker-pick-parking',
    part: 12,
    url: LEAF_PAGE,
    route: onPath(LEAF_PAGE),
    ...stepText('picker-pick-parking'),
    target: hook('dataset-option-parking-stations.sta.static'),
    opener: hook('dataset-selector'),
    advanceOn: pathIs(STA_TABLE),
  },
  {
    id: 'parking-station-open',
    part: 12,
    url: STA_TABLE,
    route: onPath(STA_TABLE),
    ...stepText('parking-station-open'),
    ...altText('parking-station-open'),
    target: rowLink(rowWithKey('105')),
    advanceOn: pathIs(STA_STATION),
  },
  {
    id: 'parking-measurements',
    part: 12,
    url: STA_STATION,
    route: onPath(STA_STATION),
    ...stepText('parking-measurements'),
    target: categoryTarget('measurements'),
    advanceOn: hashIs('#measurements'),
  },
  {
    id: 'parking-select-free',
    part: 12,
    url: `${STA_STATION}#measurements`,
    route: inCategory(STA_STATION, '#measurements'),
    ...stepText('parking-select-free'),
    // The live row is told from a stale one of the same label by its period
    target: `${rowWithKey(FREE)} ${hook('series-select')}`,
    advanceOn: advanceOnElement(hook('series-selection-bar')),
  },
  {
    id: 'parking-add-to-chart',
    part: 12,
    url: `${STA_STATION}#measurements`,
    route: inCategory(STA_STATION, '#measurements'),
    ...stepText('parking-add-to-chart'),
    target: hook('series-add-to-chart'),
    advanceOn: pathIs(CHARTS),
  },
];

const charts: TourStep[] = [
  {
    id: 'charts-chart-1',
    part: 13,
    url: CHART_OF_FREE,
    ...stepText('charts-chart-1'),
    target: hook('charts-panel'),
  },
  {
    id: 'charts-add-series',
    part: 13,
    url: CHART_OF_FREE,
    ...stepText('charts-add-series'),
    target: hook('charts-add-series'),
    opener: hook('charts-rail-toggle'),
    openerText: openerText('charts-rail-toggle'),
    advanceOn: advanceOnElement(hook('add-series')),
  },
  {
    id: 'charts-tab-timeseries',
    part: 13,
    route: inAddPanel,
    url: `${CHART_OF_FREE}&tb=add`,
    ...stepText('charts-tab-timeseries'),
    target: hook('add-series-tab-timeseries'),
    advanceOn: advanceOnElement(
      hook('add-series-tab-timeseries'),
      ariaIs('aria-selected')
    ),
    skipIf: ({ url }) => url.searchParams.get('a.tab') === 'ts',
  },
  {
    id: 'charts-type-search',
    part: 13,
    route: inAddPanel,
    url: ADD_PANEL,
    ...stepText('charts-type-search'),
    target: hook('type-search'),
    advanceOn: advanceOnElement(hook(`type-item:${PLUG}`)),
  },
  {
    id: 'charts-type-open',
    part: 13,
    route: inAddPanel,
    url: `${ADD_PANEL}&a.tq=${PLUG}`,
    ...stepText('charts-type-open'),
    target: hook(`type-item:${PLUG}`),
    advanceOn: advanceOnUrl((url) => url.searchParams.get('a.t') === PLUG),
  },
  {
    id: 'charts-station-filter',
    part: 13,
    route: inAddPanel,
    url: `${ADD_PANEL}&a.t=${PLUG}`,
    ...stepText('charts-station-filter'),
    target: hook('type-station-filter'),
    advanceOn: advanceOnElement(addRow(PLUG_STATION)),
  },
  {
    id: 'charts-plug-select',
    part: 13,
    route: inAddPanel,
    url: `${ADD_PANEL}&a.t=${PLUG}&a.sq=254970`,
    ...stepText('charts-plug-select'),
    target: `${addRow(PLUG_STATION)} ${hook('series-row-checkbox')}`,
    advanceOn: advanceOnElement(
      `${addRow(PLUG_STATION)} ${hook('series-row-checkbox')}`,
      checked
    ),
  },
  {
    id: 'charts-tray-add',
    part: 13,
    route: inAddPanel,
    url: `${ADD_PANEL}&a.t=${PLUG}&a.sq=254970`,
    ...stepText('charts-tray-add'),
    target: hook('selection-tray'),
    advanceOn: advanceOnUrl((url) =>
      readablePath(url.search).includes('Neogy-AMPECO')
    ),
  },
  {
    id: 'charts-add-chart',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-add-chart'),
    target: hook('charts-add-chart'),
    advanceOn: advanceOnElement(
      hook('charts-panel'),
      () => document.querySelectorAll(hook('charts-panel')).length >= 2
    ),
  },
  {
    id: 'charts-parts-search',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-parts-search'),
    target: hook('type-search'),
    // The panel stays on the plug, or reopens on the tab it was left on; the
    // add button reopens it. The phone opener text would fit none of them
    opener: [
      hook('drill-back'),
      hook('add-series-tab-timeseries'),
      hook('charts-add-series'),
      hook('charts-rail-toggle'),
    ],
    advanceOn: advanceOnUrl(
      (url) => url.searchParams.get('a.t') === FORECAST_TYPE
    ),
  },
  {
    id: 'charts-parts-choose',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-parts-choose'),
    // The filter until it found the station, then its "Choose parts"
    target: [
      `${addRow('SBB%3A07003')} ${hook('series-row-parts')}`,
      hook('type-station-filter'),
    ],
    advanceOn: advanceOnElement(addRow(LEAF)),
  },
  {
    id: 'charts-parts-leaf',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-parts-leaf'),
    target: `${addRow(LEAF)} ${hook('series-row-checkbox')}`,
    advanceOn: advanceOnElement(
      `${addRow(LEAF)} ${hook('series-row-checkbox')}`,
      checked
    ),
  },
  {
    id: 'charts-tray-add-2',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-tray-add-2'),
    target: hook('selection-tray'),
    advanceOn: advanceOnUrl((url) =>
      url.searchParams
        .getAll('p')
        .slice(1)
        .some((panel) => readablePath(panel).includes(LEAF))
    ),
  },
  {
    id: 'charts-result',
    part: 13,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-result'),
    target: hook('charts-main'),
  },
];

const liveVehicle: TourStep[] = [
  {
    id: 'charts-to-map',
    part: 14,
    url: CHARTS,
    route: onPath(CHARTS),
    ...stepText('charts-to-map'),
    target: hook('view-switch-map'),
    advanceOn: pathIs('/'),
  },
  {
    id: 'home-to-table',
    part: 14,
    url: '/',
    ...stepText('home-to-table'),
    target: hook('view-switch-table'),
    advanceOn: pathIs(PICKER),
  },
  {
    id: 'picker-search-vehicle',
    part: 14,
    url: PICKER,
    ...stepText('picker-search-vehicle'),
    target: hook('picker-search'),
    advanceOn: advanceOnUrl((url) =>
      /vehicle\s+position/i.test(url.searchParams.get('q') ?? '')
    ),
  },
  {
    id: 'picker-pick-vehicle',
    part: 14,
    url: `${PICKER}?q=vehicle+position`,
    ...stepText('picker-pick-vehicle'),
    target: hook(
      'dataset-option-sta-public-transport.gtfs-rt-vehicle-positions-json'
    ),
    advanceOn: pathIs(VEHICLES),
  },
  {
    id: 'vehicles-list',
    part: 14,
    url: VEHICLES,
    ...stepText('vehicles-list'),
    target: hook('vehicles-view'),
    opener: hook('live-mode'),
    openerText: openerText('live-mode'),
  },
  {
    id: 'vehicle-open',
    part: 14,
    url: VEHICLES,
    ...stepText('vehicle-open'),
    // Vehicle ids come and go: the first row of the moment
    target: firstVehicle,
    advanceOn: advanceOnUrl(underPath(`${VEHICLES}/records`)),
    // An empty or unreachable feed has no row: the tour goes on to its end
    onMissing: 'skip',
  },
  {
    id: 'vehicle-detail',
    part: 14,
    url: () =>
      firstVehicle
        .map((selector) => document.querySelector(selector))
        .find((link) => link != null)
        ?.getAttribute('href') ?? VEHICLES,
    route: underPath(`${VEHICLES}/records`),
    skipIf: ({ url }) =>
      !underPath(`${VEHICLES}/records`)(url) &&
      !firstVehicle.some((selector) => inPage(selector)),
    ...stepText('vehicle-detail'),
    // A vehicle that left the feed shows no detail: the card says so
    ...altText('vehicle-detail'),
    target: hook('vehicle-detail'),
  },
  {
    id: 'end',
    part: 14,
    ...stepText('end'),
  },
];

export const whatsNew = defineTour({
  id: 'whats-new',
  parts: 14,
  steps: [
    ...gtfs,
    ...homeMap,
    ...nestedValues,
    ...stationToChart,
    ...charts,
    ...liveVehicle,
  ],
});
