// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';
import recordedGtfs from './__fixtures__/gtfs.json?raw';
import recordedSiri from './__fixtures__/siri.xml?raw';
import { FeedError } from './liveFeed';
import { readJsonStream, readXmlStream } from './liveStream';

// The text in pieces of `size` bytes, so tokens and characters are cut
const chunked = (text: string, size: number) => {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.length) return controller.close();
      controller.enqueue(bytes.slice(offset, offset + size));
      offset += size;
    },
  });
};

describe('readJsonStream', () => {
  it.each([1, 7, 4096])(
    'reads a recorded feed in pieces of %i bytes as JSON.parse does',
    async (size) => {
      expect(
        await readJsonStream(chunked(recordedGtfs, size), ['entity'])
      ).toEqual(JSON.parse(recordedGtfs));
    }
  );

  it('puts each split array back where it was, strings with brackets included', async () => {
    const text = JSON.stringify({
      a: { items: [{ id: '[1]' }, { id: '"}' }] },
      b: { items: [] },
      c: { items: [[1], { id: 'ü' }] },
    });
    expect(await readJsonStream(chunked(text, 3), ['items'])).toEqual(
      JSON.parse(text)
    );
  });

  it.each([
    ['objects and a null', '{"items":[{"id":1},null,{"id":2}]}'],
    ['numbers', '{"items":[12345,-6.5e3,0,true]}'],
    ['strings with commas and brackets', '{"items":["a,b","]","q\\"x"]}'],
  ])('reads %s split across pieces as JSON.parse does', async (_, text) => {
    for (const size of [1, 2, 5]) {
      expect(await readJsonStream(chunked(text, size), ['items'])).toEqual(
        JSON.parse(text)
      );
    }
  });

  it.each(['{"entity":[{"id":1}', '{"entity":[{"id":}]}', 'not json'])(
    'refuses %s',
    async (text) => {
      await expect(
        readJsonStream(chunked(text, 4), ['entity'])
      ).rejects.toBeInstanceOf(FeedError);
    }
  );
});

describe('readXmlStream', () => {
  it('reads a recorded answer in pieces, every split element in its place', async () => {
    const tree = await readXmlStream(chunked(recordedSiri, 5), [
      'VehicleActivity',
    ]);
    const delivery = (tree.Siri as Record<string, never>).ServiceDelivery[
      'VehicleMonitoringDelivery'
    ] as Record<string, unknown[]>;
    expect(delivery.VehicleActivity).toHaveLength(3);
    expect(delivery.VehicleActivity[0]).toMatchObject({
      RecordedAtTime: '2026-11-26T15:07:28Z',
      MonitoredVehicleJourney: { PublishedLineName: '1868' },
    });
    expect(tree.Siri).toMatchObject({ version: '2.0' });
  });

  it('reads prefixed elements by local name and attributes beside the text', async () => {
    const xml =
      '<s:Siri xmlns:s="http://www.siri.org.uk/siri"><s:Situations><s:Item><s:Summary xml:lang="DE">Text &amp; mehr</s:Summary></s:Item><s:Item><s:Summary>Zwei</s:Summary></s:Item></s:Situations></s:Siri>';
    expect(await readXmlStream(chunked(xml, 2), ['Item'])).toEqual({
      Siri: {
        Situations: {
          Item: [
            { Summary: { value: 'Text & mehr', lang: 'DE' } },
            { Summary: 'Zwei' },
          ],
        },
      },
    });
  });

  it('reads a self-closing split element in its place', async () => {
    const xml = '<Siri><Item a="1"/><Item><b>2</b></Item></Siri>';
    expect(await readXmlStream(chunked(xml, 3), ['Item'])).toEqual({
      Siri: { Item: [{ value: '', a: '1' }, { b: '2' }] },
    });
  });

  it('resolves a prefix declared below the root', async () => {
    const xml =
      '<Siri><Delivery xmlns:s="urn:s"><s:Item><s:b>2</s:b></s:Item></Delivery></Siri>';
    expect(await readXmlStream(chunked(xml, 4), ['Item'])).toEqual({
      Siri: { Delivery: { Item: { b: '2' } } },
    });
  });

  it('refuses a document declared in an encoding other than UTF-8', async () => {
    await expect(
      readXmlStream(
        chunked('<?xml version="1.0" encoding="ISO-8859-1"?><Siri/>', 7),
        []
      )
    ).rejects.toMatchObject({ reason: 'encoding' });
  });

  it('reads a document declared in UTF-8', async () => {
    expect(
      await readXmlStream(
        chunked(
          '<?xml version="1.0" encoding="utf-8"?><Siri><a>1</a></Siri>',
          7
        ),
        []
      )
    ).toEqual({ Siri: { a: '1' } });
  });

  it.each([
    '<Siri><Item><a>1</a></Siri>',
    '<?xml version="1.0"?><!DOCTYPE Siri><Siri/>',
    '<Siri><Item>',
  ])('refuses %s', async (xml) => {
    await expect(
      readXmlStream(chunked(xml, 3), ['Item'])
    ).rejects.toBeInstanceOf(FeedError);
  });
});
