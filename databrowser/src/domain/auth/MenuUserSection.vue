<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <div v-if="auth.isAuthenticated">
    <!-- Mobile view -->
    <div class="flex flex-col items-start gap-y-4 md:hidden">
      <HeaderExternalLink :href="profileUrl()" data-test="user-profile-link">
        {{ t('auth.profile') }}
      </HeaderExternalLink>
      <HeaderButton data-test="user-profile-logout" @click="onLogout">
        {{ t('auth.logout') }}
      </HeaderButton>
    </div>
    <!-- Desktop view -->
    <PopoverCustom class="hidden md:flex">
      <template #trigger>
        <PopoverCustomButton class="rounded-sm focus-visible:outline-offset-2">
          <ProfileButton :username="auth.user?.name" />
        </PopoverCustomButton>
      </template>
      <template #container>
        <PopoverCustomPanel class="mt-1 w-56" :has-close-button="false">
          <ExternalLink
            :href="profileUrl()"
            data-test="user-profile-link"
            tone="text"
            variant="no-underline"
            class="flex w-full p-4 hover:bg-gray-50"
          >
            {{ t('auth.profile') }}
          </ExternalLink>
          <PopoverContentDivider />
          <button
            class="flex w-full rounded-sm p-4 hover:bg-gray-50 focus-visible:outline-offset-2"
            data-test="user-profile-logout"
            @click="onLogout"
          >
            {{ t('auth.logout') }}
          </button>
        </PopoverCustomPanel>
      </template>
    </PopoverCustom>
  </div>
  <div
    v-else-if="auth.signIn === 'unavailable' || auth.signIn === 'unconfigured'"
    class="flex flex-col items-start gap-x-5 gap-y-4 md:flex-row md:items-center"
    data-test="sign-in-unavailable"
  >
    <HeaderButton
      v-if="auth.signIn === 'unavailable'"
      data-test="sign-in-retry"
      @click="onRetry"
    >
      {{ t('auth.signInRetry') }}
    </HeaderButton>
    <span v-else class="text-gray-500" data-test="sign-in-not-configured">
      {{ t('auth.signInUnavailable') }}
    </span>
  </div>
  <div
    v-else
    data-test="sign-in-anonymous"
    class="flex flex-col items-start gap-x-5 gap-y-4 md:flex-row md:items-center"
  >
    <HeaderButton class="md:hidden" @click="onLogin">{{
      t('auth.login')
    }}</HeaderButton>
    <HeaderButton class="md:hidden" @click="onRegister">{{
      t('auth.register')
    }}</HeaderButton>
    <PopoverCustom class="hidden h-8 md:flex">
      <template #trigger>
        <PopoverCustomButton class="rounded-sm focus-visible:outline-offset-2">
          <ProfileButton />
        </PopoverCustomButton>
      </template>
      <template #container>
        <PopoverCustomPanel class="mt-1 w-56" :has-close-button="false">
          <button
            class="flex w-full rounded-sm p-4 hover:bg-gray-50 focus-visible:outline-offset-2"
            @click="onLogin"
          >
            {{ t('auth.login') }}
          </button>
          <PopoverContentDivider />
          <button
            class="flex w-full rounded-sm p-4 hover:bg-gray-50 focus-visible:outline-offset-2"
            @click="onRegister"
          >
            {{ t('auth.register') }}
          </button>
        </PopoverCustomPanel>
      </template>
    </PopoverCustom>
  </div>
</template>

<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query';
import { useI18n } from 'vue-i18n';
import HeaderButton from '../../components/header/HeaderButton.vue';
import HeaderExternalLink from '../../components/header/HeaderExternalLink.vue';
import ExternalLink from '../../components/link/ExternalLink.vue';
import PopoverContentDivider from '../../components/popover/PopoverContentDivider.vue';
import PopoverCustom from '../../components/popover/PopoverCustom.vue';
import PopoverCustomButton from '../../components/popover/PopoverCustomButton.vue';
import PopoverCustomPanel from '../../components/popover/PopoverCustomPanel.vue';
import { signIn } from './keycloak';
import ProfileButton from './ProfileButton.vue';
import { useAuth } from './store/auth';

const { t } = useI18n();

const auth = useAuth();
const queryClient = useQueryClient();

function onLogin() {
  signIn.login();
}

function onRegister() {
  signIn.register();
}

function onLogout() {
  signIn.logout();
}

async function onRetry() {
  await signIn.init();
  if (auth.isAuthenticated) {
    queryClient.invalidateQueries();
  }
}

function profileUrl() {
  return signIn.accountUrl();
}
</script>
