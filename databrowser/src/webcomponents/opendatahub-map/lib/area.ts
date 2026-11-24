// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export type Bbox = [number, number, number, number];

export interface ClusterGrid {
  radius: number;
  maxZoom: number;
}

// geo-api (ClusterOptions.cs) lays a grid over every tile: a whole number of cells per tile edge,
// round(512 / (1.7 * radius)), equal in Web Mercator, so that neighbouring tiles agree. Up to
// `maxZoom` the points of a cell form one cluster; above it only identical coordinates merge.
const tilePixels = 512;
const cellToRadius = 1.7;

// A cluster above the grid holds points on one coordinate; this is the extent given to it.
const pointExtent = 1e-5;

export function cellsPerTile(radius: number) {
  return Math.max(1, Math.round(tilePixels / (cellToRadius * radius)));
}

// MapLibre requests tiles at floor(zoom) for 512 px vector tiles, within the source's range.
export function tileZoomOf(mapZoom: number, minzoom: number, maxzoom: number) {
  return Math.min(Math.max(Math.floor(mapZoom), minzoom), maxzoom);
}

function mercatorLat(y: number, cells: number) {
  const n = Math.PI * (1 - (2 * y) / cells);
  return (Math.atan(Math.sinh(n)) * 180) / Math.PI;
}

const round = (value: number) => Number(value.toFixed(6));

// The grid cell that holds `center`, the mean position of the cluster's points, or the point's own
// extent above the grid. The cluster's members carry no coordinates, so this is all the area known.
export function clusterExtent(
  center: [number, number],
  mapZoom: number,
  range: { minzoom: number; maxzoom: number },
  grid: ClusterGrid
): Bbox {
  const [lng, lat] = center;
  const zoom = tileZoomOf(mapZoom, range.minzoom, range.maxzoom);
  if (zoom > grid.maxZoom)
    return [
      round(lng - pointExtent),
      round(lat - pointExtent),
      round(lng + pointExtent),
      round(lat + pointExtent),
    ];
  const cells = 2 ** zoom * cellsPerTile(grid.radius);
  const clamped = Math.max(Math.min(lat, 85.0511), -85.0511);
  const sin = Math.sin((clamped * Math.PI) / 180);
  const mercatorY = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  const x = Math.min(
    Math.max(Math.floor(((lng + 180) / 360) * cells), 0),
    cells - 1
  );
  const y = Math.min(Math.max(Math.floor(mercatorY * cells), 0), cells - 1);
  return [
    round((x / cells) * 360 - 180),
    round(mercatorLat(y + 1, cells)),
    round(((x + 1) / cells) * 360 - 180),
    round(mercatorLat(y, cells)),
  ];
}

export function bboxParameter(bbox: Bbox) {
  return bbox.join(',');
}
