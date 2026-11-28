// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { formatDateTime } from '@/components/utils/dateTime';
import {
  detailCategory,
  detailSection,
  detailView,
  textProperty,
  type Translate,
  urlProperty,
} from '../../datasets/ui/common/generatedDetail';
import type { LiveSize } from '../../live/livePoller';
import { byteSize } from '../../live/liveTime';
import type { Gbfs, GbfsFile } from './gbfs';

export const overviewSlug = 'overview';

export interface FeedsDetailInput {
  t: Translate;
  gbfs: Gbfs;
  // What the last refresh read, and the size above which a feed is large
  size?: LiveSize;
  threshold: number;
}

/**
 * The Feeds part of a GBFS system as the content detail draws a record: an
 * overview of the discovery file, then one category per feed it lists, read
 * or not. The category in the hash is the feed whose answer the page shows.
 */
export const feedsDetail = ({ t, gbfs, size, threshold }: FeedsDetailInput) => {
  const text = (key: string, named?: Record<string, string | number>) =>
    t(`viewers.gbfs.feeds.${key}`, named);
  const time = (ms?: number) =>
    ms == null ? '–' : formatDateTime(ms, { seconds: true });
  const bytes = (n?: number) => {
    if (n == null) return '–';
    const { key, params } = byteSize(n);
    return t(key, params);
  };
  const seconds = (s?: number) =>
    s == null ? '–' : t('viewers.gbfs.seconds', { s });
  const state = (file: GbfsFile) =>
    file.state === 'failed'
      ? text('failedWith', {
          reason: t(`live.error.${file.error}`, { status: '' }),
        })
      : text(`states.${file.state}`);

  const view = detailView([
    detailCategory(text('overview'), overviewSlug, [
      detailSection(text('title'), [
        textProperty(text('facts.version'), 'overview.version'),
        textProperty(text('facts.language'), 'overview.language'),
        textProperty(text('columns.updated'), 'overview.updated'),
        textProperty(text('columns.ttl'), 'overview.ttl'),
        textProperty(text('facts.read'), 'overview.read'),
        textProperty(text('facts.threshold'), 'overview.threshold'),
      ]),
      detailSection(
        text('listed'),
        gbfs.files.map((file, i) =>
          textProperty(file.name, `files.i${i}.state`)
        )
      ),
    ]),
    ...gbfs.files.map((file, i) =>
      detailCategory(file.name, file.name, [
        detailSection(file.name, [
          textProperty(text('columns.read'), `files.i${i}.state`),
          textProperty(text('columns.updated'), `files.i${i}.updated`),
          textProperty(text('columns.ttl'), `files.i${i}.ttl`),
          textProperty(text('columns.size'), `files.i${i}.size`),
          urlProperty(text('columns.url'), `files.i${i}.url`),
        ]),
      ])
    ),
  ]);

  const data = {
    overview: {
      version: gbfs.version ?? '–',
      language: gbfs.language ?? '–',
      updated: time(gbfs.lastUpdated),
      ttl: seconds(gbfs.ttl),
      read: bytes(size?.bytes),
      threshold: bytes(threshold),
    },
    files: Object.fromEntries(
      gbfs.files.map((file, i) => [
        `i${i}`,
        {
          state: state(file),
          updated: time(file.lastUpdated),
          ttl: seconds(file.ttl),
          size: bytes(file.bytes),
          url: file.url,
        },
      ])
    ),
  };

  return { view, data };
};
