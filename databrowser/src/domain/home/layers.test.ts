// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapLayerSpec } from 'opendatahub-vue-design/map';
import { expect, it } from 'vitest';
import type {
  CollectionSummary,
  CatalogDatasetSummary,
} from '../catalog/types';
import collections from './__fixtures__/collections.json';
import catalogDatasets from './__fixtures__/datasets.json';
import mapCollections from './__fixtures__/map-collections.json';
import mapCatalogDatasets from './__fixtures__/map-datasets.json';
import {
  catalogDatasetLayers,
  enabledLayers,
  filteredLayers,
  paintLayers,
  singleTileUrl,
} from './layers';

const colls = collections.items as CollectionSummary[];

const items = catalogDatasets.items as CatalogDatasetSummary[];

const mapDs = mapCollections.items as CollectionSummary[];

const mapItems = mapCatalogDatasets.items as CatalogDatasetSummary[];

const accommodations = items.find(
  (item) => item.id === 'accommodation.accommodations'
)!;

it('derives a single tile source per dataset of a preview', () => {
  const { layers } = catalogDatasetLayers(
    { collections: colls, catalogDatasets: items },
    'en'
  );
  const single = layers.find((layer) => layer.id === accommodations.id)!;
  expect(single.source).toMatchObject({
    type: 'tiles',
    minzoom: colls[0].preview!.minzoom,
    serverClustering: true,
  });
  if (single.source?.type === 'tiles') {
    expect(single.source.url).toContain(
      '/tiles/layer/accommodation.accommodations/{z}/{x}/{y}.pbf?'
    );
    expect(single.source.url).not.toContain('keys=');
  }
});

it('has no single tile URL for a key outside the preview', () => {
  expect(singleTileUrl(colls[0].preview!.tiles, 'unknown')).toBeUndefined();
});

it('groups the datasets of a preview under their collection', () => {
  const { collectionLayers } = catalogDatasetLayers(
    { collections: mapDs, catalogDatasets: mapItems },
    'en'
  );
  const merged = collectionLayers.find((c) => c.id === 'parking-stations')!;
  expect(merged.children?.map(({ id }) => id)).toHaveLength(2);
});

it('keeps the template braces and key commas of a merged preview plain', () => {
  const { collectionLayers } = catalogDatasetLayers(
    { collections: mapDs, catalogDatasets: mapItems },
    'en'
  );
  const merged = collectionLayers.find((c) => c.id === 'parking-stations')!;
  const ids = merged.children!.map(({ id }) => id).join(',');
  expect(merged.source).toMatchObject({ type: 'tiles' });
  if (merged.source?.type === 'tiles') {
    expect(merged.source.url).toContain('{z}/{x}/{y}');
    expect(merged.source.url).toContain(`keys=${ids}`);
  }
});

it('leaves a preview key without its dataset out of the collection', () => {
  const first = catalogDatasetLayers(
    { collections: mapDs, catalogDatasets: mapItems },
    'en'
  ).collectionLayers.find((c) => c.id === 'parking-stations')!.children![0].id;
  const partial = catalogDatasetLayers(
    {
      collections: mapDs,
      catalogDatasets: mapItems.filter((d) => d.id !== first),
    },
    'en'
  ).collectionLayers.find((c) => c.id === 'parking-stations')!;
  expect(partial.children).toHaveLength(1);
});

it('never tiles a realtime dataset', () => {
  expect(
    catalogDatasetLayers(
      {
        collections: colls,
        catalogDatasets: [{ ...accommodations, nature: 'realtime' }],
      },
      'en'
    ).layers
  ).toEqual([]);
});

it('offers a live layer and feed for a vehicle feed', () => {
  const { layers, live } = catalogDatasetLayers(
    { collections: mapDs, catalogDatasets: mapItems },
    'en'
  );
  expect(live).toContainEqual(
    expect.objectContaining({
      layerId: 'sta-public-transport.siri-vm',
      kind: 'siri-vm-xml',
    })
  );
  expect(
    layers.find((c) => c.id === 'sta-public-transport.siri-vm')?.source
  ).toEqual({ type: 'live', marker: 'callout', features: [] });
});

it('derives each layer once', () => {
  const { layers } = catalogDatasetLayers(
    { collections: mapDs, catalogDatasets: mapItems },
    'en'
  );
  expect(new Set(layers.map((d) => d.id)).size).toBe(layers.length);
});

