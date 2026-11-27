// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { skipToken, useQuery } from '@tanstack/vue-query';
import { computed, type Ref } from 'vue';
import { transitGraphApi } from './api/transitGraphApi';
import type { ColumnDescriptor, EntityPage, TypeDescriptor } from './api/types';
import { targetsOf, type TargetLocation } from './listConfig';
import { isNodeType, useTransitLocations } from './useTransitGraph';

// More distinct values on one page stay text
export const maxResolved = 25;

const keyOf = (column: string, value: string) => `${column}\u0000${value}`;

interface Sample {
  column: string;
  value: string;
  row: string;
}

// The entity each sampled value resolves to; a failed or unresolved read
// leaves its value out
const resolveTargets = async (
  distribution: string,
  type: string,
  samples: Sample[]
) => {
  const answers = await Promise.allSettled(
    samples.map((s) => transitGraphApi.refs(distribution, type, s.row))
  );
  const targets = new Map<string, { type: string; id: string }>();
  answers.forEach((answer, i) => {
    const { column, value } = samples[i];
    const ref =
      answer.status === 'fulfilled'
        ? answer.value.refs.find((r) => r.column === column)
        : undefined;
    if (ref?.type != null) {
      targets.set(keyOf(column, value), { type: ref.type, id: ref.id });
    }
  });
  return targets;
};

// Where the references of a page lead. A column with one target type in the
// archive leads there by its value. The service resolves the others, through
// the references of one row per distinct value, since the target depends on
// the value alone: a column with several target types (trips.service_id:
// calendar or calendar_dates), and one whose target resolves a partial key
// (a NeTEx line_ref names its version only through /refs)
export const useReferenceTargets = (
  distribution: Ref<string>,
  types: Ref<TypeDescriptor[]>,
  present: Ref<TypeDescriptor[]>,
  type: Ref<TypeDescriptor | undefined>,
  page: Ref<EntityPage | undefined>
) => {
  const { entityLocation, valueLocation } = useTransitLocations(distribution);

  const needsService = (column: ColumnDescriptor) => {
    const targets = targetsOf(column, present.value);
    return (
      targets.length > 1 ||
      present.value.some((x) => x.name === targets[0] && x.partialKey)
    );
  };

  // One row per distinct value of a column the service resolves
  const samples = computed(() => {
    const ambiguous = (type.value?.columns ?? []).filter(needsService);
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

  // A value the service could not resolve keeps its one target type, else
  // stays text
  const targetLocation = computed<TargetLocation>(() => (column, value) => {
    const resolvedTo = resolved.data.value?.get(keyOf(column.name, value));
    if (resolvedTo != null) {
      return entityLocation(types.value, resolvedTo.type, resolvedTo.id);
    }
    const targets = targetsOf(column, present.value);
    if (targets.length !== 1) return undefined;
    // A node's parent holds the id its parent node is served by
    const served =
      column.name === 'parent' && type.value != null && isNodeType(type.value);
    return served
      ? entityLocation(types.value, targets[0], value)
      : valueLocation(types.value, targets[0], value);
  });

  return { targetLocation };
};
