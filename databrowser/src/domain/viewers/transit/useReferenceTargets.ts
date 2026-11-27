// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { skipToken, useQuery } from '@tanstack/vue-query';
import { computed, type Ref } from 'vue';
import { transitGraphApi } from './api/transitGraphApi';
import type { EntityPage, TypeDescriptor } from './api/types';
import { targetsOf, type TargetLocation } from './listConfig';
import { useTransitLocations } from './useTransitGraph';

// More distinct values on one page stay text
export const maxResolved = 25;

const keyOf = (column: string, value: string) => `${column}\u0000${value}`;

interface Sample {
  column: string;
  value: string;
  row: string;
}

// The type each sampled value resolves to; a failed or unresolved read
// leaves its value out
const resolveTargets = async (
  distribution: string,
  type: string,
  samples: Sample[]
) => {
  const answers = await Promise.allSettled(
    samples.map((s) => transitGraphApi.refs(distribution, type, s.row))
  );
  const targets = new Map<string, string>();
  answers.forEach((answer, i) => {
    const { column, value } = samples[i];
    const ref =
      answer.status === 'fulfilled'
        ? answer.value.refs.find((r) => r.column === column)
        : undefined;
    if (ref?.type != null) targets.set(keyOf(column, value), ref.type);
  });
  return targets;
};

// Where the references of a page lead. A column with one target type in the
// archive leads there. A column with several (trips.service_id: calendar or
// calendar_dates) leads where the service resolves it: the references of
// one row per distinct value, since the target depends on the value alone
export const useReferenceTargets = (
  distribution: Ref<string>,
  types: Ref<TypeDescriptor[]>,
  present: Ref<TypeDescriptor[]>,
  type: Ref<TypeDescriptor | undefined>,
  page: Ref<EntityPage | undefined>
) => {
  const { entityLocation } = useTransitLocations(distribution);

  // One row per distinct value of a column with several targets
  const samples = computed(() => {
    const ambiguous = (type.value?.columns ?? []).filter(
      (c) => targetsOf(c, present.value).length > 1
    );
    const rows = new Map<string, Sample>();
    (page.value?.items ?? []).forEach((row) =>
      ambiguous.forEach((c) => {
        const value = row[c.name];
        if (value == null || value === '') return;
        const key = keyOf(c.name, value);
        if (!rows.has(key)) {
          rows.set(key, { column: c.name, value, row: row._id });
        }
      })
    );
    return [...rows.values()].slice(0, maxResolved);
  });

  const resolved = useQuery(() => {
    const current = type.value;
    const rows = samples.value;
    return {
      queryKey: [
        'transit-graph',
        distribution.value,
        'targets',
        current?.name,
        rows,
      ],
      queryFn:
        current == null || rows.length === 0
          ? skipToken
          : () => resolveTargets(distribution.value, current.name, rows),
      retry: false,
      staleTime: 5 * 60_000,
    };
  });

  const targetLocation = computed<TargetLocation>(() => (column, id) => {
    const targets = targetsOf(column, present.value);
    const target =
      targets.length === 1
        ? targets[0]
        : resolved.data.value?.get(keyOf(column.name, id));
    return target == null ? undefined : entityLocation(types.value, target, id);
  });

  return { targetLocation };
};
