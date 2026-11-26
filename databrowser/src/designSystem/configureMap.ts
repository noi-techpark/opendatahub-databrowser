// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { configureMap } from '@odh/design-system/map';
import { mapStyleUrl } from '@/components/map/consts';
import { maplibreWorkerUrl } from '@/components/map/workerUrl';

export const configureDesignSystemMap = () =>
  configureMap({ styleUrl: mapStyleUrl, workerUrl: maplibreWorkerUrl });
