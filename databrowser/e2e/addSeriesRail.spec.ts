// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, test, type Page } from '@playwright/test';
import { mockApis, stationCodes, type MockDataType } from './support/mockApis';
import { assertNothingOverflowsSideways } from './support/scrollInventory';

// The add series rail lists timeseries by station name and by series name,
// either of which can be long with or without a place to break it, beside
// values that are words; the row's text gives up the width, never the rail,
// which would scroll sideways and cut the values off at its edge

const catalogDataset = 'parking-stations.sta.facilities-timeseries';

const longStationName = (scode: string) =>
  Number(scode.slice(1)) % 2 === 0
    ? `Parkhaus Bahnhof Bozen Südtiroler Straße Tiefgarage Ebene minus zwei ${scode}`
    : `Parcheggio_Ospedale_San_Maurizio_Bolzano_Tiefgarage_Ebene_minus_zwei_${scode}`;

// The series of a parking station of the Swiss Federal Railways, its name
// short: words as values, and a JSON forecast whose leaves are named by long
// dotted paths
const forecastTypes: MockDataType[] = [
  {
    tname: 'currentEstimatedOccupancyLevel',
    tdescription: 'Current estimated occupancy level (LOW, MEDIUM, HIGH)',
    mvalue: 'MEDIUM',
  },
  {
    tname: 'currentEstimatedOccupancy',
    tdescription: 'Current estimated occupancy percentage',
    tunit: '%',
    mvalue: 0.5634,
  },
  {
    tname: 'forecastedOccupancy',
    tdescription:
      'Predicted forecasted occupancy (JSON array with hourly forecasts)',
    mvalue: {
      predictions: [
        {
          dayOfWeek: 'TUESDAY',
          hourlyOccupancyPrediction: [
            { localTime: '05:00', occupancyRate: 0.5 },
            { localTime: '06:00', occupancyRate: 0.62 },
          ],
        },
      ],
    },
  },
];

const chartsUrl = (onChart: string, drawer: string) =>
  `/charts?v=2&p=${encodeURIComponent(`a:${catalogDataset}@${onChart}`)}&tb=add&${drawer}`;

interface Drawer {
  name: string;
  stationName?: (scode: string) => string;
  dataTypes?: MockDataType[];
  // The series on the charts already
  onChart: string;
  query: string;
  // A station search finds more stations than the list shows unasked
  listAnyway?: boolean;
  // Texts the list shows once loaded
  shows?: string[];
}

const onChartByStation = `ParkingFacility~${stationCodes(3).join('!')}~free~600`;

const drawers: Drawer[] = [
  {
    name: 'the stations found',
    onChart: onChartByStation,
    query: 'a.q=Parcheggio',
    listAnyway: true,
  },
  {
    name: 'the series of a station',
    onChart: onChartByStation,
    query: 'a.s=ParkingFacility:S001',
  },
  {
    name: 'the series of a station, words and JSON leaves among them',
    stationName: () => 'Eglisau',
    dataTypes: forecastTypes,
    onChart: 'ParkingStation~S001~currentEstimatedOccupancy~600',
    query: 'a.s=ParkingStation:S001',
    shows: [
      'MEDIUM',
      'TUESDAY',
      'predictions.0.hourlyOccupancyPrediction.0.localTime',
      'On a chart',
    ],
  },
  {
    name: 'the timeseries found',
    onChart: onChartByStation,
    query: 'a.tab=ts&a.tq=free',
  },
  {
    name: 'the stations of a timeseries',
    onChart: onChartByStation,
    query: 'a.tab=ts&a.tq=free&a.t=free',
  },
];

// Every element of the rail that is wider inside than outside while it
// clips or scrolls, the rail itself included, and every visible element that
// reaches past the rail's right edge
const railOverflow = (page: Page) =>
  page.locator('[data-test="add-series"]').evaluate((rail) => {
    const name = (element: Element) =>
      `${element.tagName.toLowerCase()}.${[...element.classList].join('.')}`;
    const right = rail.getBoundingClientRect().right;
    const elements = [rail, ...rail.querySelectorAll('*')];
    const scrolling = elements.filter((element) => {
      const style = getComputedStyle(element);
      return (
        style.overflowX !== 'visible' &&
        style.textOverflow !== 'ellipsis' &&
        element.clientWidth > 1 &&
        element.scrollWidth > element.clientWidth
      );
    });
    const pastEdge = elements.filter((element) => {
      const box = element.getBoundingClientRect();
      return box.width > 1 && box.right > right + 0.5;
    });
    return [
      ...scrolling.map((element) => `scrolls: ${name(element)}`),
      ...pastEdge.map((element) => `past the edge: ${name(element)}`),
    ];
  });

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 480, height: 800 },
  { width: 390, height: 800 },
]) {
  test.describe(`at ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    for (const drawer of drawers) {
      test(`the add series rail listing ${drawer.name} with long names does not scroll sideways`, async ({
        page,
      }) => {
        await mockApis(page, {
          stationName: drawer.stationName ?? longStationName,
          dataTypes: drawer.dataTypes,
        });
        await page.goto(chartsUrl(drawer.onChart, drawer.query));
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
        for (const text of drawer.shows ?? []) {
          await expect(list.getByText(text).first()).toBeVisible();
        }
        const checkbox = list
          .locator('[data-test="series-row-checkbox"]:not([disabled])')
          .first();
        if ((await checkbox.count()) > 0) await checkbox.check();

        expect(await railOverflow(page), 'rail elements too wide').toEqual([]);
        await assertNothingOverflowsSideways(page);
      });
    }
  });
}
