// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { useIntervalFn, useNow } from '@vueuse/core';
import { inject, provide, type InjectionKey, type Ref } from 'vue';

const clockKey: InjectionKey<Ref<Date>> = Symbol('liveClock');

// The default scheduler ticks every frame; ages are shown in seconds
const tickEverySecond = () =>
  useNow({ scheduler: (tick) => useIntervalFn(tick, 1000) });

/**
 * The one clock of a live page. Ages tick from it in their cells, so a tick
 * redraws the ages and never rebuilds the rows or the map's layers.
 */
export const provideLiveClock = () => {
  const now = tickEverySecond();
  provide(clockKey, now);
  return now;
};

export const useLiveClock = () => inject(clockKey, tickEverySecond, true);
