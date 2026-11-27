// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CatalogNature } from '../catalog/types';
import { contentViewer } from './content';
import { realtimeEntity, viewerMediaType } from './distributionKind';
import { gbfsViewer } from './gbfs';
import { gtfsRtViewer, siriViewer } from './realtime';
import { timeseriesSeriesViewer, timeseriesStationsViewer } from './timeseries';
import { transitViewers } from './transit';
import type { Viewer, ViewerDistribution, ViewerResolution } from './types';

export const viewers: readonly Viewer[] = [
  contentViewer,
  timeseriesStationsViewer,
  timeseriesSeriesViewer,
  gtfsRtViewer,
  siriViewer,
  gbfsViewer,
  ...transitViewers,
];

const unique = (values: string[]) => [...new Set(values)];

// Standards whose distributions the databrowser lists
export const viewerStandards = unique(
  viewers.map(({ match }) => match.standard)
);

// Standards of the configured bodies, the ones the view registry covers
export const configuredStandards = unique(
  viewers
    .filter(({ family }) => family != null)
    .map(({ match }) => match.standard)
);

export const viewerOfFamily = (family: NonNullable<Viewer['family']>) =>
  viewers.find((viewer) => viewer.family === family);

export const takesNature = (viewer: Viewer, nature: CatalogNature) =>
  viewer.match.natures == null || viewer.match.natures.includes(nature);

const takes = (viewer: Viewer, distribution: ViewerDistribution) => {
  const { mediaTypes, entities } = viewer.match;
  const media = viewerMediaType(distribution);
  const entity = realtimeEntity(distribution);
  return (
    takesNature(viewer, distribution.nature) &&
    (mediaTypes == null || (media != null && mediaTypes.includes(media))) &&
    (entities == null || (entity != null && entities.includes(entity)))
  );
};

/**
 * Pick the viewer of a distribution by its standard, nature, media type and
 * entity, the only place that compares them. A standard with viewers but
 * none that takes the distribution is a state of its own: the databrowser
 * does not support its nature, or this kind of feed, yet.
 */
export const resolveViewer = (
  distribution: ViewerDistribution
): ViewerResolution => {
  const { standard, nature } = distribution;
  const candidates = viewers.filter(
    ({ match }) => match.standard === standard.name
  );
  const viewer = candidates.find((candidate) => takes(candidate, distribution));
  if (viewer != null) {
    return { kind: 'viewer', viewer };
  }
  if (candidates.some((candidate) => takesNature(candidate, nature)))
    return { kind: 'unsupported-format', standard: standard.name };
  return candidates.length > 0
    ? { kind: 'unsupported-nature', standard: standard.name, nature }
    : { kind: 'unsupported-standard', standard: standard.name };
};
