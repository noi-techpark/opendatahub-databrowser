<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- Every page is framed by the design system's site shell, the full-width
header of every Open Data Hub app. A `fill` page (a map, a table, the charts)
is as tall as the window and scrolls inside itself, never the window, so
absolutely placed content, as a visually hidden table, scrolls with it; the
other pages grow with their text and end with the footer -->
<template>
  <SiteShell
    :fill="fill"
    :product-name="t('header.productName')"
    :nav-items="navItems"
    home-href="/"
    :logo-alt="t('header.brand')"
    :logo-href="websiteUrl"
    :menu-label="t('header.menu')"
    :nav-label="t('header.navigation')"
    :skip-label="t('header.skipToContent')"
    :close-label="t('header.close')"
    :user="session.user.value"
    :account-href="session.accountHref()"
    :account-label="t('header.account')"
    :sign-out-label="t('auth.signOut')"
    :profile-label="t('auth.profile')"
    :request-link="{ label: t('header.sendRequest'), href: requestHref }"
    :sign-in-link="session.signInLink.value"
    :register-link="session.registerLink.value"
    @sign-in="session.signIn()"
    @register="session.register()"
    @sign-out="session.signOut()"
  >
    <template v-if="envBadge" #environment>
      <EnvironmentTag :label="t('header.environment')">{{
        envBadge
      }}</EnvironmentTag>
    </template>
    <template #header-actions="{ placement }">
      <SiteHeaderActions :placement="placement" />
    </template>
    <template v-if="alert.isOpen.value && alert.options.value" #notices>
      <AlertInfo
        :title="alert.options.value.title"
        :content="alert.options.value.content"
        @close="alert.close()"
      />
    </template>
    <slot></slot>
    <template v-if="!fill" #footer>
      <AppFooter />
    </template>
  </SiteShell>
</template>

<script setup lang="ts">
import { EnvironmentTag, SiteShell } from 'opendatahub-vue-design';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AlertInfo from '@/components/alert/AlertInfo.vue';
import { helpEmail, websiteUrl } from '@/config/utils';
import { useHeaderSession } from '@/domain/auth/useHeaderSession';
import AppFooter from './AppFooter.vue';
import SiteHeaderActions from './SiteHeaderActions.vue';
import { useHeaderAlert } from './useHeaderAlert';
import { useSiteNav } from './useSiteNav';

withDefaults(defineProps<{ fill?: boolean }>(), { fill: false });

const { t } = useI18n();
const navItems = useSiteNav();
const session = useHeaderSession();
const alert = useHeaderAlert();

const envBadge = import.meta.env.VITE_APP_ENV_BADGE;

const requestHref = computed(
  () =>
    `mailto:${helpEmail}?subject=${encodeURIComponent(t('header.requestSubject'))}`
);
</script>
