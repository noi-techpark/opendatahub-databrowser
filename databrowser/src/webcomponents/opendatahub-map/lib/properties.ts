// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type {
  ClusterMember,
  FeatureDetail,
  GeometryKind,
  Language,
} from './types';

// geo-api tile attributes that describe the tile feature, not the record.
const tileKeys = new Set(['data', 'count', 'cluster', 'members', 'geom_type']);

const shownElsewhere = new Set([
  'key',
  'id',
  'title',
  'title_it',
  'title_de',
  'href',
  'name',
  'Shortname',
]);

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// `data` is the jsonselector's object as JSON text; without a selector it is a bare name.
export function recordProperties(
  properties: Record<string, unknown>
): Record<string, unknown> {
  const own: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties))
    if (!tileKeys.has(key)) own[key] = value;
  const data = properties.data;
  if (typeof data === 'string') {
    const parsed = data.trim().startsWith('{') ? parseJson(data) : undefined;
    if (parsed && typeof parsed === 'object') Object.assign(own, parsed);
    else if (data) own.name = data;
  } else if (data && typeof data === 'object') {
    Object.assign(own, data);
  }
  return own;
}

function text(value: unknown) {
  if (typeof value === 'string') return value.trim() || undefined;
  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);
  return undefined;
}

// gpstype -> Gpstype, route_short_name -> Route short name
export function humanize(key: string) {
  const spaced = key.replace(/[_-]+/g, ' ').trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function featureTitle(
  record: Record<string, unknown>,
  language: Language,
  untitled = 'Untitled feature'
): { title: string; lang?: Language } {
  const chosen =
    language === 'en' ? undefined : text(record[`title_${language}`]);
  if (chosen) return { title: chosen, lang: language };
  const fallback = text(record.title);
  if (fallback) return { title: fallback };
  const name = text(record.name) ?? text(record.Shortname);
  if (name) return { title: name };
  return { title: text(record.id) ?? untitled };
}

export function featureDetail(
  properties: Record<string, unknown>,
  language: Language,
  untitled?: string
): FeatureDetail {
  const record = recordProperties(properties);
  const { title, lang } = featureTitle(record, language, untitled);
  const id = text(record.id) ?? '';
  const rows = id ? [{ key: 'id', label: 'ID', value: id }] : [];
  for (const [key, value] of Object.entries(record)) {
    const shown = text(value);
    if (shown !== undefined && !shownElsewhere.has(key))
      rows.push({ key, label: humanize(key), value: shown });
  }
  const href = text(record.href);
  return {
    id,
    title,
    titleLang: lang,
    kind: text(record.kind),
    href: href && /^https?:\/\//.test(href) ? href : undefined,
    key: text(properties.key),
    rows,
  };
}

export function clusterMembers(
  properties: Record<string, unknown>,
  language: Language,
  untitled?: string
): ClusterMember[] {
  const members =
    typeof properties.members === 'string'
      ? parseJson(properties.members)
      : undefined;
  if (!Array.isArray(members)) return [];
  return members.flatMap((member: unknown) => {
    if (!member || typeof member !== 'object') return [];
    const { id, data, key } = member as Record<string, unknown>;
    const properties = { id, data, key };
    const detail = featureDetail(properties, language, untitled);
    return [
      {
        id: detail.id,
        properties,
        title: detail.title,
        titleLang: detail.titleLang,
        key: detail.key,
        detail,
      },
    ];
  });
}

export function clusterCount(properties: Record<string, unknown>) {
  const count = Number(properties.count);
  return Number.isFinite(count) && count > 0 ? count : 1;
}

export function geometryKind(
  geometryType: string,
  properties: Record<string, unknown>
): GeometryKind {
  if (geometryType === 'Point' || geometryType === 'MultiPoint')
    return properties.cluster === true || Number(properties.count) > 1
      ? 'cluster'
      : 'point';
  if (geometryType === 'LineString' || geometryType === 'MultiLineString')
    return 'line';
  return 'polygon';
}

// A cluster key lists its members' keys; one source holds one collection's features.
export function firstKey(key: string | undefined) {
  return key?.split(',')[0]?.trim() || undefined;
}
