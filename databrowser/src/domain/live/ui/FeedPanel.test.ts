// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { createI18n } from 'vue-i18n';
import en from '@/locales/en.json';
import FeedPanel from './FeedPanel.vue';

const read = (timestamp: number) => ({
  header: { timestamp },
  entity: [{ id: 'a', vehicle: { position: { latitude: 46 } } }],
});

const mountPanel = () =>
  mount(FeedPanel, {
    props: {
      url: 'https://example.org/feed',
      facts: [],
      tree: read(1),
      rootName: 'feed',
    },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
    },
  });

const node = (panel: ReturnType<typeof mountPanel>, name: string) =>
  panel
    .findAll('details')
    .find((details) => details.find('summary').text().startsWith(name))!;

it('keeps a node a person opened open while a read redraws the tree', async () => {
  const panel = mountPanel();
  const entity = node(panel, '0');
  expect(entity.attributes('open')).toBeUndefined();
  (entity.element as HTMLDetailsElement).open = true;
  await entity.trigger('toggle');
  await panel.setProps({ tree: undefined });
  await panel.setProps({ tree: read(2) });
  expect((node(panel, '0').element as HTMLDetailsElement).open).toBe(true);
});

it('keeps a node a person closed closed through the next read', async () => {
  const panel = mountPanel();
  const header = node(panel, 'header');
  (header.element as HTMLDetailsElement).open = false;
  await header.trigger('toggle');
  await panel.setProps({ tree: read(2) });
  expect((node(panel, 'header').element as HTMLDetailsElement).open).toBe(
    false
  );
});
