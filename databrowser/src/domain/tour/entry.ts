// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Where the What's new tour starts: its first step, in discovery. The app's
// entry links there; the steps themselves load only in a build with tours
export const whatsNewEntry = {
  tour: 'whats-new',
  app: 'discovery',
  step: 'intro',
  url: '/',
} as const;
