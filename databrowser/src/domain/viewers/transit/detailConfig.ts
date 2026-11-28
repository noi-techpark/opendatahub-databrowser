// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { RouteLocationRaw } from 'vue-router';
import { CellComponent } from '../../cellComponents/types';
import type {
  DetailElements,
  PropertyConfig,
} from '../../datasets/config/types';
import type { DetailViewConfigWithType } from '../../datasets/view/types';
import type { Entity, Reference, Referrer, TypeDescriptor } from './api/types';
import { lensComponents } from './lenses/lensComponents';
import { isNodeType, rowModel, type RowModel } from './listConfig';
import { countText, type CellValue, type Translate } from './present';
import { transitCell } from './cells/names';

export interface RecordData extends RowModel {
  row: Entity['row'];
  refs: Record<string, CellValue>;
  referrers: Record<string, CellValue>;
  lens: { distribution: string; type: string; id: string };
  none: { refs: string; referrers: string };
  notes: { truncated?: string };
}

export interface DetailLinks {
  titleOf: (type: string) => string;
  // Same-origin URL of where a reference leads, which the reference box
  // opens as a router link: an entity's page, or the filtered tab of a type
  // keyed by several columns
  target: (type: string, id: string) => { url: string; list: boolean };
}

const valueCell = (title: string, path: string): PropertyConfig => ({
  title,
  component: transitCell.TransitValueCell,
  objectMapping: { cell: path },
});

const noneProperty = (path: string): PropertyConfig => ({
  title: '',
  component: CellComponent.StringCell,
  objectMapping: { text: path },
});

const columnTitle = (type: TypeDescriptor, name: string) =>
  type.columns.find((c) => c.name === name)?.title ?? name;

// The box's one link is the target itself, so it lists no Detail link
const referenceProperty = (
  t: Translate,
  type: TypeDescriptor,
  ref: Reference,
  index: number,
  links: DetailLinks
): PropertyConfig => {
  const property = valueCell(columnTitle(type, ref.column), `refs.r${index}`);
  if (ref.type == null) return property;
  const { url, list } = links.target(ref.type, ref.id);
  return {
    ...property,
    referenceInfo: {
      origin: '',
      label: list
        ? t('viewers.transit.detail.targetList', {
            type: links.titleOf(ref.type),
            id: ref.id,
          })
        : (ref.name ?? ref.id),
      url,
      referenceDetailViewUrls: [],
    },
  };
};

const category = (
  name: string,
  slug: string,
  subcategory: string,
  properties: PropertyConfig[]
): DetailElements => ({
  name,
  slug,
  subcategories: [{ name: subcategory, properties }],
});

// Main holds the typed values, References what the entity points to,
// Referenced by what points to it, then one category per lens and, for a
// kind no layer types, its XML. The categories depend on the type alone, so
// a category in the URL stays valid while the references load
type CategoryText = (
  key: string,
  named?: Record<string, string | number>
) => string;

const mainCategory = (text: CategoryText, type: TypeDescriptor) =>
  category(
    text('main'),
    'main',
    isNodeType(type)
      ? text('untyped', { title: type.title })
      : text('typed', { title: type.title, layer: type.layer ?? '' }),
    type.columns
      .filter((c) => c.ref == null && c.type !== 'refs' && c.type !== 'xml')
      .map((c) => ({
        title: c.title ?? c.name,
        component: CellComponent.StringCell,
        objectMapping: { text: `display.${c.name}` },
      }))
  );

const referencesCategory = (
  t: Translate,
  text: CategoryText,
  type: TypeDescriptor,
  refs: Reference[],
  links: DetailLinks
) =>
  category(
    text('references'),
    'references',
    text('referencesHint'),
    refs.length === 0
      ? [noneProperty('none.refs')]
      : refs.map((ref, i) => referenceProperty(t, type, ref, i, links))
  );

const referrersCategory = (
  text: CategoryText,
  referrers: Referrer[],
  links: DetailLinks
) =>
  category(
    text('referencedBy'),
    'referenced-by',
    text('referencedByHint'),
    referrers.length === 0
      ? [noneProperty('none.referrers')]
      : referrers.map((r, i) =>
          valueCell(
            text('referrer', {
              type: links.titleOf(r.type),
              column: r.column,
            }),
            `referrers.r${i}`
          )
        )
  );

