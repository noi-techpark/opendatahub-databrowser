// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { languages, type Language } from './types';

export const defaultCenter: [number, number] = [11.3551, 46.4997];
export const defaultZoom = 6;

export function parseList(value: unknown): string[] {
  const items = Array.isArray(value) ? value : String(value ?? '').split(',');
  return items.map((item) => String(item).trim()).filter(Boolean);
}

export function parseLanguage(value: unknown): Language {
  const text = String(value ?? '')
    .trim()
    .toLowerCase();
  return (languages as readonly string[]).includes(text)
    ? (text as Language)
    : 'en';
}

export function parseCenter(value: unknown): [number, number] | undefined {
  const parts = Array.isArray(value)
    ? value.map(Number)
    : String(value ?? '')
        .split(',')
        .map((part) => Number(part.trim()));
  if (parts.length !== 2 || parts.some((part) => !Number.isFinite(part)))
    return undefined;
  const [lng, lat] = parts as [number, number];
  if (Math.abs(lng) > 180 || Math.abs(lat) > 90) return undefined;
  return [lng, lat];
}

export function parseZoom(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const zoom = Number(value);
  return Number.isFinite(zoom) && zoom >= 0 && zoom <= 24 ? zoom : undefined;
}

export function parseNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

export interface RecordRef {
  distributionId: string;
  recordId: string;
}

// <distributionId>/<recordId>; record ids may hold slashes, distribution ids never do.
export function parseRecord(value: unknown): RecordRef | undefined {
  const text = String(value ?? '').trim();
  const slash = text.indexOf('/');
  if (slash <= 0 || slash === text.length - 1) return undefined;
  return {
    distributionId: text.slice(0, slash),
    recordId: text.slice(slash + 1),
  };
}

export function formatRecord(ref: RecordRef | undefined) {
  return ref ? `${ref.distributionId}/${ref.recordId}` : undefined;
}

// An absent attribute keeps the fallback; a bare attribute or "true" turns it on, "false" off.
export function parseBoolean(value: unknown, fallback = false) {
  if (value === undefined || value === null) return fallback;
  if (value === '' || value === true) return true;
  const text = String(value).toLowerCase();
  if (text === 'true') return true;
  if (text === 'false') return false;
  return fallback;
}

export function trimUrl(value: unknown) {
  return String(value ?? '')
    .trim()
    .replace(/\/+$/, '');
}
