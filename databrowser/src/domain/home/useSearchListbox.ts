// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed, nextTick, ref, watch, type Ref } from 'vue';
import type { SearchOption } from './useHomeSearch';

/**
 * The listbox of the search results: whether it is open, which option is
 * active and the keys that move it, as the combobox pattern has them.
 */
export function useSearchListbox(
  options: Readonly<Ref<SearchOption[]>>,
  query: Readonly<Ref<string>>,
  optionId: (option: SearchOption) => string
) {
  const open = ref(false);
  const activeIndex = ref(-1);

  const activeOption = computed(() =>
    activeIndex.value < 0 ? undefined : options.value[activeIndex.value]
  );
  const expanded = computed(() => open.value && query.value !== '');

  watch(options, () => (activeIndex.value = -1));

  const close = () => {
    open.value = false;
    activeIndex.value = -1;
  };

  const activate = async (index: number) => {
    activeIndex.value = index;
    await nextTick();
    const option = activeOption.value;
    if (option != null)
      document.getElementById(optionId(option))?.scrollIntoView({
        block: 'nearest',
      });
  };

  const move = (step: 1 | -1) => {
    const count = options.value.length;
    if (count === 0) return;
    if (activeIndex.value < 0) activate(step > 0 ? 0 : count - 1);
    else activate((activeIndex.value + step + count) % count);
  };

  /** What the keys do that no option is active for: send or clear the text. */
  const onKeydown = (
    event: KeyboardEvent,
    actions: {
      choose: (option: SearchOption) => void;
      send: () => void;
      clear: () => void;
    }
  ) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault();
        open.value = true;
        move(event.key === 'ArrowDown' ? 1 : -1);
        break;
      // Home and End move the caret until an option is active
      case 'Home':
      case 'End':
        if (activeOption.value == null) return;
        event.preventDefault();
        activate(event.key === 'Home' ? 0 : options.value.length - 1);
        break;
      case 'Enter':
        event.preventDefault();
        if (activeOption.value != null) actions.choose(activeOption.value);
        else actions.send();
        break;
      case 'Escape':
        if (expanded.value) close();
        else actions.clear();
        break;
    }
  };

  return { open, activeOption, expanded, close, onKeydown };
}
