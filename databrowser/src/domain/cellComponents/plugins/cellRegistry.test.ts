// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { createApp, defineComponent, h } from 'vue';
import { registerCells, useRegisteredCells } from './cellRegistry';
import type { RegisteredComponent } from './types';

const cell = (name: string): RegisteredComponent => [
  name,
  defineComponent({ render: () => h('span', name) }),
  { supportsTableView: true },
];

describe('the cell registry', () => {
  it('registers the cells of every plugin of the app by name', () => {
    let seen: readonly RegisteredComponent[] = [];
    const app = createApp(
      defineComponent({
        setup() {
          seen = useRegisteredCells();
          return () => h('p');
        },
      })
    );
    app.use(registerCells([cell('ACell')]));
    app.use(registerCells([cell('BCell')]));
    app.mount(document.createElement('div'));
    expect(seen.map(([name]) => name)).toEqual(['ACell', 'BCell']);
    expect(app.component('BCell')).toBeDefined();
    app.unmount();
  });

  it('refuses a name taken twice', () => {
    const app = createApp({ render: () => null });
    app.use(registerCells([cell('ACell')]));
    expect(() => app.use(registerCells([cell('ACell')]))).toThrow('ACell');
  });
});
