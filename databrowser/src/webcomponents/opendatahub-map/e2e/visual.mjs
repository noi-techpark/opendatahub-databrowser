// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// Drives the built opendatahub-map.js in Chromium and checks what it renders and does.
//
//   node visual.mjs replay   offline: catalog and tiles come from fixtures/, the basemap is a flat style
//   node visual.mjs record   like replay, but fetches the live catalog once and stores the responses
//   node visual.mjs live     live catalog and the real basemap; for screenshots
//
// Needs the `playwright` package and a Chromium. Point PLAYWRIGHT_FROM at a package.json (or any
// file) whose node_modules holds it when it is not installed next to this script.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url);
const { chromium } = require('playwright');

const mode = process.argv[2] ?? 'replay';
const dist = path.resolve(
  here,
  '../../../../dist-webcomponent/opendatahub-map'
);
const fixtures = path.join(here, 'fixtures');
const out = process.env.SCREENSHOT_DIR ?? path.join(here, 'results');
const liveCatalog = process.env.CATALOG_URL ?? 'http://localhost:8000';
const catalogUrl =
  mode === 'live' ? `${liveCatalog}/v1` : 'http://catalog.test/v1';
fs.mkdirSync(out, { recursive: true });

const manifestPath = path.join(fixtures, 'manifest.json');
const manifest =
  mode === 'replay' ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const key = (url) => createHash('sha1').update(url).digest('hex').slice(0, 16);
const cors = { 'access-control-allow-origin': '*' };

const failures = [];
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`);
  if (!ok) failures.push(name);
};

const fonts = path.resolve(here, '../../../../public/fonts');
const page_ = (
  tag,
  attributes
) => `<!doctype html><html><head><meta charset="utf-8">
<style>
@font-face{font-family:SourceSansPro;font-weight:400;src:url(/fonts/SourceSansPro-Regular.ttf)}
@font-face{font-family:SourceSansPro;font-weight:600;src:url(/fonts/SourceSansPro-SemiBold.ttf)}
@font-face{font-family:SourceSansPro;font-weight:700;src:url(/fonts/SourceSansPro-Bold.ttf)}
body{margin:0}${tag}{display:block;height:100vh}</style></head>
<body><${tag} ${attributes}></${tag}>
<script src="/opendatahub-map.js"></script></body></html>`;

// A real localhost server: Chromium refuses loopback requests from any other kind of page.
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/') {
    response.setHeader('content-type', 'text/html');
    return response.end(
      page_(
        url.searchParams.get('t') ?? 'opendatahub-map',
        url.searchParams.get('a') ?? ''
      )
    );
  }
  if (url.pathname.startsWith('/fonts/')) {
    response.setHeader('content-type', 'font/ttf');
    return response.end(
      fs.readFileSync(path.join(fonts, path.basename(url.pathname)))
    );
  }
  const file = path.join(dist, url.pathname);
  if (!file.startsWith(dist) || !fs.existsSync(file)) {
    response.statusCode = 404;
    return response.end();
  }
  response.setHeader('content-type', 'text/javascript');
  return response.end(fs.readFileSync(file));
});
await new Promise((resolve) => server.listen(0, 'localhost', resolve));
const origin = `http://localhost:${server.address().port}`;

const composite = 'opendatahub-databrowser-map';

