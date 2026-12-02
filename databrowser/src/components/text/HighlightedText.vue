<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- A text with the parts a search found in bold and underlined, never a
fill, so a found row reads like any other -->
<template>
  <span
    ><template v-for="(part, i) in parts" :key="i"
      ><mark
        v-if="part.match"
        class="bg-transparent font-bold text-inherit underline underline-offset-2"
        data-test="highlight"
        >{{ part.text }}</mark
      ><template v-else>{{ part.text }}</template></template
    ></span
  >
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { highlightParts } from '@/components/utils/searchTerm';

const props = defineProps<{
  text: string;
  words: readonly string[];
  // Words of the text a search does not find, as its nature in a title
  skip?: ReadonlySet<string>;
}>();

const parts = computed(() =>
  highlightParts(props.text, props.words, props.skip)
);
</script>
