// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// The map core with its stylesheet. The stylesheet is global: once a page
// that imports this has loaded, its `.maplibregl-*` rules also restyle the
// controls of the app's other maps
import '@odh/design-system/map.css';

export { MapView } from '@odh/design-system/map';
