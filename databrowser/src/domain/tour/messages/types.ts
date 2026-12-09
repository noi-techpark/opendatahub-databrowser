// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourLabels } from 'opendatahub-vue-design';

export interface TourStepText {
  title: string;
  body: string;
}

// A tour's texts in one language. The databrowser's UI is English only, so the
// tour ships its own languages; its labels are quoted in English in each
export interface TourMessages {
  chrome: TourLabels;
  // By step id
  steps: Record<string, TourStepText>;
  // The card a step shows when its target did not appear, by step id
  alternatives: Record<string, TourStepText>;
  // The body shown while a step points at its opener, by opener
  openers: Record<string, string>;
}
