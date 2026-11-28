// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import {
  dash,
  detailCategory,
  detailSection,
  detailView,
  noticeProperty,
  textProperty,
  type Translate,
  urlProperty,
} from '../../datasets/ui/common/generatedDetail';
import { enumText } from '../../live/liveText';
import type { Gbfs } from './gbfs';

const indexed = <T>(items: T[], make: (item: T) => unknown) =>
  Object.fromEntries(items.map((item, i) => [`i${i}`, make(item)]));

/**
 * The System part of a GBFS system as the content detail draws a record:
 * what it says of itself, its vehicle types, pricing, rental hours and
 * regions, one category each. A feed the system does not publish says so in
 * its category.
 */
export const systemDetail = (t: Translate, gbfs: Gbfs) => {
  const text = (key: string, named?: Record<string, string | number>) =>
    t(`viewers.gbfs.system.${key}`, named);
  const none = (title: string, path: string) => [
    detailSection(title, [noticeProperty(`none.${path}`)]),
  ];

  const view = detailView([
    detailCategory(
      text('title'),
      'system',
      gbfs.system.length === 0
        ? none(text('title'), 'system')
        : [
            detailSection(
              text('title'),
              gbfs.system.map(({ key, href }, i) =>
                (href == null ? textProperty : urlProperty)(
                  text(`facts.${key}`),
                  `facts.i${i}`
                )
              )
            ),
          ]
    ),
    detailCategory(
      text('vehicleTypes'),
      'vehicle-types',
      gbfs.vehicleTypes.length === 0
        ? none(text('vehicleTypes'), 'types')
        : gbfs.vehicleTypes.map((type, i) =>
            detailSection(type.name ?? type.id, [
              textProperty(text('types.type'), `types.i${i}.id`, {
                mono: true,
              }),
              textProperty(text('types.form'), `types.i${i}.form`),
              textProperty(text('types.propulsion'), `types.i${i}.propulsion`),
              textProperty(text('types.range'), `types.i${i}.range`),
            ])
          )
    ),
    detailCategory(
      text('pricing'),
      'pricing',
      gbfs.pricing.length === 0
        ? none(text('pricing'), 'pricing')
        : gbfs.pricing.map((plan, i) =>
            detailSection(plan.name ?? plan.id, [
              textProperty(text('price'), `pricing.i${i}.price`),
              textProperty(text('description'), `pricing.i${i}.description`),
            ])
          )
    ),
    detailCategory(
      text('hours'),
      'hours',
      gbfs.hours.length === 0
        ? none(text('hours'), 'hours')
        : [
            detailSection(
              text('hours'),
              gbfs.hours.map(({ days }, i) =>
                textProperty(days.join(', '), `hours.i${i}`)
              )
            ),
          ]
    ),
    detailCategory(
      text('regions'),
      'regions',
      gbfs.regions.length === 0
        ? none(text('regions'), 'regions')
        : [
            detailSection(
              text('regions'),
              gbfs.regions.map((region, i) =>
                textProperty(region.name ?? region.id, `regions.i${i}`, {
                  mono: true,
                })
              )
            ),
          ]
    ),
  ]);

  const data = {
    none: {
      system: text('none', { file: 'system_information' }),
      types: text('none', { file: 'vehicle_types' }),
      pricing: text('noPricing'),
      hours: text('notPublished'),
      regions: text('notPublished'),
    },
    facts: indexed(gbfs.system, ({ value }) => value),
    types: indexed(gbfs.vehicleTypes, (type) => ({
      id: type.id,
      form: dash(enumText(type.formFactor)),
      propulsion: dash(enumText(type.propulsion)),
      range:
        type.maxRange == null
          ? '–'
          : t('viewers.gbfs.km', { km: (type.maxRange / 1000).toFixed(1) }),
    })),
    pricing: indexed(gbfs.pricing, (plan) => ({
      price: dash(plan.price),
      description: dash(plan.description),
    })),
    hours: indexed(gbfs.hours, (hours) =>
      text('hoursRange', {
        start: hours.start ?? '–',
        end: hours.end ?? '–',
        users: hours.userTypes.join(', '),
      })
    ),
    regions: indexed(gbfs.regions, ({ id }) => id),
  };

  return { view, data };
};
