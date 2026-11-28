// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  computed,
  onScopeDispose,
  ref,
  shallowRef,
  watch,
  type Ref,
} from 'vue';
import { livePolicy, type LargeFeedChoice } from './liveFeed';
import {
  createLiveReader,
  type LiveReaderOptions,
  type LiveSize,
  type LiveSource,
  type LiveStatus,
} from './livePoller';

export interface LiveDocumentOptions<T> extends Pick<
  LiveReaderOptions<T>,
  'fetch' | 'page'
> {
  /** The feed of the page; a new key starts over, undefined reads nothing. */
  source: () => (LiveSource<T> & { key: string }) | undefined;
  interval: number;
  paused: () => boolean;
  /** The person's choice for a large feed, from the URL. */
  chosen: () => LargeFeedChoice | undefined;
  phone: Ref<boolean>;
}

/**
 * The document mode of the live reader: the whole decoded feed of a page,
 * for its tables, with the read state its sub-bar shows. The last good read
 * stays through a failure and a pause.
 */
export function useLiveDocument<T>(options: LiveDocumentOptions<T>) {
  const doc = shallowRef<T>();
  const status = shallowRef<LiveStatus>({ state: 'loading' });
  const updatedAt = ref<number>();
  const size = shallowRef<LiveSize>();
  const nextAt = ref<number>();
  const reading = ref(false);
  const policy = computed(() =>
    livePolicy(options.interval, options.phone.value, options.chosen())
  );
  const reader = createLiveReader<T>({
    fetch: options.fetch,
    page: options.page,
    policy: () => policy.value,
    paused: options.paused,
    onValue: (value) => (doc.value = value),
    onStatus: (next) => {
      reading.value = next.state === 'loading';
      // A page with a read keeps showing it while the next one loads
      if (next.state === 'loading' && doc.value != null) return;
      status.value = next;
      if (next.state === 'ok' || next.state === 'empty') {
        updatedAt.value = next.updatedAt;
        size.value = next.size;
      }
    },
    onSchedule: (at) => (nextAt.value = at),
  });
  watch(
    () => options.source()?.key,
    () => {
      doc.value = undefined;
      updatedAt.value = undefined;
      size.value = undefined;
      status.value = { state: 'loading' };
    }
  );
  watch(options.source, (source) => reader.setSource(source, source?.key), {
    immediate: true,
  });
  // A shared link that is paused still shows one read; resuming reads at once
  watch(options.paused, (paused) =>
    paused ? reader.reschedule() : void reader.refresh()
  );
  watch(policy, () => reader.reschedule());
  onScopeDispose(() => reader.stop());
  return {
    doc,
    status,
    updatedAt,
    size,
    nextAt,
    reading,
    policy,
    refresh: () => void reader.refresh(),
  };
}

export type LiveDocument<T> = ReturnType<typeof useLiveDocument<T>>;
