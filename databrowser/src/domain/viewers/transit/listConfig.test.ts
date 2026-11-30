// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import { recorded } from './__fixtures__/querifyHttp';
import { t } from './__fixtures__/transitText';
import type { EntityPage, GraphVersion, TypeDescriptor } from './api/types';
import {
  isNodeType,
  presentTypes,
  rowModel,
  tableConfig,
  targetsOf,
  type TargetLocation,
} from './listConfig';

const graph = recorded<GraphVersion>('graph');
const present = presentTypes(graph.types);
const typeOf = (name: string) =>
  graph.types.find((type) => type.name === name) as TypeDescriptor;
// Where the list leads a reference with one target type in the archive
const location: TargetLocation = (column, id) => {
  const targets = targetsOf(column, present);
  return targets.length === 1 ? `${targets[0]}/${id}` : undefined;
};

describe('the list configuration of a type', () => {
  const routes = tableConfig(typeOf('routes'));
  const element = (title: string) =>
    routes.elements.find((e) => e.title === title)!;

  it('has one column per descriptor column, in order', () => {
    expect(routes.elements.map((e) => e.title)).toEqual(
      typeOf('routes').columns.map((c) => c.title ?? c.name)
    );
  });

  it('sorts and filters only the columns the descriptor marks filterable', () => {
    expect(element('Route type')).toMatchObject({
      sortable: true,
      filterable: true,
      params: { filterPath: 'route_type' },
    });
    expect(element('Route description')).toMatchObject({
      sortable: false,
      filterable: false,
    });
    expect(element('Route description').params).toBeUndefined();
  });

  it('renders values with the clamped text cell and references with the link cell', () => {
    expect(element('Route short name')).toMatchObject({
      component: 'TransitTextCell',
      objectMapping: { text: 'display.route_short_name' },
    });
    expect(element('Agency ID')).toMatchObject({
      component: 'TransitValueCell',
      objectMapping: { cell: 'cells.agency_id' },
    });
  });

  it('takes the title the descriptor gives a column', () => {
    expect(tableConfig(typeOf('shapes')).elements[1].title).toBe('Points');
  });
});

describe('the types of the archive', () => {
  it('leave out the files the archive does not have', () => {
    expect(present.map((type) => type.name)).toEqual([
      'agency',
      'stops',
      'routes',
      'trips',
      'stop_times',
      'calendar',
      'calendar_dates',
      'frequencies',
      'shapes',
      'translations',
      'operator_notes',
    ]);
  });
});

describe('the targets of a reference', () => {
  const column = (type: string, name: string) =>
    typeOf(type).columns.find((c) => c.name === name)!;

  it('are the declared types the archive has', () => {
    expect(targetsOf(column('trips', 'route_id'), present)).toEqual(['routes']);
    expect(targetsOf(column('trips', 'service_id'), present)).toEqual([
      'calendar',
      'calendar_dates',
    ]);
  });

  it('are none when the declared type is not in the archive', () => {
    expect(targetsOf(column('routes', 'network_id'), present)).toEqual([]);
  });
});

describe('a row of the list', () => {
  const page = recorded<EntityPage>('stop-times-filtered');

  it('shows an enum by its label and its value', () => {
    const row = rowModel(t, typeOf('stop_times'), page.items[0], location);
    expect(row.display.pickup_type).toBe('None (1)');
    expect(row.display.stop_headsign).toBeUndefined();
  });

  it('links a reference to its target entity', () => {
    const row = rowModel(t, typeOf('stop_times'), page.items[0], location);
    expect(row.cells.stop_id).toEqual({
      text: 'it:22021:2261:0:654',
      mono: true,
      to: 'stops/it:22021:2261:0:654',
    });
  });

  it('shows a reference to a type the archive lacks as text', () => {
    const route = recorded<EntityPage>('routes').items[0];
    const row = rowModel(
      t,
      typeOf('routes'),
      { ...route, network_id: 'n1' },
      location
    );
    expect(row.cells.network_id).toEqual({
      text: 'n1',
      mono: true,
      to: undefined,
    });
    expect(row.cells.agency_id).toEqual({ text: '–' });
  });

  it('gives a service time past 24:00 its clock time and day', () => {
    const row = rowModel(
      t,
      typeOf('stop_times'),
      { ...page.items[0], departure_time: '25:10:00' },
      location
    );
    expect(row.display.departure_time).toBe('25:10:00 (01:10, +1 d)');
    expect(row.display.arrival_time).toBe('12:49:00');
  });

  it('writes a GTFS date with dashes and a boolean as yes or no', () => {
    const row = rowModel(
      t,
      typeOf('calendar'),
      {
        _id: 'T0',
        service_id: 'T0',
        monday: '1',
        sunday: '0',
        start_date: '20251214',
        end_date: null,
      },
      location
    );
    expect(row.display).toMatchObject({
      monday: 'yes',
      sunday: 'no',
      start_date: '2025-12-14',
      end_date: undefined,
    });
  });
});

describe('NeTEx node types', () => {
  it('recognizes nodes even when the service assigns them a layer', () => {
    const netex = recorded<GraphVersion>('netex-graph');
    expect(
      isNodeType(netex.types.find((type) => type.name === 'codespace')!)
    ).toBe(true);
    expect(
      isNodeType(netex.types.find((type) => type.name === 'service_journey')!)
    ).toBe(false);
  });
});
