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
  decodeFilter,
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

// How a reference leads to a type. A key of one column is an entity id as
// it is. With several columns, a reference holds the first key value: the
// entity it names, when the type resolves a partial key (a NeTEx line, the
// version valid now), else the tab filtered to it (calendar_dates)
export const opensAsList = (types: TypeDescriptor[], type: string) => {
  const target = types.find((x) => x.name === type);
  return target != null && target.key.length > 1 && !target.partialKey;
};

// The id of an entity keyed by several columns joins their values with `~`,
// each with `%` and `~` escaped, so a first key value alone is escaped too
const partialKeyId = (value: string) =>
  value.replaceAll('%', '%25').replaceAll('~', '%7E');

export const useTransitLocations = (distribution: Ref<string>) => {
  const listLocation = (state: Partial<TransitListState>) =>
    computeCatalogTableLocation(
      distribution.value,
      toQueryRecord(transitListSchema.write(state))
    );

  const recordLocation = (type: string, id: string) =>
    computeCatalogRecordLocation(distribution.value, recordIdOf(type, id));

  // The service names the filter that lists a referrer's entities
  const referrerLocation = (referrer: Referrer) => {
    const filter = decodeFilter(referrer.filter);
    return filter == null
      ? undefined
      : listLocation({ tab: referrer.type, f: [filter] });
  };

  const filteredLocation = (target: TypeDescriptor, value: string) =>
    listLocation({
      tab: target.name,
      f: [{ column: target.key[0], operator: 'eq', value }],
    });

  // A reference the service resolved: its id is an entity id, the first key
  // value of a type that opens as a list
  const entityLocation = (
    types: TypeDescriptor[],
    type: string,
    id: string
  ) => {
    const target = types.find((x) => x.name === type);
    return target != null && opensAsList(types, type)
      ? filteredLocation(target, id)
      : recordLocation(type, id);
  };

  // A reference value as a row holds it, a first key value never split
  const valueLocation = (
    types: TypeDescriptor[],
    type: string,
    value: string
  ) => {
    const target = types.find((x) => x.name === type);
    if (target == null || target.key.length === 1) {
      return recordLocation(type, value);
    }
    return target.partialKey
      ? recordLocation(type, partialKeyId(value))
      : filteredLocation(target, value);
  };

  return {
    listLocation,
    recordLocation,
    referrerLocation,
    entityLocation,
    valueLocation,
  };
};
