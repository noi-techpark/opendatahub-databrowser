// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { CatalogProvider } from './types';

/** Names of the entries that name a provider; an entry without one adds nothing. */
export const providerNamesOf = (providers: readonly CatalogProvider[]) =>
  providers.flatMap(({ provider }) => (provider ? [provider.name] : []));
