// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CatalogDatasetAdapter } from '../catalog/adapters';
import type { ViewerLookup } from '../catalog/viewerLookup';
import type { CatalogNature } from '../catalog/types';
import { pageCapabilities } from '../catalog/pageKind';
import type { LiveKind } from '../live/liveFeed';
import { contentViewer } from './content';
import { gbfsViewer } from './gbfs';
import { realtimeAlerts, realtimeTrips, realtimeVehicles } from './realtime';
import { timeseriesSeriesViewer, timeseriesStationsViewer } from './timeseries';
import { transitViewer } from './transit';
import type {
  Viewer,
  ViewerCatalogDataset,
  ViewerResolution,
} from '../catalog/viewerContract';

export const anyValue = '*';

/**
 * One row per kind of dataset the databrowser opens, keyed by the
 * catalog's facts: `standard.name`, `nature`, `standard.entity` and
 * `mediaType`, each exact or `*` for any value. No two rows overlap, so a
 * dataset matches at most one row (registry.test.ts).
 */
export interface ViewerRow {
  standard: string;
  nature: CatalogNature | typeof anyValue;
  entity: string;
  mediaType: string;
  viewer: Viewer;
  // The home map draws the vehicles of the feed with this live layer
  live?: LiveKind;
}

// prettier-ignore
export const viewerTable: readonly ViewerRow[] = [
  { standard: 'opendatahub-content',    nature: 'static',   entity: '*',               mediaType: '*',                      viewer: contentViewer },
  { standard: 'opendatahub-timeseries', nature: 'static',   entity: '*',               mediaType: '*',                      viewer: timeseriesStationsViewer },
  { standard: 'opendatahub-timeseries', nature: 'realtime', entity: '*',               mediaType: '*',                      viewer: timeseriesSeriesViewer },
  { standard: 'gtfs',                   nature: 'static',   entity: '*',               mediaType: '*',                      viewer: transitViewer },
  { standard: 'netex',                  nature: 'static',   entity: '*',               mediaType: '*',                      viewer: transitViewer },
  // Any nature, as the catalog registers GBFS static though its status feeds
  // change by the minute; once it registers GBFS realtime, this row names it
  { standard: 'gbfs',                   nature: '*',        entity: '*',               mediaType: 'application/json',       viewer: gbfsViewer },
  { standard: 'gtfs-rt',                nature: 'realtime', entity: 'VehiclePosition', mediaType: 'application/json',       viewer: realtimeVehicles('gtfsRtJson'),    live: 'gtfs-rt-json' },
  { standard: 'gtfs-rt',                nature: 'realtime', entity: 'VehiclePosition', mediaType: 'application/x-protobuf', viewer: realtimeVehicles('gtfsRtProtobuf') },
  { standard: 'gtfs-rt',                nature: 'realtime', entity: 'TripUpdate',      mediaType: 'application/json',       viewer: realtimeTrips('gtfsRtJson') },
  { standard: 'gtfs-rt',                nature: 'realtime', entity: 'TripUpdate',      mediaType: 'application/x-protobuf', viewer: realtimeTrips('gtfsRtProtobuf') },
  { standard: 'gtfs-rt',                nature: 'realtime', entity: 'Alert',           mediaType: 'application/json',       viewer: realtimeAlerts('gtfsRtJson') },
  { standard: 'gtfs-rt',                nature: 'realtime', entity: 'Alert',           mediaType: 'application/x-protobuf', viewer: realtimeAlerts('gtfsRtProtobuf') },
  { standard: 'siri',                   nature: 'realtime', entity: 'VM',              mediaType: 'application/xml',        viewer: realtimeVehicles('siriXml'),       live: 'siri-vm-xml' },
  { standard: 'siri',                   nature: 'realtime', entity: 'VM',              mediaType: 'application/json',       viewer: realtimeVehicles('siriJson') },
  { standard: 'siri',                   nature: 'realtime', entity: 'ET',              mediaType: 'application/xml',        viewer: realtimeTrips('siriXml') },
  { standard: 'siri',                   nature: 'realtime', entity: 'ET',              mediaType: 'application/json',       viewer: realtimeTrips('siriJson') },
  { standard: 'siri',                   nature: 'realtime', entity: 'SX',              mediaType: 'application/xml',        viewer: realtimeAlerts('siriXml') },
  { standard: 'siri',                   nature: 'realtime', entity: 'SX',              mediaType: 'application/json',       viewer: realtimeAlerts('siriJson') },
];

/**
 * The viewer whose capabilities a legacy path route shows when no
 * dataset matched it: the configured list body of its API family.
 */
export const familyViewers: Readonly<
  Record<CatalogDatasetAdapter['id'], Viewer>
> = {
  content: contentViewer,
  timeseries: timeseriesStationsViewer,
};

const unique = (values: string[]) => [...new Set(values)];

// Standards whose datasets the databrowser lists
export const viewerStandards = unique(viewerTable.map((row) => row.standard));

// Standards of the configured bodies: every dataset of them needs a
// view of the view registry (viewRegistry.coverage.test.ts)
export const configuredStandards = unique(
  viewerTable
    .filter(({ viewer }) => viewer.family != null)
    .map((row) => row.standard)
);

const keyOf = (
  standard: string,
  nature: string,
  entity: string,
  mediaType: string
) => [standard, nature, entity, mediaType].join(' ');

const rowsByKey = new Map(
  viewerTable.map((row) => [
    keyOf(row.standard, row.nature, row.entity, row.mediaType),
    row,
  ])
);

const exactThenAny = (value: string | undefined) =>
  value == null ? [anyValue] : [value, anyValue];

/**
 * The row of a dataset: its exact key first, then the keys with `*` in
 * place of its nature, entity or media type. Rows do not overlap, so at most
 * one of these keys is in the table.
 */
export const findViewerRow = ({
  standard,
  nature,
  mediaType,
}: ViewerCatalogDataset): ViewerRow | undefined => {
  for (const n of exactThenAny(nature))
    for (const e of exactThenAny(standard.entity))
      for (const m of exactThenAny(mediaType)) {
        const row = rowsByKey.get(keyOf(standard.name, n, e, m));
        if (row != null) return row;
      }
  return undefined;
};

const takesNature = (row: ViewerRow, nature: CatalogNature) =>
  row.nature === anyValue || row.nature === nature;

/**
 * The viewer of a dataset. A standard with rows but none for the
 * dataset is a state of its own: the databrowser does not open its
 * nature, or this entity or media type, yet.
 */
export const resolveViewer = (
  catalogDataset: ViewerCatalogDataset
): ViewerResolution => {
  const { standard, nature } = catalogDataset;
  const row = findViewerRow(catalogDataset);
  if (row != null) return { kind: 'viewer', viewer: row.viewer };
  const rows = viewerTable.filter((r) => r.standard === standard.name);
  if (rows.length === 0)
    return { kind: 'unsupported-standard', standard: standard.name };
  return rows.some((r) => takesNature(r, nature))
    ? { kind: 'unsupported-format', standard: standard.name }
    : { kind: 'unsupported-nature', standard: standard.name, nature };
};

/** What the catalog reads of this registry; handed over at wiring time. */
export const viewerLookup: ViewerLookup = {
  resolve: resolveViewer,
  familyCapabilities: (family, page) =>
    pageCapabilities(familyViewers[family], page),
  standards: viewerStandards,
};
