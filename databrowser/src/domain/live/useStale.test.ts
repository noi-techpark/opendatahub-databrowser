// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapFeatureInput } from 'opendatahub-vue-design/map';
import { describe, expect, it, vi } from 'vitest';
import { computed, effectScope, ref, type Ref } from 'vue';
import { staleAfterMs } from './liveStyle';
import { useStale, useStaleIds } from './useStale';

const clock = vi.hoisted(() => ({
  current: undefined as Ref<Date> | undefined,
}));

vi.mock('./liveClock', () => ({ useLiveClock: () => clock.current }));

const start = Date.parse('2026-11-27T10:00:00Z');

const vehicle = (id: string, reportedMsAgo: number): MapFeatureInput => ({
  id,
  title: id,
  geometry: { type: 'Point', coordinates: [11, 46] },
  properties: { timestamp: (start - reportedMsAgo) / 1000 },
});

const setup = (features: MapFeatureInput[], offset = 0) => {
  const now = ref(new Date(start));
  const list = ref(features);
  const scope = effectScope();
  const ids = scope.run(() =>
    useStaleIds(
      computed(() => list.value),
      ref(offset),
      now
    )
  )!;
  const advance = (ms: number) => {
    now.value = new Date(now.value.getTime() + ms);
  };
  return { ids, advance, list, stop: () => scope.stop() };
};

describe('useStaleIds', () => {
  it('adds a feature once it crosses the limit with no new read', () => {
    const { ids, advance, stop } = setup([
      vehicle('fresh', 0),
      vehicle('ageing', staleAfterMs - 90_000),
    ]);
    expect([...ids.value]).toEqual([]);
    advance(2 * 60_000);
    expect([...ids.value]).toEqual(['ageing']);
    stop();
  });

  it('keeps the same set while nothing crosses, whatever the ticks', () => {
    const { ids, advance, stop } = setup([vehicle('ageing', 60_000)]);
    const first = ids.value;
    for (let i = 0; i < 90; i++) advance(1000);
    expect(ids.value).toBe(first);
    advance(4 * 60_000);
    expect(ids.value).not.toBe(first);
    expect(ids.value.has('ageing')).toBe(true);
    stop();
  });

  it.each([
    ['runs ahead of this device', 10_000, true],
    ['runs behind this device', -10_000, false],
  ])('judges a report on the feed clock when it %s', (_, offset, stale) => {
    const { ids, stop } = setup([vehicle('v', staleAfterMs - 5000)], offset);
    expect(ids.value.has('v')).toBe(stale);
    stop();
  });
});

describe('useStale', () => {
  const stale = (at: () => number | undefined) => {
    const now = ref(new Date(start));
    const scope = effectScope();
    clock.current = now;
    const result = scope.run(() => useStale(at))!;
    return { result, now, stop: () => scope.stop() };
  };

  it('is stale past five minutes on the page clock and not before', () => {
    const { result, now, stop } = stale(() => start);
    expect(result.value).toBe(false);
    now.value = new Date(start + staleAfterMs);
    expect(result.value).toBe(false);
    now.value = new Date(start + staleAfterMs + 1);
    expect(result.value).toBe(true);
    stop();
  });

  it('is never stale without a report time', () => {
    const { result, now, stop } = stale(() => undefined);
    now.value = new Date(start + 60 * 60_000);
    expect(result.value).toBe(false);
    stop();
  });
});
