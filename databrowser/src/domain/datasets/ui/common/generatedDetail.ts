// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { CellComponent } from '../../../cellComponents/types';
import type {
  DetailElements,
  PropertyConfig,
  ReferenceInfo,
  SubCategoryElement,
} from '../../config/types';
import type { DetailViewConfigWithType } from '../../view/types';

export type Translate = (
  key: string,
  named?: Record<string, string | number>
) => string;

/** A value that is missing or empty, shown as an en dash. */
export const dash = (value?: string) =>
  value == null || value === '' ? '–' : value;

const monoClasses = 'font-mono break-all';

/** A property that shows the text at `path` of the data. */
export const textProperty = (
  title: string,
  path: string,
  options: { mono?: boolean } = {}
): PropertyConfig => ({
  title,
  component: CellComponent.StringCell,
  objectMapping: { text: path },
  ...(options.mono ? { params: { textClasses: monoClasses } } : {}),
});

/** A property that shows the address at `path` of the data as a link. */
export const urlProperty = (title: string, path: string): PropertyConfig => ({
  title,
  component: CellComponent.UrlCell,
  objectMapping: { text: path },
});

/**
 * A reference to another record or list of the databrowser at the same-origin
 * `url`, which the reference box opens as a router link named `label`; the
 * box's one link is the target itself, so it lists no Detail link.
 */
export const internalReference = (
  label: string,
  url: string
): ReferenceInfo => ({
  origin: '',
  label,
  url,
  referenceDetailViewUrls: [],
});

/** A line of text with no title, for what a section says when it has nothing to list. */
export const noticeProperty = (path: string): PropertyConfig =>
  textProperty('', path);

export const detailSection = (
  name: string,
  properties: PropertyConfig[]
): SubCategoryElement => ({ name, properties });

/** One category of the rail, with its sections in order. */
export const detailCategory = (
  name: string,
  slug: string,
  subcategories: SubCategoryElement[]
): DetailElements => ({ name, slug, subcategories });

export const detailView = (
  elements: DetailElements[]
): DetailViewConfigWithType => ({ type: 'detail', elements });
