// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { isRef } from 'vue';
import { createI18n, I18n, Locale } from 'vue-i18n';

export const setupI18n = async (
  options = { locale: 'en', warnHtmlMessage: false }
) => {
  const i18n = createI18n(options);
  setI18nLanguage(i18n, options.locale);
  await loadLocaleMessages(i18n, options.locale);
  return i18n;
};

export function setI18nLanguage(i18n: I18n, locale: Locale) {
  if (isRef(i18n.global.locale)) {
    i18n.global.locale.value = locale;
  } else {
    i18n.global.locale = locale;
  }

  // Set html lang attribute
  document.querySelector('html')?.setAttribute('lang', locale);
}

type MessageFiles = Record<string, () => Promise<Record<string, unknown>>>;

// Each viewer folder keeps its strings next to its code
const viewerMessageFiles = import.meta.glob<Record<string, unknown>>(
  './domain/viewers/*/*.json',
  { import: 'default' }
);

/** The strings of every viewer folder in a locale, keyed by folder. */
export const loadViewerMessages = async (
  files: MessageFiles,
  locale: Locale
): Promise<Record<string, Record<string, unknown>>> =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(files)
        .filter(([path]) => path.endsWith(`/${locale}.json`))
        .map(async ([path, load]) => [path.split('/').at(-2)!, await load()])
    )
  );

export const loadLocaleMessages = async (i18n: I18n, locale: Locale) => {
  // Load locale messages with dynamic import
  const messages = await import(`./locales/${locale}.json`);
  i18n.global.setLocaleMessage(locale, {
    ...messages.default,
    viewers: await loadViewerMessages(viewerMessageFiles, locale),
  });
};
