// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  dash,
  detailCategory,
  detailSection,
  detailView,
  textProperty,
  type Translate,
} from '../../datasets/ui/common/generatedDetail';
import { leaves } from '../../live/feedTree';
import { enumText } from '../../live/liveText';
import type { Vehicle } from './model';
import type { useRealtimeText } from './realtimeText';

export interface VehicleDetailInput {
  t: Translate;
  // The words of the feed's format for a vehicle, a line or a trip
  term: Translate;
  text: ReturnType<typeof useRealtimeText>;
  vehicle: Vehicle;
  // The entity of the feed the vehicle was read from, whole
  entity: unknown;
}

const coordinate = (value: number) => value.toFixed(6);

/**
 * A vehicle as the content detail draws a record: what the viewer reads of
 * it, and every field its entity carries under its own name, one category
 * each.
 */
export const vehicleDetail = ({
  t,
  term,
  text,
  vehicle,
  entity,
}: VehicleDetailInput) => {
  const fields = leaves(entity);

  const view = detailView([
    detailCategory(t('viewers.realtime.record.detail.vehicle'), 'vehicle', [
      detailSection(t('viewers.realtime.record.detail.facts'), [
        textProperty(term('vehicle'), 'facts.label'),
        textProperty(t('viewers.realtime.record.id'), 'facts.id', {
          mono: true,
        }),
        textProperty(t('viewers.realtime.columns.lastReport'), 'facts.report'),
        textProperty(term('route'), 'facts.route', { mono: true }),
        textProperty(term('trip'), 'facts.trip', { mono: true }),
        textProperty(
          t('viewers.realtime.record.detail.status'),
          'facts.status'
        ),
        textProperty(term('stop'), 'facts.stop', { mono: true }),
        textProperty(t('viewers.realtime.columns.delay'), 'facts.delay'),
      ]),
      detailSection(t('viewers.realtime.record.detail.position'), [
        textProperty(
          t('viewers.realtime.record.detail.latitude'),
          'facts.latitude'
        ),
        textProperty(
          t('viewers.realtime.record.detail.longitude'),
          'facts.longitude'
        ),
      ]),
    ]),
    detailCategory(t('viewers.realtime.record.detail.entity'), 'entity', [
      detailSection(
        t('viewers.realtime.record.detail.fields', { count: fields.length }),
        fields.map(([path], i) =>
          textProperty(path, `entity.f${i}`, { mono: true })
        )
      ),
    ]),
  ]);

  const [longitude, latitude] = vehicle.position ?? [];

  const data = {
    facts: {
      label: dash(vehicle.label),
      id: vehicle.id,
      report: text.time(vehicle.reportedAt),
      route: dash(vehicle.routeId),
      trip: dash(vehicle.tripId),
      status: dash(enumText(vehicle.status)),
      stop: dash(vehicle.stopId),
      delay: dash(text.delay(vehicle.delay)),
      latitude: latitude == null ? '–' : coordinate(latitude),
      longitude: longitude == null ? '–' : coordinate(longitude),
    },
    entity: Object.fromEntries(fields.map(([, value], i) => [`f${i}`, value])),
  };

  return { view, data };
};
