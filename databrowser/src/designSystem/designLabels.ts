// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The design system fills these in itself, so vue-i18n hands them over as
// they are written
const placeholders = Object.fromEntries(
  ['count', 'shown', 'total', 'label', 'layer', 'layers', 'name'].map(
    (name) => [name, `{${name}}`]
  )
);

/** The strings under `key` in en.json, as a design-system component takes its labels. */
export function useDesignLabels(key: string) {
  const { t, tm } = useI18n();
  return computed(() =>
    Object.fromEntries(
      Object.keys(tm(key)).map((label) => [
        label,
        t(`${key}.${label}`, placeholders),
      ])
    )
  );
}
