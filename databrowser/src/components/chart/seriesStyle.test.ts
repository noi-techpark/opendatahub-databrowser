// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { chartTokenOrder, seriesStyle, STYLE_COUNT } from './seriesStyle';

type Rgb = [number, number, number];

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

// --color-chart-N: r g b; in the design system's tokens
const chartColours = (): Record<number, Rgb> => {
  const css = read('../../../node_modules/opendatahub-vue-design/dist/tokens.css');
  const colours: Record<number, Rgb> = {};
  for (const m of css.matchAll(/--color-chart-(\d): (\d+) (\d+) (\d+);/g)) {
    colours[Number(m[1])] = [Number(m[2]), Number(m[3]), Number(m[4])];
  }
  return colours;
};

const bandColours = (): Rgb[] =>
  [...read('../../index.css').matchAll(/--color-band-\d: #(\w{6});/g)].map(
    (m) => [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) as Rgb
  );

// Machado, Oliveira and Fernandes (2009), full severity, on linear RGB
const deficiencies: Record<string, number[][] | undefined> = {
  normal: undefined,
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

const toLab = ([r, g, b]: number[]) => {
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
};

const seen = (rgb: Rgb, matrix?: number[][]) => {
  const linear = rgb.map(toLinear);
  const simulated = matrix
    ? matrix.map((row) =>
        Math.min(
          1,
          Math.max(
            0,
            row.reduce((s, m, i) => s + m * linear[i], 0)
          )
        )
      )
    : linear;
  return toLab(simulated);
};

// The smallest CIE76 Delta E of two colours under any of the four visions
const cvdDistance = (a: Rgb, b: Rgb) =>
  Math.min(
    ...Object.values(deficiencies).map((m) => {
      const [p, q] = [seen(a, m), seen(b, m)];
      return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    })
  );

// Below this two line colours count as the same to some reader
const CONFUSABLE = 12;

describe('seriesStyle', () => {
  const colours = chartColours();
  const styles = Array.from({ length: STYLE_COUNT }, (_, i) => seriesStyle(i));

  it('uses every chart token once per round', () => {
    expect([...chartTokenOrder].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(Object.keys(colours)).toHaveLength(8);
  });

  it('leads with two colours every reader tells apart', () => {
    const [a, b] = styles;
    expect(cvdDistance(colours[a.token], colours[b.token])).toBeGreaterThan(40);
  });

  it('gives styles that share or nearly share a colour different markers', () => {
    for (let i = 0; i < styles.length; i++) {
      for (let j = i + 1; j < styles.length; j++) {
        const [a, b] = [styles[i], styles[j]];
        const confusable =
          a.token === b.token ||
          cvdDistance(colours[a.token], colours[b.token]) < CONFUSABLE;
        if (confusable) {
          expect(a.marker, `styles ${i} and ${j}`).not.toBe(b.marker);
        }
        if (a.token === b.token) {
          expect(a.dash, `styles ${i} and ${j}`).not.toBe(b.dash);
        }
      }
    }
  });

  it('starts over after 16', () => {
    expect(seriesStyle(16)).toEqual(seriesStyle(0));
  });
});

describe('band tints', () => {
  it('stay apart for every reader', () => {
    const tints = bandColours();
    expect(tints).toHaveLength(8);
    for (let i = 0; i < tints.length; i++) {
      for (let j = i + 1; j < tints.length; j++) {
        expect(
          cvdDistance(tints[i], tints[j]),
          `band-${i + 1} and band-${j + 1}`
        ).toBeGreaterThanOrEqual(10);
      }
    }
  });
});
