// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { UrlParams } from '../chartsUrlState';
import { PlacementTarget } from '../placement';

// The series picker of the charts page, beside the charts state:
//   tb=add&a.d=<distribution>&a.q=<station or data type>&a.active=1&a.to=<chart>|new
//   &a.o=<offset of the page of series>
// The ticks before Add are not kept: they are a choice, not a view
export interface PickerState {
  distribution?: string;
  q?: string;
  activeOnly: boolean;
  target: PlacementTarget;
  offset: number;
}

const first = (params: UrlParams, name: string): string | undefined => {
  const raw = params[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value == null || value === '' ? undefined : value;
};

// The picker is open when the state is defined
export const decodePicker = (params: UrlParams): PickerState | undefined => {
  if (first(params, 'tb') !== 'add') return undefined;
  const to = first(params, 'a.to');
  const offset = Number(first(params, 'a.o'));
  return {
    distribution: first(params, 'a.d'),
    q: first(params, 'a.q'),
    activeOnly: first(params, 'a.active') === '1',
    target: to == null ? 'auto' : to === 'new' ? 'new' : { panel: to },
    offset: Number.isSafeInteger(offset) && offset > 0 ? offset : 0,
  };
};

export const encodePicker = (
  picker: PickerState | undefined
): Record<string, string> => {
  if (picker == null) return {};
  const out: Record<string, string> = { tb: 'add' };
  if (picker.distribution) out['a.d'] = picker.distribution;
  if (picker.q) out['a.q'] = picker.q;
  if (picker.activeOnly) out['a.active'] = '1';
  if (picker.target === 'new') out['a.to'] = 'new';
  else if (picker.target !== 'auto') out['a.to'] = picker.target.panel;
  if (picker.offset > 0) out['a.o'] = String(picker.offset);
  return out;
};
