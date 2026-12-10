<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- The Filters panel of a tab: a column, an operator its type takes and a
value per filter. Columns and operators of a filter apply as they change,
typed values on Filter or Enter. A new filter stays here, out of the
address, until Filter applies it complete. On a phone, where the panel covers
the list, Filter closes it to show what matched -->
<template>
  <ToolBoxSectionLabel>
    <span class="mr-4 text-base" data-test="transit-matched">
      <span class="text-black">{{ matchedText }}</span>
      <span class="text-dialog"
        >&nbsp;{{ t('datasets.listView.outOf') }}&nbsp;</span
      >
      <span class="text-black">{{
        countText(t, locale, type.count, false)
      }}</span>
    </span>
    <ResetAllFilters @reset-all-filters="emit('update', [])" />
  </ToolBoxSectionLabel>

  <form
    class="flex flex-col gap-3 p-2 text-sm"
    data-test="transit-filters"
    data-tour="transit-filters"
    @submit.prevent="apply"
  >
    <fieldset
      v-for="({ filter, column, index }, n) in entries"
      :key="index < 0 ? 'draft' : `${filter.column}-${index}`"
      class="flex flex-col gap-2 rounded-sm border border-gray-300 bg-white p-2"
      data-test="transit-filter"
      data-tour="transit-filter"
    >
      <legend class="sr-only">
        {{ t('viewers.transit.filters.legend', { n: n + 1 }) }}
      </legend>
      <div class="flex items-end gap-2">
        <ToolBoxField
          v-slot="{ id }"
          :label="t('viewers.transit.filters.column')"
          secondary
          class="min-w-0 basis-1/2"
        >
          <SelectCustom
            :id="id"
            :model-value="filter.column"
            :options="columnOptions"
            :size="SelectSize.sm"
            :z-index="30"
            @update:model-value="setColumn(index, String($event))"
          />
        </ToolBoxField>
        <ToolBoxField
          v-slot="{ id }"
          :label="t('viewers.transit.filters.operator')"
          secondary
          class="min-w-0 basis-1/2"
        >
          <SelectCustom
            :id="id"
            :model-value="filter.operator"
            :options="operatorOptions(column)"
            :size="SelectSize.sm"
            :z-index="30"
            @update:model-value="setOperator(index, String($event))"
          />
        </ToolBoxField>
        <button
          type="button"
          class="shrink-0 rounded-sm p-1 text-delete focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:outline-hidden"
          :aria-label="t('viewers.transit.filters.remove', { n: n + 1 })"
          @click="remove(index)"
        >
          <IconDelete aria-hidden="true" />
        </button>
      </div>
      <TransitFilterValue
        v-if="!takesNoValue(filter.operator)"
        :column="column"
        :model-value="filter.value"
        @update:model-value="setValue(index, $event)"
      />
    </fieldset>

    <div class="flex justify-between gap-2">
      <ButtonCustom
        type="submit"
        class="flex items-center gap-2 px-2.5 py-1.5"
        :size="Size.xs"
        :variant="Variant.solid"
        data-test="transit-filter-apply"
      >
        <IconFilter aria-hidden="true" />
        {{
          t(
            'datasets.listView.toolBox.searchAndFilter.otherFilters.filterInputButton'
          )
        }}
      </ButtonCustom>
      <ButtonCustom
        class="flex items-center gap-2 p-2 py-1 font-semibold"
        :size="Size.xs"
        :variant="Variant.soft"
        :disabled="columns.length === 0 || draft != null"
        data-test="transit-filter-add"
        data-tour="transit-filter-add"
        @click="add"
      >
        <IconAdd class="size-3" aria-hidden="true" />
        {{
          t(
            'datasets.listView.toolBox.searchAndFilter.otherFilters.addNewFilter'
          )
        }}
      </ButtonCustom>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import ButtonCustom from '@/components/button/ButtonCustom.vue';
