// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test, type Page } from '@playwright/test';
import { mockApis, stationCodes } from './support/mockApis';
import { assertNothingOverflowsSideways } from './support/scrollInventory';

// The add series rail lists timeseries by station name, which can be long
// with or without a place to break it; the row's text gives up the width,
// never the rail, which would scroll sideways

const catalogDataset = 'parking-stations.sta.facilities-timeseries';

const longStationName = (scode: string) =>
  Number(scode.slice(1)) % 2 === 0
    ? `Parkhaus Bahnhof Bozen Südtiroler Straße Tiefgarage Ebene minus zwei ${scode}`
    : `Parcheggio_Ospedale_San_Maurizio_Bolzano_Tiefgarage_Ebene_minus_zwei_${scode}`;

const chartsUrl = (drawer: string) => {
  const series = `a:${catalogDataset}@ParkingFacility~${stationCodes(3).join('!')}~free~600`;
  return `/charts?v=2&p=${encodeURIComponent(series)}&tb=add&${drawer}`;
};

// A station search finds more stations than the list shows unasked, so the
// test asks for them
const drawers: { name: string; query: string; listAnyway?: boolean }[] = [
  { name: 'the stations found', query: 'a.q=Parcheggio', listAnyway: true },
  { name: 'the series of a station', query: 'a.s=ParkingFacility:S001' },
  { name: 'the timeseries found', query: 'a.tab=ts&a.tq=free' },
  {
    name: 'the stations of a timeseries',
    query: 'a.tab=ts&a.tq=free&a.t=free',
  },
];

// Every element of the rail that is wider inside than outside while it
// clips or scrolls, the rail itself included
const railOverflow = (page: Page) =>
  page.locator('[data-test="add-series"]').evaluate((rail) =>
    [rail, ...rail.querySelectorAll('*')]
      .filter((element) => {
        const style = getComputedStyle(element);
        return (
          style.overflowX !== 'visible' &&
          style.textOverflow !== 'ellipsis' &&
          element.clientWidth > 1 &&
          element.scrollWidth > element.clientWidth
        );
      })
      .map(
        (element) =>
          `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`
      )
  );

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 800 },
]) {
  test.describe(`at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test.beforeEach(async ({ page }) => {
      await mockApis(page, { stationName: longStationName });
    });

    for (const drawer of drawers) {
      test(`the add series rail listing ${drawer.name} with long names does not scroll sideways`, async ({
        page,
      }) => {
        await page.goto(chartsUrl(drawer.query));
        // A first visit shows the cookie banner over the lower part of the page
        await page.getByRole('button', { name: 'Reject all' }).click();
        if (drawer.listAnyway) {
          await page.locator('[data-test="too-many-list"]').click();
        }
        const list = page.locator('[data-test="add-series-list"]');
        await expect(
          list.locator(
            '[data-test="type-item"], [data-test="station-item"], [data-test="series-row"]'
          )
        ).not.toHaveCount(0);
        const checkbox = list
          .locator('[data-test="series-row-checkbox"]:not([disabled])')
          .first();
        if ((await checkbox.count()) > 0) await checkbox.check();

        expect(await railOverflow(page), 'rail elements wider inside').toEqual(
          []
        );
        await assertNothingOverflowsSideways(page);
      });
    }
  });
}
