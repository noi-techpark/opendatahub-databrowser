// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  NumberPoint,
  NumberSeries,
  StringSeries,
} from '@/components/chart/types';

// A fixed clock, so screenshots of the preview compare
export const NOW = Date.UTC(2026, 10, 25, 12, 0);

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// Deterministic noise (mulberry32)
const noise = (seed: number) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5;
  };
};

const sample = (
  from: number,
  to: number,
  stepMs: number,
  value: (t: number) => number
): NumberPoint[] => {
  const points: NumberPoint[] = [];
  for (let t = from; t <= to; t += stepMs) points.push({ t, value: value(t) });
  return points;
};

// Full at noon, quiet at night
const dailyOccupancy = (t: number) =>
  62 + 33 * Math.cos(((t - NOW) / DAY) * 2 * Math.PI);

const occupancy = (seed: number, shift: number) => {
  const rnd = noise(seed);
  return (t: number) =>
    Math.round(
      Math.min(100, Math.max(0, dailyOccupancy(t) - shift + rnd() * 6))
    );
};

export const last24h = { from: NOW - DAY, to: NOW };
export const around24h = { from: NOW - DAY, to: NOW + DAY };
export const last5d = { from: NOW - 5 * DAY, to: NOW };

export const occupancyIndustriale: NumberSeries = {
  key: 'ParkingStation~103~occupied~300',
  kind: 'number',
  label: 'Occupancy',
  detail: 'Parking Via Industriale',
  unit: '%',
  period: 300,
  points: sample(last24h.from, NOW, 5 * MIN, occupancy(1, 0)),
};

// A sensor outage in the night leaves a gap
export const occupancyCassa: NumberSeries = {
  key: 'ParkingStation~104~occupied~300',
  kind: 'number',
  label: 'Occupancy',
  detail: 'Parking Via Cassa di Risparmio',
  unit: '%',
  period: 300,
  points: sample(last24h.from, NOW, 5 * MIN, occupancy(2, 5)).filter(
    (p) => p.t < NOW - 15 * HOUR || p.t > NOW - 13 * HOUR
  ),
};

const level = (value: number) =>
  value < 45 ? 'LOW' : value < 80 ? 'MEDIUM' : 'HIGH';

export const occupancyLevel: StringSeries = {
  key: 'ParkingStation~103~occupancy-level~1800',
  kind: 'string',
  label: 'Estimated occupancy level',
  detail: 'Parking Via Industriale',
  period: 1800,
  points: sample(last24h.from, NOW, 30 * MIN, dailyOccupancy).map((p) => ({
    t: p.t,
    value: level(p.value),
  })),
};

export const forecastOccupancy: NumberSeries = {
  key: 'ParkingStation~105~predictedForecastedOccupancy~3600',
  kind: 'number',
  label: 'Forecasted occupancy',
  detail: 'Parking Piazza Walther',
  forecast: true,
  unit: '%',
  period: 3600,
  points: sample(around24h.from, around24h.to, HOUR, occupancy(3, 4)),
};

// A leaf of a JSON series has no unit of its own
export const forecastLeaf: NumberSeries = {
  key: 'ParkingStation~105~forecast~3600~hourly.2.value',
  kind: 'number',
  label: 'Forecast › hourly.2.value',
  detail: 'Parking Piazza Walther',
  forecast: true,
  unit: '',
  period: 3600,
  points: sample(around24h.from, around24h.to, HOUR, (t) =>
    Math.round(dailyOccupancy(t - 2 * HOUR) * 3.1)
  ),
};

const pollutants = ['NO2', 'O3', 'PM10', 'PM2.5', 'CO', 'SO2', 'NO', 'NOx'];
const stations = ['Bolzano BZ4', 'Merano ME1'];

// 16 series of 5 days at 5 minutes, 1441 values each, in two units
export const airQuality: NumberSeries[] = stations.flatMap((station, s) =>
  pollutants.map((pollutant, p) => {
    const rnd = noise(100 + s * 10 + p);
    const base = 12 + p * 7;
    return {
      key: `EnvironmentStation~${station}~${pollutant}~300`,
      kind: 'number' as const,
      label: pollutant,
      detail: station,
      unit: p === 4 ? 'mg/m³' : 'µg/m³',
      period: 300,
      points: sample(last5d.from, NOW, 5 * MIN, (t) =>
        Math.max(
          0,
          base +
            base * 0.4 * Math.sin(((t - NOW) / DAY) * 2 * Math.PI + p) +
            rnd() * base * 0.3
        )
      ),
    };
  })
);

// A cell whose request never answers stays pending
export const sparklineRows: {
  code: string;
  name: string;
  points?: readonly NumberPoint[];
  failed?: boolean;
}[] = [
  {
    code: '103',
    name: 'Parking Via Industriale',
    points: occupancyIndustriale.points,
  },
  {
    code: '104',
    name: 'Parking Via Cassa di Risparmio',
    points: occupancyCassa.points,
  },
  { code: '105', name: 'Parking Bolzano Sud', points: [] },
  { code: '106', name: 'Parking Ospedale' },
  { code: '107', name: 'Parking Fiera', failed: true },
];
