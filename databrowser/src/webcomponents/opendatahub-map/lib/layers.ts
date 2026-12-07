// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { FilterSpecification, LayerSpecification } from 'maplibre-gl';
import { countOffset, pinImageId, pinOffset, type PinSpec } from './pins';

const polygonTypes = ['Polygon', 'MultiPolygon'];
const lineTypes = ['LineString', 'MultiLineString'];
const pointTypes = ['Point', 'MultiPoint'];

const isSelected = ['boolean', ['feature-state', 'selected'], false];

function geometryIs(types: string[]) {
  return ['in', ['geometry-type'], ['literal', types]];
}

export type LayerKind = 'polygon' | 'line' | 'point' | 'active';

export interface SourceLayerIds {
  points: string[];
  actives: string[];
  shapes: string[];
}

// The fonts of the basemap's glyph server that the count uses.
const glyphFont = ['Noto Sans Regular'];

const countText = ['to-string', ['coalesce', ['get', 'count'], 1]];

export const nothingActive = '\u0000';

export function activeFilter(id: string) {
  return [
    'all',
    geometryIs(pointTypes),
    ['==', ['to-string', ['get', 'id']], id],
  ] as unknown as FilterSpecification;
}

export function layerId(sourceId: string, sourceLayer: string, part: string) {
  return `${sourceId}|${sourceLayer}|${part}`;
}

function pinLayer(
  id: string,
  base: object,
  kind: LayerKind,
  filter: unknown,
  pin: PinSpec
) {
  return {
    id,
    type: 'symbol',
    ...base,
    filter,
    layout: {
      'icon-image': pinImageId(pin),
      'icon-anchor': 'center',
      'icon-offset': pinOffset,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'text-field': countText,
      'text-font': glyphFont,
      'text-size': 10,
      'text-offset': countOffset,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
      'text-optional': true,
    },
    paint: { 'text-color': '#1C1B1F' },
    metadata: { kind },
  };
}

// Paint follows the databrowser: lines in the collection colour with round caps, growing from zoom
// 10 to 16; polygons nearly transparent; the selected shape thicker. Points, single or clustered,
// are pins in symbol layers; a second layer redraws the selected pin on top.
export function geometryLayers(
  sourceId: string,
  sourceLayer: string,
  color: string,
  letter: string
): LayerSpecification[] {
  const base = { source: sourceId, 'source-layer': sourceLayer };
  return [
    {
      id: layerId(sourceId, sourceLayer, 'polygon-fill'),
      type: 'fill',
      ...base,
      filter: geometryIs(polygonTypes),
      paint: {
        'fill-color': color,
        'fill-opacity': ['case', isSelected, 0.6, 0.02],
      },
      metadata: { kind: 'polygon' },
    },
    {
      id: layerId(sourceId, sourceLayer, 'polygon-line'),
      type: 'line',
      ...base,
      filter: geometryIs(polygonTypes),
      paint: {
        'line-color': color,
        'line-width': ['case', isSelected, 5, 2],
      },
      metadata: { kind: 'polygon' },
    },
    {
      id: layerId(sourceId, sourceLayer, 'line'),
      type: 'line',
      ...base,
      filter: geometryIs(lineTypes),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': color,
        'line-width': [
          'interpolate',
          ['linear'],
          ['zoom'],
          10,
          ['case', isSelected, 5, 2],
          16,
          ['case', isSelected, 8, 4],
        ],
        'line-opacity': ['case', isSelected, 1, 0.8],
      },
      metadata: { kind: 'line' },
    },
    pinLayer(
      layerId(sourceId, sourceLayer, 'pins'),
      base,
      'point',
      geometryIs(pointTypes),
      { color, letter, state: 'normal' }
    ),
    pinLayer(
      layerId(sourceId, sourceLayer, 'pins-active'),
      base,
      'active',
      activeFilter(nothingActive),
      { color, letter, state: 'active' }
    ),
  ] as LayerSpecification[];
}

export function layerIdsOf(layers: LayerSpecification[], into: SourceLayerIds) {
  for (const layer of layers) {
    const kind = (layer.metadata as { kind: LayerKind }).kind;
    if (kind === 'point') into.points.push(layer.id);
    else if (kind === 'active') into.actives.push(layer.id);
    else into.shapes.push(layer.id);
  }
}
