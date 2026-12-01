// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, nextTick, ref, shallowRef, type Ref } from 'vue';

export const ROW_STEP = 100;

/**
 * Rows mounted a hundred at a time, so a list of thousands stays quick to
 * tick. Bind `list` to the element whose children are the rows: a step
 * moves the focus to the first row it mounts, where the keyboard goes on.
 */
export const useRowSteps = <T>(rows: Ref<readonly T[]>) => {
  const limit = ref(ROW_STEP);
  const list = shallowRef<HTMLElement | null>(null);

  const showMore = async () => {
    const from = limit.value;
    limit.value += ROW_STEP;
    await nextTick();
    list.value?.children[from]
      ?.querySelector<HTMLElement>('input, button')
      ?.focus();
  };

  return {
    list,
    shown: computed(() => rows.value.slice(0, limit.value)),
    // The rows the next step mounts, none when all are
    next: computed(() =>
      Math.max(0, Math.min(ROW_STEP, rows.value.length - limit.value))
    ),
    showMore,
    reset: () => {
      limit.value = ROW_STEP;
    },
  };
};
