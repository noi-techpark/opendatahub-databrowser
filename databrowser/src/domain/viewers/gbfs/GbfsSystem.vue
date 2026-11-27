<!--
SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<!-- What the system says about itself, in the facts list of the series
page; a part the system does not publish says so -->
<template>
  <ContentAlignmentX class="flex flex-col gap-4 py-4" data-test="gbfs-system">
    <section class="flex flex-col gap-2">
      <h3 class="font-semibold">{{ t('viewers.gbfs.system.title') }}</h3>
      <FactList v-if="facts.length > 0" :facts="facts" />
      <p v-else class="text-sm text-gray-700">
        {{ t('viewers.gbfs.system.none', { file: 'system_information' }) }}
      </p>
    </section>

    <section class="flex flex-col gap-2">
      <h3 class="font-semibold">
        {{ t('viewers.gbfs.system.vehicleTypes') }}
        <span class="font-normal text-gray-700"
          >· {{ gbfs.vehicleTypes.length }}</span
        >
      </h3>
      <div
        v-if="gbfs.vehicleTypes.length > 0"
        class="-mx-4 flex min-w-0 flex-col md:mx-0"
      >
        <TableContent
          :rows="typeRecords"
          :cols="typeCols"
          :show-detail="false"
        />
      </div>
      <p v-else class="text-sm text-gray-700">
        {{ t('viewers.gbfs.system.none', { file: 'vehicle_types' }) }}
      </p>
    </section>

    <section class="flex flex-col gap-2">
      <h3 class="font-semibold">{{ t('viewers.gbfs.system.pricing') }}</h3>
      <ul v-if="gbfs.pricing.length > 0" class="flex flex-col gap-2 text-sm">
        <li v-for="plan in gbfs.pricing" :key="plan.id">
          <b>{{ plan.name ?? plan.id }}</b> · {{ plan.price ?? '–' }}
          <p class="text-gray-700">{{ plan.description }}</p>
        </li>
      </ul>
      <p v-else class="text-sm text-gray-700">
        {{ t('viewers.gbfs.system.noPricing') }}
      </p>
    </section>

    <section class="flex flex-col gap-2 md:flex-row md:gap-12">
      <div class="flex flex-col gap-2">
        <h3 class="font-semibold">{{ t('viewers.gbfs.system.hours') }}</h3>
        <ul class="text-sm">
          <li v-for="(hours, index) in gbfs.hours" :key="index">
            {{
              t('viewers.gbfs.system.hoursOf', {
                days: hours.days.join(', '),
                start: hours.start ?? '–',
                end: hours.end ?? '–',
                users: hours.userTypes.join(', '),
              })
            }}
          </li>
          <li v-if="gbfs.hours.length === 0" class="text-gray-700">
            {{ t('viewers.gbfs.system.notPublished') }}
          </li>
        </ul>
      </div>
      <div class="flex flex-col gap-2">
        <h3 class="font-semibold">{{ t('viewers.gbfs.system.regions') }}</h3>
        <ul class="text-sm">
          <li v-for="region in gbfs.regions" :key="region.id">
            {{ region.name ?? region.id }}
            <code class="font-mono text-xs text-gray-700">{{ region.id }}</code>
          </li>
          <li v-if="gbfs.regions.length === 0" class="text-gray-700">
            {{ t('viewers.gbfs.system.notPublished') }}
          </li>
        </ul>
      </div>
    </section>
  </ContentAlignmentX>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ContentAlignmentX from '@/components/content/ContentAlignmentX.vue';
import { CellComponent } from '../../cellComponents/types';
import TableContent from '../../datasets/ui/tableView/TableContent.vue';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import FactList from '../../live/ui/FactList.vue';
import { column } from './columns';
import type { Gbfs } from './gbfs';

const props = defineProps<{ gbfs: Gbfs }>();

const { t } = useI18n();

const facts = computed(() =>
  props.gbfs.system.map((fact) => ({
    ...fact,
    label: t(`viewers.gbfs.system.facts.${fact.key}`),
  }))
);

const typeCols = computed(() =>
  (
    [
      ['type', 'id', 'w-28'],
      ['name', 'nameText', 'w-36'],
      ['form', 'formFactor', 'w-28'],
      ['propulsion', 'propulsion', 'w-36'],
      ['range', 'rangeText', 'w-24'],
    ] as const
  ).map(([title, key, className]) =>
    column(
      t(`viewers.gbfs.system.types.${title}`),
      CellComponent.StringCell,
      { text: key },
      className
    )
  )
);

const typeRecords = computed(() =>
  computeRecordRows(
    typeCols.value,
    props.gbfs.vehicleTypes.map((type) => ({
      ...type,
      nameText: type.name ?? '–',
      rangeText:
        type.maxRange == null
          ? '–'
          : t('viewers.gbfs.km', { km: (type.maxRange / 1000).toFixed(1) }),
    })),
    (type) => type.id
  )
);
</script>
