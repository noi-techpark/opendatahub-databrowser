// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CatalogNature, CatalogStandard } from '../catalog/types';
import { contentViewer } from './content';
import { timeseriesSeriesViewer, timeseriesStationsViewer } from './timeseries';
import { Viewer, ViewerResolution } from './types';

export const viewers: readonly Viewer[] = [
  contentViewer,
  timeseriesStationsViewer,
  timeseriesSeriesViewer,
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

/**
 * Pick the viewer of a distribution by its standard and nature, the only
 * place that compares them. A standard with viewers but none for the nature
 * is a state of its own: the databrowser does not support it yet.
 */
export const resolveViewer = ({
  standard,
  nature,
}: {
  standard: Pick<CatalogStandard, 'name'>;
  nature: CatalogNature;
}): ViewerResolution => {
  const candidates = viewers.filter(
    ({ match }) => match.standard === standard.name
  );
  const viewer = candidates.find((candidate) => takesNature(candidate, nature));
  if (viewer != null) {
    return { kind: 'viewer', viewer };
  }
  return candidates.length > 0
    ? { kind: 'unsupported-nature', standard: standard.name, nature }
    : { kind: 'unsupported-standard', standard: standard.name };
};
