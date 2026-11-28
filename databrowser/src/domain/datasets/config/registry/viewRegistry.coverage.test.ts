// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DatasetConfig } from '../types';
import { ViewRegistry } from './types';
import {
  CoverageDistribution,
  checkRegistryCoverage,
} from './viewRegistryCoverage';
import { acknowledgedGaps, viewRegistry } from './viewRegistry';
import { configuredStandards } from '../../../viewers/registry';

// PR builds read the committed snapshot of the catalog. The scheduled check
// and the release job point CATALOG_SNAPSHOT at a fresh copy of the live
// catalog (npm run catalog:check)
const snapshotPath =
  process.env.CATALOG_SNAPSHOT ??
  resolve(__dirname, '__fixtures__/catalog-distributions.json');

const catalog = (
  JSON.parse(readFileSync(snapshotPath, 'utf8')) as {
    items: CoverageDistribution[];
  }
).items;

describe('view registry against the catalog', () => {
  // The configured viewers claim the standards these views present
  const problems = checkRegistryCoverage(
    viewRegistry,
    configuredStandards,
    acknowledgedGaps,
    catalog
  );

  it('reads a catalog snapshot with distributions of the claimed standards', () => {
    const claimed = catalog.filter(({ standard }) =>
      configuredStandards.includes(standard.name)
    );
    expect(claimed.length).toBeGreaterThan(0);
  });

  it('has a view for every distribution, or an acknowledged gap', () => {
    expect(problems.uncovered).toEqual([]);
  });

  it('lists only acknowledged gaps that still are gaps', () => {
    expect(problems.staleGaps).toEqual([]);
  });

  it('overrides only distributions that exist in the catalog', () => {
    expect(problems.deadOverrides).toEqual([]);
  });

  it('keeps the registry shape', () => {
    expect(problems.invariants).toEqual([]);
  });

  it('keys each content view by the path its own config serves', () => {
    const prefix = 'opendatahub-content/v1/';
    const mismatches = Object.entries(viewRegistry.keys)
      .filter(([key]) => key.startsWith(prefix))
      .filter(
        ([key, config]) =>
          key.slice(prefix.length) !==
          config.route.pathSegments.slice(1).join('/')
      )
      .map(([key]) => key);
    expect(mismatches).toEqual([]);
  });

  it('reports entries that match no catalog distribution', () => {
    if (problems.deadKeys.length > 0) {
      console.warn(
        `${problems.deadKeys.length} registry entries match no catalog distribution (still served by legacy path routes):\n${problems.deadKeys.join('\n')}`
      );
    }
    expect(Array.isArray(problems.deadKeys)).toBe(true);
  });
});

describe('checkRegistryCoverage', () => {
  const config = {} as DatasetConfig;
  const claimed = ['opendatahub-content'];
  const registry: ViewRegistry = {
    distributions: {},
    keys: { 'opendatahub-content/v1/Known': config },
    wildcards: {},
  };

  const distribution = (
    id: string,
    entity: string,
    lifecycle = 'supported'
  ): CoverageDistribution => ({
    id,
    lifecycle,
    nature: 'static',
    standard: { name: 'opendatahub-content', version: 'v1', entity },
  });

  it('fails for a distribution without a view', () => {
    const problems = checkRegistryCoverage(registry, claimed, {}, [
      distribution('a.known', 'Known'),
      distribution('a.missing', 'Missing'),
    ]);
    expect(problems.uncovered).toEqual([
      'a.missing: opendatahub-content/v1/Missing/static',
    ]);
  });

  it('accepts a distribution listed as an acknowledged gap', () => {
    const problems = checkRegistryCoverage(
      registry,
      claimed,
      { 'opendatahub-content/v1/Missing/static': 'no view yet' },
      [distribution('a.missing', 'Missing')]
    );
    expect(problems.uncovered).toEqual([]);
    expect(problems.staleGaps).toEqual([]);
  });

  it('fails for an acknowledged gap that is covered or unknown', () => {
    const problems = checkRegistryCoverage(
      registry,
      claimed,
      { 'opendatahub-content/v1/Known/static': 'covered meanwhile' },
      [distribution('a.known', 'Known')]
    );
    expect(problems.staleGaps).toEqual(['opendatahub-content/v1/Known/static']);
  });

  it('ignores retired distributions and other standards', () => {
    const problems = checkRegistryCoverage(registry, claimed, {}, [
      distribution('a.old', 'Missing', 'retired'),
      {
        id: 'b.gtfs',
        lifecycle: 'supported',
        nature: 'static',
        standard: { name: 'gtfs' },
      },
    ]);
    expect(problems.uncovered).toEqual([]);
  });

  it('fails for an override that names an unknown distribution', () => {
    const problems = checkRegistryCoverage(
      { ...registry, distributions: { 'gone.pois': config } },
      claimed,
      {},
      [distribution('a.known', 'Known')]
    );
    expect(problems.deadOverrides).toEqual(['gone.pois']);
  });

  it('flags a key that exists with and without nature', () => {
    const problems = checkRegistryCoverage(
      {
        ...registry,
        keys: {
          'opendatahub-content/v1/Known': config,
          'opendatahub-content/v1/Known/static': config,
        },
      },
      claimed,
      {},
      []
    );
    expect(problems.invariants).toEqual([
      'opendatahub-content/v1/Known/static: also exists without nature as opendatahub-content/v1/Known',
    ]);
  });

  it('flags a wildcard outside the entity position and an unclaimed standard', () => {
    const problems = checkRegistryCoverage(
      {
        ...registry,
        keys: { 'opendatahub-content/v1/*': config },
        wildcards: {
          'opendatahub-content/*/Known': config,
          'gtfs/v1/*': config,
        },
      },
      claimed,
      {},
      []
    );
    expect(problems.invariants).toEqual([
      'gtfs/v1/*: names a standard that is not claimed',
      'opendatahub-content/v1/*: wildcard in an exact key, use wildcards',
      'opendatahub-content/*/Known: a wildcard replaces the entity and nothing else',
    ]);
  });

  it('reports entries no distribution uses as dead keys', () => {
    const problems = checkRegistryCoverage(registry, claimed, {}, [
      distribution('a.other', 'Other'),
    ]);
    expect(problems.deadKeys).toEqual(['opendatahub-content/v1/Known']);
  });
});
