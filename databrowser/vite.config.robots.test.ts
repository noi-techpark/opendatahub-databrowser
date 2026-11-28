// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import { describe, expect, it } from 'vitest';
import { robotsTag } from './vite.config.robots';

describe('the robots meta tag of a build', () => {
  it.each([
    [undefined, ''],
    ['', ''],
    ['noindex', '<meta name="robots" content="noindex" />'],
    [
      '<meta name="robots" content="noindex, nofollow" />',
      '<meta name="robots" content="noindex, nofollow" />',
    ],
  ])('turns %j into %j', (value, tag) => {
    expect(robotsTag(value)).toBe(tag);
  });
});
