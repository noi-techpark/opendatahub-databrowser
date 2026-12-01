<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A choice a state of the panel offers: a station type, a filter to remove -->
<template>
  <button
    type="button"
    class="rounded-sm border border-gray-300 bg-white px-2.5 py-1.5 text-left text-sm font-semibold hover:border-green-500 hover:bg-gray-50"
  >
    <slot />
  </button>
</template>
