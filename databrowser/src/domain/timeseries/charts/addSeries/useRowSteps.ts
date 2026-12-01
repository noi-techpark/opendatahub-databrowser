// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, nextTick, ref, shallowRef, type Ref } from 'vue';

export const ROW_STEP = 100;

const USABLE = 'input:not([disabled]), button:not([disabled])';

/**
 * Rows mounted a hundred at a time, so a list of thousands stays quick to
 * tick. Bind `list` to the element whose children are the rows: a step moves
 * the focus to the first control it mounts that can be used, or to its first
 * row when none can, where the keyboard goes on.
 */
export const useRowSteps = <T>(rows: Ref<readonly T[]>) => {
  const limit = ref(ROW_STEP);
  const list = shallowRef<HTMLElement | null>(null);

  // The first control that can be used in the rows from one on, or that row
  const focusFrom = (from: number) => {
    const rows = [...(list.value?.children ?? [])].slice(from);
    const control = rows
      .map((row) => row.querySelector<HTMLElement>(USABLE))
      .find((found) => found != null);
    (control ?? (rows[0] as HTMLElement | undefined))?.focus();
  };

  const showMore = async () => {
    const from = limit.value;
    limit.value += ROW_STEP;
    await nextTick();
    focusFrom(from);
  };

  // Mounts the steps up to a row and focuses it
  const reveal = async (index: number, options?: FocusOptions) => {
    limit.value = Math.max(
      limit.value,
      Math.ceil((index + 1) / ROW_STEP) * ROW_STEP
    );
    await nextTick();
    const row = list.value?.children[index] as HTMLElement | undefined;
    (row?.querySelector<HTMLElement>(USABLE) ?? row)?.focus(options);
  };

  return {
    list,
    shown: computed(() => rows.value.slice(0, limit.value)),
    // The rows the next step mounts, none when all are
    next: computed(() =>
      Math.max(0, Math.min(ROW_STEP, rows.value.length - limit.value))
    ),
    showMore,
    reveal,
    reset: () => {
      limit.value = ROW_STEP;
    },
  };
};
