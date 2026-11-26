// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { adapterForDomain } from '../../../../catalog/adapters';
import { useDatasetBaseInfoStore } from '../../../config/store/datasetBaseInfoStore';

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The request an export downloads: the body's API request for every record
 * of the distribution. A record URL loses its id, so a record page exports
 * its whole table too.
 */
export const computeExportUrl = (
  url: string | undefined,
  recordId: string | undefined,
  allRows: Readonly<Record<string, string>> | undefined
): string | undefined => {
  const exportUrl = url == null ? null : URL.parse(url);
  if (exportUrl == null || allRows == null) {
    return undefined;
  }
  if (recordId != null) {
    exportUrl.pathname = exportUrl.pathname.replace(
      new RegExp(`/${escapeRegExp(recordId)}$`),
      ''
    );
  }
  for (const [key, value] of Object.entries(allRows)) {
    exportUrl.searchParams.set(key, value);
  }
  return `${exportUrl}`;
};

export const useExportUrl = () => {
  const { fullPath, datasetId, datasetDomain } = storeToRefs(
    useDatasetBaseInfoStore()
  );
  return computed(() =>
    computeExportUrl(
      fullPath.value,
      datasetId.value,
      adapterForDomain(datasetDomain.value)?.allRows
    )
  );
};
