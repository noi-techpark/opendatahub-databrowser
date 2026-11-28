// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { onBeforeUnmount, ref, watch, type Ref } from 'vue';

// Long enough to skip the keystrokes of a word, short enough to feel live
const debounceMs = 300;

/**
 * The text of the search box and the query it sends: typing sends after a
 * pause, Enter and clear at once. A model that comes back with what was sent
 * or is typed is our own echo, maybe trimmed, and must not overwrite the text.
 */
export function useSearchText(
  model: Readonly<Ref<string>>,
  emitQuery: (query: string) => void
) {
  const text = ref(model.value);
  let sent = model.value;
  let timer: ReturnType<typeof setTimeout> | undefined;

  watch(model, (value) => {
    const echo = value.trim();
    if (echo === sent.trim() || echo === text.value.trim()) return;
    text.value = value;
    sent = value;
  });

  onBeforeUnmount(() => clearTimeout(timer));

  const send = (value: string) => {
    clearTimeout(timer);
    sent = value;
    emitQuery(value);
  };

  const type = (value: string) => {
    text.value = value;
    clearTimeout(timer);
    timer = setTimeout(() => send(value), debounceMs);
  };

  const clear = () => {
    text.value = '';
    send('');
  };

  return { text, type, send, clear };
}
