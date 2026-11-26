// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { inject, InjectionKey, provide } from 'vue';
import { RecordLocation } from '../../../datasets/ui/tableView/types';

// What a cell of the series table asks of the table around it: cells get
// their values through object mappings, which carry no callbacks
export interface SeriesTableContext {
  toggleLeaves(key: string): void;
}

const seriesTableKey: InjectionKey<SeriesTableContext> = Symbol('seriesTable');

export const provideSeriesTable = (context: SeriesTableContext) =>
  provide(seriesTableKey, context);

export const useSeriesTable = () => inject(seriesTableKey, undefined);

// Where a series opens as a record. Only the distribution whose records are
// series provides it; elsewhere a series table links nowhere
const seriesRecordKey: InjectionKey<RecordLocation> = Symbol('seriesRecord');

export const provideSeriesRecordLocation = (location: RecordLocation) =>
  provide(seriesRecordKey, location);

export const useSeriesRecordLocation = () => inject(seriesRecordKey, undefined);
