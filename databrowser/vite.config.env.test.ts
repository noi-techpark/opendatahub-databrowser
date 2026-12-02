// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import { describe, expect, it } from 'vitest';
import { environmentVariables, missingVariables } from './vite.config.env';

const complete = Object.fromEntries(
  environmentVariables.map((name) => [name, `https://${name}.example`])
);

describe('the origins a build needs', () => {
  it('are all there in a complete environment', () => {
    expect(missingVariables(complete)).toEqual([]);
  });

  it.each([undefined, '', '  '])('miss one set to %j', (value) => {
    expect(
      missingVariables({ ...complete, VITE_APP_MOBILITY_API_URL: value })
    ).toEqual(['VITE_APP_MOBILITY_API_URL']);
  });

  it('miss every one in an empty environment', () => {
    expect(missingVariables({})).toEqual([...environmentVariables]);
  });
});
