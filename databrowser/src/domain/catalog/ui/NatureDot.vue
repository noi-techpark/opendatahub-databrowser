<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The mark of a distribution's nature beside its name: a round accent dot
for realtime data, a muted square for the rest -->
<template>
  <span
    class="inline-block size-2 shrink-0"
    :class="nature === 'realtime' ? 'rounded-full bg-accent' : 'bg-ink-subtle'"
    aria-hidden="true"
  ></span>
</template>

<script setup lang="ts">
defineProps<{ nature: string }>();
</script>
