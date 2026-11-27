// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { toQueryRecord } from '@odh/design-system/url-state';
import { useQuery } from '@tanstack/vue-query';
import { storeToRefs } from 'pinia';
import { computed, type Ref } from 'vue';
import { useCatalogContextStore } from '../../catalog/catalogContextStore';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from '../../catalog/catalogLocation';
import { transitGraphApi } from './api/transitGraphApi';
import type { Referrer, TypeDescriptor } from './api/types';
import { presentTypes } from './listConfig';
import {
  recordIdOf,
  transitListSchema,
  type TransitListState,
} from './urlState';

export const useDistributionId = () => {
  const { distributionId } = storeToRefs(useCatalogContextStore());
  return computed(() => distributionId.value ?? '');
};

export const useGraphVersion = (distribution: Ref<string>) => {
  const graph = useQuery({
    queryKey: computed(() => ['transit-graph', distribution.value, 'graph']),
    queryFn: () => transitGraphApi.graph(distribution.value),
    enabled: computed(() => distribution.value !== ''),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const present = computed(() => presentTypes(graph.data.value?.types ?? []));
  const titleOf = (name: string) =>
    graph.data.value?.types.find((type) => type.name === name)?.title ?? name;
  return { graph, present, titleOf };
};

// A referrer through the reference list of an untyped node is found with
// `has`, through a typed column with `eq`
const referrerOperator = (types: TypeDescriptor[], referrer: Referrer) =>
  types
    .find((type) => type.name === referrer.type)
    ?.columns.find((c) => c.name === referrer.column)?.type === 'refs'
    ? 'has'
    : 'eq';

// A type keyed by several columns, as calendar_dates by service and date
export const keyedBySeveral = (types: TypeDescriptor[], type: string) =>
  (types.find((x) => x.name === type)?.key.length ?? 0) > 1;

export const useTransitLocations = (distribution: Ref<string>) => {
  const listLocation = (state: Partial<TransitListState>) =>
    computeCatalogTableLocation(
      distribution.value,
      toQueryRecord(transitListSchema.write(state))
    );

  const recordLocation = (type: string, id: string) =>
    computeCatalogRecordLocation(distribution.value, recordIdOf(type, id));

  const referrerLocation = (
    types: TypeDescriptor[],
    referrer: Referrer,
    id: string
  ) =>
    listLocation({
      tab: referrer.type,
      f: [
        {
          column: referrer.column,
          operator: referrerOperator(types, referrer),
          value: id,
        },
      ],
    });

  // A reference names the first key column of a type keyed by several, as
  // service_id names the calendar dates of a service: it leads to their tab
  // filtered to it, an entity to its page
  const entityLocation = (
    types: TypeDescriptor[],
    type: string,
    id: string
  ) => {
    const key = types.find((x) => x.name === type)?.key[0];
    return key != null && keyedBySeveral(types, type)
      ? listLocation({
          tab: type,
          f: [{ column: key, operator: 'eq', value: id }],
        })
      : recordLocation(type, id);
  };

  return { listLocation, recordLocation, referrerLocation, entityLocation };
};
