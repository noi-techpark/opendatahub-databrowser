// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// The pin link contract of the Open Data Hub console (`@opendatahub/pin`, a
// private package of the platform monorepo, re-implemented here):
// `<console>/pin?v=1&tool=databrowser&kind=<table-view|chart>&payload=<base64url>`,
// the payload being UTF-8 JSON in base64url without padding.
const PIN_VERSION = '1';

export const MAX_PAYLOAD_CHARS = 2048;

export interface TableViewPayload {
  label: string;
  url: string;
}

export type ChartPinRange =
  | { preset: '24h' | '3d' | '5d' }
  // ISO 8601
  | { from: string; to: string };

// A series of the charts page, by the catalog distribution that serves it
export interface ChartPinSeries {
  distribution: string;
  stationType: string;
  // scode
  station: string;
  // tname
  dataType: string;
  period?: number;
}

export interface ChartPayload {
  title?: string;
  range: ChartPinRange;
  series: ChartPinSeries[];
}

// The console recognises a table by its exact path, a trailing slash that the
// router tolerates would make it refuse the pin
export const withoutTrailingSlash = (href: string): string => {
  const end = href.search(/[?#]/);
  if (end === -1) {
    return href.replace(/\/+$/, '');
  }
  return href.slice(0, end).replace(/\/+$/, '') + href.slice(end);
};

export const encodePayload = (payload: unknown): string => {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

const pinLink = (
  consoleUrl: string,
  kind: string,
  payload: unknown
): string | undefined => {
  const encoded = encodePayload(payload);
  if (encoded.length > MAX_PAYLOAD_CHARS) {
    return undefined;
  }
  const params = new URLSearchParams({
    v: PIN_VERSION,
    tool: 'databrowser',
    kind,
    payload: encoded,
  });
  return `${consoleUrl.replace(/\/$/, '')}/pin?${params}`;
};

/**
 * Link that offers a table view to the console for pinning, or undefined when
 * the payload exceeds the length the console accepts.
 */
export const tableViewPinLink = (
  consoleUrl: string,
  payload: TableViewPayload
): string | undefined => pinLink(consoleUrl, 'table-view', payload);

/** The same for a chart: its series and its window of time. */
export const chartPinLink = (
  consoleUrl: string,
  payload: ChartPayload
): string | undefined => pinLink(consoleUrl, 'chart', payload);