// One category per lens of the type that the databrowser draws
const lensCategories = (text: CategoryText, type: TypeDescriptor) =>
  type.lenses
    .filter((lens) => lens.name in lensComponents)
    .map((lens) =>
      category(lens.title, lens.name, text('lensHint', { layer: lens.layer }), [
        {
          title: '',
          component: transitCell.TransitLensCell,
          objectMapping: {
            distribution: 'lens.distribution',
            type: 'lens.type',
            id: 'lens.id',
          },
          params: { lens: lens.name },
        },
      ])
    );

// The element of a node as the document has it, when the type has one
const xmlCategories = (text: CategoryText, type: TypeDescriptor) => {
  const xml = type.columns.filter((c) => c.type === 'xml');
  return xml.length === 0
    ? []
    : [
        category(text('xml'), 'xml', text('xmlHint'), [
          ...xml.map((c) => ({
            title: c.title ?? c.name,
            component: CellComponent.StringCell,
            objectMapping: { text: `row.${c.name}` },
            params: {
              textClasses:
                'block max-h-[60vh] overflow-auto rounded-sm border border-gray-300 bg-gray-50 p-3 font-mono text-xs whitespace-pre text-black',
            },
          })),
          // Empty, and so left out, unless the service cut the XML
          {
            title: '',
            component: CellComponent.StringCell,
            objectMapping: { text: 'notes.truncated' },
          },
        ]),
      ];
};

export const detailConfig = (
  t: Translate,
  type: TypeDescriptor,
  refs: Reference[],
  referrers: Referrer[],
  links: DetailLinks
): DetailViewConfigWithType => {
  const text: CategoryText = (key, named) =>
    t(`viewers.transit.detail.${key}`, named);
  return {
    type: 'detail',
    elements: [
      mainCategory(text, type),
      referencesCategory(t, text, type, refs, links),
      referrersCategory(text, referrers, links),
      ...lensCategories(text, type),
      ...xmlCategories(text, type),
    ],
  };
};

export interface RecordInput {
  t: Translate;
  locale: string;
  distribution: string;
  type: TypeDescriptor;
  entity: Entity;
  refs: Reference[];
  referrers: Referrer[];
  referrerLocation: (referrer: Referrer) => RouteLocationRaw | undefined;
  // Where an ambiguous reference's id, as the document has it, leads in one
  // of its candidate types
  candidateLocation: (type: string, id: string) => RouteLocationRaw;
  titleOf: (type: string) => string;
  // The references or the referrers could not be read
  failed: { refs: boolean; referrers: boolean };
}

// A reference several types could resolve to says so and links each
const referenceCell = (input: RecordInput, ref: Reference): CellValue => {
  const { t } = input;
  const candidates = ref.candidates ?? [];
  if (candidates.length > 0) {
    return {
      text: ref.id,
      mono: true,
      hint: t('viewers.transit.detail.ambiguous', { count: candidates.length }),
      links: candidates.map((type) => ({
        text: input.titleOf(type),
        to: input.candidateLocation(type, ref.id),
      })),
    };
  }
  return {
    text: ref.id,
    mono: true,
    hint: ref.type == null ? t('viewers.transit.detail.notInGraph') : undefined,
  };
};

export const recordData = (input: RecordInput): RecordData => {
  const { t, entity } = input;
  // The dates lens of calendar_dates takes the service id, its first key
  const lensId = entity.row[input.type.key[0]] ?? entity.id;
  return {
    // References are links in their own category, not in Main
    ...rowModel(t, input.type, entity.row, () => undefined),
    row: entity.row,
    refs: Object.fromEntries(
      input.refs.map((ref, i) => [`r${i}`, referenceCell(input, ref)])
    ),
    referrers: Object.fromEntries(
      input.referrers.map((r, i) => [
        `r${i}`,
        {
          text: t('viewers.transit.detail.referrerCount', {
            count: countText(t, input.locale, r.count, r.estimated),
            type: input.titleOf(r.type),
          }),
          to: input.referrerLocation(r),
        },
      ])
    ),
    lens: {
      distribution: input.distribution,
      type: input.type.name,
      id: lensId,
    },
    notes: {
      truncated:
        entity.row.truncated === '1'
          ? t('viewers.transit.detail.truncated')
          : undefined,
    },
    none: {
      refs: input.failed.refs
        ? t('viewers.transit.detail.unread')
        : t('viewers.transit.detail.noReferences'),
      referrers: input.failed.referrers
        ? t('viewers.transit.detail.unread')
        : t('viewers.transit.detail.noReferrers'),
    },
  };
};
