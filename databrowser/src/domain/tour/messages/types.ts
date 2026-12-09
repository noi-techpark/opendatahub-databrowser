// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { TourLabels } from 'opendatahub-vue-design';

export interface TourStepText {
  title: string;
  body: string;
}

// An action step says the one thing to do; an info step may say what comes next
export interface TourStepTexts extends TourStepText {
  action?: string;
  nextHint?: string;
}

// A tour's texts in one language. The databrowser's UI is English only, so the
// tour ships its own languages; its labels are quoted in English in each
export interface TourMessages {
  chrome: TourLabels;
  // By step id
  steps: Record<string, TourStepTexts>;
  // The card a step shows when its target did not appear, by step id
  alternatives: Record<string, TourStepText>;
  // The body shown while a step points at its opener, by opener
  openers: Record<string, string>;
}
