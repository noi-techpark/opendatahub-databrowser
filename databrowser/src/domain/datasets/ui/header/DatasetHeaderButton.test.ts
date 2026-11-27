// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import DatasetHeaderButton from './DatasetHeaderButton.vue';

const onScreen = (matches: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn((media: string) =>
      Object.assign(new EventTarget(), { matches, media })
    )
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

it('names a button by its label on a phone, where the label is hidden', () => {
  onScreen(true);
  const button = mount(DatasetHeaderButton, { props: { label: 'Filters' } });
  expect(button.get('button').attributes('aria-label')).toBe('Filters');
});

it('leaves the name to the visible label on a wider screen', () => {
  onScreen(false);
  const button = mount(DatasetHeaderButton, { props: { label: 'Filters' } });
  expect(button.get('button').attributes('aria-label')).toBeUndefined();
});
