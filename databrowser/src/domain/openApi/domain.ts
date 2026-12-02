// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mobilityApiUrl, withOdhBaseUrl } from '../../config/utils';
import { DomainWithOpenApiDocument } from './types';

export const domainWithOpenApiDocument = {
  tourism: {
    description: 'Open Data Hub Tourism API',
    documentUrl: withOdhBaseUrl('/json/swagger.json'),
    baseUrl: withOdhBaseUrl(''),
  },
  mobility: {
    description: 'Open Data Hub Mobility API',
    documentUrl: `${mobilityApiUrl}/v2/apispec`,
    baseUrl: mobilityApiUrl,
  },
};

const domainKeys = new Set(Object.keys(domainWithOpenApiDocument));

export const domainIsKnownToHaveOpenApiDocument = (
  s: string | undefined | null
): s is DomainWithOpenApiDocument => s != null && domainKeys.has(s);
