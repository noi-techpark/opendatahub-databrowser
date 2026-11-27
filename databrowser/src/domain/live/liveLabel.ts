// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

// A JSON feed may write a label or a route as a number.
const text = (value: unknown) =>
  typeof value === 'number'
    ? String(value)
    : typeof value === 'string' && value !== ''
      ? value
      : undefined;

/**
 * The label of a vehicle on the map, from its feed's own fields only: GTFS-RT's
 * vehicle label, else its trip's route; SIRI's published line name, else its
 * line.
 */
export function liveLabel(
  properties: Record<string, unknown>
): string | undefined {
  return (
    text(properties.vehicle_label) ??
    text(properties.route_id) ??
    text(properties.published_line_name) ??
    text(properties.line_ref)
  );
}
