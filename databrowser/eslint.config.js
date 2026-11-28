// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import pluginVue from 'eslint-plugin-vue';
import vueTsEslintConfig from '@vue/eslint-config-typescript';
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting';
import standardNames from './src/domain/catalog/standardNames.json' with { type: 'json' };

// Only the rows of the viewer registry name a distribution's standard; every
// other module reads the viewer, its capabilities or its row
// (doc/developers/viewers.md)
const standardName = `/^(${standardNames.join('|')})$/`;
const standardComparison = [
  `BinaryExpression[operator=/^[!=]==?$/] > Literal[value=${standardName}]`,
  `SwitchCase > Literal.test[value=${standardName}]`,
  `CallExpression[callee.property.name=/^(includes|has|startsWith)$/] > Literal.arguments[value=${standardName}]`,
  // a list of standards to test against, as in ['gtfs-rt', 'siri'].includes(name)
  `ArrayExpression > Literal[value=${standardName}]`,
].map((selector) => ({
  selector,
  message:
    'Name standards only in the rows of src/domain/viewers/registry.ts; read the viewer, its capabilities or its row instead.',
}));
const standardComparisons = (files, ignores) => ({
  name: 'app/no-standard-comparison',
  files,
  ignores,
  rules: {
    'no-restricted-syntax': ['error', ...standardComparison],
    'vue/no-restricted-syntax': ['error', ...standardComparison],
  },
});

export default [
  {
    name: 'app/files-to-lint',
    files: ['**/*.{ts,vue}'],
  },

  {
    name: 'app/files-to-ignore',
    ignores: ['**/dist/**', '**/dist-ssr/**', '**/coverage/**'],
  },

  ...pluginVue.configs['flat/essential'],
  ...vueTsEslintConfig(),

  // Tests pick their fixtures by standard; the registry rows hold no comparison
  standardComparisons(
    ['src/domain/**', 'src/pages/**'],
    ['src/**/*.test.ts', 'src/**/__fixtures__/**']
  ),

  skipFormatting,
];
