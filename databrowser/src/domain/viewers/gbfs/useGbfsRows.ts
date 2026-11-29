// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { MapLayerSpec } from 'opendatahub-vue-design/map';
import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CellComponent } from '../../cellComponents/types';
import { computeRecordRows } from '../../datasets/ui/tableView/load/tableRows';
import { column } from './columns';
import type { Gbfs } from './gbfs';
import type { GbfsUrl } from './urlState';
import { liveCell } from '../../live/cells/names';
import { gbfsCell } from './cells/names';

/**
 * The stations and free vehicles of a system as the address filters them,
 * their columns and the map's layers. They change with the read and the
 * address only; ages tick in their cells from the page's clock.
 */
export const useGbfsRows = (
  gbfs: Ref<Gbfs>,
  url: GbfsUrl,
  readAt: Ref<number | undefined>
) => {
  const { t } = useI18n();
  const state = computed(() => url.state.value);

  // How far the system's clock runs from this one, so a feed that lags reads as it is
  const offset = computed(() =>
    gbfs.value.lastUpdated == null || readAt.value == null
      ? 0
      : gbfs.value.lastUpdated - readAt.value
  );

  const stationCols = computed(() => [
    column(
      t('viewers.gbfs.columns.station'),
      liveCell.LiveNameCell,
      { title: 'name', code: 'id' },
      'w-52'
    ),
    column(
      t('viewers.gbfs.columns.available'),
      gbfsCell.GbfsAvailabilityCell,
      { bikes: 'bikes', docks: 'docks', disabled: 'bikesDisabled' },
      'w-44'
    ),
    column(
      t('viewers.gbfs.columns.lastReported'),
      liveCell.LiveAgeCell,
      { at: 'seenAt' },
      'w-32'
    ),
    column(
      t('viewers.gbfs.columns.state'),
      gbfsCell.GbfsStateCell,
      {
        installed: 'installed',
        renting: 'renting',
        returning: 'returning',
        virtual: 'virtual',
      },
      'w-60'
    ),
    column(
      t('viewers.gbfs.columns.capacity'),
      CellComponent.StringCell,
      { text: 'capacityText' },
      'w-24'
    ),
  ]);

  const vehicleCols = computed(() =>
    (
      [
        [
          'vehicle',
          liveCell.LiveNameCell,
          { title: 'type', code: 'id' },
          'w-44',
        ],
        ['state', CellComponent.StringCell, { text: 'stateText' }, 'w-32'],
        [
          'atStation',
          CellComponent.StringCell,
          { text: 'stationText' },
          'w-56',
        ],
        ['range', CellComponent.StringCell, { text: 'rangeText' }, 'w-24'],
      ] as const
    ).map(([title, cell, mapping, className]) =>
      column(t(`viewers.gbfs.columns.${title}`), cell, mapping, className)
    )
  );

  const stations = computed(() =>
    gbfs.value.stations
      .filter(
        (station) =>
          state.value.region === '' || station.region === state.value.region
      )
      .filter((station) => !state.value.renting || station.renting === true)
      .map((station) => ({
        ...station,
        capacityText: station.capacity == null ? '–' : String(station.capacity),
        seenAt:
          station.reportedAt == null
            ? undefined
            : station.reportedAt - offset.value,
      }))
  );

  const stationName = computed(
    () => new Map(gbfs.value.stations.map((s) => [s.id, s.name]))
  );

  const vehicles = computed(() =>
    gbfs.value.vehicles.map((vehicle) => ({
      ...vehicle,
      stateText: [
        vehicle.reserved
          ? t('viewers.gbfs.vehicle.reserved')
          : t('viewers.gbfs.vehicle.free'),
        vehicle.disabled ? t('viewers.gbfs.vehicle.disabled') : undefined,
      ]
        .filter(Boolean)
        .join(', '),
      stationText:
        vehicle.stationId == null
          ? '–'
          : (stationName.value.get(vehicle.stationId) ??
            t('viewers.gbfs.vehicle.unlisted', { id: vehicle.stationId })),
      rangeText:
        vehicle.range == null
          ? '–'
          : t('viewers.gbfs.km', { km: (vehicle.range / 1000).toFixed(1) }),
    }))
  );

  const stationRecords = computed(() =>
    computeRecordRows(stationCols.value, stations.value, (s) => s.id)
  );

  const vehicleRecords = computed(() =>
    computeRecordRows(vehicleCols.value, vehicles.value, (v) => v.id)
  );

  const stationIds = computed(() => new Set(stations.value.map((s) => s.id)));

  // A station's state is in its row and card, never in its pin, so the pins
  // and their clusters keep the colour of their layer in the legend
  const layers = computed<MapLayerSpec[]>(() => [
    {
      id: 'stations',
      title: t('viewers.gbfs.layers.stations'),
      color: 'map-kind-1',
      source: {
        type: 'features',
        features: gbfs.value.stationFeatures.filter((f) =>
          stationIds.value.has(f.id)
        ),
      },
    },
    {
      id: 'vehicles',
      title: t('viewers.gbfs.layers.vehicles'),
      color: 'map-kind-3',
      source: { type: 'live', features: gbfs.value.vehicleFeatures },
    },
  ]);

  const chips = computed(() => [
    ...(state.value.region !== ''
      ? [
          {
            id: 'region',
            text: t('viewers.gbfs.chips.region', {
              region: state.value.region,
            }),
          },
        ]
      : []),
    ...(state.value.renting
      ? [{ id: 'renting', text: t('viewers.gbfs.filters.renting') }]
      : []),
  ]);

  const clearChip = (id: string) =>
    url.set(id === 'region' ? { region: '' } : { renting: false });

  return {
    stationCols,
    vehicleCols,
    stationRecords,
    vehicleRecords,
    layers,
    chips,
    clearChip,
  };
};
