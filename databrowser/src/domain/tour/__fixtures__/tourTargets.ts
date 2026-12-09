// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { whatsNew } from '../whatsNew';

const list = (selectors: string | readonly string[] | undefined) =>
  selectors == null
    ? []
    : typeof selectors === 'string'
      ? [selectors]
      : [...selectors];

/** The target and opener selectors of the steps `ids` of the What's new tour. */
export const tourSelectors = (...ids: string[]): string[] =>
  ids.flatMap((id) => {
    const step = whatsNew.steps.find((candidate) => candidate.id === id);
    if (step == null) throw new Error(`the tour has no step ${id}`);
    return [...list(step.target), ...list(step.opener)];
  });

/** The selectors of `ids` that no element of `root` matches. */
export const missingTargets = (root: ParentNode, ...ids: string[]): string[] =>
  tourSelectors(...ids).filter(
    (selector) => root.querySelector(selector) == null
  );