it('colours the enabled layers in the order given, whatever their catalog position', () => {
  const { layers } = catalogDatasetLayers(
    { collections: mapDs, catalogDatasets: mapItems },
    'en'
  );
  const enabled = [layers[0], layers.at(-1)!];
  const painted = paintLayers(enabled);
  expect(painted.map(({ id }) => id)).toEqual(enabled.map(({ id }) => id));
  expect(painted.map(({ color }) => color)).toEqual([
    'map-kind-1',
    'map-kind-2',
  ]);
  expect(painted.map(({ initial }) => initial)).toEqual(
    enabled.map(({ title }) => title.charAt(0).toUpperCase())
  );
});

it('cycles the colours after eight layers', () => {
  const layers: MapLayerSpec[] = Array.from({ length: 17 }, (_, i) => ({
    id: `feed-${i}`,
    title: `feed ${i}`,
  }));
  expect(paintLayers(layers).map(({ color }) => color)).toEqual(
    Array.from({ length: 17 }, (_, i) => `map-kind-${(i % 8) + 1}`)
  );
});

it('letters a layer by the first letter or digit of its title', () => {
  expect(
    paintLayers([
      { id: 'a', title: '(bus) stops' },
      { id: 'b', title: '3 lines' },
      { id: 'c', title: '' },
    ]).map(({ initial }) => initial)
  ).toEqual(['B', '3', undefined]);
});

it('gives a collection layer the colour of its first child', () => {
  const [collection] = paintLayers([
    {
      id: 'parking',
      title: 'Parking',
      children: [
        { id: 'one', title: 'One' },
        { id: 'two', title: 'Two' },
      ],
    },
  ]);
  expect(collection.color).toBe('map-kind-1');
  expect(collection.children?.map(({ color }) => color)).toEqual([
    'map-kind-1',
    'map-kind-2',
  ]);
});

const mapAll = catalogDatasetLayers(
  { collections: mapDs, catalogDatasets: mapItems },
  'en'
);

it('draws a whole collection as its merged layer', () => {
  const { layers } = enabledLayers(
    mapAll,
    new Set([
      'parking-stations.inventory',
      'parking-stations.facilities-inventory',
    ])
  );
  expect(layers.map(({ id }) => id)).toEqual(['parking-stations']);
});

it('draws a partly enabled collection as single layers', () => {
  const { layers } = enabledLayers(
    mapAll,
    new Set(['parking-stations.inventory', 'sta-public-transport.netex'])
  );
  expect(layers.map(({ id }) => id)).toEqual([
    'parking-stations.inventory',
    'sta-public-transport.netex',
  ]);
  expect(layers.map(({ color }) => color)).toEqual([
    'map-kind-1',
    'map-kind-2',
  ]);
});

it('draws only the first enabled live feed', () => {
  const { layers, live } = enabledLayers(
    mapAll,
    new Set([
      'sta-public-transport.siri-vm',
      'sta-public-transport.gtfs-rt-vehicle-positions-json',
    ])
  );
  expect(layers).toHaveLength(1);
  expect(live?.layerId).toBe(layers[0].id);
});

it('draws nothing when nothing is enabled', () => {
  expect(enabledLayers(mapAll, new Set())).toEqual({
    layers: [],
    live: undefined,
  });
});

it('filters each tiles layer by its own filter', () => {
  const { layers } = enabledLayers(
    mapAll,
    new Set(['parking-stations.inventory', 'sta-public-transport.netex'])
  );
  const filtered = filteredLayers(
    layers,
    { active: ['true'] },
    {
      'parking-stations.inventory': { active: ['true'] },
      'sta-public-transport.netex': {},
    },
    []
  );
  expect(filtered.map((layer) => layer.source)).toEqual([
    expect.objectContaining({ filter: { active: ['true'] } }),
    expect.objectContaining({ filter: {} }),
  ]);
});

it('holds back a layer whose filters are pending', () => {
  const { layers } = enabledLayers(
    mapAll,
    new Set(['parking-stations.inventory', 'sta-public-transport.netex'])
  );
  expect(
    filteredLayers(
      layers,
      { active: ['true'] },
      { 'sta-public-transport.netex': {} },
      ['parking-stations.inventory']
    ).map(({ id }) => id)
  ).toEqual(['sta-public-transport.netex']);
});

it('holds back a tiles layer the filters have not reached while one is set', () => {
  const { layers } = enabledLayers(
    mapAll,
    new Set(['parking-stations.inventory', 'sta-public-transport.siri-vm'])
  );
  expect(
    filteredLayers(layers, { active: ['true'] }, {}, []).map(({ id }) => id)
  ).toEqual(['sta-public-transport.siri-vm']);
});

it('draws every layer unfiltered while nothing is chosen', () => {
  const { layers } = enabledLayers(
    mapAll,
    new Set(['parking-stations.inventory'])
  );
  expect(filteredLayers(layers, {}, {}, [])).toEqual(layers);
});
