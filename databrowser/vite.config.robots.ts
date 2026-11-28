// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: CC0-1.0

import type { Plugin } from 'vite';

const placeholder = '%VITE_APP_META_ROBOTS%';

/**
 * The robots meta tag of a build. The variable holds the whole tag, as the
 * deployments set it; a bare directive such as `noindex` is wrapped into one,
 * and an unset variable leaves no text on the page.
 */
export const robotsTag = (value: string | undefined): string => {
  const directive = value?.trim() ?? '';
  if (directive === '' || directive.startsWith('<')) return directive;
  return `<meta name="robots" content="${directive}" />`;
};

export const robotsMeta = (): Plugin => {
  let value: string | undefined;
  return {
    name: 'robots-meta',
    configResolved(config) {
      value = config.env.VITE_APP_META_ROBOTS;
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace(placeholder, robotsTag(value)),
    },
  };
};
