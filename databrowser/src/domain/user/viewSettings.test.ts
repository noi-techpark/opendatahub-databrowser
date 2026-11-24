// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { PropertyConfig } from '../datasets/config/types';
import { UserSettingsViews } from './types';
import { activeChoice, hashTableElements, isBaseChanged } from './viewSettings';

const element = (title: string) => ({ title }) as unknown as PropertyConfig;

describe('hashTableElements', () => {
  it('is stable and sensitive to changes', () => {
    expect(hashTableElements([element('a')])).toBe(
      hashTableElements([element('a')])
    );
    expect(hashTableElements([element('a')])).not.toBe(
      hashTableElements([element('b')])
    );
  });
});

describe('isBaseChanged', () => {
  const current = { baseKey: 'opendatahub-content/v1/X', baseHash: 'abc' };

  it('is false for the same base', () => {
    expect(isBaseChanged(current, current)).toBe(false);
  });

  it('is true when key or hash differ', () => {
    expect(isBaseChanged({ ...current, baseHash: 'def' }, current)).toBe(true);
    expect(isBaseChanged({ ...current, baseKey: 'generated' }, current)).toBe(
      true
    );
  });

  it('is false for a migrated column set without a recorded base', () => {
    expect(isBaseChanged({}, current)).toBe(false);
  });
});

describe('activeChoice', () => {
  const views: UserSettingsViews = {
    tableView: {
      d1: {
        activeConfigId: 'c',
        configs: [{ id: 'c', name: 'c', elements: [] }],
      },
    },
    active: { d1: 'custom:c', d2: 'custom:gone', d3: 'generated' },
    unassigned: {},
  };

  it('defaults to the authored view', () => {
    expect(activeChoice(views, 'unknown')).toBe('authored');
  });

  it('returns the stored choice', () => {
    expect(activeChoice(views, 'd1')).toBe('custom:c');
    expect(activeChoice(views, 'd3')).toBe('generated');
  });

  it('treats a custom choice without its column set as authored', () => {
    expect(activeChoice(views, 'd2')).toBe('authored');
  });
});
