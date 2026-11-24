// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { reactiveComputed } from '@vueuse/core';
import { MaybeRef, computed, toRefs, toValue } from 'vue';
import { DatasetPage } from '../../../routes';
import {
  computeCatalogRecordLocation,
  computeCatalogTableLocation,
} from '../../catalog/catalogLocation';
import { bboxQueryKey, distributionIdQueryKey } from '../../catalog/routeKeys';
import { computeRecordPathSegments } from './recordPath';
import { RecordId } from '../types';
import { DatasetDomain, DatasetPath, DatasetQuery } from '../config/types';
import { defaultLanguage } from '../language';
import { DatasetLocationRoute, DatasetLocations } from './types';

export const computeTableLocation = (
  domain: string | undefined,
  pathSegments: DatasetPath | undefined,
  query: DatasetQuery['raw'] | undefined = {}
): DatasetLocationRoute => {
  // Check if it is possible to compute the locations at all
  if (domain == null || pathSegments == null) {
    return {};
  }
  const distributionId = routeDistributionId(query);
  if (distributionId != null) {
    return computeCatalogTableLocation(
      distributionId,
      withoutDistributionId(query)
    );
  }
  return { params: { domain, pathSegments }, query, name: DatasetPage.TABLE };
};

// The distribution a location belongs to travels in the query
const routeDistributionId = (
  query: DatasetQuery['raw']
): string | undefined => {
  const value = query[distributionIdQueryKey];
  const first = Array.isArray(value) ? value[0] : value;
  return first == null || first === '' ? undefined : first;
};

const withoutDistributionId = (query: DatasetQuery['raw']) => {
  const rest = { ...query };
  delete rest[distributionIdQueryKey];
  return rest;
};

export const computeSingleRecordLocations = (
  domain: string | undefined,
  pathSegments: DatasetPath | undefined,
  query: DatasetQuery['raw'] | undefined = {},
  recordId?: RecordId
): Omit<DatasetLocations, 'tableLocation'> => {
  // Check if it is possible to compute the locations at all
  if (domain == null || pathSegments == null || recordId == null) {
    return {};
  }

  const params = {
    domain,
    pathSegments: computeRecordPathSegments(domain, pathSegments),
    id: recordId,
  };

  const singleRecordQuery = { ...query };
  delete singleRecordQuery[bboxQueryKey];

  if (domain === 'tourism') {
    delete singleRecordQuery['rawsort'];
    delete singleRecordQuery['rawfilter'];
    delete singleRecordQuery['pagenumber'];
    delete singleRecordQuery['pagesize'];
    if (query.language === defaultLanguage) {
      delete singleRecordQuery['language'];
    }
  } else if (domain === 'mobility') {
    delete singleRecordQuery['where'];
    delete singleRecordQuery['offset'];
    delete singleRecordQuery['limit'];
  }

  const singleRecordLocation = {
    params,
    query: singleRecordQuery,
  };

  // A distribution's record is read on the catalog route. Editing and the raw
  // view stay path routes that carry the distribution in their query
  const distributionId = routeDistributionId(query);
  const detailLocation =
    distributionId != null
      ? computeCatalogRecordLocation(
          distributionId,
          recordId,
          withoutDistributionId(singleRecordQuery)
        )
      : { ...singleRecordLocation, name: DatasetPage.DETAIL };

  return {
    detailLocation,
    editLocation: { ...singleRecordLocation, name: DatasetPage.EDIT },
    newLocation: { ...params, name: DatasetPage.NEW },
    rawLocation: { ...singleRecordLocation, name: DatasetPage.RAW },
  };
};

export const computeDatasetViewLocations = (
  domain: string | undefined,
  pathSegments: DatasetPath | undefined,
  query: DatasetQuery['raw'] | undefined = {},
  recordId?: RecordId
): DatasetLocations => {
  return {
    tableLocation: computeTableLocation(domain, pathSegments, query),
    ...computeSingleRecordLocations(domain, pathSegments, query, recordId),
  };
};

export const useTableLocation = (
  datasetDomain: MaybeRef<DatasetDomain | undefined>,
  datasetPath: MaybeRef<DatasetPath | undefined>,
  datasetQuery: MaybeRef<DatasetQuery | undefined>
) => {
  return computed(() =>
    computeTableLocation(
      toValue(datasetDomain),
      toValue(datasetPath) as DatasetPath,
      toValue(datasetQuery)?.raw as DatasetQuery['raw']
    )
  );
};

export const useSingleRecordLocations = (
  datasetDomain: MaybeRef<DatasetDomain | undefined>,
  datasetPath: MaybeRef<DatasetPath | undefined>,
  datasetQuery: MaybeRef<DatasetQuery | undefined>,
  recordId?: MaybeRef<RecordId>
) => {
  const result = reactiveComputed(() =>
    computeSingleRecordLocations(
      toValue(datasetDomain),
      toValue(datasetPath) as DatasetPath,
      toValue(datasetQuery)?.raw as DatasetQuery['raw'],
      toValue(recordId)
    )
  );

  return toRefs(result);
};

export const useDatasetViewLocations = (
  datasetDomain: MaybeRef<DatasetDomain | undefined>,
  datasetPath: MaybeRef<DatasetPath | undefined>,
  datasetQuery: MaybeRef<DatasetQuery | undefined>,
  recordId?: MaybeRef<RecordId>
) => {
  const result = reactiveComputed<DatasetLocations>(() =>
    computeDatasetViewLocations(
      toValue(datasetDomain),
      toValue(datasetPath) as DatasetPath,
      toValue(datasetQuery)?.raw as DatasetQuery['raw'],
      toValue(recordId)
    )
  );

  return toRefs(result);
};
