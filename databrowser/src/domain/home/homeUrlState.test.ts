// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { serialize } from 'opendatahub-vue-design/url-state';
import { describe, expect, it } from 'vitest';
import { homeUrl } from './homeUrlState';

const full =
  'layers=parking-stations.inventory,e-charging-stations.inventory' +
  '&map=12.5/46.49831/11.35481' +
  '&sel=parking-stations.inventory:103' +
  '&filter=active:true;origin:A22|FAMAS' +
  '&category=mobility' +
  '&open=parking-stations,e-charging-stations' +
  '&q=bolzano%20';

describe('home URL state', () => {
  it('reads every parameter of a full link', () => {
    expect(homeUrl.read(full)).toEqual({
      layers: ['parking-stations.inventory', 'e-charging-stations.inventory'],
      map: { zoom: 12.5, center: [11.35481, 46.49831] },
      sel: { layer: 'parking-stations.inventory', id: '103' },
      filter: { active: ['true'], origin: ['A22', 'FAMAS'] },
      category: 'mobility',
      open: ['parking-stations', 'e-charging-stations'],
      q: 'bolzano ',
    });
  });

  it('writes a full link that reads back to the same state', () => {
    const state = homeUrl.read(full);
    expect(homeUrl.read(serialize(homeUrl.write(state)))).toEqual(state);
  });

  it('opens with no layer on and writes nothing for the defaults', () => {
    expect(homeUrl.read('').layers).toEqual([]);
    expect(serialize(homeUrl.write(homeUrl.defaults()))).toBe('');
  });

  it('keeps the search text exactly as typed', () => {
    const state = { ...homeUrl.defaults(), q: ' park ' };
    expect(homeUrl.read(serialize(homeUrl.write(state))).q).toBe(' park ');
  });

  it('drops a category that is not a catalog name', () => {
    expect(homeUrl.read('?category=Mobility!').category).toBe('');
  });

  it('keeps parameters that are not its own', () => {
    expect(
      serialize(
        homeUrl.write(
          { ...homeUrl.defaults(), category: 'tourism' },
          'utm_source=mail'
        )
      )
    ).toBe('utm_source=mail&category=tourism');
  });
});
