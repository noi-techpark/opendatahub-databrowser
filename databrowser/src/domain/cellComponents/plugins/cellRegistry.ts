// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inject, type App, type InjectionKey, type Plugin } from 'vue';
import type { RegisteredComponent } from './types';

const cellsKey: InjectionKey<RegisteredComponent[]> = Symbol('registeredCells');

const cellsOf = (app: App): RegisteredComponent[] => {
  const known = app.runWithContext(() => inject(cellsKey, undefined));
  if (known != null) return known;
  const cells: RegisteredComponent[] = [];
  app.provide(cellsKey, cells);
  return cells;
};

/**
 * A plugin that registers cells by name, so a column can name them in
 * `component`. Each module brings its own at wiring time; a name taken twice
 * is refused.
 */
export const registerCells = (
  cells: readonly RegisteredComponent[]
): Plugin => ({
  install(app) {
    const registered = cellsOf(app);
    for (const cell of cells) {
      const [name, component] = cell;
      if (registered.some(([taken]) => taken === name)) {
        throw new Error(`The cell ${name} is registered twice`);
      }
      app.component(name, component);
      registered.push(cell);
    }
  },
});

/** Every cell the app registered, whichever module brought it. */
export const useRegisteredCells = (): readonly RegisteredComponent[] =>
  inject(cellsKey, []);
