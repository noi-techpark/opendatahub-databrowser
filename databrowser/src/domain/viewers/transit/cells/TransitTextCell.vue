<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A plain value of an archive in a table cell: a long one, such as the
365 digits of a calendar, takes a few lines and ends in an ellipsis, with the
whole value in the tooltip and on the record's page -->
<template>
  <span class="line-clamp-4 wrap-anywhere" :title="text">{{ text }}</span>
</template>

<script setup lang="ts">
// Absent while a configured table shows its loading rows
defineProps<{ text?: string }>();
</script>
