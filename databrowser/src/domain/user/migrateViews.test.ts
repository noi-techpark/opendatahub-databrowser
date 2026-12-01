// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { DistributionSummary } from '../catalog/types';
import { migrateViews } from './migrateViews';
import { UserSettingTableViewConfig } from './types';

const distribution = (
  id: string,
  datasetId: string,
  accessURL: string
): DistributionSummary => ({
  id,
  datasetId,
  title: { en: id },
  standard: { name: 'opendatahub-content', version: 'v1', entity: 'X' },
  mediaType: 'application/json',
  nature: 'static',
  lifecycle: 'supported',
  providers: [],
  closed: false,
  accessURL,
  health: 'reachable',
});

const base = 'https://tourism.api.opendatahub.com';
const distributions = [
  distribution(
    'accommodation.accommodations',
    'accommodation',
    `${base}/v1/Accommodation`
  ),
  distribution(
    'activities-and-pois.pois',
    'activities-and-pois',
    `${base}/v1/ODHActivityPoi`
  ),
  distribution(
    'museums.pois',
    'museums',
    `${base}/v1/ODHActivityPoi?tagfilter=museums`
  ),
  distribution('twin.one', 'twin', `${base}/v1/Twin`),
  distribution('twin.two', 'twin', `${base}/v1/Twin`),
];

const columns = (id: string): UserSettingTableViewConfig => ({
  activeConfigId: id,
  configs: [{ id, name: id, elements: [] }],
});

const lts = '11111111-1111-4111-8111-111111111111';
const museumsId = '22222222-2222-4222-8222-222222222222';
const orphan = '33333333-3333-4333-8333-333333333333';

const migrate = (
  tableView: Record<string, UserSettingTableViewConfig>,
  preferredDatasetSource = 'embedded'
) =>
  migrateViews({
    views: { tableView, active: {}, unassigned: {} },
    preferredDatasetSource,
    distributions,
    metaData: {
      [lts]: {
        pathSegments: ['v1', 'Accommodation'],
        apiFilter: { source: 'lts' },
      },
      [museumsId]: {
        pathSegments: ['v1', 'ODHActivityPoi'],
        apiFilter: { tagfilter: 'museums' },
      },
    },
    datasetOfAlias: {
      [lts]: 'accommodation',
      [museumsId]: 'museums',
      [orphan]: undefined,
    },
  }).views;

describe('migrateViews', () => {
  it('moves a MetaData id to the distribution of its dataset and path', () => {
    const views = migrate({ [lts]: columns('a') });
    expect(Object.keys(views.tableView)).toEqual([
      'accommodation.accommodations',
    ]);
  });

  it('requires the fixed query of the distribution in the MetaData filter', () => {
    const views = migrate({ [museumsId]: columns('m') });
    expect(Object.keys(views.tableView)).toEqual(['museums.pois']);
  });

  it('moves a path key to the distribution without a fixed query', () => {
    const views = migrate({ 'v1/ODHActivityPoi': columns('p') });
    expect(Object.keys(views.tableView)).toEqual(['activities-and-pois.pois']);
  });

  it('keeps a path key that no distribution has', () => {
    const views = migrate({ 'v1/Article': columns('x') });
    expect(Object.keys(views.tableView)).toEqual(['v1/Article']);
  });

  it('leaves ambiguous keys and unresolvable ids unassigned', () => {
    const views = migrate({ 'v1/Twin': columns('t'), [orphan]: columns('o') });
    expect(views.tableView).toEqual({});
    expect(Object.keys(views.unassigned).sort()).toEqual(
      ['v1/Twin', orphan].sort()
    );
  });

  it('concatenates several old keys of one distribution, the first stays active', () => {
    const views = migrate({
      'v1/Accommodation': columns('first'),
      [lts]: columns('second'),
    });
    const merged = views.tableView['accommodation.accommodations'];
    expect(merged.configs.map(({ id }) => id)).toEqual(['first', 'second']);
    expect(merged.activeConfigId).toBe('first');
  });

  it('turns the global user preference into a choice per migrated distribution', () => {
    const views = migrate({ [lts]: columns('a') }, 'user');
    expect(views.active).toEqual({
      'accommodation.accommodations': 'custom:a',
    });
  });

  it('drops any other global preference', () => {
    const views = migrate({ [lts]: columns('a') }, 'generated');
    expect(views.active).toEqual({});
  });

  it('keeps a copy of the old column sets for rollback', () => {
    const old = { [lts]: columns('a') };
    expect(migrate(old).tableViewLegacy).toEqual(old);
  });
});
