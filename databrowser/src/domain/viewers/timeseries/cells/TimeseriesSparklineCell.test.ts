// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { flushPromises, mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import { TimeseriesRequestError } from '../../../timeseries/timeseriesErrors';
import TimeseriesSparklineCell from './TimeseriesSparklineCell.vue';

const observer = vi.hoisted(() => ({
  show: undefined as undefined | (() => void),
}));

vi.mock('@vueuse/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@vueuse/core')>()),
  useIntersectionObserver: (
    _: unknown,
    callback: (entries: { isIntersecting: boolean }[]) => void
  ) => {
    observer.show = () => callback([{ isIntersecting: true }]);
    return { stop: () => undefined };
  },
}));

const api = vi.hoisted(() => ({ loadSparkline: vi.fn() }));

vi.mock('../../../timeseries/sparklineBatch', () => ({
  loadSparkline: api.loadSparkline,
}));

// The scope of the station distribution on the page, cut to one origin
const scope = vi.hoisted(() => ({
  stype: 'ParkingStation',
  fixed: { where: 'sorigin.eq.SBB' },
}));

vi.mock('../useSeriesSource', async () => {
  const { computed } = await import('vue');
  return {
    useSeriesSource: () => ({
      scope: computed(() => scope),
      holder: async () => undefined,
    }),
  };
});

const NOW = Date.UTC(2026, 10, 26, 12);

const render = (props: Record<string, string>) =>
  mount(TimeseriesSparklineCell, {
    props: {
      stationType: 'ParkingStation',
      stationCode: '105',
      ParkingStation: 'occupied',
      EChargingStation: 'number-available',
      ...props,
    },
    global: {
      plugins: [
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
        [
          VueQueryPlugin,
          {
            queryClient: new QueryClient({
              defaultOptions: { queries: { retry: false } },
            }),
          },
        ],
      ],
    },
  });

const state = (w: ReturnType<typeof render>) =>
  w.find('[data-testid="series-sparkline"]').attributes('data-state');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  observer.show = undefined;
  api.loadSparkline.mockReset();
});

describe('TimeseriesSparklineCell', () => {
  it('loads nothing until it is on screen', async () => {
    const w = render({});
    await flushPromises();
    expect(api.loadSparkline).not.toHaveBeenCalled();
    expect(state(w)).toBe('pending');
  });

  it('draws the data type of its station type over the last 24 h, within the scope of the page', async () => {
    api.loadSparkline.mockResolvedValue({
      period: 600,
      points: [
        { t: NOW - 3_600_000, value: 30 },
        { t: NOW - 1_800_000, value: 40 },
      ],
    });
    const w = render({});
    observer.show!();
    await flushPromises();
    expect(api.loadSparkline).toHaveBeenCalledWith(
      scope,
      '105',
      'occupied',
      { from: NOW - 86_400_000, to: NOW },
      expect.any(AbortSignal)
    );
    expect(state(w)).toBe('ready');
    expect(w.find('path').attributes('d')).toMatch(/^M/);
  });

  it('holds a value over a pause as a step line, as the charts do', async () => {
    api.loadSparkline.mockResolvedValue({
      period: 600,
      points: [
        { t: NOW - 20 * 3_600_000, value: 30 },
        { t: NOW - 19 * 3_600_000, value: 40 },
        { t: NOW - 3_600_000, value: 35 },
      ],
    });
    const w = render({});
    observer.show!();
    await flushPromises();
    const d = w.find('path').attributes('d') ?? '';
    expect(d.split('M')).toHaveLength(2);
    expect(d).toMatch(/H[\d.]+V/);
  });

  it.each([
    ['without a data type for its station type', { stationType: 'Bicycle' }],
    ['without numbers', {}],
  ])('shows a dash %s', async (_, props) => {
    api.loadSparkline.mockResolvedValue(null);
    const w = render(props);
    observer.show!();
    await flushPromises();
    expect(state(w)).toBe('empty');
    expect(w.text()).toContain('–');
  });

  it('shows a dash when the request fails', async () => {
    api.loadSparkline.mockRejectedValue(
      new TimeseriesRequestError('request-failed', { status: 404 })
    );
    const w = render({});
    observer.show!();
    await flushPromises();
    expect(state(w)).toBe('failed');
    expect(w.text()).toContain('–');
  });
});
