// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  InjectionKey,
  Ref,
  ShallowRef,
  inject,
  onScopeDispose,
  provide,
  shallowRef,
} from 'vue';

/** Bindings a body hands the header; `provideBodyHeader()` in the body, `useBodyHeader()` in the header. */
export interface BodyHeader {
  search?: Ref<string | undefined>; // two-way, on the body's own URL key
  activeFilters?: Ref<number>;
  exportUrl?: Ref<string | undefined>;
}

const bodyHeaderKey: InjectionKey<ShallowRef<BodyHeader>> =
  Symbol('bodyHeader');

/**
 * The layout holds the bindings, because the header and the body are siblings
 * below it: the body writes them, the header reads them.
 */
export const hostBodyHeader = () => {
  const bindings = shallowRef<BodyHeader>({});
  provide(bodyHeaderKey, bindings);
  return bindings;
};

export const provideBodyHeader = (header: BodyHeader) => {
  const bindings = inject(bodyHeaderKey);
  if (bindings == null) {
    return;
  }
  bindings.value = header;
  onScopeDispose(() => {
    if (bindings.value === header) {
      bindings.value = {};
    }
  });
};

export const useBodyHeader = (): Readonly<ShallowRef<BodyHeader>> =>
  inject(bodyHeaderKey, () => shallowRef<BodyHeader>({}), true);
