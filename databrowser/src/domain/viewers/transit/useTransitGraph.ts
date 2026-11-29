// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { toQueryRecord } from 'opendatahub-vue-design/url-state';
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
import { readCondition } from './api/where';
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

// A NeTEx node, a type with its element's XML
export const isNodeType = (type: TypeDescriptor) =>
  type.columns.some((c) => c.type === 'xml');

// A node is served by its document id with `%` and `@` escaped, as `@` marks
// the repeats of an id
const nodeId = (value: string) =>
  value.replaceAll('%', '%25').replaceAll('@', '%40');

export const useTransitLocations = (distribution: Ref<string>) => {
  const listLocation = (state: Partial<TransitListState>) =>
    computeCatalogTableLocation(
      distribution.value,
      toQueryRecord(transitListSchema.write(state))
    );

  const recordLocation = (type: string, id: string) =>
    computeCatalogRecordLocation(distribution.value, recordIdOf(type, id));

  // The service names the condition that lists a referrer's entities
  const referrerLocation = (referrer: Referrer) => {
    const filter = readCondition(referrer.where);
    return filter == null
      ? undefined
      : listLocation({ tab: referrer.type, f: [filter] });
  };

  const filteredLocation = (target: TypeDescriptor, value: string) =>
    listLocation({
      tab: target.name,
      f: [{ column: target.key[0], operator: 'eq', value }],
    });

  // A reference the service resolved, or a node's parent: its id is the one
  // an entity is served by, the first key value of a type that opens as a
  // list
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

  // A reference value as the document has it, a first key value never
  // split, as a row's reference columns and an ambiguous reference hold it
  const valueLocation = (
    types: TypeDescriptor[],
    type: string,
    value: string
  ) => {
    const target = types.find((x) => x.name === type);
    if (target == null) return recordLocation(type, value);
    if (target.key.length === 1) {
      return recordLocation(type, isNodeType(target) ? nodeId(value) : value);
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