async function open(
  browser,
  attributes,
  viewport = { width: 1280, height: 800 },
  tag = 'opendatahub-map'
) {
  const context = await browser.newContext({
    viewport,
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.requests = [];
  page.on('request', (r) => page.requests.push(r.url()));
  if (process.env.DEBUG) {
    page.on('console', (m) =>
      console.log('     console', m.type(), m.text().slice(0, 300))
    );
    page.on('requestfailed', (r) =>
      console.log(
        '     request failed',
        r.url().slice(0, 140),
        r.failure()?.errorText
      )
    );
  }
  page.on('pageerror', (error) => check('no page error', false, error.message));
  if (mode !== 'live') await routeCatalog(page);
  await page.goto(`${origin}/?t=${tag}&a=${encodeURIComponent(attributes)}`);
  await page.evaluate(() => {
    window.__events = [];
    for (const name of [
      'state',
      'feature',
      'cluster',
      'navigate',
      'error',
      'close',
    ])
      document.addEventListener(`opendatahub-map:${name}`, (event) => {
        window.__events.push({ name, detail: event.detail });
        if (name === 'navigate') event.preventDefault();
      });
  });
  return page;
}

async function routeCatalog(page) {
  const handler = async (route) => {
    const request = route.request();
    let url = request.url();
    if (url.includes('/glyphs/'))
      return route.fulfill({
        headers: cors,
        contentType: 'application/x-protobuf',
        body: url.endsWith('/0-255.pbf')
          ? fs.readFileSync(path.join(fixtures, 'glyphs-0-255.pbf'))
          : Buffer.alloc(0),
      });
    if (url.endsWith('/style-light.json'))
      return route.fulfill({
        headers: cors,
        contentType: 'application/json',
        body: fs.readFileSync(path.join(fixtures, path.basename(url))),
      });
    const id = key(url);
    if (mode === 'record') {
      const live = url.replace('http://catalog.test', liveCatalog);
      const response = await route.fetch({ url: live });
      const body = await response.body();
      fs.writeFileSync(path.join(fixtures, `${id}.bin`), body);
      manifest[url] = {
        file: `${id}.bin`,
        status: response.status(),
        contentType:
          response.headers()['content-type'] ?? 'application/octet-stream',
      };
      return route.fulfill({
        response,
        body,
        headers: { ...response.headers(), ...cors },
      });
    }
    const entry = manifest[url];
    if (!entry) {
      console.log(`     no fixture for ${url.slice(0, 140)}`);
      return route.fulfill({ status: 404, headers: cors, body: '' });
    }
    return route.fulfill({
      status: entry.status,
      headers: cors,
      contentType: entry.contentType,
      body: fs.readFileSync(path.join(fixtures, entry.file)),
    });
  };
  await page.route('http://catalog.test/**', handler);
  await page.route('http://localhost:8000/**', handler);
  await page.route('http://basemap.test/**', handler);
}

const styles =
  mode === 'live' ? '' : 'style-light="http://basemap.test/style-light.json"';
const common = (extra) =>
  `catalog-url="${catalogUrl}" catalog-site="http://catalog.test" ${styles} ${extra}`;

// The map element is the page's `opendatahub-map`, or the one inside the composite's shadow root.
const mapRoot = `(() => {
  const outer = document.querySelector('opendatahub-map, opendatahub-databrowser-map');
  const map = outer?.tagName === 'OPENDATAHUB-MAP' ? outer : outer?.shadowRoot?.querySelector('opendatahub-map');
  return map;
})()`;

const counts = (page) =>
  page.evaluate(`(() => {
    const map = ${mapRoot};
    const root = map?.shadowRoot?.querySelector('[part=root]');
    if (!root) return { points: 0, clusters: 0, lines: 0, polygons: 0 };
    return {
      points: Number(root.dataset.points),
      clusters: Number(root.dataset.clusters),
      lines: Number(root.dataset.lines),
      polygons: Number(root.dataset.polygons),
    };
  })()`);

async function settled(page, predicate = (c) => c.points + c.clusters > 0) {
  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    const c = await counts(page);
    const busy = await page
      .locator('[role=status]:not(.sr-only):has(svg), .animate-spin')
      .count();
    if (predicate(c) && !busy) {
      await page.waitForTimeout(700);
      return counts(page);
    }
    await page.waitForTimeout(300);
  }
  return counts(page);
}

// Pins in view with their position on the page; the left third is skipped, where detail panels open.
async function pins(page) {
  return page.evaluate(`(() => {
    const map = ${mapRoot};
    const box = map.getBoundingClientRect();
    return map
      .pinsInView()
      .filter(
        (pin) =>
          pin.x > box.width * 0.4 && pin.x < box.width - 20 && pin.y > 20 && pin.y < box.height - 20
      )
      .map((pin) => ({ ...pin, x: pin.x + box.x, y: pin.y + box.y }));
  })()`);
}

async function clickPin(page, pin) {
  await page.mouse.click(pin.x, pin.y);
}

const events = (page, name) =>
  page.evaluate(
    (wanted) => window.__events.filter((e) => e.name === wanted),
    name
  );

async function shot(page, name) {
  await page.screenshot({ path: path.join(out, `${name}.png`) });
}

const view = 'center="11.3551,46.4997"';
const browser = await chromium.launch({
  args: [
    '--use-gl=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});

const text = (locator) =>
  locator.innerText().then((value) => value.replace(/\s+/g, ' ').trim());

async function overview() {
  const page = await open(
    browser,
    common(
      `selected="museums.pois,parking-stations.inventory" ${view} zoom="8"`
    ),
    { width: 1280, height: 800 },
    composite
  );
  const c = await settled(page);
  check(
    'overview: pins and clusters rendered',
    c.points + c.clusters > 0 && c.clusters > 0,
    JSON.stringify(c)
  );
  const header = await text(page.locator('header'));
  check(
    'overview: header counts records and collections',
    /^[\d.,]+ Records from 2 collections selected\.\s*Total no\. of collection: \d+/.test(
      header
    ),
    header
  );
  check(
    'overview: language picker and close button',
    (await page.getByRole('button', { name: 'Lang' }).count()) === 1 &&
      (await page.getByRole('button', { name: 'Close' }).count()) >= 1
  );
  const rows = await page.locator('ul.divide-y > li').count();
  check('overview: rail lists the collections', rows > 10, `${rows} rows`);
  check(
    'overview: a fully selected row is checked, a partly selected one is indeterminate',
    (await page.locator('ul.divide-y input:checked').count()) >= 1 &&
      (await page
        .locator('ul.divide-y input')
        .evaluateAll(
          (boxes) => boxes.filter((box) => box.indeterminate).length
        )) === 1
  );
  const selectedRow = page
    .locator('ul.divide-y > li')
    .filter({ hasText: 'Museums' })
    .first();
  const rowText = await text(selectedRow);
  check(
    'overview: selected row has colour letter badge and count',
    /^Museums M \([\d.,]+\)/.test(rowText),
    rowText
  );
  check(
    'overview: the note box shows',
    /Note!\s*Only collections containing geographical coordinates can be shown on the map\./.test(
      await text(page.locator('.bg-dialog'))
    )
  );
  await page.getByPlaceholder('Insert search value ...').fill('museu');
  check(
    'overview: search narrows the list',
    (await page.locator('ul.divide-y > li').count()) <= 2
  );
  await page.getByPlaceholder('Insert search value ...').fill('zzzzqq');
  check(
    'overview: empty search shows the old message',
    /Unfortunately we could not find any results/.test(
      await text(page.locator('.root, [part=root]').first())
    )
  );
  await page.getByPlaceholder('Insert search value ...').fill('');
  await page
    .getByRole('button', {
      name: /^Show the datasets of Parking stations/,
    })
    .click();
  await page.waitForTimeout(500);
  check(
    'overview: parent expands to its datasets',
    (await page.locator('ul.divide-y ul.ml-4 > li').count()) >= 2
  );
  check(
    'overview: the inner map is the raw component',
    (await page.evaluate(`!!${mapRoot}`)) === true
  );
  await shot(page, 'overview');
  await page.getByRole('button', { name: 'Hide the note' }).click();
  check(
    'overview: the note box can be dismissed',
    (await page.locator('.bg-dialog').count()) === 0
  );
  await page.getByRole('button', { name: 'Lang' }).click();
  await page.getByRole('option', { name: 'DE' }).click();
  check(
    'overview: language picker switches the interface',
    /Einträge aus 2 ausgewählten/.test(await text(page.locator('header')))
  );
  await page.getByRole('button', { name: 'Schließen' }).click();
  const closes = await events(page, 'close');
  check('overview: close button fires the close event', closes.length === 1);
  await page.context().close();
}

async function select() {
  const page = await open(
    browser,
    common(`${view} zoom="9"`),
    { width: 1280, height: 800 },
    composite
  );
  await page.waitForTimeout(1500);
  check(
    'select: nothing selected at first',
    /^0 Records from 0 collections selected\./.test(
      await text(page.locator('header'))
    )
  );
  await page
    .locator('ul.divide-y > li')
    .filter({ hasText: 'Museums' })
    .first()
    .locator('input[type=checkbox]')
    .click();
  const c = await settled(page);
  check(
    'select: ticking a collection draws its pins',
    c.points + c.clusters > 0,
    JSON.stringify(c)
  );
  check(
    'select: header counts the new selection',
    /^[\d.,]+ Records from 1 collections selected\./.test(
      await text(page.locator('header'))
    )
  );
  await page
    .locator('ul.divide-y > li')
    .filter({ hasText: 'Museums' })
    .first()
    .locator('input[type=checkbox]')
    .click();
  await page.waitForTimeout(1500);
  const after = await counts(page);
  check(
    'select: unticking removes them',
    after.points + after.clusters === 0,
    JSON.stringify(after)
  );
  await page.context().close();
}

async function preselected() {
  const page = await open(
    browser,
    common(`collection="parking-stations" ${view} zoom="8"`),
    { width: 1280, height: 800 },
    composite
  );
  const c = await settled(page);
  check(
    'preselected: collection attribute draws the collection',
    c.points + c.clusters > 0,
    JSON.stringify(c)
  );
  const row = await text(
    page
      .locator('ul.divide-y > li')
      .filter({ hasText: 'Parking stations' })
      .first()
  );
  check(
    'preselected: its rail row is ticked and badged',
    /Parking stations P/.test(row),
    row
  );
  check(
    'preselected: the full rail is there',
    (await page.locator('ul.divide-y > li').count()) > 10
  );
  await shot(page, 'preselected-collection');
  await page.context().close();
  const one = await open(
    browser,
    common(`dataset="parking-stations.inventory" ${view} zoom="8"`),
    { width: 1280, height: 800 },
    composite
  );
  await settled(one);
  await one
    .getByRole('button', {
      name: /^Show the datasets of Parking stations/,
    })
    .click();
  await one.waitForTimeout(500);
  check(
    'preselected: dataset attribute ticks only that dataset',
    (await one.locator('ul.divide-y ul.ml-4 input:checked').count()) === 1
  );
  await one.context().close();
}

async function cluster(tag = composite) {
  const page = await open(
    browser,
    common(`selected="museums.pois" ${view} zoom="9"`),
    { width: 1280, height: 800 },
    tag
  );
  await settled(page, (c) => c.clusters > 0);
  const found = (await pins(page)).filter(
    (pin) => pin.kind === 'cluster' && pin.count >= 2 && pin.count <= 10
  );
  check('cluster: a small cluster is in view', found.length > 0);
  await clickPin(page, found[0]);
  const panel = page.locator('[role=dialog]');
  await panel.waitFor();
  const header = await text(panel.locator('h3'));
  check(
    'cluster: header names collection and count',
    new RegExp(`^Cluster for Museums with ${found[0].count} markers$`).test(
      header
    ),
    header
  );
  const link = panel.getByRole('link', { name: 'Open in table view' });
  const href = (await link.getAttribute('href')) ?? '';
  check(
    'cluster: "Open in table view" goes through the tool areaUrlTemplate with a bbox',
    /\/datasets\/museums\.pois\?bbox=-?[\d.]+%2C-?[\d.]+%2C-?[\d.]+%2C-?[\d.]+/.test(
      href
    ),
    href
  );
  await panel
    .getByRole('button', { name: 'Some markers may be missing' })
    .click();
  check(
    'cluster: the info popover explains missing markers',
    /may not appear in the table view/.test(await text(panel))
  );
  await panel
    .getByRole('button', { name: 'Some markers may be missing' })
    .click();
  const members = await panel.locator('button.text-left').count();
  check(
    'cluster: members are listed',
    members === found[0].count,
    `${members}`
  );
  await panel.getByPlaceholder('Insert search value ...').fill('zzzzqq');
  check(
    'cluster: the member search filters',
    (await panel.locator('button.text-left').count()) === 0
  );
  await panel.getByPlaceholder('Insert search value ...').fill('');
  await shot(page, 'cluster-detail');
  await panel.locator('button.text-left').first().click();
  check(
    'cluster: a member opens its record detail with a way back',
    (await page.getByRole('button', { name: 'Back to cluster' }).count()) === 1
  );
  await page.getByRole('button', { name: 'Back to cluster' }).click();
  check(
    'cluster: back shows the cluster again',
    (await panel.locator('button.text-left').count()) === members
  );
  check(
    'cluster: the cluster event fires',
    (await events(page, 'cluster')).length >= 1
  );
  await link.click();
  const navigates = await events(page, 'navigate');
  check(
    'cluster: the area link raises navigate with the bbox',
    navigates.some((e) => e.detail.kind === 'area' && e.detail.bbox),
    JSON.stringify(navigates[0]?.detail)
  );
  await panel.getByRole('button', { name: 'Close' }).click();
  check(
    'cluster: close button closes the panel',
    (await page.locator('[role=dialog]').count()) === 0
  );
  await page.context().close();
}

async function bigCluster() {
  const page = await open(
    browser,
    common(`selected="museums.pois" ${view} zoom="6"`),
    { width: 1280, height: 800 },
    composite
  );
  await settled(page, (c) => c.clusters > 0);
  const big = (await pins(page)).find(
    (pin) => pin.kind === 'cluster' && pin.count > 10
  );
  check('big cluster: one with more than 10 points exists', Boolean(big));
  await clickPin(page, big);
  const panel = page.locator('[role=dialog]');
  await panel.waitFor();
  check(
    'big cluster: no member list, area link still offered',
    (await panel.locator('button.text-left').count()) === 0 &&
      (await panel
        .getByRole('link', { name: 'Open in table view' })
        .count()) === 1
  );
  const zoomBefore = (await events(page, 'state')).at(-1)?.detail.zoom;
  await panel.getByRole('button', { name: 'Zoom in' }).click();
  await page.waitForTimeout(1500);
  const zoomAfter = (await events(page, 'state')).at(-1)?.detail.zoom;
  check(
    'big cluster: Zoom in eases two levels',
    zoomAfter - zoomBefore > 1.5,
    `${zoomBefore} -> ${zoomAfter}`
  );
  await page.context().close();
}

async function point(language = 'en', tag = composite) {
  const page = await open(
    browser,
    common(
      `language="${language}" selected="parking-stations.inventory" ${view} zoom="13"`
    ),
    { width: 1280, height: 800 },
    tag
  );
  await settled(page, (c) => c.points > 0);
  const single = (await pins(page)).find((pin) => pin.kind === 'point');
  check(`point ${language}: a single pin exists`, Boolean(single));
  await clickPin(page, single);
  const panel = page.locator('[role=dialog]');
  await panel.waitFor();
  const recordId = (await events(page, 'feature')).at(-1)?.detail.recordId;
  const heading = await text(panel.locator('h3'));
  check(
    `point ${language}: heading is the feature title`,
    heading === single.title,
    heading
  );
  const body = await text(panel);
  check(
    `point ${language}: the collection letter badge shows`,
    /^\S\s/.test(body),
    body.slice(0, 40)
  );
  check(`point ${language}: ID row`, /ID: \S+/.test(body));
  if (language === 'en') {
    check(
      'point: record-specific information',
      /Record-specific information/.test(body)
    );
    check(
      'point: collection-specific information',
      /Collection-specific information:/.test(body)
    );
    const tool = panel.getByRole('link', { name: /Open in the databrowser/ });
    const href = (await tool.getAttribute('href')) ?? '';
    check(
      'point: "Open in <tool>" uses the recordUrlTemplate',
      /\/datasets\/parking-stations\.inventory\/records\//.test(href),
      href
    );
    check(
      'point: Raw opens the record in the API',
      (await panel.getByRole('link', { name: 'Raw' }).count()) === 1
    );
    check(
      'point: collection detail and table view links',
      (await panel
        .getByRole('link', { name: 'Detailpage of collection' })
        .count()) === 1 &&
        (await panel.getByRole('link', { name: 'Table view' }).count()) === 1
    );
    await tool.click();
    const navigates = await events(page, 'navigate');
    check(
      'point: navigate event fired, cancelled by the host',
      navigates.length === 1 && navigates[0].detail.kind === 'tool',
      JSON.stringify(navigates[0]?.detail)
    );
    check('point: feature event', (await events(page, 'feature')).length >= 1);
  }
  await shot(
    page,
    `point-detail-${tag === composite ? 'composite' : 'raw'}-${language}`
  );
  await page.keyboard.press('Escape');
  check(
    `point ${language}: Esc closes the panel`,
    (await page.locator('[role=dialog]').count()) === 0
  );
  await page.context().close();
  return { heading, recordId };
}

async function raw() {
  const page = await open(
    browser,
    common(`collection="parking-stations" ${view} zoom="10"`)
  );
  const c = await settled(page);
  check('raw: pins render', c.points + c.clusters > 0, JSON.stringify(c));
  check(
    'raw: no rail, no header, no frame',
    (await page
      .locator('header, ul.divide-y, .bg-dialog, input[type=checkbox]')
      .count()) === 0
  );
  await shot(page, 'raw');
  await page.context().close();
  const bare = await open(
    browser,
    common(`collection="parking-stations" detail="none" ${view} zoom="13"`)
  );
  await settled(bare, (n) => n.points > 0);
  const single = (await pins(bare)).find((pin) => pin.kind === 'point');
  await clickPin(bare, single);
  await bare.waitForTimeout(500);
  check(
    'raw detail=none: no panel opens',
    (await bare.locator('[role=dialog]').count()) === 0
  );
  const features = await events(bare, 'feature');
  check(
    'raw detail=none: the feature event carries the record',
    features.length === 1 &&
      features[0].detail.datasetId?.startsWith('parking-stations.'),
    JSON.stringify(features[0]?.detail)
  );
  await bare.context().close();
  const tiles = await open(
    browser,
    `tiles="${liveCatalog}/tiles/layers/{z}/{x}/{y}.pbf?keys=parking-stations.inventory&enableclustering=true" layers="stations" ${styles} ${view} zoom="10"`
  );
  const t = await settled(tiles);
  check(
    'raw: tiles attribute works without the catalog',
    t.points + t.clusters > 0,
    JSON.stringify(t)
  );
  await tiles.context().close();
}

async function clusteringRequest() {
  const page = await open(
    browser,
    common(`collection="parking-stations" ${view} zoom="8"`)
  );
  await settled(page);
  await page.waitForTimeout(500);
  const tile = page.requests.find((u) => u.includes('/tiles/layers/'));
  check(
    'clustering: tiles are requested with the old map radius and max zoom',
    Boolean(tile) &&
      /clusterradius=50/.test(tile) &&
      /clustermaxzoom=16/.test(tile),
    tile?.slice(-90)
  );
  await page.context().close();
  const custom = await open(
    browser,
    common(
      `collection="parking-stations" cluster-radius="80" cluster-max-zoom="12" ${view} zoom="8"`
    )
  );
  await settled(custom);
  await custom.waitForTimeout(500);
  const own = custom.requests.find((u) => u.includes('/tiles/layers/'));
  check(
    'clustering: cluster-radius and cluster-max-zoom override it',
    Boolean(own) &&
      /clusterradius=80/.test(own) &&
      /clustermaxzoom=12/.test(own),
    own?.slice(-90)
  );
  await custom.context().close();
}

async function shapes() {
  const page = await open(
    browser,
    common('collection="activities-and-pois" center="11.5,47.25" zoom="10"')
  );
  const c = await settled(page, (n) => n.lines + n.polygons > 0);
  check(
    'shapes: lines or polygons render',
    c.lines + c.polygons > 0,
    JSON.stringify(c)
  );
  await page.mouse.click(640, 400);
  await page.waitForTimeout(300);
  await shot(page, 'shapes');
  await page.context().close();
}

async function restore(found) {
  const attributes = common(
    `dataset="parking-stations.inventory" ${view} zoom="13" record="parking-stations.inventory/${found.recordId}"`
  );
  const page = await open(browser, attributes);
  await settled(page, (c) => c.points > 0);
  await page.waitForTimeout(1500);
  const state = (await events(page, 'state')).at(-1)?.detail;
  check(
    'restore: record + center/zoom select the feature',
    (await page.locator('[role=dialog]').count()) === 1 &&
      state?.record === `parking-stations.inventory/${found.recordId}`,
    state?.record
  );
  await page.context().close();
  const missing = await open(
    browser,
    common(
      `dataset="parking-stations.inventory" ${view} zoom="13" record="parking-stations.inventory/nope"`
    )
  );
  await settled(missing, (c) => c.points > 0);
  await missing.waitForTimeout(1500);
  const errors = await events(missing, 'error');
  check(
    'restore: unknown record reports an error event',
    errors.some((e) => /nope/.test(e.detail.message))
  );
  await missing.context().close();
}

async function mobile() {
  const page = await open(
    browser,
    common(`selected="museums.pois" ${view} zoom="8"`),
    { width: 390, height: 800 },
    composite
  );
  await settled(page);
  check(
    'mobile: rail hidden until the Collections button is pressed',
    (await page.getByPlaceholder('Insert search value ...').isVisible()) ===
      false
  );
  await page.getByRole('button', { name: 'Collections' }).click();
  check(
    'mobile: the Collections button shows the rail',
    await page.getByPlaceholder('Insert search value ...').isVisible()
  );
  await shot(page, 'mobile-rail');
  await page.context().close();
}

async function keyboard() {
  const page = await open(
    browser,
    common(`collection="museums" ${view} zoom="13"`)
  );
  await settled(page, (c) => c.points + c.clusters > 0);
  const one = (await pins(page))[0];
  await clickPin(page, one);
  await page.locator('[role=dialog]').waitFor();
  const named = await page
    .locator('[role=dialog]')
    .getAttribute('aria-labelledby');
  check('keyboard: dialog is labelled by its heading', Boolean(named));
  check(
    'keyboard: the heading takes focus',
    await page.evaluate(`${mapRoot}.shadowRoot.activeElement?.tagName === 'H3'`)
  );
  await page.keyboard.press('Escape');
  check(
    'keyboard: Esc closes',
    (await page.locator('[role=dialog]').count()) === 0
  );
  await page.context().close();
}

// Frame times while panning and zooming 16k accommodations, and time to the first idle.
async function perf() {
  for (const [name, attributes] of [
    ['basemap only', ''],
    ['accommodation', 'collection="accommodation"'],
    [
      'accommodation, no clustering (thousands of pins)',
      'collection="accommodation" cluster-max-zoom="0"',
    ],
    ['parking-stations', 'collection="parking-stations"'],
  ]) {
    const page = await open(browser, common(`${attributes} ${view} zoom="9"`));
    const started = Date.now();
    await settled(page, attributes ? undefined : () => true);
    const idle = Date.now() - started;
    await page.evaluate(() => {
      window.__frames = [];
      let last = performance.now();
      const tick = (now) => {
        window.__frames.push(now - last);
        last = now;
        window.__tick = requestAnimationFrame(tick);
      };
      window.__tick = requestAnimationFrame(tick);
    });
    await page.mouse.move(640, 400);
    await page.mouse.down();
    for (let step = 0; step < 40; step++) {
      await page.mouse.move(640 + (step % 20) * 8 - 80, 400 + step * 4, {
        steps: 2,
      });
    }
    await page.mouse.up();
    for (let step = 0; step < 12; step++) {
      await page.mouse.wheel(0, step < 6 ? -120 : 120);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(500);
    const frames = await page.evaluate(() => {
      cancelAnimationFrame(window.__tick);
      return window.__frames.slice(1);
    });
    const sorted = [...frames].sort((a, b) => a - b);
    const pick = (q) =>
      sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))];
    const c = await counts(page);
    console.log(
      `     perf ${name}: first idle ${idle} ms, ${frames.length} frames, median ${pick(0.5).toFixed(1)} ms, p95 ${pick(0.95).toFixed(1)} ms, max ${sorted.at(-1).toFixed(1)} ms, in view ${JSON.stringify(c)}`
    );
    await page.context().close();
  }
}

// Scenario names after the mode run only those, e.g. `replay cluster shapes`.
const only = process.argv.slice(3);
const wants = (name) => (only.length ? only.includes(name) : name !== 'perf');

const found = {};
if (wants('overview')) await overview();
if (wants('select')) await select();
if (wants('preselected')) await preselected();
if (wants('point') || wants('restore')) {
  const parking = await point('en');
  found.recordId = parking.recordId;
}
if (wants('point')) {
  await point('de');
  await point('en', 'opendatahub-map');
}
if (wants('cluster')) {
  await cluster();
  await cluster('opendatahub-map');
  await bigCluster();
}
if (wants('raw')) await raw();
if (wants('clustering')) await clusteringRequest();
if (wants('shapes')) await shapes();
if (wants('restore')) await restore(found);
if (wants('mobile')) await mobile();
if (wants('keyboard')) await keyboard();
if (wants('perf')) await perf();
await browser.close();
server.close();

if (mode === 'record')
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 1)}\n`);
console.log(
  failures.length
    ? `\n${failures.length} check(s) failed`
    : '\nall checks passed'
);
process.exit(failures.length ? 1 : 0);
