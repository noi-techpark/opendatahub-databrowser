<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The databrowser's controls in the site header, before the request link
and sign-in the shell draws: the running downloads, and, as in the header of
discovery, the console for a signed-in person -->
<template>
  <Button
    v-if="tour"
    variant="ghost"
    :size="placement === 'bar' ? 'sm' : undefined"
    :block="placement === 'menu'"
    :href="whatsNewHref"
    data-test="header-whats-new"
  >
    {{ t('header.whatsNew') }}
  </Button>
  <DownloadMenu
    v-if="hasDownloads"
    :width-classes="placement === 'bar' ? ['lg:w-[300px]'] : ['w-full']"
  />
  <span
    v-if="session.unconfigured"
    class="text-ui text-ink-muted"
    data-test="sign-in-not-configured"
    >{{ t('auth.signInUnavailable') }}</span
  >
  <template v-if="session.signedIn">
    <Button
      v-if="consoleUrl"
      :size="placement === 'bar' ? 'sm' : undefined"
      :block="placement === 'menu'"
      :href="consoleUrl"
      data-test="header-console"
    >
      {{ t('header.console') }}
    </Button>
    <Button
      v-if="placement === 'menu'"
      variant="ghost"
      block
      data-test="header-sign-out"
      @click="session.signOut()"
    >
      {{ t('auth.signOut') }}
    </Button>
  </template>
</template>

<script setup lang="ts">
import { Button } from 'opendatahub-vue-design';
import { computed, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import DownloadMenu from '@/components/download/DownloadMenu.vue';
import { consoleUrl, discoveryUrl } from '@/config/utils';
import { useDownloadStore } from '@/domain/download/downloadStore';
import { useHeaderSession } from '@/domain/auth/useHeaderSession';
import { whatsNewEntry } from '@/domain/tour/entry';
import { useTourRunner } from '@/domain/tour/tourRunner';

defineProps<{ placement: 'bar' | 'menu' }>();

const { t } = useI18n();
const session = reactive(useHeaderSession());
const downloads = useDownloadStore();
const hasDownloads = computed(() => downloads.downloads.length > 0);
// Every tour starts at discovery's first step, where its first-visit prompt is
const tour = useTourRunner();
const whatsNewHref = tour?.href(
  new URL(whatsNewEntry.url, `${discoveryUrl}/`).href,
  whatsNewEntry
);
</script>
