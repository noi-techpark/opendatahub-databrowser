// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { NavItem } from 'opendatahub-vue-design';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import { discoveryUrl, howToUrl } from '@/config/utils';

/**
 * The header navigation. Collections leads to discovery, as in the header of
 * every Open Data Hub app; the other entries are the databrowser's own.
 */
export function useSiteNav() {
  const { t } = useI18n();
  const route = useRoute();
  return computed<NavItem[]>(() => [
    { label: t('header.nav.collections'), href: discoveryUrl },
    {
      label: t('header.nav.about'),
      to: '/about',
      current: route.path === '/about',
    },
    { label: t('header.nav.howTo'), href: howToUrl },
  ]);
}
