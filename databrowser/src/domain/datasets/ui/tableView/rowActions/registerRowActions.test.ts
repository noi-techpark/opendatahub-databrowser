// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { createApp, defineComponent, h } from 'vue';
import { RowAction } from '../types';
import {
  registerRowActions,
  rowActionsOf,
  useRowActionRegistry,
} from './registerRowActions';

const action = (labelKey: string): RowAction => ({
  labelKey,
  run: async () => '/',
});

const first = action('first');
const second = action('second');

describe('the row action registry', () => {
  it('gives the actions of the names in their order and skips unknown names', () => {
    const registry = { first, second };
    expect(rowActionsOf(registry, ['second', 'nonsense', 'first'])).toEqual([
      second,
      first,
    ]);
    expect(rowActionsOf(registry)).toEqual([]);
  });

  it('collects the actions of every plugin of the app', () => {
    let seen: Readonly<Record<string, RowAction>> = {};
    const app = createApp(
      defineComponent({
        setup() {
          seen = useRowActionRegistry();
          return () => h('p');
        },
      })
    );
    app.use(registerRowActions({ first }));
    app.use(registerRowActions({ second }));
    app.mount(document.createElement('div'));
    expect(seen).toEqual({ first, second });
    app.unmount();
  });

  it('refuses a name taken twice', () => {
    const app = createApp({ render: () => null });
    app.use(registerRowActions({ first }));
    expect(() => app.use(registerRowActions({ first: second }))).toThrow(
      'first'
    );
  });
});
