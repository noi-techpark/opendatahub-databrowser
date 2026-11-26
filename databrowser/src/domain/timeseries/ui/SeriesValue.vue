<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
  <span
    v-if="kind === 'number'"
    class="tabular-nums"
    data-test="series-value"
    data-kind="number"
    >{{
      withUnit
        ? formatValue(value as number, unit, locale)
        : formatNumber(value as number, locale)
    }}</span
  >
  <TagCustom
    v-else-if="kind === 'string'"
    :text="String(value)"
    type="yellow"
    size="xs"
    has-dot
    data-test="series-value"
    data-kind="string"
  />
  <code
    v-else-if="kind === 'json'"
    class="block max-w-48 truncate font-mono text-xs"
    :title="json"
    data-test="series-value"
    data-kind="json"
    >{{ json }}</code
  >
  <span v-else aria-hidden="true">–</span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import TagCustom from '@/components/tag/TagCustom.vue';
import { formatNumber, formatValue } from '@/components/chart/labels';
import { ValueKind } from '../valueKinds';

const props = withDefaults(
  defineProps<{
    value: unknown;
    kind?: ValueKind;
    unit?: string;
    // The unit next to a number; a table with a unit column leaves it out
    withUnit?: boolean;
  }>(),
  { kind: undefined, unit: '', withUnit: false }
);

const { locale } = useI18n();

const json = computed(() =>
  props.kind === 'json' ? JSON.stringify(props.value) : ''
);
</script>
