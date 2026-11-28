// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// @vitest-environment node

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();

const importErrors = async (source: string, filePath: string) =>
  (
    await eslint.lintText(`import '${source}';\n`, { filePath })
  )[0].messages.filter(({ ruleId }) => ruleId === 'no-restricted-imports')
    .length;

describe('the import direction', () => {
  it.each([
    ['src/domain/datasets/ui/header/x.ts', '../../../viewers/registry'],
    ['src/domain/datasets/x.ts', '@/domain/viewers/shell/useViewerBody'],
    ['src/domain/cellComponents/x.ts', '../viewers/transit/cells'],
    ['src/domain/timeseries/x.ts', '../viewers/registry'],
    ['src/domain/catalog/x.ts', '../viewers/registry'],
    ['src/domain/viewers/realtime/x.ts', '../../home/useNarrowScreen'],
    ['src/domain/live/ui/x.ts', '@/domain/home/ui/designLabels'],
    ['src/domain/timeseries/charts/x.ts', '../../home/ui/ViewSwitch.vue'],
    ['src/components/x.ts', '@/domain/home/useHome'],
    ['src/domain/viewers/shell/x.ts', '../../../pages/datasets/Layout.vue'],
    ['src/domain/home/x.ts', '../../pages/HomePage.vue'],
  ])('refuses in %s an import of %s', async (file, source) => {
    expect(await importErrors(source, file)).toBe(1);
  });

  it.each([
    ['src/pages/HomePage.vue', '@/domain/home/useHome'],
    ['src/routes.ts', './domain/home/homeRoute'],
    ['src/domain/home/ui/x.ts', '../useHome'],
    ['src/domain/home/x.ts', '../viewers/registry'],
    ['src/domain/viewers/timeseries/x.ts', '../../timeseries/seriesScope'],
    ['src/domain/viewers/x.ts', '../datasets/ui/header/bodyHeader'],
    ['src/domain/viewers/x.test.ts', '../../pages/__fixtures__/recordedHttp'],
  ])('lets %s import %s', async (file, source) => {
    expect(await importErrors(source, file)).toBe(0);
  });
});
