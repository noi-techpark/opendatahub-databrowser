// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

// maplibre-gl 6 looks for its worker next to its own module file, which no
// longer holds once Vite bundles it; this is the worker file Vite emits
export const maplibreWorkerUrl = workerUrl;
