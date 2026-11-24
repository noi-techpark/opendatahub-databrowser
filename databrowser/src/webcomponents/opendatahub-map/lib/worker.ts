// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { setWorkerUrl } from 'maplibre-gl';
import workerSource from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw';

// The standalone bundle has no file next to it that MapLibre could find its worker in, so the
// worker travels inside the bundle and starts from a Blob. Hosts with a strict CSP use the ES module.
export function configureWorker() {
  const blob = new Blob([workerSource], { type: 'text/javascript' });
  setWorkerUrl(URL.createObjectURL(blob));
}
