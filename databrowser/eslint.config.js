// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import pluginVue from 'eslint-plugin-vue';
import vueTsEslintConfig from '@vue/eslint-config-typescript';
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting';
import standardNames from './src/domain/catalog/standardNames.json' with { type: 'json' };

// Only the viewer registry compares a distribution's standard; the pages and
// the configured bodies read the capabilities of the viewer
// (doc/developers/viewers.md)
const standardName = `/^(${standardNames.join('|')})$/`;
const standardComparison = [
  `BinaryExpression[operator=/^[!=]==?$/] > Literal[value=${standardName}]`,
  `SwitchCase > Literal.test[value=${standardName}]`,
  `CallExpression[callee.property.name=/^(includes|has|startsWith)$/] > Literal.arguments[value=${standardName}]`,
].map((selector) => ({
  selector,
  message:
    'Compare standards only in src/domain/viewers/registry.ts; read the capabilities of the viewer instead.',
}));
const standardComparisons = (files) => ({
  name: 'app/no-standard-comparison',
  files,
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

  standardComparisons(['src/domain/datasets/**', 'src/pages/**']),

  skipFormatting,
];
