// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  defineUrlSchema,
  flag,
  oneOf,
  text,
} from 'opendatahub-vue-design/url-state';
import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { describe, expect, it } from 'vitest';
import { useStateLocation } from './useStateLocation';

const schema = defineUrlSchema({
  tab: oneOf(['stations', 'feed'] as const, { default: 'stations' }),
  region: text({ maxLength: 80 }),
  renting: flag(),
});

const locationAt = async (address: string) => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { render: () => null } }],
  });
  await router.push(address);
  let locationOf!: ReturnType<typeof useStateLocation<typeof schema.fields>>;
  mount(
    defineComponent({
      setup() {
        locationOf = useStateLocation(schema);
        return () => h('div');
      },
    }),
    { global: { plugins: [router] } }
  );
  return locationOf;
};

describe('useStateLocation', () => {
  it('changes the given keys and keeps the others of the address', async () => {
    const locationOf = await locationAt('/page?region=me&renting=1');
    expect(locationOf({ tab: 'feed' })).toEqual({
      query: { tab: 'feed', region: 'me', renting: '1' },
    });
  });

  it('leaves the hash out of the query, and so out of the last value', async () => {
    const locationOf = await locationAt('/page?region=me#station_status');
    const location = locationOf({ tab: 'feed' });
    expect(location.query).toEqual({ region: 'me', tab: 'feed' });
    expect(location).not.toHaveProperty('hash');
  });

  it('keeps a value with an encoded hash sign whole', async () => {
    const locationOf = await locationAt('/page?region=a%23b#feed');
    expect(locationOf({ tab: 'feed' }).query).toMatchObject({ region: 'a#b' });
  });
});
