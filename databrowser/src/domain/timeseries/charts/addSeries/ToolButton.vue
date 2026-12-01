<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A small action on a list: select all, clear -->
<template>
  <button
    type="button"
    class="h-8 rounded-sm border border-gray-300 bg-white px-2.5 text-sm font-semibold hover:bg-gray-50 disabled:cursor-default disabled:opacity-50"
  >
    <slot />
  </button>
</template>
