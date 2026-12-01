// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inject, provide, ref, watch, type InjectionKey, type Ref } from 'vue';

const resultStatusKey: InjectionKey<Ref<string>> = Symbol('result-status');

/** The line the panel's live region reads out about the list in view. */
export const provideResultStatus = (): Ref<string> => {
  const text = ref('');
  provide(resultStatusKey, text);
  return text;
};

/**
 * Hands the state of a list to the live region: how many it shows, too many,
 * none, or loading. An error is not handed: it is an alert of its own.
 */
export const announceResult = (text: Ref<string>) => {
  const status = inject(resultStatusKey, undefined);
  if (status == null) return;
  watch(
    text,
    (next) => {
      status.value = next;
    },
    { immediate: true }
  );
};