import { Size, Variant } from '@/components/button/types';
import IconAdd from '@/components/svg/IconAdd.vue';
import IconDelete from '@/components/svg/IconDelete.vue';
import IconFilter from '@/components/svg/IconFilter.vue';
import SelectCustom from '@/components/select/SelectCustom.vue';
import { SelectSize } from '@/components/select/types';
import ResetAllFilters from '../../datasets/ui/tableView/filter/ResetAllFilters.vue';
import ToolBoxField from '../../datasets/ui/toolBox/ToolBoxField.vue';
import ToolBoxSectionLabel from '../../datasets/ui/toolBox/ToolBoxSectionLabel.vue';
import { useCloseOnPhone } from '../../datasets/ui/toolBox/useCloseOnPhone';
import {
  isFilterOperator,
  takesNoValue,
  type ColumnDescriptor,
  type Filter,
  type TypeDescriptor,
} from './api/types';
import {
  draftFilter,
  isApplied,
  operatorLabel,
  operatorsFor,
} from './operators';
import { countText } from './present';
import TransitFilterValue from './TransitFilterValue.vue';

const props = defineProps<{
  filters: Filter[];
  type: TypeDescriptor;
  matched?: number;
  estimated: boolean;
  draft?: Filter;
}>();

const emit = defineEmits<{
  update: [Filter[]];
  'update:draft': [Filter | undefined];
}>();

const { t, locale } = useI18n();
const { closeOnPhone } = useCloseOnPhone();

const matchedText = computed(() =>
  props.matched == null
    ? '–'
    : countText(t, locale.value, props.matched, props.estimated)
);

// Values typed into the filters of the address, by index, until applied
const typed = reactive<Record<number, string>>({});
watch(
  () => props.filters,
  () => Object.keys(typed).forEach((k) => delete typed[Number(k)])
);

const columns = computed(() => props.type.columns.filter((c) => c.filterable));

const columnOptions = computed(() =>
  columns.value.map((c) => ({ label: c.title ?? c.name, value: c.name }))
);

const operatorOptions = (column: ColumnDescriptor) =>
  operatorsFor(column, props.type).map((op) => ({
    label: t(operatorLabel(op)),
    value: op,
  }));

const withTyped = () =>
  props.filters.map((f, i) => ({ ...f, value: typed[i] ?? f.value }));

// The filters with their columns, the draft last with index -1; the list
// keeps only filters of filterable columns, so each finds its column
const entries = computed(() =>
  [
    ...withTyped().map((filter, index) => ({ filter, index })),
    ...(props.draft == null ? [] : [{ filter: props.draft, index: -1 }]),
  ].flatMap(({ filter, index }) => {
    const column = columns.value.find((c) => c.name === filter.column);
    return column == null ? [] : [{ filter, column, index }];
  })
);

const set = (index: number, patch: Partial<Filter>) => {
  if (index < 0 && props.draft != null) {
    emit('update:draft', { ...props.draft, ...patch });
  } else {
    emit(
      'update',
      withTyped().map((f, i) => (i === index ? { ...f, ...patch } : f))
    );
  }
};

const setColumn = (index: number, name: string) => {
  const column = columns.value.find((c) => c.name === name);
  if (column != null) set(index, draftFilter(column, props.type));
};

const setOperator = (index: number, operator: string) => {
  if (isFilterOperator(operator)) set(index, { operator });
};

const setValue = (index: number, value: string) => {
  if (index < 0) set(index, { value });
  else typed[index] = value;
};

const remove = (index: number) =>
  index < 0
    ? emit('update:draft', undefined)
    : emit(
        'update',
        withTyped().filter((_, i) => i !== index)
      );

const apply = () => {
  const draft =
    props.draft != null && isApplied(props.draft) ? props.draft : undefined;
  emit('update', [
    ...withTyped().filter(isApplied),
    ...(draft == null ? [] : [draft]),
  ]);
  if (draft != null) emit('update:draft', undefined);
  closeOnPhone();
};

const add = () =>
  emit('update:draft', draftFilter(columns.value[0], props.type));
</script>
