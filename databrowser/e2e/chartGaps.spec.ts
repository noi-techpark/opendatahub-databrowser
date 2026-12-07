// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mockApis } from './support/mockApis';

// A sensor that reports on change: a chart holds its values over the pauses
// by default, and "Show gaps" leaves the line open there and goes into the
// address

const catalogDataset = 'parking-stations.sta.facilities-timeseries';
const chartsUrl = `/charts?v=2&p=${encodeURIComponent(
  `a:${catalogDataset}@ParkingFacility~S001~free~600`
)}`;

const HOUR = 3_600_000;

// Every half hour, but nothing for six hours in the middle of the range
const answerWithPause = (page: Page) =>
  page.route(/\/v2\/flat\/ParkingFacility\/free\/[^/]+\/[^/?]+\?/, (route) => {
    const [from, to] = new URL(route.request().url()).pathname
      .split('/')
      .slice(-2)
      .map((part) => new Date(decodeURIComponent(part)).getTime());
    const pause = { from: from + 8 * HOUR, to: from + 14 * HOUR };
    const data = [];
    for (let t = from; t < to; t += HOUR / 2) {
      if (t > pause.from && t < pause.to) continue;
      data.push({
        _timestamp: new Date(t).toISOString(),
        stype: 'ParkingFacility',
        scode: 'S001',
        sname: 'Parking S001',
        sorigin: 'skidata',
        sactive: true,
        scoordinate: { srid: 4326, x: 11.3, y: 46.5 },
        tname: 'free',
        tdescription: 'free',
        ttype: 'Instantaneous',
        tunit: '',
        mperiod: 600,
        mvalidtime: new Date(t).toISOString(),
        mvalue: 100 + (data.length % 5) * 10,
      });
    }
    return route.fulfill({ json: { offset: 0, limit: -1, data } });
  });

// Subpaths of the line: one where it runs on over every pause
const subpaths = (page: Page) =>
  expect.poll(async () => {
    const d = await page.getByTestId('series-chart-line').getAttribute('d');
    return (d ?? '').split('M').length - 1;
  });

test('a chart holds its values over a pause until its gaps are shown, which the address keeps', async ({
  page,
}) => {
  await mockApis(page);
  await answerWithPause(page);
  await page.goto(chartsUrl);
  await page.getByRole('button', { name: 'Reject all' }).click();
  await expect(page.getByTestId('series-chart-line')).toHaveCount(1);

  await expect(page.getByTestId('series-chart-line')).toHaveAttribute(
    'd',
    /H[\d.]+V/
  );
  await subpaths(page).toBe(1);
  await expect(
    page.locator('[data-testid="series-chart-dots"] circle').first()
  ).toBeVisible();

  const toggle = page.locator('[data-test="charts-panel-gaps"]');
  await expect(toggle).toHaveText('Show gaps');
  await toggle.getByRole('switch').click();

  await expect(page).toHaveURL(/p=a(:|%3A)[^&]*(;|%3B)g(&|$)/);
  await expect(page.getByTestId('series-chart-line')).not.toHaveAttribute(
    'd',
    /H[\d.]+V/
  );
  await subpaths(page).toBe(2);
  await expect(
    page.locator('[data-testid="series-chart-dots"] circle')
  ).toHaveCount(0);

  await page.reload();
  await expect(toggle.getByRole('switch')).toBeChecked();
  await subpaths(page).toBe(2);

  await toggle.getByRole('switch').click();
  await expect(page).not.toHaveURL(/(;|%3B)g(&|$)/);
  await subpaths(page).toBe(1);
});
