// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { configureMap } from 'opendatahub-vue-design/map';
import { mapStyleUrl } from '@/components/map/consts';
import { maplibreWorkerUrl } from '@/components/map/workerUrl';

export const configureDesignSystemMap = () =>
  configureMap({ styleUrl: mapStyleUrl, workerUrl: maplibreWorkerUrl });
