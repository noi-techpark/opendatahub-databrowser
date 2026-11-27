// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { Component } from 'vue';
import DeparturesLens from './DeparturesLens.vue';
import PassingTimesLens from './PassingTimesLens.vue';
import ServiceDatesLens from './ServiceDatesLens.vue';
import StopSequenceLens from './StopSequenceLens.vue';

// The lenses this viewer draws, by the name the descriptor gives them; a
// lens of a later layer waits for its view
export const lensComponents: Readonly<Record<string, Component>> = {
  departures: DeparturesLens,
  'stop-sequence': StopSequenceLens,
  dates: ServiceDatesLens,
  'passing-times': PassingTimesLens,
};
