// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createI18n } from 'vue-i18n';
import type { Translate } from '../present';
import messages from '../en.json';

// The strings of this folder as the app merges them
export const t: Translate = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en: { viewers: { transit: messages } } },
}).global.t;
