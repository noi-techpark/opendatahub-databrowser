// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { mobilityConfigs } from '../../../../config/mobility';
import { tourismConfigs } from '../../../../config/tourism';
import { configuredStandards } from '../../../viewers/registry';
import { ViewRegistry } from './types';

/**
 * Binds catalog distributions to the authored view configurations. It is
 * maintained by hand: picking a view is explicit, deterministic and covered by
 * viewRegistry.coverage.test.ts.
 *
 * Keys are exact strings, there is no pattern matching. Content entities that
 * the API serves below a path (`Weather/Forecast`) are keyed by the whole path
 * after the version.
 */
export const viewRegistry: ViewRegistry = {
  standards: configuredStandards,

  distributions: {},

  keys: {
    'opendatahub-content/v1/Accommodation': tourismConfigs.accommodation,
    'opendatahub-content/v1/AccommodationRoom':
      tourismConfigs.accommodationRooms,
    'opendatahub-content/v1/AccommodationTypes':
      tourismConfigs.accommodationTypes,
    'opendatahub-content/v1/Announcement': tourismConfigs.announcement,
    'opendatahub-content/v1/Article': tourismConfigs.article,
    'opendatahub-content/v1/District': tourismConfigs.district,
    'opendatahub-content/v1/Event': tourismConfigs.event,
    'opendatahub-content/v1/EventShort': tourismConfigs.eventShort,
    'opendatahub-content/v1/EventTopics': tourismConfigs.eventTopics,
    'opendatahub-content/v1/ExperienceArea': tourismConfigs.experienceArea,
    'opendatahub-content/v1/Gastronomy': tourismConfigs.gastronomy,
    'opendatahub-content/v1/MetaData': tourismConfigs.metaData,
    'opendatahub-content/v1/MetaRegion': tourismConfigs.metaRegion,
    'opendatahub-content/v1/Municipality': tourismConfigs.municipality,
    'opendatahub-content/v1/ODHActivityPoi': tourismConfigs.odhActivityPoi,
    'opendatahub-content/v1/ODHActivityPoiTypes':
      tourismConfigs.odhActivityPoiTypes,
    'opendatahub-content/v1/ODHTag': tourismConfigs.odhTag,
    'opendatahub-content/v1/Publisher': tourismConfigs.publishedOn,
    'opendatahub-content/v1/PushResponse': tourismConfigs.pushResponse,
    'opendatahub-content/v1/Region': tourismConfigs.region,
    'opendatahub-content/v1/SkiArea': tourismConfigs.skiArea,
    'opendatahub-content/v1/SkiRegion': tourismConfigs.skiRegion,
    'opendatahub-content/v1/Source': tourismConfigs.source,
    'opendatahub-content/v1/SpatialData': tourismConfigs.spatialData,
    'opendatahub-content/v1/Tag': tourismConfigs.tag,
    'opendatahub-content/v1/TourismAssociation':
      tourismConfigs.tourismAssociation,
    'opendatahub-content/v1/Trip': tourismConfigs.trip,
    'opendatahub-content/v1/Venue': tourismConfigs.venue,
    'opendatahub-content/v1/Weather': tourismConfigs.weather,
    'opendatahub-content/v1/Weather/District': tourismConfigs.weatherDistrict,
    'opendatahub-content/v1/Weather/Forecast': tourismConfigs.weatherForecast,
    'opendatahub-content/v1/Weather/Measuringpoint':
      tourismConfigs.measuringPoint,
    'opendatahub-content/v1/Weather/Realtime': tourismConfigs.weatherRealTime,
    'opendatahub-content/v1/Weather/SnowReport': tourismConfigs.snowReport,
    'opendatahub-content/v1/WeatherHistory': tourismConfigs.weatherInfo,
    'opendatahub-content/v1/WebcamInfo': tourismConfigs.webcamInfo,
    'opendatahub-content/v1/WineAward': tourismConfigs.wineAward,
  },

  wildcards: {
    'opendatahub-timeseries/v2/*/static': mobilityConfigs.stationTypes,
    'opendatahub-timeseries/v2/*/realtime': mobilityConfigs.stationTypesLatest,
  },
};

/**
 * Distributions of a claimed standard that have no view yet. Each entry is the
 * key that resolves to "no view configured", with the reason it is accepted.
 * The coverage test fails for an entry that is not a gap any more.
 */
export const acknowledgedGaps: Record<string, string> = {
  'opendatahub-content/v1/AccommodationFeatures/static':
    'Deprecated distribution without an authored view yet, the generated view can be picked explicitly',
};
