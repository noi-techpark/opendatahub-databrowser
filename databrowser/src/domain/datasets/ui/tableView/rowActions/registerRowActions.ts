// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inject, type App, type InjectionKey, type Plugin } from 'vue';
import { RowAction } from '../types';

export type RowActionRegistry = Record<string, RowAction>;

const rowActionsKey: InjectionKey<RowActionRegistry> = Symbol('rowActions');

const registryOf = (app: App): RowActionRegistry => {
  const known = app.runWithContext(() => inject(rowActionsKey, undefined));
  if (known != null) return known;
  const registry: RowActionRegistry = {};
  app.provide(rowActionsKey, registry);
  return registry;
};

/**
 * A plugin that registers the actions a list view config can name in
 * `rowActions`; each module brings its own at wiring time and a name taken
 * twice is refused.
 */
export const registerRowActions = (
  actions: Readonly<RowActionRegistry>
): Plugin => ({
  install(app) {
    const registry = registryOf(app);
    for (const [name, action] of Object.entries(actions)) {
      if (registry[name] != null) {
        throw new Error(`The row action ${name} is registered twice`);
      }
      registry[name] = action;
    }
  },
});

export const useRowActionRegistry = (): Readonly<RowActionRegistry> =>
  inject(rowActionsKey, {});

// The actions of the names that are registered, in their order
export const rowActionsOf = (
  registry: Readonly<RowActionRegistry>,
  names: readonly string[] = []
): RowAction[] => names.flatMap((name) => registry[name] ?? []);
