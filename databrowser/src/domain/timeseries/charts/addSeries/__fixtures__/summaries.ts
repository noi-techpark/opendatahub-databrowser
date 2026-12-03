// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  CatalogLifecycle,
  DistributionSummary,
} from '../../../../catalog/types';

const FLAT = 'https://mobility.api.opendatahub.com/v2/flat';

// A timeseries distribution summary as the catalog lists it, for tests
export const summary = (
  id: string,
  stype: string,
  where: string | undefined,
  options: {
    providers?: string[];
    lifecycle?: CatalogLifecycle;
    nature?: 'static' | 'realtime';
  } = {}
): DistributionSummary => {
  const nature = options.nature ?? 'realtime';
  const path =
    nature === 'realtime' ? `${FLAT}/${stype}/*/latest` : `${FLAT}/${stype}`;
  return {
    id,
    datasetId: id.split('.')[0],
    title: { en: `${id} title` },
    standard: { name: 'opendatahub-timeseries', version: 'v2', entity: stype },
    mediaType: 'application/json',
    nature,
    lifecycle: options.lifecycle ?? 'supported',
    providers: (options.providers ?? []).map((name) => ({
      provider: { name },
      closed: false,
    })),
    closed: false,
    accessURL:
      where == null ? path : `${path}?where=${encodeURIComponent(where)}`,
    health: 'reachable',
  };
};
