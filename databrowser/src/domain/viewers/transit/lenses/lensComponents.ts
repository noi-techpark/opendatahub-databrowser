// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component } from 'vue';
import type { LensName } from '../api/types';
import DeparturesLens from './DeparturesLens.vue';
import PassingTimesLens from './PassingTimesLens.vue';
import ServiceDatesLens from './ServiceDatesLens.vue';
import StopSequenceLens from './StopSequenceLens.vue';

// The lenses this viewer draws, by the name the descriptor gives them, one
// for every answer the lens operation has; a lens of a later layer waits for
// its view
const byName = {
  departures: DeparturesLens,
  'stop-sequence': StopSequenceLens,
  dates: ServiceDatesLens,
  'passing-times': PassingTimesLens,
} satisfies Record<LensName, Component>;

export const lensComponents: Readonly<Record<string, Component>> = byName;
