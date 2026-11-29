// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// MapLibre's own stylesheet is global; the core's rules are scoped to its
// maps, so the app's other maps keep their controls
import 'maplibre-gl/dist/maplibre-gl.css';
import 'opendatahub-vue-design/map-core.css';

export { MapView } from 'opendatahub-vue-design/map';
