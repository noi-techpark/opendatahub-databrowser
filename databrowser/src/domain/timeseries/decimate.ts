// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

export interface NumberPoint {
  t: number;
  value: number;
}

export interface Decimated {
  points: NumberPoint[];
  // Points before decimation
  total: number;
  decimated: boolean;
}

// Min-max decimation: the series ends stay, and the points between them are
// split into buckets - 1 buckets that each keep their lowest and highest point
// in time order, so a peak survives however long the range is. With one
// bucket only the ends remain. Points are expected in time order; non-finite
// values are dropped. The result has at most 2 * buckets points
export const decimateMinMax = (
  points: readonly NumberPoint[],
  buckets: number
): Decimated => {
  const finite = points.filter(
    (p) => Number.isFinite(p.value) && Number.isFinite(p.t)
  );
  const total = finite.length;
  const size = Math.max(1, Math.floor(buckets));
  if (total <= size * 2) {
    return { points: finite, total, decimated: false };
  }
  const inner = size - 1;
  const perBucket = (total - 2) / inner;
  const out: NumberPoint[] = [finite[0]];
  for (let b = 0; b < inner; b++) {
    const start = 1 + Math.floor(b * perBucket);
    const end =
      b === inner - 1 ? total - 1 : 1 + Math.floor((b + 1) * perBucket);
    let lo = start;
    let hi = start;
    for (let i = start + 1; i < end; i++) {
      if (finite[i].value < finite[lo].value) lo = i;
      if (finite[i].value > finite[hi].value) hi = i;
    }
    const picked = lo === hi ? [lo] : lo < hi ? [lo, hi] : [hi, lo];
    for (const i of picked) out.push(finite[i]);
  }
  out.push(finite[total - 1]);
  return { points: out, total, decimated: out.length < total };
};
