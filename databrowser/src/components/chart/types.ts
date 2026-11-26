// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { NumberPoint } from '@/domain/timeseries/decimate';

export type { NumberPoint };

export interface StringPoint {
  t: number;
  value: string;
}

interface SeriesBase {
  key: string;
  // Short label of the legend, e.g. the data type
  label: string;
  // Second part of the legend, e.g. the station name
  detail?: string;
  forecast?: boolean;
  // Seconds between two values, the mperiod of the series
  period: number;
  // Position in the whole page, so a series keeps its colour across charts;
  // its position in this chart otherwise
  styleIndex?: number;
}

// Points in time order. Replace the array to change them: the chart caches
// its work per array and its length, so an edit inside it goes unseen
export interface NumberSeries extends SeriesBase {
  kind: 'number';
  // An empty unit is a valid unit of its own, as for a leaf of a JSON series
  unit: string;
  points: readonly NumberPoint[];
}

export interface StringSeries extends SeriesBase {
  kind: 'string';
  points: readonly StringPoint[];
}

export type ChartSeries = NumberSeries | StringSeries;
