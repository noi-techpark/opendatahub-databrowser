// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { flushPromises, mount, VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import { RangeSelection } from '../ranges';
import RangePicker from './RangePicker.vue';

const HOUR = 3_600_000;
const now = new Date(2026, 11, 12, 14, 0);

let wrapper: VueWrapper | undefined;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
});
afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const mountPicker = (selection: RangeSelection) => {
  wrapper = mount(RangePicker, {
    props: {
      selection,
      presets: ['24h', '3d', '5d'],
      range: { from: now.getTime() - 24 * HOUR, to: now.getTime() },
    },
    attachTo: document.body,
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });
  return wrapper;
};

const field = () =>
  document.querySelector<HTMLElement>('[data-test="range-field"]')!;
const day = (iso: string) =>
  document.querySelector<HTMLElement>(
    `[data-value="${iso}"]:not([data-outside-view])`
  )!;
// A pointer enters a day before it clicks it, which the calendar's preview
// of the range needs
const click = async (element: HTMLElement) => {
  element.dispatchEvent(new MouseEvent('mouseenter'));
  element.click();
  await flushPromises();
};
const open = () => click(field());

describe('RangePicker', () => {
  it('names the preset in the field with the range it covers', () => {
    mountPicker({ kind: 'preset', id: '24h' });
    expect(field().textContent?.replace(/\s+/g, ' ')).toContain(
      'Range: 24 h, 11 Dec 2026, 14:00 – 12 Dec 2026, 14:00'
    );
  });

  it('picks a preset by its id and closes', async () => {
    const w = mountPicker({ kind: 'preset', id: '24h' });
    await open();
    await click(document.querySelector<HTMLElement>('[data-preset="3d"]')!);
    expect(w.emitted('update:selection')).toEqual([
      [{ kind: 'preset', id: '3d' }],
    ]);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('applies a custom range with its times, in milliseconds', async () => {
    const w = mountPicker({ kind: 'preset', id: '24h' });
    await open();
    await click(day('2026-12-08'));
    await click(day('2026-12-10'));
    await click(document.querySelector<HTMLElement>('[data-range-apply]')!);
    expect(w.emitted('update:selection')).toEqual([
      [
        {
          kind: 'custom',
          from: new Date(2026, 11, 8, 14, 0).getTime(),
          to: new Date(2026, 11, 10, 14, 0).getTime(),
        },
      ],
    ]);
  });

  it('greys out the days past 5 from the start and refuses more than 5 days', async () => {
    const w = mountPicker({ kind: 'preset', id: '24h' });
    await open();
    expect(document.body.textContent).toContain(
      'One request covers at most 5 days.'
    );
    await click(day('2026-12-01'));
    expect(day('2026-12-06').hasAttribute('data-disabled')).toBe(false);
    expect(day('2026-12-07').hasAttribute('data-disabled')).toBe(true);
    await click(day('2026-12-06'));
    document
      .querySelector('[data-time="end"] [role="spinbutton"]')!
      .dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowUp',
          code: 'ArrowUp',
          bubbles: true,
        })
      );
    await flushPromises();
    expect(
      document.querySelector('[data-range-problem]')?.textContent?.trim()
    ).toBe('A range covers at most 5 days.');
    expect(
      document.querySelector<HTMLButtonElement>('[data-range-apply]')!.disabled
    ).toBe(true);
    expect(w.emitted('update:selection')).toBeUndefined();
  });
});
