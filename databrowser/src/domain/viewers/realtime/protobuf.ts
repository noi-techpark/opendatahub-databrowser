// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { parse } from 'protobufjs';
import { FeedError } from '../../live/liveFeed';
import schema from './gtfs-realtime.proto?raw';

const root = parse(schema, { keepCase: true }).root;

const headerType = root.lookupType('transit_realtime.FeedHeader');

const entityType = root.lookupType('transit_realtime.FeedEntity');

// The field names and value forms of the JSON the same server answers
const objectOptions = { longs: String, enums: String };

function varint(
  bytes: Uint8Array,
  start: number
): [number, number] | undefined {
  let value = 0;
  for (let i = start; i < bytes.length && i < start + 10; i++) {
    const byte = bytes[i];
    value += (byte & 127) * 2 ** (7 * (i - start));
    if (!(byte & 128)) {
      if (!Number.isSafeInteger(value)) throw new FeedError('format');
      return [value, i + 1];
    }
  }
  if (bytes.length >= start + 10) throw new FeedError('format');
  return undefined;
}

/**
 * A GTFS-RT FeedMessage read as it streams: each top-level field is decoded
 * as soon as it is whole, so only the decoded header and entities are held.
 */
export async function readProtobufStream(
  stream: ReadableStream<Uint8Array>
): Promise<{
  header: Record<string, unknown>;
  entity: Record<string, unknown>[];
}> {
  const reader = stream.getReader();
  let pending = new Uint8Array(0);
  let header: Record<string, unknown> | undefined;
  const entity: Record<string, unknown>[] = [];
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (value) {
        const merged = new Uint8Array(pending.length + value.length);
        merged.set(pending);
        merged.set(value, pending.length);
        pending = merged;
      }
      let offset = 0;
      while (offset < pending.length) {
        const tag = varint(pending, offset);
        if (!tag) break;
        const [key, start] = tag;
        const wire = key & 7;
        const field = Math.floor(key / 8);
        if (!field) throw new FeedError('format');
        let end: number;
        let body = start;
        if (wire === 2) {
          const size = varint(pending, start);
          if (!size) break;
          body = size[1];
          end = body + size[0];
        } else if (wire === 0) {
          const number = varint(pending, start);
          if (!number) break;
          end = number[1];
        } else if (wire === 1 || wire === 5) {
          end = start + (wire === 1 ? 8 : 4);
        } else throw new FeedError('format');
        if (end > pending.length) break;
        if ((field === 1 || field === 2) && wire !== 2)
          throw new FeedError('format');
        if (field === 1)
          header = headerType.toObject(
            headerType.decode(pending.subarray(body, end)),
            objectOptions
          );
        if (field === 2)
          entity.push(
            entityType.toObject(
              entityType.decode(pending.subarray(body, end)),
              objectOptions
            )
          );
        offset = end;
      }
      pending = pending.slice(offset);
      if (done) break;
    }
    if (pending.length || !header) throw new FeedError('format');
    return { header, entity };
  } catch (error) {
    if (error instanceof FeedError) throw error;
    throw new FeedError('format');
  } finally {
    reader.releaseLock();
  }
}
